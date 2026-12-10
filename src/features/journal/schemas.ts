import { z } from "zod";
import { contentToText, textToContent, type BlockNode, type InlineNode, type JournalContent, type Mark } from "./lib";

export const MAX_JOURNAL_TEXT = 20_000;
export const MAX_CONTENT_JSON = 200_000;
export const MAX_CONTENT_DEPTH = 20;

const LINK_PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

function isAllowedHref(href: string) {
  try {
    return LINK_PROTOCOLS.has(new URL(href).protocol);
  } catch {
    return false;
  }
}

const markSchema: z.ZodType<Mark> = z.discriminatedUnion("type", [
  z.object({ type: z.enum(["bold", "italic", "underline", "strike", "code", "highlight", "spoiler"]) }),
  z.object({
    type: z.literal("link"),
    attrs: z.object({ href: z.string().max(2048).refine(isAllowedHref, "Link inválido") }),
  }),
]);

const marks = z.array(markSchema).max(10).optional();

const inlineSchema: z.ZodType<InlineNode> = z.discriminatedUnion("type", [
  z.object({ type: z.literal("text"), text: z.string().min(1), marks }),
  z.object({ type: z.literal("hardBreak"), marks }),
]);

const inlineContent = z.array(inlineSchema).optional();

const blockSchema: z.ZodType<BlockNode> = z.lazy(() =>
  z.discriminatedUnion("type", [
    z.object({ type: z.literal("paragraph"), content: inlineContent }),
    z.object({
      type: z.literal("heading"),
      attrs: z.object({ level: z.union([z.literal(2), z.literal(3)]) }),
      content: inlineContent,
    }),
    z.object({
      type: z.literal("codeBlock"),
      attrs: z.object({ language: z.string().max(32).nullish() }).optional(),
      content: inlineContent,
    }),
    z.object({
      type: z.literal("orderedList"),
      attrs: z.object({ start: z.int().min(0).max(100_000).optional() }).optional(),
      content: blocks,
    }),
    z.object({ type: z.literal("taskItem"), attrs: z.object({ checked: z.boolean() }), content: blocks }),
    z.object({
      type: z.enum(["bulletList", "listItem", "taskList", "blockquote", "spoilerBlock"]),
      content: blocks,
    }),
    z.object({ type: z.literal("horizontalRule") }),
  ]),
);

const blocks = z.array(blockSchema).min(1);

function exceedsDepth(node: unknown, depth = 1): boolean {
  if (depth > MAX_CONTENT_DEPTH) return true;
  const children = (node as { content?: unknown } | null)?.content;
  return Array.isArray(children) && children.some((child) => exceedsDepth(child, depth + 1));
}

function withinLimits(value: unknown) {
  try {
    const size = JSON.stringify(value)?.length ?? 0;
    return size <= MAX_CONTENT_JSON && !exceedsDepth(value);
  } catch {
    return false;
  }
}

export const journalContentSchema: z.ZodType<JournalContent, unknown> = z
  .custom<unknown>(withinLimits, "Conteúdo grande ou profundo demais")
  .pipe(z.object({ type: z.literal("doc"), content: blocks }));

export const journalEntrySchema = z
  .object({
    libraryEntryId: z.uuid(),
    entryDate: z.iso.date(),
    title: z.string().trim().max(200).optional(),
    body: z.string().trim().max(MAX_JOURNAL_TEXT).optional(),
    content: journalContentSchema.optional(),
    isPrivate: z.boolean().default(false),
  })
  .transform(({ body, content, ...rest }, ctx) => {
    const doc = content ?? textToContent(body ?? "");
    const text = contentToText(doc);
    if (!text.trim()) ctx.addIssue({ code: "custom", message: "Escreva alguma coisa", path: ["body"] });
    if (text.length > MAX_JOURNAL_TEXT) ctx.addIssue({ code: "custom", message: "Texto longo demais", path: ["body"] });
    return { ...rest, content: doc, body: text };
  });

export const reviewSchema = z.object({
  libraryEntryId: z.uuid(),
  body: z.string().trim().max(50_000),
  isPrivate: z.boolean().default(false),
});

export type JournalEntryInput = z.input<typeof journalEntrySchema>;
export type ReviewInput = z.input<typeof reviewSchema>;

import { describe, expect, it } from "vitest";
import { journalContentSchema, journalEntrySchema, MAX_CONTENT_DEPTH } from "./schemas";

const text = (value: string, marks?: unknown[]) => ({ type: "text", text: value, ...(marks && { marks }) });
const paragraph = (...content: unknown[]) => ({ type: "paragraph", content });
const doc = (...content: unknown[]) => ({ type: "doc", content });

const allowed = doc(
  { type: "heading", attrs: { level: 2 }, content: [text("Title")] },
  { type: "heading", attrs: { level: 3 }, content: [text("Sub")] },
  paragraph(
    text("styled", [
      { type: "bold" },
      { type: "italic" },
      { type: "underline" },
      { type: "strike" },
      { type: "code" },
      { type: "highlight" },
      { type: "spoiler" },
    ]),
    { type: "hardBreak" },
    text("site", [{ type: "link", attrs: { href: "https://example.com", target: "_blank" } }]),
    text("mail", [{ type: "link", attrs: { href: "mailto:a@example.com" } }]),
  ),
  { type: "bulletList", content: [{ type: "listItem", content: [paragraph(text("a"))] }] },
  { type: "orderedList", attrs: { start: 3 }, content: [{ type: "listItem", content: [paragraph(text("b"))] }] },
  { type: "taskList", content: [{ type: "taskItem", attrs: { checked: true }, content: [paragraph(text("c"))] }] },
  { type: "blockquote", content: [paragraph(text("quote"))] },
  { type: "codeBlock", attrs: { language: null }, content: [text("const a = 1;")] },
  { type: "horizontalRule" },
  { type: "spoilerBlock", content: [paragraph(text("ending"))] },
);

function nested(depth: number) {
  let node: unknown = paragraph(text("deep"));
  for (let level = 0; level < depth; level++) node = { type: "blockquote", content: [node] };
  return doc(node);
}

describe("journalContentSchema", () => {
  it("accepts every allowed node and mark", () => {
    expect(journalContentSchema.safeParse(allowed).success).toBe(true);
  });

  it("strips unknown attributes", () => {
    const parsed = journalContentSchema.parse(allowed);
    expect(JSON.stringify(parsed)).not.toContain("_blank");
  });

  it("rejects nodes outside the allow list", () => {
    expect(journalContentSchema.safeParse(doc({ type: "image", attrs: { src: "https://x" } })).success).toBe(false);
    expect(journalContentSchema.safeParse(doc({ type: "heading", attrs: { level: 1 } })).success).toBe(false);
    expect(journalContentSchema.safeParse({ type: "paragraph", content: [] }).success).toBe(false);
  });

  it("rejects marks outside the allow list", () => {
    expect(journalContentSchema.safeParse(doc(paragraph(text("x", [{ type: "textStyle" }])))).success).toBe(false);
  });

  it.each(["javascript:alert(1)", " JavaScript:alert(1)", "data:text/html,hi", "/relative", "ftp://x"])(
    "rejects link %s",
    (href) => {
      const content = doc(paragraph(text("x", [{ type: "link", attrs: { href } }])));
      expect(journalContentSchema.safeParse(content).success).toBe(false);
    },
  );

  it("rejects content that is too deep", () => {
    expect(journalContentSchema.safeParse(nested(MAX_CONTENT_DEPTH - 3)).success).toBe(true);
    expect(journalContentSchema.safeParse(nested(MAX_CONTENT_DEPTH)).success).toBe(false);
    expect(journalContentSchema.safeParse(nested(100_000)).success).toBe(false);
  });

  it("rejects content that is too large", () => {
    const content = doc(...Array.from({ length: 5_000 }, () => paragraph(text("x".repeat(40)))));
    expect(journalContentSchema.safeParse(content).success).toBe(false);
  });
});

describe("journalEntrySchema", () => {
  const base = { libraryEntryId: crypto.randomUUID(), entryDate: "2026-12-10" };

  it("converts plain body into content", () => {
    const parsed = journalEntrySchema.parse({ ...base, body: "  a\nb\n\nc  " });
    expect(parsed.body).toBe("a\nb\n\nc");
    expect(parsed.content.content).toHaveLength(2);
  });

  it("derives body from content, ignoring the sent body", () => {
    const parsed = journalEntrySchema.parse({ ...base, body: "ignored", content: doc(paragraph(text("real"))) });
    expect(parsed.body).toBe("real");
  });

  it("requires some text", () => {
    expect(journalEntrySchema.safeParse({ ...base, body: "   " }).success).toBe(false);
    expect(journalEntrySchema.safeParse({ ...base, content: doc({ type: "paragraph" }) }).success).toBe(false);
    expect(journalEntrySchema.safeParse(base).success).toBe(false);
  });

  it("limits the derived text length", () => {
    const content = doc(paragraph(text("x".repeat(20_001))));
    expect(journalEntrySchema.safeParse({ ...base, content }).success).toBe(false);
  });
});

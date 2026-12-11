export type Mark =
  | { type: "bold" | "italic" | "underline" | "strike" | "code" | "highlight" | "spoiler" }
  | { type: "link"; attrs: { href: string } };

export type InlineNode = { type: "text"; text: string; marks?: Mark[] } | { type: "hardBreak"; marks?: Mark[] };

export type BlockNode =
  | { type: "paragraph"; content?: InlineNode[] }
  | { type: "heading"; attrs: { level: 2 | 3 }; content?: InlineNode[] }
  | { type: "codeBlock"; attrs?: { language?: string | null }; content?: InlineNode[] }
  | { type: "orderedList"; attrs?: { start?: number }; content: BlockNode[] }
  | { type: "taskItem"; attrs: { checked: boolean }; content: BlockNode[] }
  | { type: "bulletList" | "listItem" | "taskList" | "blockquote" | "spoilerBlock"; content: BlockNode[] }
  | { type: "horizontalRule" };

export type JournalContent = { type: "doc"; content: BlockNode[] };

const BLANK_LINES = /\n[ \t\n]*\n/;

export function textToContent(text: string): JournalContent {
  const paragraphs = text
    .replace(/\r\n?/g, "\n")
    .split(BLANK_LINES)
    .filter((chunk) => chunk !== "")
    .map((chunk): BlockNode => {
      const content = chunk
        .split("\n")
        .flatMap((line, index): InlineNode[] => [
          ...(index > 0 ? [{ type: "hardBreak" as const }] : []),
          ...(line ? [{ type: "text" as const, text: line }] : []),
        ]);
      return content.length ? { type: "paragraph", content } : { type: "paragraph" };
    });
  return { type: "doc", content: paragraphs.length ? paragraphs : [{ type: "paragraph" }] };
}

const LINE_SEPARATED = new Set(["bulletList", "orderedList", "taskList", "listItem", "taskItem"]);

function nodeToText(node: BlockNode | InlineNode): string {
  if (node.type === "text") return node.text;
  if (node.type === "hardBreak") return "\n";
  if (!("content" in node) || !node.content) return "";
  const parts = node.content.map(nodeToText);
  if (node.type === "paragraph" || node.type === "heading" || node.type === "codeBlock") return parts.join("");
  return parts.filter(Boolean).join(LINE_SEPARATED.has(node.type) ? "\n" : "\n\n");
}

export function contentToText(content: JournalContent): string {
  return content.content.map(nodeToText).filter(Boolean).join("\n\n");
}

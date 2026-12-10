import { describe, expect, it } from "vitest";
import { contentToText, textToContent, type JournalContent } from "./lib";

describe("textToContent", () => {
  it("turns blank lines into paragraphs and single newlines into hard breaks", () => {
    expect(textToContent("first line\nsecond line\n\nnew paragraph")).toEqual({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [{ type: "text", text: "first line" }, { type: "hardBreak" }, { type: "text", text: "second line" }],
        },
        { type: "paragraph", content: [{ type: "text", text: "new paragraph" }] },
      ],
    });
  });

  it("treats several blank or whitespace-only lines as one separator", () => {
    expect(textToContent("a\r\n\r\n \t\n\nb").content).toEqual([
      { type: "paragraph", content: [{ type: "text", text: "a" }] },
      { type: "paragraph", content: [{ type: "text", text: "b" }] },
    ]);
  });

  it("keeps leading spaces and special characters as text", () => {
    expect(textToContent('  <b>"x"</b> & \\n').content).toEqual([
      { type: "paragraph", content: [{ type: "text", text: '  <b>"x"</b> & \\n' }] },
    ]);
  });

  it("returns a doc with one empty paragraph for empty text", () => {
    expect(textToContent("")).toEqual({ type: "doc", content: [{ type: "paragraph" }] });
  });
});

describe("contentToText", () => {
  it("round-trips plain text", () => {
    const text = "Day one\nstill day one\n\nDay two 🎮";
    expect(contentToText(textToContent(text))).toBe(text);
  });

  it("flattens rich blocks", () => {
    const content: JournalContent = {
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "Boss", marks: [{ type: "bold" }] }] },
        {
          type: "bulletList",
          content: [
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "one" }] }] },
            { type: "listItem", content: [{ type: "paragraph", content: [{ type: "text", text: "two" }] }] },
          ],
        },
        { type: "horizontalRule" },
        { type: "spoilerBlock", content: [{ type: "paragraph", content: [{ type: "text", text: "secret" }] }] },
        { type: "paragraph" },
      ],
    };
    expect(contentToText(content)).toBe("Boss\n\none\ntwo\n\nsecret");
  });
});

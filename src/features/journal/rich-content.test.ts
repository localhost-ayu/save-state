import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { RichContent } from "./components/rich-content";
import { textToContent, type JournalContent } from "./lib";

const render = (content: JournalContent) => renderToStaticMarkup(createElement(RichContent, { content }));

describe("RichContent", () => {
  it("renders converted text as paragraphs with line breaks", () => {
    expect(render(textToContent("a\nb\n\nc"))).toBe(
      '<div class="flex flex-col gap-[1lh]"><p>a<br/>b</p><p>c</p></div>',
    );
  });

  it("escapes text instead of rendering html", () => {
    const html = render(textToContent('<script>alert("x")</script><img src=x onerror=alert(1)>'));
    expect(html).not.toContain("<script");
    expect(html).not.toContain("<img");
    expect(html).toContain("&lt;script&gt;");
  });

  it("renders marks and links", () => {
    const html = render({
      type: "doc",
      content: [
        {
          type: "paragraph",
          content: [
            { type: "text", text: "bold", marks: [{ type: "bold" }, { type: "italic" }] },
            { type: "text", text: "go", marks: [{ type: "link", attrs: { href: "https://example.com" } }] },
          ],
        },
      ],
    });
    expect(html).toContain("<em><strong>bold</strong></em>");
    expect(html).toContain('<a href="https://example.com" target="_blank" rel="noopener noreferrer nofollow"');
  });

  it("renders block nodes with semantic tags", () => {
    const html = render({
      type: "doc",
      content: [
        { type: "heading", attrs: { level: 3 }, content: [{ type: "text", text: "h" }] },
        { type: "orderedList", attrs: { start: 2 }, content: [{ type: "listItem", content: [{ type: "paragraph" }] }] },
        { type: "spoilerBlock", content: [{ type: "paragraph", content: [{ type: "text", text: "s" }] }] },
        { type: "horizontalRule" },
      ],
    });
    expect(html).toContain("<h3");
    expect(html).toContain('<ol start="2"');
    expect(html).toContain("<details>");
    expect(html).toContain("<hr");
  });
});

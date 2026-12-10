# Journal content

Journal entries store their text as Tiptap/ProseMirror JSON in `journal_entries.content`.
`journal_entries.body` is plain text derived from it on the server and is used for search, previews, export and word counts. Never write `body` directly: `journalEntrySchema` always recomputes it with `contentToText`.

## Allowed nodes and marks

- Blocks: `paragraph`, `heading` (level 2 or 3), `bulletList`, `orderedList` (`start`), `listItem`, `taskList`, `taskItem` (`checked`), `blockquote`, `codeBlock` (`language`), `horizontalRule`, `spoilerBlock`.
- Inline: `text`, `hardBreak`.
- Marks: `bold`, `italic`, `underline`, `strike`, `code`, `highlight`, `spoiler`, `link` (`href` must be `http`, `https` or `mailto`).

Unknown attributes are dropped. Unknown nodes or marks reject the whole entry. Content is limited to 200,000 characters of JSON, nesting depth 20 and 20,000 characters of derived text.

## Plain text to content

Used by the migration for old entries and by the server when an action receives only `body`:

- `\r\n` becomes `\n`.
- One or more blank lines (lines with only spaces or tabs count as blank) split paragraphs.
- A single newline inside a paragraph becomes a `hardBreak`.
- Empty text becomes one empty paragraph.

`contentToText` reverses this for plain paragraphs, so converted entries keep the same text.

## Rendering

`RichContent` maps nodes to React elements. There is no raw HTML, so React escapes all text.

Reviews still use plain text.

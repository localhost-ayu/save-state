import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { decodeCsv, normalizeRow, parseCsv, parseDate, parseHours, parseRating, readCsv } from "./csv";

describe("parseCsv", () => {
  it("handles quotes, escaped quotes, delimiters and line breaks inside fields", () => {
    const text = 'title,review\r\n"Hades, the game","Loved it.\nSaid ""wow"""\nCeleste,\n';
    expect(parseCsv(text)).toEqual([
      ["title", "review"],
      ["Hades, the game", 'Loved it.\nSaid "wow"'],
      ["Celeste", ""],
    ]);
  });

  it("strips the BOM and detects semicolons", () => {
    expect(parseCsv("﻿titulo;nota\nHades;8,5")).toEqual([
      ["titulo", "nota"],
      ["Hades", "8,5"],
    ]);
  });

  it("detects tabs", () => {
    expect(parseCsv("title\tplatform\nHades\tPC")).toEqual([
      ["title", "platform"],
      ["Hades", "PC"],
    ]);
  });

  it("rejects unclosed quotes", () => {
    expect(() => parseCsv('title\n"Hades')).toThrow(/aspas/);
  });

  it("returns nothing for an empty file", () => {
    expect(parseCsv("")).toEqual([]);
  });
});

describe("decodeCsv", () => {
  it("reads utf-8", () => {
    expect(decodeCsv(new TextEncoder().encode("Pokémon"))).toBe("Pokémon");
  });

  it("falls back to windows-1252 for spreadsheet exports", () => {
    expect(decodeCsv(new Uint8Array([0x50, 0x6f, 0x6b, 0xe9, 0x6d, 0x6f, 0x6e]))).toBe("Pokémon");
  });
});

describe("parseDate", () => {
  it.each([
    ["2024-03-10", { date: "2024-03-10", precision: "day" }],
    ["2024-03-10T22:00:00Z", { date: "2024-03-10", precision: "day" }],
    ["2024-03", { date: "2024-03-01", precision: "month" }],
    ["2024", { date: "2024-01-01", precision: "year" }],
    ["10/03/2024", { date: "2024-03-10", precision: "day" }],
    ["1/3/2024", { date: "2024-03-01", precision: "day" }],
    ["03/2024", { date: "2024-03-01", precision: "month" }],
  ])("parses %s", (value, expected) => {
    expect(parseDate(value)).toEqual(expected);
  });

  it.each(["31/02/2024", "2024-13", "13/2024", "yesterday", "1900", "10/03/24"])("rejects %s", (value) => {
    expect(parseDate(value)).toBeNull();
  });
});

describe("parseRating", () => {
  it.each([
    ["8", 8],
    ["8,5", 8.5],
    ["7.3", 7.5],
    ["4.5/5", 9],
    ["85/100", 8.5],
    ["0", 0],
  ])("parses %s", (value, expected) => {
    expect(parseRating(value)).toBe(expected);
  });

  it.each(["11", "-1", "great", "3/0"])("rejects %s", (value) => {
    expect(parseRating(value)).toBeNull();
  });
});

describe("parseHours", () => {
  it.each([
    ["12", 12],
    ["12,5", 12.5],
    ["40h", 40],
    ["1:30", 1.5],
    ["0.33", 0.3],
  ])("parses %s", (value, expected) => {
    expect(parseHours(value)).toBe(expected);
  });

  it.each(["many", "100000", "1:75"])("rejects %s", (value) => {
    expect(parseHours(value)).toBeNull();
  });
});

describe("normalizeRow", () => {
  it("maps every column", () => {
    expect(
      normalizeRow({
        title: "  Hollow   Knight ",
        platform: "Switch",
        status: "Zerado",
        rating: "9,5",
        platinum: "sim",
        ownership: "Digital | assinatura",
        startedOn: "01/02/2024",
        finishedOn: "2024-03",
        hours: "42",
        review: "Great",
      }),
    ).toEqual({
      errors: [],
      row: {
        title: "Hollow Knight",
        platform: "Switch",
        status: "completed",
        rating: 9.5,
        isPlatinum: true,
        ownership: ["digital", "subscription"],
        startedOn: "2024-02-01",
        startedPrecision: "day",
        finishedOn: "2024-03-01",
        finishedPrecision: "month",
        hours: 42,
        review: "Great",
      },
    });
  });

  it("accepts app status values and pt/en synonyms", () => {
    const status = (value: string) => normalizeRow({ title: "A", status: value }).row?.status;
    expect(status("shelved")).toBe("shelved");
    expect(status("Congelado")).toBe("shelved");
    expect(status("Quero jogar")).toBe("backlog");
    expect(status("ABANDONADO")).toBe("dropped");
    expect(status("on hold")).toBe("paused");
  });

  it("suggests a status from the dates when it is blank", () => {
    expect(normalizeRow({ title: "A" }).row?.status).toBe("backlog");
    expect(normalizeRow({ title: "A", startedOn: "2024" }).row?.status).toBe("playing");
    expect(normalizeRow({ title: "A", finishedOn: "2024" }).row?.status).toBe("completed");
  });

  it("drops invalid fields and keeps the row", () => {
    const { row, errors } = normalizeRow({
      title: "A",
      status: "whatever",
      rating: "11",
      platinum: "maybe",
      ownership: "physical|stolen",
      startedOn: "2024-05-01",
      finishedOn: "2024-04-01",
    });
    expect(row).toMatchObject({
      status: "playing",
      rating: null,
      isPlatinum: false,
      ownership: ["physical"],
      finishedOn: null,
    });
    expect(errors).toHaveLength(5);
  });

  it("rejects rows without a title", () => {
    expect(normalizeRow({ title: "  ", platform: "PC" })).toEqual({ row: null, errors: ["Título obrigatório"] });
  });
});

describe("readCsv", () => {
  it("maps pt-BR headers, skips blank lines and keeps row numbers", () => {
    const rows = readCsv("Título;Plataforma;Data início\nHades;PC;2024\n;;\nCeleste;;\n");
    expect(rows.map(({ rowNumber, row }) => [rowNumber, row?.title, row?.platform, row?.startedOn])).toEqual([
      [1, "Hades", "PC", "2024-01-01"],
      [3, "Celeste", null, null],
    ]);
  });

  it("reads the readme examples without errors", () => {
    const readme = (path: string) => readFileSync(path, "utf-8").match(/```csv\r?\n([\s\S]*?)```/)![1];
    for (const path of ["README.md", "README.pt-BR.md"]) {
      const rows = readCsv(readme(path));
      expect(rows.map(({ row }) => row?.status)).toEqual(["completed", "playing", "backlog"]);
      expect(rows.flatMap(({ errors }) => errors)).toEqual([]);
      expect(rows[0].row).toMatchObject({ rating: 9.5, isPlatinum: true, finishedPrecision: "month", hours: 42 });
      expect(rows[1].row?.ownership).toEqual(["digital", "subscription"]);
      expect(rows[2].row?.ownership).toEqual(["physical"]);
    }
  });

  it("requires a title column", () => {
    expect(() => readCsv("name2,platform\nHades,PC")).toThrow(/título/);
  });

  it("limits the number of rows", () => {
    expect(() => readCsv(`title\n${"Hades\n".repeat(2001)}`)).toThrow(/2000/);
  });
});

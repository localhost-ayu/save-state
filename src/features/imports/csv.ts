import type { DatePrecision, GameStatus, OwnershipType } from "@/types/database";
import { matchKey, type ParsedRow } from "./lib";
import { MAX_CSV_ROWS, type ImportRow } from "./schemas";

const COLUMNS = {
  title: ["title", "titulo", "name", "nome", "game", "jogo"],
  platform: ["platform", "plataforma"],
  status: ["status", "situacao"],
  rating: ["rating", "nota", "score"],
  platinum: ["platinum", "platina", "platinado"],
  ownership: ["ownership", "posse"],
  startedOn: ["startedon", "started", "start", "startdate", "datainicio", "inicio"],
  finishedOn: ["finishedon", "finished", "finish", "end", "enddate", "datafim", "fim", "datatermino"],
  hours: ["hours", "horas", "playtime", "tempo"],
  review: ["review", "resenha", "analise"],
} as const;

type Column = keyof typeof COLUMNS;

const STATUS_ALIASES: Record<GameStatus, string[]> = {
  backlog: ["backlog", "querojogar", "wanttoplay", "toplay", "naoiniciado", "pendente", "wishlist"],
  playing: ["playing", "jogando", "emandamento", "inprogress"],
  paused: ["paused", "pausado", "onhold"],
  shelved: ["shelved", "congelado"],
  dropped: ["dropped", "abandonado", "abandoned", "dropado"],
  completed: ["completed", "complete", "finished", "beaten", "done", "finalizado", "concluido", "completo", "zerado"],
};

const OWNERSHIP_ALIASES: Record<OwnershipType, string[]> = {
  physical: ["physical", "fisico", "fisica", "midiafisica", "disco", "disc", "cartucho", "cartridge"],
  digital: ["digital"],
  borrowed: ["borrowed", "emprestado"],
  alternative: ["alternative", "alternativo", "metodosalternativos"],
  subscription: ["subscription", "assinatura", "gamepass", "psplus"],
};

const TRUE_VALUES = ["sim", "s", "yes", "y", "true", "1", "x", "platinado", "platina", "platinum"];
const FALSE_VALUES = ["nao", "n", "no", "false", "0"];

function lookup<T extends string>(aliases: Record<T, readonly string[]>, value: string): T | undefined {
  const key = matchKey(value);
  return (Object.keys(aliases) as T[]).find((name) => aliases[name].includes(key));
}

export function decodeCsv(bytes: ArrayBuffer | Uint8Array) {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder("windows-1252").decode(bytes);
  }
}

function detectDelimiter(text: string) {
  const end = text.search(/[\r\n]/);
  const header = end === -1 ? text : text.slice(0, end);
  return [",", ";", "\t"].reduce((best, delimiter) =>
    header.split(delimiter).length > header.split(best).length ? delimiter : best,
  );
}

export function parseCsv(text: string): string[][] {
  const input = text.replace(/^﻿/, "");
  const delimiter = detectDelimiter(input);
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < input.length; i++) {
    const char = input[i];
    if (quoted) {
      if (char !== '"') field += char;
      else if (input[i + 1] === '"') field += input[i++];
      else quoted = false;
    } else if (char === '"' && field === "") {
      quoted = true;
    } else if (char === delimiter) {
      row.push(field);
      field = "";
    } else if (char === "\n" || char === "\r") {
      if (char === "\r" && input[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += char;
    }
  }
  if (quoted) throw new Error("Arquivo inválido: aspas sem fechamento");
  if (field !== "" || row.length > 0) {
    row.push(field);
    rows.push(row);
  }
  return rows;
}

export function parseDate(value: string): { date: string; precision: DatePrecision } | null {
  const iso = value.match(/^(\d{4})(?:-(\d{1,2})(?:-(\d{1,2})(?:[T ].*)?)?)?$/);
  const local = value.match(/^(?:(\d{1,2})[/.-])?(\d{1,2})[/.-](\d{4})$/);
  const [year, month, day] = iso ? [iso[1], iso[2], iso[3]] : local ? [local[3], local[2], local[1]] : [];
  if (!year) return null;

  const precision: DatePrecision = day ? "day" : month ? "month" : "year";
  const y = Number(year);
  const m = Number(month ?? 1);
  const d = Number(day ?? 1);
  const date = new Date(Date.UTC(y, m - 1, d));
  if (y < 1950 || y > 2100 || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d) return null;
  return { date: date.toISOString().slice(0, 10), precision };
}

export function parseRating(value: string): number | null {
  const match = value.replace(/,/g, ".").match(/^(\d+(?:\.\d+)?)(?:\s*\/\s*(\d+(?:\.\d+)?))?$/);
  if (!match) return null;
  const scale = match[2] ? Number(match[2]) : 10;
  if (scale <= 0) return null;
  const rating = Math.round((Number(match[1]) / scale) * 10 * 2) / 2;
  return rating <= 10 ? rating : null;
}

export function parseHours(value: string): number | null {
  const clock = value.match(/^(\d+):([0-5]\d)$/);
  const decimal = value.replace(",", ".").match(/^(\d+(?:\.\d+)?)\s*h?$/i);
  const hours = clock ? Number(clock[1]) + Number(clock[2]) / 60 : decimal ? Number(decimal[1]) : null;
  if (hours === null || hours > 99999) return null;
  return Math.round(hours * 10) / 10;
}

export function suggestStatus(startedOn: string | null, finishedOn: string | null): GameStatus {
  if (finishedOn) return "completed";
  if (startedOn) return "playing";
  return "backlog";
}

export function normalizeRow(raw: Partial<Record<Column, string>>): Omit<ParsedRow, "rowNumber"> {
  const errors: string[] = [];
  const value = (column: Column) => raw[column]?.trim() ?? "";
  const invalid = (label: string, column: Column) => errors.push(`${label} inválido: "${value(column)}"`);

  const title = value("title").replace(/\s+/g, " ");
  if (!title) return { row: null, errors: ["Título obrigatório"] };
  if (title.length > 300) return { row: null, errors: ["Título com mais de 300 caracteres"] };

  let platform: string | null = value("platform") || null;
  if (platform && platform.length > 60) {
    invalid("Plataforma", "platform");
    platform = null;
  }

  const started = value("startedOn") ? parseDate(value("startedOn")) : null;
  if (value("startedOn") && !started) invalid("Data de início", "startedOn");
  let finished = value("finishedOn") ? parseDate(value("finishedOn")) : null;
  if (value("finishedOn") && !finished) invalid("Data de fim", "finishedOn");
  if (started && finished && finished.date < started.date) {
    errors.push("A data de fim é anterior à de início");
    finished = null;
  }

  let status = value("status") ? lookup(STATUS_ALIASES, value("status")) : undefined;
  if (value("status") && !status) invalid("Status", "status");
  status ??= suggestStatus(started?.date ?? null, finished?.date ?? null);

  const rating = value("rating") ? parseRating(value("rating")) : null;
  if (value("rating") && rating === null) invalid("Nota", "rating");

  const hours = value("hours") ? parseHours(value("hours")) : null;
  if (value("hours") && hours === null) invalid("Horas", "hours");

  const platinumKey = matchKey(value("platinum"));
  const isPlatinum = TRUE_VALUES.includes(platinumKey);
  if (platinumKey && !isPlatinum && !FALSE_VALUES.includes(platinumKey)) invalid("Platina", "platinum");

  const ownership: OwnershipType[] = [];
  for (const part of value("ownership").split(/[|,;/+]/)) {
    if (!part.trim()) continue;
    const type = lookup(OWNERSHIP_ALIASES, part);
    if (!type) errors.push(`Posse inválida: "${part.trim()}"`);
    else if (!ownership.includes(type)) ownership.push(type);
  }

  let review: string | null = value("review") || null;
  if (review && review.length > 50_000) {
    errors.push("Review com mais de 50.000 caracteres");
    review = null;
  }

  const row: ImportRow = {
    title,
    platform,
    status,
    rating,
    isPlatinum,
    ownership,
    startedOn: started?.date ?? null,
    startedPrecision: started?.precision ?? "day",
    finishedOn: finished?.date ?? null,
    finishedPrecision: finished?.precision ?? "day",
    hours,
    review,
  };
  return { row, errors };
}

function readBackloggdRow(cell: Record<string, string>): Omit<ParsedRow, "rowNumber"> {
  const flag = (key: string) => cell[key]?.trim().toLowerCase() === "true";
  const status = flag("currentlyplaying")
    ? "playing"
    : flag("played")
      ? "completed"
      : flag("inbacklog") || flag("inwishlist")
        ? "backlog"
        : "";
  const hours = Number(cell.totalhours) + Number(cell.totalminutes) / 60;
  const parsed = normalizeRow({
    title: cell.gamename,
    status,
    rating: cell.rating?.trim() === "0" ? "" : cell.rating,
    platinum: cell.mastered,
    startedOn: cell.startdate,
    finishedOn: cell.finishdate,
    hours: hours > 0 ? String(hours) : "",
    review: cell.review,
  });
  const igdbId = Number(cell.id);
  return Number.isSafeInteger(igdbId) && igdbId > 0 ? { ...parsed, igdbId } : parsed;
}

export function readCsv(text: string): ParsedRow[] {
  const [header = [], ...records] = parseCsv(text);
  const keys = header.map(matchKey);
  const backloggd = keys.includes("gamename") && keys.includes("inbacklog");
  const columns = keys.map((key) =>
    (Object.keys(COLUMNS) as Column[]).find((column) => (COLUMNS[column] as readonly string[]).includes(key)),
  );
  if (!backloggd && !columns.includes("title")) throw new Error("Arquivo sem coluna de título (title ou titulo)");

  const rows = records
    .map((cells, index) => ({ cells, rowNumber: index + 1 }))
    .filter(({ cells }) => cells.some((cell) => cell.trim()));
  if (rows.length > MAX_CSV_ROWS) throw new Error(`Arquivo com mais de ${MAX_CSV_ROWS} linhas`);

  return rows.map(({ cells, rowNumber }) => {
    if (backloggd) {
      return { rowNumber, ...readBackloggdRow(Object.fromEntries(keys.map((key, index) => [key, cells[index]]))) };
    }
    const raw: Partial<Record<Column, string>> = {};
    columns.forEach((column, index) => {
      if (column && raw[column] === undefined) raw[column] = cells[index];
    });
    return { rowNumber, ...normalizeRow(raw) };
  });
}

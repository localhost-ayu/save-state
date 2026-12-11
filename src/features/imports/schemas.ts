import { z } from "zod";
import { reviewSchema } from "@/features/journal/schemas";
import { GAME_STATUSES, OWNERSHIP_TYPES } from "@/features/library/constants";
import { createManualGameSchema, rating } from "@/features/library/schemas";
import { hours, precision } from "@/features/playthroughs/schemas";

export const MAX_CSV_BYTES = 1_000_000;
export const MAX_CSV_ROWS = 2000;
export const MAX_STEAM_GAMES = 5000;

export const importRowSchema = z
  .object({
    title: createManualGameSchema.shape.title,
    platform: z.string().trim().min(1).max(60).nullable(),
    status: z.enum(GAME_STATUSES),
    rating: rating.nullable(),
    isPlatinum: z.boolean(),
    ownership: z.array(z.enum(OWNERSHIP_TYPES)).max(OWNERSHIP_TYPES.length),
    startedOn: z.iso.date().nullable(),
    startedPrecision: precision,
    finishedOn: z.iso.date().nullable(),
    finishedPrecision: precision,
    hours: hours.nullable(),
    review: reviewSchema.shape.body.min(1).nullable(),
  })
  .refine((row) => !row.startedOn || !row.finishedOn || row.finishedOn >= row.startedOn, {
    message: "O fim precisa ser depois do início",
    path: ["finishedOn"],
  });

const confirmItemSchema = z.object({ row: importRowSchema, igdbId: z.number().int().positive().nullable() });

export const confirmImportSchema = z.array(confirmItemSchema).min(1).max(MAX_CSV_ROWS);

export const steamProfileSchema = z.object({ profile: z.string().trim().min(1, "Informe o perfil da Steam").max(200) });

export const confirmSteamImportSchema = z
  .array(
    confirmItemSchema.extend({
      appid: z.number().int().positive().max(2_147_483_647),
      minutes: z.number().int().min(0).max(2_147_483_647),
    }),
  )
  .min(1)
  .max(MAX_STEAM_GAMES);

export type ImportRow = z.infer<typeof importRowSchema>;
export type ConfirmImportInput = z.input<typeof confirmImportSchema>;
export type SteamProfileInput = z.input<typeof steamProfileSchema>;
export type ConfirmSteamImportInput = z.input<typeof confirmSteamImportSchema>;

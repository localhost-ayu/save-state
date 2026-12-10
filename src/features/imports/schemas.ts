import { z } from "zod";
import { reviewSchema } from "@/features/journal/schemas";
import { GAME_STATUSES, OWNERSHIP_TYPES } from "@/features/library/constants";
import { createManualGameSchema, rating } from "@/features/library/schemas";
import { hours, precision } from "@/features/playthroughs/schemas";

export const MAX_CSV_BYTES = 1_000_000;
export const MAX_CSV_ROWS = 2000;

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

export const confirmImportSchema = z
  .array(z.object({ row: importRowSchema, igdbId: z.number().int().positive().nullable() }))
  .min(1)
  .max(MAX_CSV_ROWS);

export type ImportRow = z.infer<typeof importRowSchema>;
export type ConfirmImportInput = z.input<typeof confirmImportSchema>;

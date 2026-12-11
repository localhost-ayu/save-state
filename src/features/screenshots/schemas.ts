import { z } from "zod";
import { MAX_BATCH_SIZE, galleryCursorSchema } from "./lib";

const caption = z.string().trim().max(2000).nullable();

export const addScreenshotSchema = z.object({
  libraryEntryId: z.uuid(),
  path: z.string().max(300),
  caption,
  journalEntryId: z.uuid().nullable(),
  isPrivate: z.boolean(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

export const updateScreenshotSchema = z.object({
  id: z.uuid(),
  caption,
  journalEntryId: z.uuid().nullable(),
  isPrivate: z.boolean(),
});

export const updateScreenshotsSchema = z
  .object({
    ids: z.array(z.uuid()).min(1).max(MAX_BATCH_SIZE),
    caption: caption.optional(),
    isPrivate: z.boolean().optional(),
    showOnProfile: z.boolean().optional(),
  })
  .refine(
    ({ caption, isPrivate, showOnProfile }) =>
      caption !== undefined || isPrivate !== undefined || showOnProfile !== undefined,
    "Nada para atualizar",
  );

export const galleryFiltersSchema = z.object({
  entryId: z.uuid().optional(),
  year: z.coerce.number().int().min(2000).max(2100).optional(),
});

type SearchParam = string | string[] | undefined;

export function parseGalleryFilters(params: { game?: SearchParam; year?: SearchParam }): GalleryFilters {
  const parsed = galleryFiltersSchema.safeParse({ entryId: params.game || undefined, year: params.year || undefined });
  return parsed.success ? parsed.data : {};
}

export const galleryPageSchema = galleryFiltersSchema.extend({ cursor: galleryCursorSchema.optional() });
export const publicGalleryPageSchema = galleryPageSchema.extend({ userId: z.uuid() });

export type AddScreenshotInput = z.input<typeof addScreenshotSchema>;
export type UpdateScreenshotInput = z.input<typeof updateScreenshotSchema>;
export type UpdateScreenshotsInput = z.input<typeof updateScreenshotsSchema>;
export type GalleryFilters = z.output<typeof galleryFiltersSchema>;
export type GalleryPageInput = z.input<typeof galleryPageSchema>;
export type PublicGalleryPageInput = z.input<typeof publicGalleryPageSchema>;

"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, validationError, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth";
import { MEDIA_BUCKET, isOwnMediaPath } from "@/lib/media";
import { createClient } from "@/lib/supabase/server";
import type { TablesUpdate } from "@/types/database";
import { getGalleryPage, type GalleryPage } from "./queries";
import {
  addScreenshotSchema,
  galleryPageSchema,
  publicGalleryPageSchema,
  updateScreenshotSchema,
  updateScreenshotsSchema,
  type AddScreenshotInput,
  type GalleryPageInput,
  type PublicGalleryPageInput,
  type UpdateScreenshotInput,
  type UpdateScreenshotsInput,
} from "./schemas";

export async function loadMyGalleryPage(input: GalleryPageInput): Promise<ActionResult<GalleryPage>> {
  const user = await requireUser();
  const parsed = galleryPageSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { cursor, ...filters } = parsed.data;
  try {
    return ok(await getGalleryPage({ userId: user.id, publicOnly: false }, filters, cursor));
  } catch {
    return fail("Não foi possível carregar mais screenshots");
  }
}

export async function loadPublicGalleryPage(input: PublicGalleryPageInput): Promise<ActionResult<GalleryPage>> {
  const parsed = publicGalleryPageSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  const { userId, cursor, ...filters } = parsed.data;
  try {
    return ok(await getGalleryPage({ userId, publicOnly: true }, filters, cursor));
  } catch {
    return fail("Não foi possível carregar mais screenshots");
  }
}

export async function updateScreenshots(input: UpdateScreenshotsInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = updateScreenshotsSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const { ids, caption, isPrivate, showOnProfile } = parsed.data;
  const patch: TablesUpdate<"screenshots"> = {
    ...(caption !== undefined && { caption: caption || null }),
    ...(isPrivate !== undefined && { is_private: isPrivate }),
    ...(showOnProfile !== undefined && { show_on_profile: showOnProfile }),
  };

  const supabase = await createClient();
  const { error } = await supabase.from("screenshots").update(patch).in("id", ids).eq("user_id", user.id);
  if (error) return fail(error.message);

  revalidatePath("/gallery");
  revalidatePath("/games/[id]", "page");
  revalidatePath("/u/[username]", "page");
  revalidatePath("/u/[username]/gallery", "page");
  return ok();
}

export async function addScreenshot(input: AddScreenshotInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = addScreenshotSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);
  if (!isOwnMediaPath(user.id, parsed.data.path, "screenshots")) return fail("Arquivo inválido");

  const { libraryEntryId, path, caption, journalEntryId, isPrivate, width, height } = parsed.data;
  const supabase = await createClient();
  const { error } = await supabase.from("screenshots").insert({
    library_entry_id: libraryEntryId,
    storage_path: path,
    caption: caption || null,
    journal_entry_id: journalEntryId,
    is_private: isPrivate,
    width,
    height,
  });
  if (error) return fail(error.message);

  revalidatePath(`/games/${libraryEntryId}`);
  return ok();
}

export async function updateScreenshot(input: UpdateScreenshotInput): Promise<ActionResult> {
  await requireUser();
  const parsed = updateScreenshotSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("screenshots")
    .update({
      caption: parsed.data.caption || null,
      journal_entry_id: parsed.data.journalEntryId,
      is_private: parsed.data.isPrivate,
    })
    .eq("id", parsed.data.id)
    .select("library_entry_id")
    .single();
  if (error) return fail(error.message);

  revalidatePath(`/games/${data.library_entry_id}`);
  return ok();
}

export async function deleteScreenshot(id: string): Promise<ActionResult> {
  await requireUser();
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("screenshots")
    .delete()
    .eq("id", id)
    .select("library_entry_id, storage_path")
    .single();
  if (error) return fail(error.message);

  await supabase.storage.from(MEDIA_BUCKET).remove([data.storage_path]);
  revalidatePath(`/games/${data.library_entry_id}`);
  return ok();
}

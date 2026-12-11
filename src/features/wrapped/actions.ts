"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, validationError, type ActionResult } from "@/lib/action-result";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import type { CoverPreference } from "@/types/database";
import { isWrappedYearAvailable } from "./lib";
import { wrappedCoverSchema, wrappedPicksSchema, type WrappedPicksInput } from "./schemas";

function revalidateWrapped(username: string | undefined) {
  revalidatePath("/wrapped", "layout");
  if (username) revalidatePath(`/u/${username}/wrapped`, "layout");
}

export async function saveWrappedPicks(input: WrappedPicksInput): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = wrappedPicksSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const { year, entryIds } = parsed.data;
  if (!isWrappedYearAvailable(year)) return fail("Retrospectiva indisponível para esse ano");
  const supabase = await createClient();

  if (entryIds.length > 0) {
    const { count, error } = await supabase
      .from("library_entries")
      .select("id", { count: "exact", head: true })
      .eq("user_id", user.id)
      .in("id", entryIds);
    if (error) return fail(error.message);
    if (count !== entryIds.length) return fail("Jogo inválido no top 5");
  }

  const { error } = entryIds.length
    ? await supabase.from("wrapped_picks").upsert({ user_id: user.id, year, entry_ids: entryIds })
    : await supabase.from("wrapped_picks").delete().eq("user_id", user.id).eq("year", year);
  if (error) return fail(error.message);

  const { data: profile } = await supabase.from("profiles").select("username").eq("id", user.id).single();
  revalidateWrapped(profile?.username);
  return ok();
}

export async function setWrappedCover(input: CoverPreference): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = wrappedCoverSchema.safeParse(input);
  if (!parsed.success) return validationError(parsed.error);

  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .update({ wrapped_cover: parsed.data })
    .eq("id", user.id)
    .select("username")
    .single();
  if (error) return fail(error.message);

  revalidateWrapped(profile.username);
  return ok();
}

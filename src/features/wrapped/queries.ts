import "server-only";
import { parseTheme } from "@/features/appearance/theme";
import { connection } from "next/server";
import { requireUser } from "@/lib/auth";
import { todayIso } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { Tables } from "@/types/database";
import { aggregateWrapped, isWrappedYearAvailable, type WrappedVisibility } from "./lib";

const PROFILE_FIELDS = "id, username, display_name, avatar_path, theme, is_public, wrapped_cover";

const ENTRY_FIELDS = `
  id, status, status_changed_at, platform, rating, is_platinum, custom_cover_path,
  game:games!inner(title, cover_url, genres),
  playthroughs(started_on, started_precision, finished_on, finished_precision, outcome, hours),
  review:reviews(body, is_private, created_at)
`;

type Profile = Pick<Tables<"profiles">, "id" | "username" | "display_name" | "avatar_path" | "theme" | "wrapped_cover">;

async function loadWrapped(profile: Profile, year: number, visibility: WrappedVisibility) {
  const supabase = await createClient();
  const [entries, picks] = await Promise.all([
    supabase.from("library_entries").select(ENTRY_FIELDS).eq("user_id", profile.id),
    supabase.from("wrapped_picks").select("entry_ids").eq("user_id", profile.id).eq("year", year).maybeSingle(),
  ]);
  if (entries.error) throw entries.error;
  if (picks.error) throw picks.error;

  return {
    profile: {
      username: profile.username,
      displayName: profile.display_name,
      avatarPath: profile.avatar_path,
      theme: parseTheme(profile.theme),
    },
    wrapped: aggregateWrapped({
      year,
      entries: entries.data,
      picks: picks.data?.entry_ids ?? null,
      cover: profile.wrapped_cover,
      visibility,
      today: todayIso(),
    }),
  };
}

export async function getMyWrapped(year: number) {
  const user = await requireUser();
  if (!isWrappedYearAvailable(year)) return null;

  const supabase = await createClient();
  const { data: profile, error } = await supabase.from("profiles").select(PROFILE_FIELDS).eq("id", user.id).single();
  if (error) throw error;
  return loadWrapped(profile, year, "private");
}

export async function getPublicWrapped(username: string, year: number) {
  await connection();
  if (!isWrappedYearAvailable(year)) return null;

  const supabase = await createClient();
  const { data: profile, error } = await supabase
    .from("profiles")
    .select(PROFILE_FIELDS)
    .eq("username", username)
    .maybeSingle();
  if (error) throw error;
  if (!profile?.is_public) return null;
  return loadWrapped(profile, year, "public");
}

export type WrappedPage = NonNullable<Awaited<ReturnType<typeof getMyWrapped>>>;

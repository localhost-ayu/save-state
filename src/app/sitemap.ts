import type { MetadataRoute } from "next";
import { publicEnv } from "@/lib/env";
import { createClient } from "@/lib/supabase/server";

const MAX_PROFILES = 5000;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const url = (path: string) => new URL(path, publicEnv.NEXT_PUBLIC_SITE_URL).href;
  const supabase = await createClient();
  const { data: profiles } = await supabase
    .from("profiles")
    .select("username, updated_at")
    .eq("is_public", true)
    .order("updated_at", { ascending: false })
    .limit(MAX_PROFILES);

  return [
    { url: url("/") },
    { url: url("/termos") },
    { url: url("/privacidade") },
    ...(profiles ?? []).map((profile) => ({ url: url(`/u/${profile.username}`), lastModified: profile.updated_at })),
  ];
}

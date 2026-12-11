-- Public profiles expose every column, so the RetroAchievements account lives in an owner-only table.
create table public.retro_accounts (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  username text not null check (char_length(username) between 1 and 64),
  ulid text not null check (char_length(ulid) between 1 and 64),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger retro_accounts_updated_at before update on public.retro_accounts
  for each row execute function public.set_updated_at();

alter table public.retro_accounts enable row level security;

create policy "retro_accounts: owner" on public.retro_accounts
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Every synced RetroAchievements game, linked to a library entry only after the owner confirms the match.
create table public.retro_progress (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  ra_game_id integer not null check (ra_game_id > 0),
  library_entry_id uuid unique deferrable references public.library_entries (id) on delete set null,
  title text not null,
  console_id integer not null,
  console_name text not null,
  icon_url text,
  earned integer not null default 0 check (earned >= 0),
  earned_hardcore integer not null default 0 check (earned_hardcore >= 0),
  total integer not null default 0 check (total >= 0),
  award text check (award in ('beaten-softcore', 'beaten-hardcore', 'completed', 'mastered')),
  awarded_at timestamptz,
  last_unlock_at timestamptz,
  synced_at timestamptz not null default now(),
  primary key (user_id, ra_game_id)
);

alter table public.retro_progress enable row level security;

create policy "retro_progress: owner" on public.retro_progress
  for all using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and (library_entry_id is null or public.owns_library_entry(library_entry_id))
  );
create policy "retro_progress: public read" on public.retro_progress
  for select using (library_entry_id is not null and public.is_public_profile(user_id));

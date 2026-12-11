-- Public profiles expose every column, so the SteamID lives in an owner-only table instead of profiles.
create table public.steam_accounts (
  user_id uuid primary key default auth.uid() references public.profiles (id) on delete cascade,
  steam_id text not null check (steam_id ~ '^7656119[0-9]{10}$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger steam_accounts_updated_at before update on public.steam_accounts
  for each row execute function public.set_updated_at();

alter table public.steam_accounts enable row level security;

create policy "steam_accounts: owner" on public.steam_accounts
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- Steam playtime is kept apart from playthrough hours, which stay manual.
alter table public.library_entries
  add column steam_appid integer check (steam_appid > 0),
  add column steam_minutes integer check (steam_minutes >= 0);

create unique index library_entries_user_steam_appid_idx on public.library_entries (user_id, steam_appid);

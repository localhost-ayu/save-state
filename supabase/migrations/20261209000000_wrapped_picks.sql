create type public.cover_preference as enum ('original', 'custom');

alter table public.profiles
  add column wrapped_cover public.cover_preference not null default 'custom';

create table public.wrapped_picks (
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  year smallint not null check (year between 2000 and 2100),
  entry_ids uuid[] not null default '{}' check (cardinality(entry_ids) <= 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, year)
);

create trigger wrapped_picks_updated_at before update on public.wrapped_picks
  for each row execute function public.set_updated_at();

alter table public.wrapped_picks enable row level security;

create policy "wrapped_picks: owner" on public.wrapped_picks
  for all using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "wrapped_picks: public read" on public.wrapped_picks
  for select using (public.is_public_profile(user_id));

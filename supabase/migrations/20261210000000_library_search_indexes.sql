create extension if not exists pg_trgm with schema extensions;

drop index if exists public.games_title_search_idx;
create index games_title_trgm_idx on public.games using gin (title extensions.gin_trgm_ops);

create index library_entries_user_updated_idx on public.library_entries (user_id, updated_at desc, id desc);

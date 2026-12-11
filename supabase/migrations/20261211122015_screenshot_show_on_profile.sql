alter table public.screenshots add column show_on_profile boolean not null default false;

create index screenshots_user_created_idx on public.screenshots (user_id, created_at desc, id desc);

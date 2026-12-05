-- Public profile of every diver: a pseudonym and a language, never the email address.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  locale text not null default 'fr',
  constraint profiles_display_name_length check (char_length(display_name) between 2 and 30),
  -- At neither end: space, no-break, Ogham, en quad to hair, narrow no-break, math and ideographic spaces.
  constraint profiles_display_name_trimmed check (
    display_name !~ '^[\u0020\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]'
    and display_name !~ '[\u0020\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]$'
  ),
  -- Nowhere: controls, soft hyphen, invisible and direction marks, line and paragraph separators, BOM.
  constraint profiles_display_name_printable check (
    display_name !~ '[\u0001-\u001F\u007F-\u009F\u00AD\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]'
  ),
  constraint profiles_locale_format check (locale ~ '^[a-z]{2}$')
);

create unique index profiles_display_name_unique on public.profiles (lower(display_name));

alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to anon, authenticated;
grant update (display_name, locale) on public.profiles to authenticated;

create policy "Everyone reads pseudonyms" on public.profiles
  for select to anon, authenticated using (true);
create policy "Divers edit their own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Runs with the owner's rights because new divers cannot insert into profiles themselves.
create function public.create_profile() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, 'Plongeur ' || left(replace(new.id::text, '-', ''), 8));
  return new;
end;
$$;

revoke execute on function public.create_profile() from public, anon, authenticated;

create trigger create_profile
  after insert on auth.users
  for each row execute function public.create_profile();

-- Accounts created before this migration get their profile too: the trigger only sees new accounts.
insert into public.profiles (id, display_name)
select id, 'Plongeur ' || left(replace(id::text, '-', ''), 8)
from auth.users
on conflict (id) do nothing;

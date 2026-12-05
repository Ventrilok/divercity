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
  -- Nowhere: characters that render as nothing. Appended to a taken pseudonym, one would make a look-alike of it.
  constraint profiles_display_name_printable check (
    -- Controls, line and paragraph separators.
    display_name !~ '[\u0001-\u001F\u007F-\u009F\u2028\u2029]'
    -- Every default-ignorable code point of Unicode (DerivedCoreProperties.txt), in its order.
    and display_name !~ '[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u206F]'
    and display_name !~ '[\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF0-\uFFF8\U0001BCA0-\U0001BCA3\U0001D173-\U0001D17A]'
    and display_name !~ '[\U000E0000-\U000E0FFF]'
    -- Braille blank, drawn as an empty cell.
    and display_name !~ '\u2800'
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

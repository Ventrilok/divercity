-- One rule for pseudonyms, pin names and site names, so the three cannot drift apart.
create function public.is_clean_name(name text) returns boolean
language sql
immutable
set search_path = ''
as $$
  select
    -- At neither end: space, no-break, Ogham, en quad to hair, narrow no-break, math and ideographic spaces.
    name !~ '^[\u0020\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]'
    and name !~ '[\u0020\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]$'
    -- Nowhere: characters that render as nothing. Appended to a taken name, one would make a look-alike of it.
    -- Controls, line and paragraph separators.
    and name !~ '[\u0001-\u001F\u007F-\u009F\u2028\u2029]'
    -- Every default-ignorable code point of Unicode (DerivedCoreProperties.txt), in its order.
    and name !~ '[\u00AD\u034F\u061C\u115F\u1160\u17B4\u17B5\u180B-\u180F\u200B-\u200F\u202A-\u202E\u2060-\u206F]'
    and name !~ '[\u3164\uFE00-\uFE0F\uFEFF\uFFA0\uFFF0-\uFFF8\U0001BCA0-\U0001BCA3\U0001D173-\U0001D17A]'
    and name !~ '[\U000E0000-\U000E0FFF]'
    -- Braille blank, drawn as an empty cell.
    and name !~ '\u2800';
$$;

-- Constraints run with the rights of the writer: divers need it to rename themselves and write pins and sites.
revoke execute on function public.is_clean_name(text) from public, anon;
grant execute on function public.is_clean_name(text) to authenticated;

-- Same rules as before, now in one place.
alter table public.profiles
  drop constraint profiles_display_name_trimmed,
  drop constraint profiles_display_name_printable,
  add constraint profiles_display_name_clean check (public.is_clean_name(display_name));

alter table public.pins
  drop constraint pins_name_trimmed,
  drop constraint pins_name_printable,
  add constraint pins_name_clean check (public.is_clean_name(name));

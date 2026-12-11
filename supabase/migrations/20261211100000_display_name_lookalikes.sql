-- Two pseudonyms that differ only by look-alike letters are one name: "Ｍarin" (fullwidth M) would otherwise sign
-- pin changes next to "Marin". The NFKC normal form folds fullwidth and mathematical letters, ligatures and
-- superscripts into plain ones, as the reserved-name rule of profiles already does. Letters of other alphabets that
-- merely look alike (a Cyrillic М) stay distinct: refusing them would need a list of look-alikes.
drop index public.profiles_display_name_unique;
create unique index profiles_display_name_unique on public.profiles (lower(normalize(display_name, nfkc)));

-- Same comparison as the index, so the sign-up form says "already taken" before the database refuses the name.
-- Replacing the function keeps its rights: visitors and divers may still call it.
create or replace function public.display_name_taken(candidate text) returns boolean
language sql
stable
security invoker
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where lower(normalize(display_name, nfkc)) = lower(normalize(candidate, nfkc))
  );
$$;

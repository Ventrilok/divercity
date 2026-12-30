-- A water body can carry a German and an English name next to `name`, the French one. No name is filled in here: the
-- owner does it with a script.

alter table public.lakes
  -- Optional: the site shows the French name when one is missing.
  add column name_de text,
  add column name_en text,
  -- Same rules as `name`. A missing name passes them all.
  add constraint lakes_name_de_length check (char_length(name_de) between 1 and 80),
  add constraint lakes_name_en_length check (char_length(name_en) between 1 and 80),
  add constraint lakes_name_de_clean check (public.is_clean_name(name_de)),
  add constraint lakes_name_en_clean check (public.is_clean_name(name_en));

-- One water body per name in each language; any number may have none. Same folding as lakes_name_unique, repeated
-- rather than shared: changing a shared function later would leave the indexes built with it silently wrong.
create unique index lakes_name_de_unique on public.lakes (
  lower(regexp_replace(
    regexp_replace(translate(normalize(name_de, nfkd), '’‘', ''''''), '[\u0300-\u036F]', '', 'g'),
    '\s+', ' ', 'g'
  ))
);
create unique index lakes_name_en_unique on public.lakes (
  lower(regexp_replace(
    regexp_replace(translate(normalize(name_en, nfkd), '’‘', ''''''), '[\u0300-\u036F]', '', 'g'),
    '\s+', ' ', 'g'
  ))
);

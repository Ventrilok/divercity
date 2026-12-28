-- Rivers, ponds and lakes without a depth map join the mapped lakes, so that any site can have a water body. No row is
-- added here: the site still online during a release would ask for the tiles of a water body that has none.

create type public.water_body_kind as enum ('lake', 'river', 'pond');

alter table public.lakes
  -- Every row so far is a lake: the default fills them, whoever inserted them.
  add column kind public.water_body_kind not null default 'lake',
  -- Added empty, its default set below: the lakes already there keep no date, so they never show as new.
  add column created_at timestamptz,
  -- A water body without a depth map has none of the three.
  alter column lake_level_m drop not null,
  alter column bounds drop not null,
  alter column tiles_url drop not null,
  -- All or nothing: a map with a part missing could be neither drawn nor read.
  add constraint lakes_map_complete check (num_nonnulls(lake_level_m, bounds, tiles_url) in (0, 3)),
  -- Same rules as site names.
  add constraint lakes_name_length check (char_length(name) between 1 and 80),
  add constraint lakes_name_clean check (public.is_clean_name(name));

-- Only rows added from now on are dated.
alter table public.lakes alter column created_at set default now();

-- One water body per name. Folds what sites_name_unique folds (capitals, accents, look-alike letters), plus curly
-- apostrophes (U+2019, U+2018) read as straight ones and repeated spaces read as one.
create unique index lakes_name_unique on public.lakes (
  lower(regexp_replace(
    regexp_replace(translate(normalize(name, nfkd), '’‘', ''''''), '[\u0300-\u036F]', '', 'g'),
    '\s+', ' ', 'g'
  ))
);

-- The name dates from when every row was a mapped lake.
comment on table public.lakes is
  'Every water body: lakes, rivers and ponds, with or without a depth map. Only the owner writes to it.';

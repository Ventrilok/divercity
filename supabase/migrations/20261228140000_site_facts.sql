-- A site says how to get there and into the water, how hard the dive is and what is dangerous. Every fact is optional,
-- and existing sites have none until a diver fills them in.

-- How hard the site is in good conditions, not the diver's certification. An enum refuses any other value.
create type public.site_level as enum ('beginner', 'intermediate', 'advanced');

-- The defaults let a page still open on the previous version, which does not send these columns, keep creating sites.
alter table public.sites
  -- Two booleans, as a site can be dived both ways; both false means that nobody said.
  add column from_shore boolean not null default false,
  add column by_boat boolean not null default false,
  -- Null means that nobody knows: a level guessed too low is a safety risk.
  add column level public.site_level,
  -- Empty rather than null when not filled in, as for the description.
  add column access_note text not null default '',
  add column entry_note text not null default '',
  add column dangers text not null default '',
  -- The form stops at 500 characters too, but a request can be sent without it.
  add constraint sites_access_note_length check (char_length(access_note) <= 500),
  add constraint sites_entry_note_length check (char_length(entry_note) <= 500),
  add constraint sites_dangers_length check (char_length(dangers) <= 500);

-- Any signed-in diver may fill them in, as for the name. The rules on live sites and deleted accounts apply unchanged,
-- and visitors already read every column of a live site.
grant
  insert (from_shore, by_boat, level, access_note, entry_note, dangers),
  update (from_shore, by_boat, level, access_note, entry_note, dangers)
  on public.sites to authenticated;

-- The four site triggers now also fire on the six facts. Listed columns are exactly those divers may update: deleting
-- an account only empties the author, which is not an edit and must not be stamped, recorded, limited or wait.

-- A changed fact signs and dates the edit.
drop trigger stamp_site on public.sites;
create trigger stamp_site
  before insert or update of name, entry, description, lake_id, from_shore, by_boat, level, access_note, entry_note,
    dangers, deleted_at on public.sites
  for each row execute function public.stamp_site();

-- It adds a line to the site's history.
drop trigger record_site_revision on public.sites;
create trigger record_site_revision
  after insert or update of name, entry, description, lake_id, from_shore, by_boat, level, access_note, entry_note,
    dangers, deleted_at on public.sites
  for each row execute function public.record_site_revision();

-- It counts in the 60 changes per 10 minutes.
drop trigger limit_site_writes on public.sites;
create trigger limit_site_writes
  after insert or update of name, entry, description, lake_id, from_shore, by_boat, level, access_note, entry_note,
    dangers, deleted_at on public.sites
  for each statement execute function public.limit_site_writes();

-- It waits for the same diver's other changes, so that the limit counts them all.
drop trigger serialize_site_writes on public.sites;
create trigger serialize_site_writes
  before insert or update of name, entry, description, lake_id, from_shore, by_boat, level, access_note, entry_note,
    dangers, deleted_at on public.sites
  for each statement execute function public.serialize_pin_writes();

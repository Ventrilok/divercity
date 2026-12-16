-- Sites get a history and a write limit, as pins have, and divers may move a pin to another site.

-- Site history

create table public.site_revisions (
  id bigint generated always as identity primary key,
  site_id text not null references public.sites (id),
  action public.revision_action not null,
  snapshot jsonb not null,
  changed_by uuid references public.profiles (id) on delete set null,
  changed_at timestamptz not null default now()
);

create index site_revisions_site_idx on public.site_revisions (site_id, changed_at);
-- The write limit counts a diver's recent lines.
create index site_revisions_author_idx on public.site_revisions (changed_by, changed_at);

alter table public.site_revisions enable row level security;

revoke all on public.site_revisions from anon, authenticated;
grant select on public.site_revisions to authenticated;
-- Supabase also grants the id numbering to both roles by default; only the history trigger uses it.
revoke all on sequence public.site_revisions_id_seq from anon, authenticated;

create policy "Divers read site history" on public.site_revisions
  for select to authenticated using (true);

-- Security definer: divers have no write right on the history, only this trigger writes it.
create function public.record_site_revision() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.site_revisions (site_id, action, snapshot, changed_by)
  values (
    new.id,
    case
      when tg_op = 'INSERT' then 'create'
      when old.deleted_at is null and new.deleted_at is not null then 'delete'
      else 'update'
    end::public.revision_action,
    to_jsonb(new),
    new.updated_by
  );
  return null;
end;
$$;

revoke execute on function public.record_site_revision() from public, anon, authenticated;

-- Listed columns are exactly those divers may update: deleting an account only empties the author,
-- which is not an edit and must not add a history line.
create trigger record_site_revision
  after insert or update of name, entry, description, deleted_at on public.sites
  for each row execute function public.record_site_revision();

-- Site write limit

-- A signed-in diver may change sites 60 times per 10 minutes, counted in the site history, as for pins.
-- Security invoker: divers can already read the history, and postgres without session is not limited.
create function public.limit_site_writes() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null
    and (select count(*) from public.site_revisions
         where changed_by = (select auth.uid())
           and changed_at >= now() - interval '10 minutes') > 60 then
    raise exception 'Too many site changes, try again in a few minutes' using errcode = 'PT429';
  end if;
  return null;
end;
$$;

revoke execute on function public.limit_site_writes() from public, anon, authenticated;

-- Listed columns are exactly those divers may update: deleting an account is not an edit and must not be
-- limited. After each statement, so a multi-row request counts every row.
create trigger limit_site_writes
  after insert or update of name, entry, description, deleted_at on public.sites
  for each statement execute function public.limit_site_writes();

-- Same per-diver lock as for pins, so concurrent requests count each other's lines before the limit.
create trigger serialize_site_writes
  before insert or update of name, entry, description, deleted_at on public.sites
  for each statement execute function public.serialize_pin_writes();

-- Site on pins

-- A diver may move a pin to another site.
grant update (site_id) on public.pins to authenticated;

-- The four pin triggers now also fire on site_id, which divers may update. Listed columns are exactly those
-- divers may update: deleting an account is not an edit and must not be stamped, recorded, limited or wait.
drop trigger stamp_pin on public.pins;
create trigger stamp_pin
  before insert or update of site_id, name, type, geom, depth_m, depth_source, note, deleted_at on public.pins
  for each row execute function public.stamp_pin();

drop trigger record_pin_revision on public.pins;
create trigger record_pin_revision
  after insert or update of site_id, name, type, geom, depth_m, depth_source, note, deleted_at on public.pins
  for each row execute function public.record_pin_revision();

drop trigger limit_pin_writes on public.pins;
create trigger limit_pin_writes
  after insert or update of site_id, name, type, geom, depth_m, depth_source, note, deleted_at on public.pins
  for each statement execute function public.limit_pin_writes();

drop trigger serialize_pin_writes on public.pins;
create trigger serialize_pin_writes
  before insert or update of site_id, name, type, geom, depth_m, depth_source, note, deleted_at on public.pins
  for each statement execute function public.serialize_pin_writes();

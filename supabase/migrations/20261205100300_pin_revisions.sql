-- History of every pin change: one line per creation, edit and soft deletion, with a full snapshot.
create type public.revision_action as enum ('create', 'update', 'delete');

create table public.pin_revisions (
  id bigint generated always as identity primary key,
  pin_id uuid not null references public.pins (id),
  action public.revision_action not null,
  snapshot jsonb not null,
  changed_by uuid references public.profiles (id) on delete set null,
  changed_at timestamptz not null default now()
);

create index pin_revisions_pin_idx on public.pin_revisions (pin_id, changed_at);
create index pin_revisions_author_idx on public.pin_revisions (changed_by, changed_at);

alter table public.pin_revisions enable row level security;

revoke all on public.pin_revisions from anon, authenticated;
grant select on public.pin_revisions to authenticated;
-- Supabase also grants the id numbering to both roles by default; only the history trigger uses it.
revoke all on sequence public.pin_revisions_id_seq from anon, authenticated;

create policy "Divers read history" on public.pin_revisions
  for select to authenticated using (true);

-- Security definer: divers have no write right on the history, only this trigger writes it.
create function public.record_pin_revision() returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.pin_revisions (pin_id, action, snapshot, changed_by)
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

revoke execute on function public.record_pin_revision() from public, anon, authenticated;

-- Listed columns are exactly those divers may update: deleting an account only empties the author,
-- which is not an edit and must not add a history line.
create trigger record_pin_revision
  after insert or update of name, type, geom, depth_m, depth_source, note, deleted_at on public.pins
  for each row execute function public.record_pin_revision();

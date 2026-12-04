-- Write limit: a signed-in diver may change pins 60 times per 10 minutes, counted in the history.
-- Security invoker: divers can already read the history, and postgres without session is not limited.
create function public.limit_pin_writes() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null
    and (select count(*) from public.pin_revisions
         where changed_by = (select auth.uid())
           and changed_at >= now() - interval '10 minutes') >= 60 then
    raise exception 'Too many pin changes, try again in a few minutes' using errcode = 'PT429';
  end if;
  return new;
end;
$$;

revoke execute on function public.limit_pin_writes() from public, anon, authenticated;

-- Listed columns are exactly those divers may update: deleting an account only empties the author,
-- which is not an edit and must not be limited. It runs before stamp_pin (name order).
create trigger limit_pin_writes
  before insert or update of name, type, geom, depth_m, depth_source, note, deleted_at on public.pins
  for each row execute function public.limit_pin_writes();

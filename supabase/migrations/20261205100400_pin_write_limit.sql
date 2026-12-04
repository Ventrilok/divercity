-- Write limit: a signed-in diver may change pins 60 times per 10 minutes, counted in the history.
-- It runs after the statement, once the history lines of every row exist, so a bulk request counts fully.
-- Security invoker: divers can already read the history, and postgres without session is not limited.
create function public.limit_pin_writes() returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if (select auth.uid()) is not null
    and (select count(*) from public.pin_revisions
         where changed_by = (select auth.uid())
           and changed_at >= now() - interval '10 minutes') > 60 then
    raise exception 'Too many pin changes, try again in a few minutes' using errcode = 'PT429';
  end if;
  return null;
end;
$$;

revoke execute on function public.limit_pin_writes() from public, anon, authenticated;

-- Listed columns are exactly those divers may update: deleting an account is not an edit and must not be
-- limited. After each statement, so a multi-row request counts every row.
create trigger limit_pin_writes
  after insert or update of name, type, geom, depth_m, depth_source, note, deleted_at on public.pins
  for each statement execute function public.limit_pin_writes();

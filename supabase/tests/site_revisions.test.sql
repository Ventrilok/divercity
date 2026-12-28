begin;
select plan(33);

-- Diver accounts are inserted as postgres: this transaction cannot take the supabase_auth_admin role.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'c@example.test');

select columns_are(
  'public', 'site_revisions',
  array['id', 'site_id', 'action', 'snapshot', 'changed_by', 'changed_at'],
  'site_revisions has the 6 designed columns'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.site_revisions'::regclass),
  'row level security is enabled on site_revisions'
);
select policies_are(
  'public', 'site_revisions', array['Divers read site history'], 'site_revisions has one policy'
);
select table_privs_are(
  'public', 'site_revisions', 'anon', array[]::text[], 'visitors have no right on the site history'
);
select table_privs_are(
  'public', 'site_revisions', 'authenticated', array['SELECT'], 'divers can only read the site history'
);
select ok(
  not has_sequence_privilege('authenticated', 'public.site_revisions_id_seq', 'USAGE, SELECT, UPDATE')
    and not has_sequence_privilege('anon', 'public.site_revisions_id_seq', 'USAGE, SELECT, UPDATE'),
  'nobody has a right on the site history numbering'
);

-- The three triggers fire on exactly the columns a diver may edit
select set_eq(
  format(
    $$select a.attname::text from pg_trigger t
      join pg_attribute a on a.attrelid = t.tgrelid and a.attnum = any(t.tgattr::int2[])
      where t.tgrelid = 'public.sites'::regclass and t.tgname = %L$$,
    trigger_name
  ),
  $$select attname::text from pg_attribute
    where attrelid = 'public.sites'::regclass and attnum > 0 and not attisdropped
      and has_column_privilege('authenticated', attrelid, attnum, 'UPDATE')$$,
  format('%s fires on every column a diver may edit', trigger_name)
)
from unnest(array['record_site_revision', 'limit_site_writes', 'serialize_site_writes']) as trigger_name;

-- A creates, B renames, A deletes
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
insert into public.sites (name, entry) values ('pgtap origin', 'SRID=4326;POINT(6.7573 46.8788)');
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
update public.sites set name = 'pgtap renamed' where name = 'pgtap origin';
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
update public.sites set deleted_at = now() where name = 'pgtap renamed';
select is(
  array(select action::text from public.site_revisions
        where site_id = (select id from public.sites where name = 'pgtap renamed') order by id),
  array['create', 'update', 'delete'], 'creation, rename and deletion each add one line, in order'
);
select is(
  array(select changed_by from public.site_revisions
        where site_id = (select id from public.sites where name = 'pgtap renamed') order by id),
  array['11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222',
        '11111111-1111-1111-1111-111111111111']::uuid[],
  'the authors are A, B, A'
);
select is(
  array(select snapshot ->> 'name' from public.site_revisions
        where site_id = (select id from public.sites where name = 'pgtap renamed') order by id),
  array['pgtap origin', 'pgtap renamed', 'pgtap renamed'], 'each line holds the site as it became'
);
select throws_ok(
  $$insert into public.site_revisions (site_id, action, snapshot) values ('boudry', 'update', '{}')$$,
  '42501', null, 'a diver cannot insert into the site history'
);
select throws_ok(
  $$update public.site_revisions set changed_by = null$$, '42501', null, 'a diver cannot update the site history'
);
select throws_ok(
  $$delete from public.site_revisions$$, '42501', null, 'a diver cannot delete from the site history'
);
reset role;
set local role anon;
select throws_ok(
  $$select * from public.site_revisions$$, '42501', null, 'a visitor cannot read the site history'
);
reset role;

-- Changes one column of the site below; returns the lines added with the new value, the author and the date
create function pg_temp.lines_added(col text, val text) returns integer language plpgsql as $$
declare
  last_id bigint := (select max(id) from public.site_revisions);
begin
  execute format('update public.sites set %I = %L where id = %L', col, val, 'pgtap-filed');
  return (select count(*) from public.site_revisions
          where id > last_id and site_id = 'pgtap-filed' and action = 'update' and snapshot ->> col = val
            and changed_by = (select auth.uid()) and changed_at = now());
end;
$$;

-- B files a site on a water body
insert into public.sites (id, name, entry) values ('pgtap-filed', 'pgtap filed', 'SRID=4326;POINT(6.7573 46.8788)');
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
update public.sites set lake_id = 'neuchatel' where id = 'pgtap-filed';
select results_eq(
  $$select action::text, snapshot ->> 'lake_id', changed_by, changed_at = now() from public.site_revisions
    where site_id = 'pgtap-filed' order by id offset 1$$,
  $$values ('update'::text, 'neuchatel'::text, '22222222-2222-2222-2222-222222222222'::uuid, true)$$,
  'a changed water body alone adds one line, with its author and date'
);

-- B fills in the practical facts, one at a time
create temporary table facts (col text, val text);
insert into facts values
  ('from_shore', 'true'), ('by_boat', 'true'), ('level', 'intermediate'),
  ('access_note', 'pgtap access'), ('entry_note', 'pgtap entry'), ('dangers', 'pgtap dangers');
select is(
  pg_temp.lines_added(col, val), 1, format('a changed %s alone adds one line, with its author and date', col)
)
from facts;
reset role;

-- C makes 60 site writes: one creation then 59 renames
set local role authenticated;
set local request.jwt.claims = '{"sub": "33333333-3333-3333-3333-333333333333", "role": "authenticated"}';
select lives_ok(
  $outer$insert into public.sites (name, entry) values ('pgtap limit 0', 'SRID=4326;POINT(6.7573 46.8788)');
    do $loop$
    begin
      for i in 1..59 loop
        update public.sites set name = 'pgtap limit ' || i where name like 'pgtap limit %';
      end loop;
    end
    $loop$$outer$,
  'a diver makes 60 site writes in a row'
);
select throws_ok(
  $$update public.sites set name = 'pgtap limit over' where name like 'pgtap limit %'$$,
  'PT429', 'Too many site changes, try again in a few minutes', 'the 61st site change in 10 minutes is refused'
);
select throws_ok(
  $$update public.sites set lake_id = 'neuchatel' where name like 'pgtap limit %'$$,
  'PT429', null, 'a change of water body counts in the limit too'
);
select throws_ok(
  format('update public.sites set %I = %L where name like %L', col, val, 'pgtap limit %'),
  'PT429', null, format('a change of %s counts in the limit too', col)
)
from facts;
-- Another diver has their own allowance
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select lives_ok(
  $$update public.sites set name = 'pgtap limit by B' where name like 'pgtap limit %'$$,
  'another diver can still change sites'
);
reset role;

select * from finish();
rollback;

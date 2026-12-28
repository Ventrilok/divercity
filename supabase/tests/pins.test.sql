begin;
select plan(84);

-- The pins' own site, at the migrated Boudry entry: the owner may have moved Boudry plage locally, and every pin
-- must lie within 1 km of its site's entry.
insert into public.sites (id, name, entry)
values ('pgtap-home', 'pgtap home', 'SRID=4326;POINT(6.873768 46.952388)');

-- Diver accounts are inserted as postgres: this transaction cannot take the supabase_auth_admin role.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test');

select columns_are(
  'public', 'pins',
  array['id', 'site_id', 'name', 'type', 'geom', 'depth_m', 'note',
        'created_by', 'updated_by', 'created_at', 'updated_at', 'deleted_at',
        'sightings_reset_at', 'sightings_reset_geom', 'sightings_reset_depth_m', 'depth_typed'],
  'pins has the 16 designed columns'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.pins'::regclass),
  'row level security is enabled on pins'
);
select policies_are(
  'public', 'pins',
  array['Visitors read live pins', 'Divers read all pins', 'Divers create pins', 'Divers edit live pins',
        'Divers restore their own deletions', 'Deleted accounts create no pins', 'Deleted accounts edit no pins'],
  'pins has the seven expected policies'
);
select table_privs_are('public', 'pins', 'anon', array['SELECT'], 'visitors can only select pins');
select table_privs_are(
  'public', 'pins', 'authenticated', array['SELECT'], 'divers can only select pins table-wide'
);

-- Diver A creates a pin
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select lives_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', 'pgtap wreck', 'wreck', 'SRID=4326;POINT(6.873768 46.952388)')$$,
  'a diver creates a pin'
);
select lives_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', 'pgtap statue', 'statue', 'SRID=4326;POINT(6.873768 46.952388)')$$,
  'a diver creates a statue'
);
set local role anon;
select is(
  (select type::text from public.pins where name = 'pgtap statue'), 'statue', 'a visitor reads a statue'
);
set local role authenticated;
select ok(
  (select created_by = '11111111-1111-1111-1111-111111111111'
      and updated_by = '11111111-1111-1111-1111-111111111111'
   from public.pins where name = 'pgtap wreck'),
  'the server records the creator as author'
);
select ok(
  (select created_at = now() and updated_at = now() from public.pins where name = 'pgtap wreck'),
  'the server sets both dates'
);
select ok(
  (select deleted_at is null from public.pins where name = 'pgtap wreck'),
  'a new pin is not deleted'
);
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom, created_by)
    values ('pgtap-home', 'pgtap forged', 'wreck', 'SRID=4326;POINT(6.87 46.95)',
            '22222222-2222-2222-2222-222222222222')$$,
  '42501', null, 'a client cannot choose created_by'
);
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom, created_at)
    values ('pgtap-home', 'pgtap forged', 'wreck', 'SRID=4326;POINT(6.87 46.95)', '2000-01-01')$$,
  '42501', null, 'a client cannot choose created_at'
);
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom, deleted_at)
    values ('pgtap-home', 'pgtap forged', 'wreck', 'SRID=4326;POINT(6.87 46.95)', '2000-01-01')$$,
  '42501', null, 'a client cannot create a pin already deleted'
);
insert into public.pins (site_id, name, type, geom)
values ('pgtap-home', 'pgtap shared', 'wreck', 'SRID=4326;POINT(6.87 46.95)');
reset role;

set local role anon;
select is(
  (select count(*) from public.pins where name = 'pgtap wreck'),
  1::bigint, 'a visitor sees a live pin'
);
reset role;

-- Diver B edits it
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
update public.pins set note = 'edited by B' where name = 'pgtap shared';
select lives_ok(
  $$update public.pins set name = 'pgtap renamed' where name = 'pgtap wreck'$$,
  'another diver renames the pin'
);
select is(
  (select updated_by from public.pins where name = 'pgtap renamed'),
  '22222222-2222-2222-2222-222222222222'::uuid, 'the editor is recorded as last author'
);
select is(
  (select created_by from public.pins where name = 'pgtap renamed'),
  '11111111-1111-1111-1111-111111111111'::uuid, 'the creator stays the original author'
);
-- Near the pin: a pin lies within 1 km of its site's entry.
insert into public.sites (name, entry) values ('pgtap Vaumarcus', 'SRID=4326;POINT(6.8740 46.9520)');
select lives_ok(
  $$update public.pins set site_id = (select id from public.sites where name = 'pgtap Vaumarcus')
    where name = 'pgtap renamed'$$,
  'a diver moves a pin to another live site'
);
select is(
  (select site_id from public.pins where name = 'pgtap renamed'),
  (select id from public.sites where name = 'pgtap Vaumarcus'), 'the pin is now on the other site'
);
reset role;

-- Diver A soft-deletes it
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select lives_ok(
  $$update public.pins set deleted_at = '2000-01-01' where name = 'pgtap renamed'$$,
  'a diver soft-deletes a pin'
);
select ok(
  (select deleted_at = now() from public.pins where name = 'pgtap renamed'),
  'the deletion date is the server time, not the client value'
);
reset role;
set local role anon;
select is(
  (select count(*) from public.pins where name = 'pgtap renamed'),
  0::bigint, 'a visitor no longer sees a deleted pin'
);
reset role;
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select is(
  (select count(*) from public.pins where name = 'pgtap renamed'),
  1::bigint, 'another diver still sees the deleted pin'
);
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select is(
  (select count(*) from public.pins where name = 'pgtap renamed'),
  1::bigint, 'the deleting diver still sees the deleted pin'
);

-- Only the diver who deleted a pin brings it back, and nobody edits it while it stays deleted
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
with u as (update public.pins set name = 'pgtap revived' where name = 'pgtap renamed' returning 1)
select is((select count(*) from u), 0::bigint, 'another diver cannot rename a deleted pin');
with u as (update public.pins set deleted_at = null where name = 'pgtap renamed' returning 1)
select is((select count(*) from u), 0::bigint, 'another diver cannot restore a deleted pin');
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select throws_ok(
  $$update public.pins set name = 'pgtap revived' where name = 'pgtap renamed'$$, '42501', null,
  'the deleting diver cannot rename a pin that stays deleted'
);
select throws_ok(
  $$delete from public.pins where name = 'pgtap renamed'$$, '42501', null,
  'a diver cannot physically delete a pin'
);
with u as (update public.pins set deleted_at = null where name = 'pgtap renamed' returning 1)
select is((select count(*) from u), 1::bigint, 'the deleting diver restores the pin');
reset role;
set local role anon;
select is(
  (select count(*) from public.pins where name = 'pgtap renamed'),
  1::bigint, 'a visitor sees a pin restored by its deleter'
);
reset role;

-- The owner can still edit and restore a deleted pin
set local role authenticated;
update public.pins set deleted_at = now() where name = 'pgtap renamed';
reset role;
set local request.jwt.claims = '';
update public.pins set note = 'fixed by the owner' where name = 'pgtap renamed';
select ok(
  (select note = 'fixed by the owner' and deleted_at is not null from public.pins where name = 'pgtap renamed'),
  'the owner edits a pin that stays deleted'
);
update public.pins set deleted_at = null where name = 'pgtap renamed';
select ok(
  (select deleted_at is null from public.pins where name = 'pgtap renamed'),
  'the owner restores a deleted pin'
);
set local role anon;
select is(
  (select count(*) from public.pins where name = 'pgtap renamed'),
  1::bigint, 'a visitor sees a restored pin again'
);
reset role;

-- No live pin on a deleted site: diver A deletes a pin, then its now empty site
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
insert into public.sites (name, entry) values ('pgtap closing', 'SRID=4326;POINT(6.7600 46.8800)');
insert into public.pins (site_id, name, type, geom)
select id, 'pgtap orphan', 'wreck', 'SRID=4326;POINT(6.76 46.88)' from public.sites where name = 'pgtap closing';
update public.pins set deleted_at = now() where name = 'pgtap orphan';
update public.sites set deleted_at = now() where name = 'pgtap closing';
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom)
    select id, 'pgtap late', 'wreck', 'SRID=4326;POINT(6.76 46.88)' from public.sites where name = 'pgtap closing'$$,
  '23503', null, 'a pin created on a deleted site is refused'
);
select throws_ok(
  $$update public.pins set deleted_at = null where name = 'pgtap orphan'$$,
  '23503', null, 'restoring a pin whose site was deleted is refused'
);
reset role;

-- Visitor
set local role anon;
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', 'pgtap visitor', 'wreck', 'SRID=4326;POINT(6.87 46.95)')$$,
  '42501', null, 'a visitor cannot create a pin'
);
select throws_ok(
  $$update public.pins set name = 'pgtap visitor'$$, '42501', null, 'a visitor cannot update a pin'
);
select throws_ok($$delete from public.pins$$, '42501', null, 'a visitor cannot delete a pin');
reset role;

-- Constraints (as postgres: they hold for every writer)
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', '', 'wreck', 'SRID=4326;POINT(6.87 46.95)')$$,
  '23514', null, 'an empty name is refused'
);
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', repeat('a', 81), 'wreck', 'SRID=4326;POINT(6.87 46.95)')$$,
  '23514', null, 'an 81-character name is refused'
);
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', ' Épave', 'wreck', 'SRID=4326;POINT(6.87 46.95)')$$,
  '23514', null, 'a name with a leading space is refused'
);
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', E'Ép\nave', 'wreck', 'SRID=4326;POINT(6.87 46.95)')$$,
  '23514', null, 'a name with a line break is refused'
);
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', E'Ép\u200Bave', 'wreck', 'SRID=4326;POINT(6.87 46.95)')$$,
  '23514', null, 'a name with a zero-width space is refused'
);
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', E'Épave\u00A0', 'wreck', 'SRID=4326;POINT(6.87 46.95)')$$,
  '23514', null, 'a name ending with a no-break space is refused'
);
-- A character that renders as nothing has no place in a name.
select throws_ok(
  format(
    $$insert into public.pins (site_id, name, type, geom)
      values ('pgtap-home', %L, 'wreck', 'SRID=4326;POINT(6.87 46.95)')$$,
    'Épave' || invisible
  ),
  '23514', null, format('a name ending with U+%s is refused', upper(to_hex(ascii(invisible))))
)
from unnest(array[
  E'͏', E'؜', E'ᅟ', E'឴', E'᠎', E'⠀', E'ㅤ', E'️', E'ﾠ', E'￰',
  E'\U0001BCA0', E'\U0001D173', E'\U000E0001', E'\U000E0041', E'\U000E0100', E'\U000E0FFF'
]) as invisible;
select lives_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', E'Épave \U0001F41F', 'wreck', 'SRID=4326;POINT(6.87 46.95)')$$,
  'a name with an emoji is accepted'
);
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', 'pgtap empty', 'wreck', 'SRID=4326;POINT EMPTY')$$,
  '23514', null, 'an empty point is refused'
);
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom, note)
    values ('pgtap-home', 'pgtap note', 'wreck', 'SRID=4326;POINT(6.87 46.95)', repeat('a', 2001))$$,
  '23514', null, 'a 2001-character note is refused'
);
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom, depth_m)
    values ('pgtap-home', 'pgtap depth', 'wreck', 'SRID=4326;POINT(6.87 46.95)', 0)$$,
  '23514', null, 'a zero depth is refused'
);
select hasnt_type('public', 'depth_source', 'a depth has no source any more');
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('pgtap-home', 'pgtap type', 'unknown', 'SRID=4326;POINT(6.87 46.95)')$$,
  '22P02', null, 'an unknown pin type is refused'
);
select throws_ok(
  $$insert into public.pins (site_id, name, type, geom)
    values ('nowhere', 'pgtap site', 'wreck', 'SRID=4326;POINT(6.87 46.95)')$$,
  '23503', null, 'an unknown site is refused'
);
insert into public.pins (site_id, name, type, geom, depth_m)
values ('pgtap-home', 'pgtap rounding', 'wreck', 'SRID=4326;POINT(6.87 46.95)', 12.34);
select is(
  (select depth_m from public.pins where name = 'pgtap rounding'),
  12.3, 'a depth is stored with one decimal'
);

-- A depth typed by a diver, from 0.1 to 400 m
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select lives_ok(
  format(
    $$insert into public.pins (site_id, name, type, geom, depth_m, depth_typed)
      values ('pgtap-home', 'pgtap typed %1$s', 'wreck', 'SRID=4326;POINT(6.87 46.95)', %1$s, true)$$, depth
  ),
  format('a diver types a depth of %s m', depth)
)
from unnest(array['0.1', '12', '400']) as depth;
select throws_ok(
  format(
    $$insert into public.pins (site_id, name, type, geom, depth_m, depth_typed)
      values ('pgtap-home', 'pgtap refused', 'wreck', 'SRID=4326;POINT(6.87 46.95)', %L, true)$$, depth
  ),
  '23514', null, format('a typed depth of %s is refused', coalesce(depth, 'nothing'))
)
from unnest(array[null, '0', '400.1', 'NaN']) as depth;
select throws_ok(
  $$update public.pins set depth_typed = true where name = 'pgtap shared'$$,
  '23514', null, 'a pin without a depth cannot be marked as typed'
);

-- A page still open on the previous version sends the depth without depth_typed
insert into public.pins (site_id, name, type, geom, depth_m)
values ('pgtap-home', 'pgtap old page', 'wreck', 'SRID=4326;POINT(6.87 46.95)', 500);
select is(
  (select depth_typed from public.pins where name = 'pgtap old page'),
  false, 'its new pin is not marked as typed, and its depth is not limited to 400 m'
);
update public.pins set note = 'old page', depth_m = 12 where name = 'pgtap typed 12';
select ok(
  (select depth_typed and depth_m = 12 from public.pins where name = 'pgtap typed 12'),
  'its edit of a note keeps a typed depth and its mark'
);
select lives_ok(
  $$update public.pins set geom = 'SRID=4326;POINT(6.8701 46.95)', depth_m = null where name = 'pgtap typed 12'$$,
  'its move of a typed pin to a point without a map is saved'
);
select is(
  (select depth_typed from public.pins where name = 'pgtap typed 12'),
  false, 'a pin that loses its depth is no longer marked as typed'
);
reset role;

-- The trigger fires on exactly the columns a diver may edit
select set_eq(
  $$select a.attname::text from pg_trigger t
    join pg_attribute a on a.attrelid = t.tgrelid and a.attnum = any(t.tgattr::int2[])
    where t.tgrelid = 'public.pins'::regclass and t.tgname = 'stamp_pin'$$,
  $$select attname::text from pg_attribute
    where attrelid = 'public.pins'::regclass and attnum > 0 and not attisdropped
      and has_column_privilege('authenticated', attrelid, attnum, 'UPDATE')$$,
  'stamp_pin fires on every column a diver may edit'
);

-- Account deletion keeps the pins and is not stamped as an edit
delete from auth.users where id = '11111111-1111-1111-1111-111111111111';
select ok(
  (select created_by = '11111111-1111-1111-1111-111111111111' from public.pins where name = 'pgtap renamed'),
  'deleting an account keeps its pins and their author'
);
select ok(
  (select created_by = '11111111-1111-1111-1111-111111111111' and updated_by = '22222222-2222-2222-2222-222222222222'
   from public.pins where name = 'pgtap shared'),
  'deleting an account leaves the last editor of a pin untouched'
);

select * from finish();
rollback;

begin;
select plan(65);

-- Diver accounts are inserted as postgres: this transaction cannot take the supabase_auth_admin role.
insert into auth.users (id, email) values
  ('11111111-1111-1111-1111-111111111111', 'a@example.test'),
  ('22222222-2222-2222-2222-222222222222', 'b@example.test'),
  ('33333333-3333-3333-3333-333333333333', 'c@example.test');

select columns_are(
  'public', 'sites',
  array['id', 'name', 'lake_id', 'entry', 'created_by', 'updated_by', 'created_at', 'updated_at', 'deleted_at',
        'description', 'from_shore', 'by_boat', 'level', 'access_note', 'entry_note', 'dangers'],
  'sites has the 16 designed columns'
);
select ok(
  (select relrowsecurity from pg_class where oid = 'public.sites'::regclass),
  'row level security is enabled on sites'
);
select policies_are(
  'public', 'sites',
  array['Visitors read live sites', 'Divers read all sites', 'Divers create sites', 'Divers edit live sites',
        'Deleted accounts create no sites', 'Deleted accounts edit no sites'],
  'sites has the six expected policies'
);
select table_privs_are('public', 'sites', 'anon', array['SELECT'], 'visitors can only select sites');
select table_privs_are(
  'public', 'sites', 'authenticated', array['SELECT'], 'divers can only select sites table-wide'
);
-- The trigger fires on exactly the columns a diver may edit
select set_eq(
  $$select a.attname::text from pg_trigger t
    join pg_attribute a on a.attrelid = t.tgrelid and a.attnum = any(t.tgattr::int2[])
    where t.tgrelid = 'public.sites'::regclass and t.tgname = 'stamp_site'$$,
  $$select attname::text from pg_attribute
    where attrelid = 'public.sites'::regclass and attnum > 0 and not attisdropped
      and has_column_privilege('authenticated', attrelid, attnum, 'UPDATE')$$,
  'stamp_site fires on every column a diver may edit'
);

-- Boudry row. Divers may move its entry, so only the migrated name and lake are checked.
select results_eq(
  $$select name, lake_id from public.sites where id = 'boudry'$$,
  $$values ('Boudry plage'::text, 'neuchatel'::text)$$,
  'Boudry plage is on Lake Neuchâtel'
);

-- Visitor
set local role anon;
select is(
  (select name from public.sites where id = 'boudry'), 'Boudry plage', 'a visitor reads the Boudry site'
);
select throws_ok(
  $$insert into public.sites (name, entry) values ('pgtap visitor', 'SRID=4326;POINT(6.7573 46.8788)')$$,
  '42501', null, 'a visitor cannot create a site'
);
select throws_ok($$update public.sites set name = 'x'$$, '42501', null, 'a visitor cannot update a site');
select throws_ok($$delete from public.sites$$, '42501', null, 'a visitor cannot delete a site');
reset role;
-- By column too: a right on one column would still end in 42501, refused by the write limit.
select ok(
  not has_any_column_privilege('anon', 'public.sites', 'INSERT, UPDATE'),
  'a visitor has no write right on any column of sites'
);

-- Diver A creates a site
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select lives_ok(
  $$insert into public.sites (name, entry, lake_id) values ('pgtap Vaumarcus', 'SRID=4326;POINT(6.7573 46.8788)', 'neuchatel')$$,
  'a diver creates a site and chooses its water body'
);
select results_eq(
  $$select lake_id, created_by, updated_by, created_at = now(), deleted_at is null
    from public.sites where name = 'pgtap Vaumarcus'$$,
  $$values ('neuchatel'::text, '11111111-1111-1111-1111-111111111111'::uuid,
            '11111111-1111-1111-1111-111111111111'::uuid, true, true)$$,
  'the site is on the chosen water body, signed by its creator'
);
select throws_ok(
  $$insert into public.sites (name, entry, lake_id) values ('PGTAP vaumarcus', 'SRID=4326;POINT(6.7573 46.8788)', 'neuchatel')$$,
  '23505', null, 'a name taken on the lake in other capitals is refused'
);
select throws_ok(
  $$insert into public.sites (name, entry, lake_id) values ('pgtap Vaumârcus', 'SRID=4326;POINT(6.7573 46.8788)', 'neuchatel')$$,
  '23505', null, 'a name taken on the lake with other accents is refused'
);
-- As from a page still open on the previous version of the site, which knows no water body.
select lives_ok(
  $$insert into public.sites (name, entry) values ('pgtap unfiled', 'SRID=4326;POINT(6.7573 46.8788)')$$,
  'a site sent without a water body is accepted'
);
select is(
  (select lake_id from public.sites where name = 'pgtap unfiled'), null::text,
  'it has none, even with its entry within a mapped lake'
);
select throws_ok(
  $$insert into public.sites (name, entry) values ('', 'SRID=4326;POINT(6.7573 46.8788)')$$,
  '23514', null, 'an empty site name is refused'
);
select throws_ok(
  $$insert into public.sites (name, entry) values (repeat('a', 81), 'SRID=4326;POINT(6.7573 46.8788)')$$,
  '23514', null, 'an 81-character site name is refused'
);
select throws_ok(
  $$insert into public.sites (name, entry) values (E'Vau\u200Bmarcus', 'SRID=4326;POINT(6.7573 46.8788)')$$,
  '23514', null, 'a site name with a zero-width space is refused'
);
select throws_ok(
  $$insert into public.sites (name, entry) values ('pgtap empty', 'SRID=4326;POINT EMPTY')$$,
  '23514', null, 'an empty entry point is refused'
);
select throws_ok(
  $$insert into public.sites (name, entry, lake_id)
    values ('pgtap forged', 'SRID=4326;POINT(6.7573 46.8788)', 'pgtap-unknown')$$,
  '23503', null, 'a new site on an unknown water body is refused'
);
select throws_ok(
  $$update public.sites set lake_id = 'pgtap-unknown' where name = 'pgtap Vaumarcus'$$,
  '23503', null, 'an unknown water body is refused on an existing site'
);
select throws_ok(
  $$insert into public.sites (name, entry, created_by)
    values ('pgtap forged', 'SRID=4326;POINT(6.7573 46.8788)', '22222222-2222-2222-2222-222222222222')$$,
  '42501', null, 'a client cannot choose created_by'
);
select lives_ok(
  $$update public.sites set description = repeat('a', 2000) where name = 'pgtap Vaumarcus'$$,
  'a 2000-character site description is accepted'
);
select throws_ok(
  $$update public.sites set description = repeat('a', 2001) where name = 'pgtap Vaumarcus'$$,
  '23514', null, 'a 2001-character site description is refused'
);
select is(
  (select count(*) from public.site_revisions s join public.sites on sites.id = s.site_id
   where sites.name = 'pgtap Vaumarcus' and s.snapshot ->> 'description' = repeat('a', 2000)),
  1::bigint,
  'a description alone is recorded in the site history'
);

-- Practical facts. The site above was created and edited without naming them, as from a page still open on the
-- previous version of the site.
select results_eq(
  $$select from_shore, by_boat, level, access_note, entry_note, dangers
    from public.sites where name = 'pgtap Vaumarcus'$$,
  $$values (false, false, null::public.site_level, ''::text, ''::text, ''::text)$$,
  'a site sent without practical facts has none'
);
select lives_ok(
  $$insert into public.sites (name, entry, from_shore, by_boat, level, access_note, entry_note, dangers)
    values ('pgtap facts', 'SRID=4326;POINT(6.7573 46.8788)', true, true, 'advanced',
            repeat('é', 500), repeat('é', 500), repeat('é', 500))$$,
  'a diver creates a site with its practical facts, each text 500 characters long'
);
select throws_ok(
  format($$insert into public.sites (name, entry, %I)
           values ('pgtap long', 'SRID=4326;POINT(6.7573 46.8788)', repeat('a', 501))$$, note),
  '23514', null, format('a new site with a 501-character %s is refused', note)
)
from unnest(array['access_note', 'entry_note', 'dangers']) as note;
select throws_ok(
  format($$update public.sites set %I = repeat('a', 501) where name = 'pgtap facts'$$, note),
  '23514', null, format('a 501-character %s is refused on an existing site', note)
)
from unnest(array['access_note', 'entry_note', 'dangers']) as note;
select throws_ok(
  $$update public.sites set level = 'expert' where name = 'pgtap facts'$$, '22P02', null, 'an unknown level is refused'
);
-- The previous version of the site sends these columns only.
select lives_ok(
  $$update public.sites set name = 'pgtap facts kept', description = 'x', entry = 'SRID=4326;POINT(6.7574 46.8788)'
    where name = 'pgtap facts'$$,
  'an edit that names no practical fact is accepted'
);
select results_eq(
  $$select from_shore, by_boat, level, access_note, entry_note, dangers
    from public.sites where name = 'pgtap facts kept'$$,
  $$values (true, true, 'advanced'::public.site_level, repeat('é', 500), repeat('é', 500), repeat('é', 500))$$,
  'and it keeps them all'
);
set local role anon;
select is(
  (select level from public.sites where name = 'pgtap facts kept'), 'advanced'::public.site_level,
  'a visitor reads the practical facts'
);
set local role authenticated;

-- A site of our own gets a live pin
insert into public.sites (name, entry) values ('pgtap pinned', 'SRID=4326;POINT(6.7700 46.8900)');
insert into public.pins (site_id, name, type, geom)
select id, 'pgtap pinned pin', 'wreck', entry from public.sites where name = 'pgtap pinned';
reset role;

-- Diver B renames and moves it
set local role authenticated;
set local request.jwt.claims = '{"sub": "22222222-2222-2222-2222-222222222222", "role": "authenticated"}';
select lives_ok(
  $$update public.sites set name = 'pgtap Vaumarcus port' where name = 'pgtap Vaumarcus'$$, 'another diver renames a live site'
);
select lives_ok(
  $$update public.sites set entry = 'SRID=4326;POINT(6.7600 46.8800)' where name = 'pgtap Vaumarcus port'$$,
  'another diver moves the entry of a live site'
);
select results_eq(
  $$select created_by, updated_by, extensions.st_astext(entry::extensions.geometry)
    from public.sites where name = 'pgtap Vaumarcus port'$$,
  $$values ('11111111-1111-1111-1111-111111111111'::uuid, '22222222-2222-2222-2222-222222222222'::uuid,
            'POINT(6.76 46.88)'::text)$$,
  'the editor is the last author, the creator stays, the entry moved'
);
reset role;

-- A second lake, smaller, whose rectangle overlaps the east end of Lake Neuchâtel
insert into public.lakes (id, name, lake_level_m, bounds, tiles_url)
values (
  'morat', 'pgtap Lac de Morat', 429.30,
  extensions.st_transform(extensions.st_makeenvelope(2566000, 1190000, 2580000, 1202000, 2056), 4326)::extensions.geography,
  '/tiles/morat'
);
-- A water body without a map
insert into public.lakes (id, name, kind) values ('pgtap-etang', 'pgtap Étang', 'pond');
set local role authenticated;
select lives_ok(
  $$update public.sites
    set entry = extensions.st_transform(extensions.st_setsrid(extensions.st_point(2569000, 1196000), 2056), 4326)
    where name = 'pgtap Vaumarcus port'$$,
  'a diver moves an entry onto another mapped lake'
);
select is(
  (select lake_id from public.sites where name = 'pgtap Vaumarcus port'), 'neuchatel',
  'an entry move keeps the water body'
);
select lives_ok(
  $$update public.sites set lake_id = 'morat' where name = 'pgtap Vaumarcus port'$$,
  'another diver changes the water body of a live site'
);
select results_eq(
  $$select lake_id, created_by, updated_by from public.sites where name = 'pgtap Vaumarcus port'$$,
  $$values ('morat'::text, '11111111-1111-1111-1111-111111111111'::uuid,
            '22222222-2222-2222-2222-222222222222'::uuid)$$,
  'the choice is kept, though the entry lies in two lake rectangles, and signed by the editor'
);
select lives_ok(
  $$insert into public.sites (name, entry)
    values ('pgtap Vaumarcus port', 'SRID=4326;POINT(6.7573 46.8788)')$$,
  'a name taken on a water body is free on a site without one'
);
select throws_ok(
  $$update public.sites set lake_id = 'morat' where name = 'pgtap Vaumarcus port' and lake_id is null$$,
  '23505', null, 'a site cannot join a water body where its name is taken'
);
select lives_ok(
  $$update public.sites set lake_id = 'pgtap-etang' where name = 'pgtap Vaumarcus port' and lake_id is null$$,
  'it can join another one, even without a map'
);
select lives_ok(
  $$update public.sites set name = 'pgtap pond', lake_id = null where lake_id = 'pgtap-etang'$$,
  'a diver takes a site off its water body'
);

-- Deleting
select throws_ok(
  $$update public.sites set deleted_at = now() where name = 'pgtap pinned'$$,
  '23503', null, 'a site with a live pin cannot be deleted'
);
select lives_ok(
  $$update public.sites set deleted_at = '2000-01-01' where name = 'pgtap Vaumarcus port'$$,
  'a diver deletes a site without live pins'
);
select ok(
  (select deleted_at = now() from public.sites where name = 'pgtap Vaumarcus port'),
  'the deletion date is the server time, not the client value'
);
with u as (update public.sites set name = 'pgtap revived' where name = 'pgtap Vaumarcus port' returning 1)
select is((select count(*) from u), 0::bigint, 'a diver cannot rename a deleted site');
with u as (update public.sites set deleted_at = null where name = 'pgtap Vaumarcus port' returning 1)
select is((select count(*) from u), 0::bigint, 'a diver cannot restore a deleted site');
select throws_ok($$delete from public.sites$$, '42501', null, 'a diver cannot physically delete a site');
reset role;
set local role anon;
select is(
  (select count(*) from public.sites where name = 'pgtap Vaumarcus port'), 0::bigint, 'a visitor no longer sees a deleted site'
);
reset role;
-- postgres bypasses the row rules: with a diver's session the trigger still refuses
select throws_ok(
  $$update public.sites set name = 'pgtap revived' where name = 'pgtap Vaumarcus port'$$,
  '42501', null, 'a later rename of a deleted site in a diver''s name is refused'
);
set local role authenticated;
select lives_ok(
  $$insert into public.sites (name, entry, lake_id)
    values ('pgtap Vaumarcus port',
            extensions.st_transform(extensions.st_setsrid(extensions.st_point(2569000, 1196000), 2056), 4326), 'morat')$$,
  'the name of a deleted site is free again'
);
reset role;

-- A deleted account writes no site, even with a token still valid
delete from auth.users where id = '33333333-3333-3333-3333-333333333333';
set local role authenticated;
set local request.jwt.claims = '{"sub": "33333333-3333-3333-3333-333333333333", "role": "authenticated"}';
select throws_ok(
  $$insert into public.sites (name, entry) values ('pgtap late', 'SRID=4326;POINT(6.7573 46.8788)')$$,
  '42501', null, 'a deleted account cannot create a site'
);
select throws_ok(
  $$update public.sites set name = 'pgtap late' where name = 'pgtap pinned'$$,
  '42501', null, 'a deleted account cannot rename a site'
);
select throws_ok(
  $$update public.sites set lake_id = 'neuchatel' where name = 'pgtap pinned'$$,
  '42501', null, 'a deleted account cannot change the water body of a site'
);
reset role;

-- The owner's own SQL, with no session
set local request.jwt.claims = '';
select lives_ok(
  $$update public.sites set lake_id = 'neuchatel' where name = 'pgtap pinned'$$,
  'the owner assigns a water body without a session'
);
update public.sites set entry = 'SRID=4326;POINT(6.7701 46.8900)' where name = 'pgtap pinned';
select results_eq(
  $$select lake_id, updated_by from public.sites where name = 'pgtap pinned'$$,
  $$values ('neuchatel'::text, null::uuid)$$,
  'it stays when the owner moves the entry, and the edit has no author'
);

select * from finish();
rollback;

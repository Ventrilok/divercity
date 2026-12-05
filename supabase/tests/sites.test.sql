begin;
select plan(17);

insert into auth.users (id, email)
values ('11111111-1111-1111-1111-111111111111', 'a@example.test');

select has_table('public', 'sites', 'the sites table exists');
select ok(
  (select relrowsecurity from pg_class where oid = 'public.sites'::regclass),
  'row level security is enabled on sites'
);
select policies_are('public', 'sites', array['Everyone reads sites'], 'sites has only the read policy');
select table_privs_are('public', 'sites', 'anon', array['SELECT'], 'visitors can only select sites');
select table_privs_are(
  'public', 'sites', 'authenticated', array['SELECT'], 'divers can only select sites'
);

-- Visitor
set local role anon;
select results_eq('select id from public.sites', $$values ('boudry')$$, 'a visitor reads the Boudry site');
select throws_ok(
  $$insert into public.sites values ('x', 'X', 'X', 1, null, '/x')$$, '42501', null,
  'a visitor cannot insert a site'
);
select throws_ok(
  $$update public.sites set name = 'x'$$, '42501', null, 'a visitor cannot update a site'
);
select throws_ok($$delete from public.sites$$, '42501', null, 'a visitor cannot delete a site');
reset role;

-- Diver A
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-1111-1111-111111111111", "role": "authenticated"}';
select results_eq(
  $$select id from public.sites where id = 'boudry'$$, $$values ('boudry')$$, 'a diver reads the Boudry site'
);
select throws_ok(
  $$insert into public.sites values ('x', 'X', 'X', 1, null, '/x')$$, '42501', null,
  'a diver cannot insert a site'
);
select throws_ok(
  $$update public.sites set name = 'x'$$, '42501', null, 'a diver cannot update a site'
);
select throws_ok($$delete from public.sites$$, '42501', null, 'a diver cannot delete a site');
reset role;

-- Boudry row
select results_eq(
  $$select name, lake, lake_level_m, tiles_url from public.sites where id = 'boudry'$$,
  $$values ('Boudry plage'::text, 'Lac de Neuchâtel'::text, 429.30::numeric, '/tiles/boudry'::text)$$,
  'the Boudry row holds its reference values'
);
select ok(
  (select extensions.st_covers(bounds, extensions.st_point(6.873768, 46.952388)::extensions.geography)
   from public.sites where id = 'boudry'),
  'the bounds cover the map centre'
);
select ok(
  not (select extensions.st_covers(bounds, extensions.st_point(6.9293, 46.9900)::extensions.geography)
       from public.sites where id = 'boudry'),
  'the bounds do not cover Neuchâtel'
);
select throws_ok(
  $$insert into public.sites
    values ('Boudry Plage', 'X', 'X', 1, extensions.st_geogfromtext('POLYGON((0 0, 0 1, 1 1, 0 0))'), '/x')$$,
  '23514', null, 'an id with capitals or spaces is refused'
);

select * from finish();
rollback;

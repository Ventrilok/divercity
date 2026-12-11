-- One-off import: the 56 pins of Jean Audétat's plan « Plage de Boudry » (8 November 2024). Each arrow of the plan
-- was placed by matching the plan's 5 m contour lines to swissBATHY3D; the plan's depths agree with ours within 3 m.
-- The pins belong to the site owner's account, with their history lines and under the write limit, as if placed
-- from the site. Where that account does not exist (local stack, CI) or the import already ran, nothing happens.
do $$
declare
  owner_id uuid := (select id from auth.users where email = 'pb@querton.com');
  source_note text := 'Source : plan « Plage de Boudry » de Jean Audétat (www.audetat.net), 8 novembre 2024. '
    || 'Position reportée depuis ce plan, à quelques mètres près.';
begin
  if owner_id is null then
    raise notice 'Boudry pins import skipped: owner account not found';
    return;
  end if;
  if exists (select 1 from public.pins where site_id = 'boudry' and note like 'Source : plan « Plage de Boudry »%') then
    raise notice 'Boudry pins import skipped: already imported';
    return;
  end if;

  -- auth.uid() reads these claims: stamp_pin and the history trigger record the owner as author.
  perform set_config('request.jwt.claims', json_build_object('sub', owner_id, 'role', 'authenticated')::text, true);

  insert into public.pins (site_id, name, type, geom, depth_m, depth_source, note)
  select 'boudry', name, type::public.pin_type,
         extensions.st_setsrid(extensions.st_makepoint(lon, lat), 4326)::extensions.geography,
         depth_m, 'measured', source_note || coalesce(' ' || extra, '')
  from (values
      ('Tas de cailloux', 'landmark', 6.8716227, 46.9487573, 4, null),
      ('Chaîne', 'landmark', 6.8718507, 46.9487114, 11, 'Chaîne posée sur le fond depuis le tas de cailloux (4 m) jusqu''ici (11 m).'),
      ('Blanche-Neige et ses nains', 'structure', 6.8718489, 46.9460703, 6, null),
      ('Plateforme', 'structure', 6.8720286, 46.9490074, 8, null),
      ('Plante en fer', 'structure', 6.8722072, 46.9490797, 14, null),
      ('Corps-mort', 'structure', 6.8716993, 46.9464582, 12, null),
      ('Barque', 'wreck', 6.8718011, 46.9458916, 13, null),
      ('Arbre', 'landmark', 6.8716414, 46.9474172, 15, null),
      ('Poteau', 'structure', 6.8721635, 46.9458506, 16, null),
      ('Statue', 'structure', 6.8719769, 46.9486878, 17, null),
      ('Barque', 'wreck', 6.8717641, 46.9472436, 18, null),
      ('Barque', 'wreck', 6.8718697, 46.9464511, 18, null),
      ('Épave', 'wreck', 6.8728613, 46.9503440, 18, null),
      ('Cage', 'structure', 6.8722371, 46.9489378, 20, null),
      ('Corps-mort', 'structure', 6.8724152, 46.9492314, 20, null),
      ('Le Moaï', 'structure', 6.8723257, 46.9462874, 21, null),
      ('Houston', 'structure', 6.8718767, 46.9473544, 23, null),
      ('Bruce, le requin', 'structure', 6.8717251, 46.9479073, 24, null),
      ('Main', 'structure', 6.8719052, 46.9470094, 25, null),
      ('Nain Père-Noël', 'structure', 6.8718842, 46.9469819, 25, null),
      ('Épave Niktatik', 'wreck', 6.8734502, 46.9510458, 27, null),
      ('Tronc + Père Noël', 'structure', 6.8722640, 46.9467272, 29, 'Entre 28 et 30 m.'),
      ('Barque', 'wreck', 6.8722956, 46.9467609, 30, null),
      ('Nain Père-Noël', 'structure', 6.8722457, 46.9484417, 30, null),
      ('Petit bonhomme', 'structure', 6.8732802, 46.9506748, 30, null),
      ('Banc avec parachute', 'structure', 6.8733278, 46.9508752, 31, null),
      ('Excalibur', 'structure', 6.8721596, 46.9478424, 34, null),
      ('Paulette', 'structure', 6.8725226, 46.9464603, 35, null),
      ('Dauphins jaunes', 'structure', 6.8733148, 46.9500907, 35, '36 m sur le plan, 35 m dans sa liste.'),
      ('Nasse à Palou', 'structure', 6.8726705, 46.9452260, 37, null),
      ('WC', 'structure', 6.8732820, 46.9498343, 38, null),
      ('Dauphins', 'structure', 6.8725596, 46.9483450, 39, null),
      ('Birdy', 'structure', 6.8722583, 46.9479185, 40, null),
      ('Panneau', 'structure', 6.8735879, 46.9507721, 40, null),
      ('Requin', 'structure', 6.8724714, 46.9482756, 41, null),
      ('Bouddha', 'structure', 6.8731244, 46.9491835, 42, null),
      ('Deux sous-marins', 'structure', 6.8730328, 46.9458674, 46, null),
      ('WC', 'structure', 6.8734818, 46.9494819, 47, null),
      ('Dragon', 'structure', 6.8728697, 46.9482699, 48, '47 m sur le plan, 48 m dans sa liste.'),
      ('Éléphant', 'structure', 6.8733482, 46.9490125, 50, null),
      ('Phare et racine', 'structure', 6.8732144, 46.9458103, 52, null),
      ('Tracteur', 'structure', 6.8735548, 46.9491299, 54, null),
      ('Zodiac', 'wreck', 6.8730346, 46.9474690, 55, null),
      ('Petits cailloux', 'landmark', 6.8734101, 46.9482799, 58, null),
      ('Junior', 'structure', 6.8731461, 46.9480265, 58, null),
      ('Bidons blancs', 'structure', 6.8737481, 46.9485983, 62, null),
      ('Deux dragons', 'structure', 6.8737662, 46.9485588, 63, null),
      ('Statue', 'structure', 6.8740474, 46.9485377, 70, null),
      ('Reste du module lunaire', 'structure', 6.8737221, 46.9480254, 71, 'Départ du cap 125° vers CéDaTif.'),
      ('Corps-mort', 'structure', 6.8743130, 46.9486394, 72, null),
      ('Baignoire', 'structure', 6.8739517, 46.9478352, 76, null),
      ('Bouée', 'structure', 6.8750011, 46.9478446, 93, null),
      ('CéDaTif', 'structure', 6.8751602, 46.9478672, 95, 'Depuis le module lunaire, cap 125° jusqu''ici ; de là, cap 70° vers la Déesse, le Tonneau JJC et Magna Narcosis 101.'),
      ('Déesse', 'structure', 6.8756536, 46.9479488, 100, null),
      ('Tonneau JJC', 'structure', 6.8757138, 46.9479729, 100, '« Tonneau JJP » sur le plan, « JJC » dans sa liste.'),
      ('Magna Narcosis 101', 'structure', 6.8758311, 46.9479714, 101, null)
  ) as v(name, type, lon, lat, depth_m, extra);

  perform set_config('request.jwt.claims', '', true);
end $$;

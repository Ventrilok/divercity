-- A pin has one depth, the map's at its point: no more choice between a depth read on the map and one measured diving.

-- The four pin triggers name depth_source, so it cannot be dropped while they exist. They also stay away during the
-- recomputation below: it is not an edit, and leaves each pin's last author, date and history as they are.
drop trigger stamp_pin on public.pins;
drop trigger record_pin_revision on public.pins;
drop trigger limit_pin_writes on public.pins;
drop trigger serialize_pin_writes on public.pins;

-- The database cannot read the map's depth tiles: these depths were read with the site's own reader, at every pin of
-- an export of 26 December 2026, deleted ones included. Only the 58 pins whose depth changes are listed. A pin moved
-- since the export is no longer at the point read, and keeps the depth it has. On a database without these pins,
-- nothing changes.
update public.pins
set depth_m = read.depth_m
from (
  values
    ('0285654e-18d8-4e3a-a76e-00974fe75c08', 6.8750011, 46.9478446, 93.2),
    ('044a12ca-a181-4852-9f09-ae0be9739849', 6.8718489, 46.9460703, 9.1),
    ('0a624799-d5b9-4714-bc80-e0308ed60249', 6.8717251, 46.9479073, 24.3),
    ('0dcb92f8-01e2-454f-8ee2-d8e2f3b7ce6b', 6.8728613, 46.950344, 19),
    ('0f253474-2ff6-44e4-963e-0f544f37db08', 6.8718011, 46.9458916, 14.5),
    ('15f52518-d079-4136-96aa-8291d6f0dd17', 6.8726705, 46.945226, 37.8),
    ('1ec90004-5f06-4e64-b1e5-cf0397f17479', 6.8732802, 46.9506748, 30.1),
    ('2e047087-e1d0-4c13-b9ea-b618a116e09b', 6.8733482, 46.9490125, 50.1),
    ('35672148-812b-4609-a236-5dd85d055a26', 6.8722072, 46.9490797, 14.6),
    ('36470b76-93e9-4349-af1b-4b7e3158df95', 6.8740474, 46.9485377, 69.5),
    ('39d179e2-7205-499a-b89d-f738873eee02', 6.462356999999997, 46.480534000000006, 16.7),
    ('3a73c4b2-6991-4e7a-9c2d-944e91d32c5b', 6.46228300000007, 46.4803, 16.8),
    ('3f0103c0-a54c-43dc-9241-3e863ce0a487', 6.8721635, 46.9458506, 17.3),
    ('3fec3b78-ac77-4590-b7e3-310552021ed5', 6.8737221, 46.9480254, 72.3),
    ('41d8fd8b-b2d4-4720-8c1d-3516437f1d24', 6.8719052, 46.9470094, 24.8),
    ('428652ef-d6d8-4b9e-8213-41f976d24863', 6.8734101, 46.9482799, 59.1),
    ('5044bb3c-c4aa-4185-b1c8-a1149ef9d42b', 6.8723257, 46.9462874, 23.6),
    ('5461631a-bc9d-4a51-9476-4f8dc5fd07ff', 6.8732144, 46.9458103, 52.4),
    ('560e3b48-8f7e-4ba2-8f8e-c53109d182c2', 6.8722457, 46.9484417, 29.7),
    ('618b7e36-8ea3-40be-a805-115ed12bd646', 6.8725596, 46.948345, 39.3),
    ('62536b5f-3dea-4c01-80ce-dd5a9fa646eb', 6.8728697, 46.9482699, 48.2),
    ('6c5f6654-3c2c-4b4f-a377-6a960b1c4f85', 6.8734502, 46.9510458, 28.7),
    ('78d732ea-69a6-4baa-9f54-e409dff950e5', 6.8734818, 46.9494819, 47.1),
    ('7951569f-7b5e-4cc4-b220-dbe3d179182e', 6.8758311, 46.9479714, 102.5),
    ('7a237346-7866-4160-b246-74a76eb8f4f6', 6.8716993, 46.9464582, 11.8),
    ('7f5ed871-21d1-4750-91f5-602e63262723', 6.872264, 46.9467272, 31.8),
    ('81c20bfd-16af-4949-8535-eee94e383c9a', 6.8718767, 46.9473544, 23.2),
    ('89154df6-6574-40e0-8eed-dc7ae6a067c2', 6.8722956, 46.9467609, 32.7),
    ('93576562-8b02-49e3-9d8c-d1f9a9819ced', 6.462095308621201, 46.48049600000047, 11.8),
    ('a4db6039-ec2b-47b8-b110-84e2983ffcfe', 6.8722583, 46.9479185, 39.4),
    ('b39c3e94-784a-4027-8d10-daac9b9a4a62', 6.8730346, 46.947469, 57.8),
    ('b62c2789-1bb1-4ec6-9c4d-3b8fa6f5632e', 6.8731244, 46.9491835, 42.4),
    ('b721393b-f918-4d48-b656-bf10681ee78c', 6.8720286, 46.9490074, 9.5),
    ('b89b2d8e-a3b2-4491-89e0-8f73b7dda060', 6.8757138, 46.9479729, 100.8),
    ('bb792568-a00d-4e8a-9331-d711a4bdaf1f', 6.8730328, 46.9458674, 46.2),
    ('be707924-9fa1-40d6-a58e-4e678a048f65', 6.8735548, 46.9491299, 53.9),
    ('c0118a0d-f8a0-432a-85c5-74e0072001fc', 6.8739517, 46.9478352, 77.2),
    ('c03761a4-c7fd-443a-b63a-477c476040ba', 6.8716414, 46.9474172, 16.4),
    ('c87e2719-09bd-42a8-8fbd-57d4d7030339', 6.8717641, 46.9472436, 18.6),
    ('c9d54a5b-3cc7-4d98-97b5-9191d7f1dd37', 6.8733278, 46.9508752, 32.4),
    ('cb6d5e8b-04d9-451c-8af1-ef5acb2261b6', 6.873282, 46.9498343, 37.8),
    ('cc032a0b-46f9-4ab9-a015-72247ac9285d', 6.8737662, 46.9485588, 63.9),
    ('cd5540a7-caad-487c-99ef-9054218e47f1', 6.8722371, 46.9489378, 20.1),
    ('d09f5440-661f-4c3e-a628-8e9cae1e5e24', 6.8718842, 46.9469819, 24.8),
    ('d5f49b9c-b38d-4580-9f0e-e3c1b3b4167c', 6.8737481, 46.9485983, 62.8),
    ('d864ac9d-9450-4ee4-b5e8-8510f9aeff12', 6.8724714, 46.9482756, 38.8),
    ('dc2dae21-be2f-43a5-b4d6-e9f95d036198', 6.8735879, 46.9507721, 39.9),
    ('dca89dba-8f52-4601-b76e-3c5761e67b11', 6.8718697, 46.9464511, 18.4),
    ('e4bc3314-edf6-4cf3-bc7c-c3b332ccfbc7', 6.8718507, 46.9487114, 12.3),
    ('e74fd633-ce0d-41dc-9539-ae8cfb103ca9', 6.8733148, 46.9500907, 36.4),
    ('e84b717b-ce10-4ff6-b405-904393a130e0', 6.8721596, 46.9478424, 34.4),
    ('ea2e40f0-3990-4bd4-811a-b10a76490899', 6.8751602, 46.9478672, 95.1),
    ('eb104d09-2288-4b02-9165-7b23bdb81513', 6.8724152, 46.9492314, 20.3),
    ('f3e48fc2-9f39-4b20-9391-a4341528db4f', 6.8719769, 46.9486878, 17.3),
    ('f8f163f7-c837-4a31-a988-c611880dc886', 6.8756536, 46.9479488, 100.2),
    ('f973fd23-be90-48b1-9075-da52edfc5f84', 6.8731461, 46.9480265, 58.4),
    ('fd49ce85-d902-4157-87bf-7f326f6dff55', 6.874313, 46.9486394, 73.3),
    ('fe5691f2-794a-4e27-81d2-7421a93a7519', 6.8725226, 46.9464603, 36.1)
) as read (id, lon, lat, depth_m)
where pins.id = read.id::uuid
  and extensions.st_dwithin(
    pins.geom, extensions.st_setsrid(extensions.st_makepoint(read.lon, read.lat), 4326)::extensions.geography, 0.1
  );

-- The check that tied a source to a depth and the divers' right to write the column go with it. The history keeps the
-- old sources in its snapshots.
alter table public.pins drop column depth_source;
drop type public.depth_source;

-- The same four triggers, without depth_source. Listed columns are exactly those divers may update: deleting an
-- account is not an edit and must not be stamped, recorded, limited or wait.
create trigger stamp_pin
  before insert or update of site_id, name, type, geom, depth_m, note, deleted_at on public.pins
  for each row execute function public.stamp_pin();

create trigger record_pin_revision
  after insert or update of site_id, name, type, geom, depth_m, note, deleted_at on public.pins
  for each row execute function public.record_pin_revision();

create trigger limit_pin_writes
  after insert or update of site_id, name, type, geom, depth_m, note, deleted_at on public.pins
  for each statement execute function public.limit_pin_writes();

create trigger serialize_pin_writes
  before insert or update of site_id, name, type, geom, depth_m, note, deleted_at on public.pins
  for each statement execute function public.serialize_pin_writes();

-- « Je l'ai vue »: a diver confirms a pin found underwater. Everyone sees how many divers and when last, never who.

-- One row per diver and pin: seeing a pin again moves the date and never counts the diver twice.
-- The diver is a profile, not an account: a sighting stays when the account is deleted, under "divers-N".
create table public.pin_sightings (
  pin_id uuid not null references public.pins (id),
  diver_id uuid not null references public.profiles (id),
  seen_at timestamptz not null default now(),
  primary key (pin_id, diver_id)
);

-- The daily limit counts a diver's recent rows, and a diver reads their own. The primary key serves the counts per pin.
create index pin_sightings_diver_idx on public.pin_sightings (diver_id, seen_at);

alter table public.pin_sightings enable row level security;

-- No insert or update right for anyone: confirm_sighting is the only way in, so a diver cannot choose the date, sign
-- for somebody else or go round the limit. Visitors have no right at all.
revoke all on public.pin_sightings from anon, authenticated;
grant select, delete on public.pin_sightings to authenticated;

-- Who saw which pin is private: a diver reads only their own rows, for « Vue par vous le … ».
create policy "Divers read their own sightings" on public.pin_sightings
  for select to authenticated using (diver_id = (select auth.uid()));
-- Withdrawing erases the row for real, unlike a pin: a wrong tap has no history worth keeping.
create policy "Divers withdraw their own sightings" on public.pin_sightings
  for delete to authenticated using (diver_id = (select auth.uid()));
-- Restrictive, as for pins: a token outlives its account by up to an hour and must not act as "divers-N".
-- A delete has no new row to check, so it finds nothing to erase instead of failing.
create policy "Deleted accounts withdraw no sightings" on public.pin_sightings
  as restrictive for delete to authenticated
  using (exists (
    select 1 from public.profiles where id = (select auth.uid()) and not account_deleted
  ));

-- Records that the diver of the session saw this pin now, and gives back the date saved.
-- Security definer: divers have no write right on the table. Row level security does not apply inside, so the
-- function checks everything itself, and the diver comes from the session, never from a parameter.
create function public.confirm_sighting(pin uuid) returns timestamptz
language plpgsql
security definer
set search_path = ''
as $$
declare
  diver uuid := (select auth.uid());
  pin_author uuid;
  saved_at timestamptz;
begin
  -- Refuses a session without a diver, and the token of a deleted account, which outlives it by up to an hour.
  if not exists (select 1 from public.profiles where id = diver and not account_deleted) then
    raise exception 'only a diver with an account can confirm a pin' using errcode = '42501';
  end if;

  -- Same per-diver lock as serialize_pin_writes, held until the end of the transaction: two confirmations at once
  -- run one after the other, and the second counts the first. Taken before the pin's lock, in the same order as a pin
  -- edit, so that the two cannot block each other.
  perform pg_advisory_xact_lock(hashtextextended(diver::text, 0));

  -- The share lock makes a deletion of the pin running at the same time wait for this sighting, or this sighting
  -- wait for the deletion and then find no live pin. The foreign key's own lock does not conflict with that update.
  select created_by into pin_author from public.pins where id = pin and deleted_at is null for share;
  if not found then
    raise exception 'only a live pin can be confirmed' using errcode = '23503';
  end if;
  -- A confirmation is worth something only from somebody else. A pin without author can be confirmed by anyone.
  if pin_author = diver then
    raise exception 'a diver cannot confirm their own pin' using errcode = '42501';
  end if;

  insert into public.pin_sightings (pin_id, diver_id) values (pin, diver)
  on conflict (pin_id, diver_id) do update set seen_at = excluded.seen_at
  returning seen_at into saved_at;

  -- At most 30 pins per 24 hours, apart from the pin edit limit. Counted after the write, this pin included: the 31st
  -- is refused and the error undoes it, while seeing again a pin already among the 30 stays possible.
  if (select count(*) from public.pin_sightings
      where diver_id = diver and seen_at > now() - interval '24 hours') > 30 then
    raise exception 'Too many sightings, try again tomorrow' using errcode = 'PT429';
  end if;
  return saved_at;
end;
$$;

-- Postgres lets everyone run a new function: only signed-in divers may confirm.
revoke execute on function public.confirm_sighting(uuid) from public, anon;
grant execute on function public.confirm_sighting(uuid) to authenticated;

-- What everyone may know of the sightings: for each live pin, how many divers saw it, when last, and since when the
-- count runs (« Jamais revue depuis le … »). Pins without sighting are listed too, with 0 and no date.
-- Security definer: it reads rows its caller may not see, and gives back nothing that names a diver.
create function public.pin_sighting_counts()
returns table (pin_id uuid, divers bigint, last_seen_at timestamptz, since timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  select pins.id, count(sightings.diver_id), max(sightings.seen_at), pins.created_at
  from public.pins
  left join public.pin_sightings as sightings on sightings.pin_id = pins.id
  where pins.deleted_at is null
  group by pins.id;
$$;

-- Visitors see the badge too.
revoke execute on function public.pin_sighting_counts() from public;
grant execute on function public.pin_sighting_counts() to anon, authenticated;

# Pin administration

The administrator is the owner of the Supabase project, in the online dashboard. The SQL editor
acts there as `postgres`: no access rule (RLS) applies, and the write limit does not
apply to it. Its changes still enter the history, with an empty author, since no
diver is signed in. The one exception: a change that only touches columns closed to
divers (the site, the authors, the creation and modification dates) adds no row to
the history.

## Reading a pin's history

Every creation, edit and deletion of a pin adds a row to the history, with a full copy
of the pin at that moment (the `snapshot` column). Replace the identifier with the pin's:

```sql
select id, action, changed_by, changed_at, snapshot
from public.pin_revisions
where pin_id = '00000000-0000-0000-0000-000000000000'
order by changed_at, id;
```

`action` is `create`, `update` or `delete`. `changed_by` is the diver's identifier, empty only if the
change comes from the SQL editor. A deleted account keeps its rows, under the name « divers-N ». Rows written in the same
transaction have the same time: sorting by `id` keeps them in order.

## Restoring a version

A diver puts back online a pin they deleted themselves, from « Mes suppressions » at the bottom of the
pin list: the history then shows an `update` row in their name. The query below is for
everything else: a pin deleted by another diver or by an account deleted since, or a return to an
older version. A version saved before every depth came from the map (26 December 2026) brings back the depth it had
then: moving the pin on the site reads the map's depth again. A version saved before divers could type a depth comes
back as not typed.

Find in the history the row whose copy is the one to bring back, then replace `123` with its
`id`. The pin then takes the content of that version, including its deletion if any:

```sql
update public.pins as pin
set name = old.name, type = old.type, geom = old.geom, depth_m = old.depth_m,
    depth_typed = coalesce(old.depth_typed, false), note = old.note, deleted_at = old.deleted_at
from public.pin_revisions as revision,
     jsonb_populate_record(null::public.pins, revision.snapshot) as old
where revision.id = 123 and pin.id = revision.pin_id
returning pin.id, pin.name, pin.deleted_at;
```

The query returns the restored pin (identifier, name, deletion date empty if it is visible):
check that it is the right one. If it returns no row, the version `id` was wrong and nothing
changed.

The restoration is itself a change, recorded in the history without an author: an `update` row
in general. But restoring, on a visible pin, a version where it was deleted deletes it
again and adds a `delete` row. This query is tested word for word by
`supabase/tests/administration.test.sql`.

## Undoing a reset of the sightings

A pin moved more than 3 m, or whose depth on the map changes by more than 1 m, starts its sightings again from zero. The
earlier ones are kept. To make them count again, first put the pin back as it was, then find in the history the last row
before the mistaken change and replace `123` with its `id`:

```sql
update public.pins as pin
set sightings_reset_at = (revision.snapshot ->> 'sightings_reset_at')::timestamptz
from public.pin_revisions as revision
where revision.id = 123 and pin.id = revision.pin_id
returning pin.id, pin.name, pin.sightings_reset_at;
```

The count then runs from the reset before that one, or from the pin's creation if the date is empty. It is not an edit:
the pin keeps its last author and its history.

## Assigning sites to water bodies

The database never requires a water body, and a diver can file a site under the wrong one. This query changes nothing:
it lists the live sites without a water body, and those whose entry point is outside the rectangle of the mapped lake
they are filed under.

```sql
select s.id, s.name, s.lake_id,
       extensions.st_y(s.entry::extensions.geometry) as latitude,
       extensions.st_x(s.entry::extensions.geometry) as longitude
from public.sites s
left join public.lakes l on l.id = s.lake_id
where s.deleted_at is null
  and (s.lake_id is null or not extensions.st_covers(l.bounds, s.entry))
order by s.lake_id nulls first, s.name;
```

A listed site is not necessarily wrong: it may have no obvious water body. The reverse also holds: a mistake is not
listed when the point is inside the rectangle too, or when the water body has no depth map, hence no rectangle.

To assign sites, find the identifier of the water body (`select id, kind, name from public.lakes order by name;`), then
replace `zug` and each `<id>`, one `update` per water body:

```sql
update public.sites set lake_id = 'zug' where id in ('<id>', '<id>');
```

Each site gets one history line, and its last change is then signed by nobody. If a name is already taken on the water
body, the database refuses the whole update: rename that site first. An unknown water body is refused too.

## Loading or refreshing the useful places

Defibrillators, parking, toilets and stops come from OpenStreetMap, as a `places.csv` file with the columns of the
`places` table. Prepare it as described in `pipeline/README.md`, « Useful places ». The position is written
`SRID=4326;POINT(6.8738 46.9524)`: longitude first, then latitude. The file replaces the whole table, so empty it first
in the SQL editor:

```sql
truncate public.places;
```

Then, in the Table Editor, open `places` and choose « Insert », « Import data from CSV ». Until the import ends, the sites
show no place or only some. If it stops on an error, part of the file may already be in the table: empty it again before
the next try. Then check the number of rows against the file, and the date:

```sql
select kind, count(*), min(collected_on), max(collected_on) from public.places group by kind;
```

## Blocking an account

In the dashboard: Authentication, Users, then « Ban user » on the account. A session that is already
open stays valid for up to an hour; the block takes full effect after that.

## Deleting an account at the diver's request

The diver does it themselves in « Mon compte ». From the dashboard (Authentication, Users,
« Delete user »), the result is the same: this is not a soft deletion. What happens:

- Their pins stay on the map, and keep their identifier as author.
- Their profile stays, renamed « divers-N » and marked as a deleted account; N is unique.
- Their history rows stay, under that name.
- No row is added to the history.
- Their sessions are deleted. Their access token, valid for up to an hour, can no longer write anything.
- The copies of versions (the `snapshot` column) still contain the account's internal identifier. It leads
  only to « divers-N »: it is neither a name nor an email address.

## Before going live: accounts

Checks to run on the hosted Supabase project before opening sign-ups (stage 7).

**Database**

- `supabase db push` accepts the triggers on `auth.users` and the `delete_my_account` function.
- Online test: sign up a test diver, then delete them from the site. The expected result is a « divers-N »
  profile, no session left, an old token refused (403) on the pins, and no more rows in the
  account's audit log. The RLS rules on `auth.audit_log_entries` can make this purge a no-op,
  without an error: check it.
- `lower('ÉLODIE')` gives `élodie` online as locally (case-insensitive uniqueness).
- `normalize('Ｍarin', nfkc)` gives `Marin` online as locally (uniqueness regardless of letter
  variants).
- A profile refused by the database at sign-up always reads « Ce pseudonyme n'a pas pu être enregistré ».

**Authentication settings**

- Address confirmation enabled.
- Password: at least 8 characters, no composition rule.
- « Secure password change » disabled, or check that the reset link does save the password.
- Validity of email links: 3600 s. Access token (JWT) lifetime: 3600 s.
- Anonymous sign-ins disabled. Leaked-password check disabled.
- Delay between two emails to the same address: 60 s.
- Site URL and list of allowed redirects: `https://divercity.me/`, with the return by fragment
  (`#access_token=…`).
- CAPTCHA required on `/resend` too.
- The magic-link email stays Supabase's default English template: nobody receives it any more.
- Confirmation email (« Confirm signup »): it contains a code, no longer a link. Paste
  `supabase/templates/confirmation.html` and the subject « Votre code pour DiverCity » into the dashboard when
  publishing the release that introduces it (not before: the old site expects a link; not after: the new one expects a
  code). Code length (« Email OTP length »): 6 digits expected, the site accepts 6 to 10.

**Sending emails**

- Connect an SMTP before opening sign-ups: without it, an unknown address gets an error and a known
  address gets « envoyé », which reveals which addresses have an account.
- The hourly email cap: once reached, « Mot de passe oublié » answers « envoyé ».
- Online response to a sign-up on an already confirmed address (200 with no identity, or 422): the site answers
  « Cette adresse a déjà un compte » in both cases. Owner's choice (13 December 2026): anyone can
  thus find out whether an address has an account.
- Antivirus software and mail filters (Outlook) can open a single-use link before the diver does: if
  divers report expired links, this is the first lead.

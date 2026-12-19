# Photos on pins and sites: design

Status: waiting for the owner's approval. Date: 19 December 2026.

## Intent

A diver opens the sheet of a pin or a site and sees what it looks like, so they can recognise it. The text and the
position say where it is; nothing shows it today.

## Goals

1. A pin or a site carries up to 3 photos.
2. Everyone sees them on the sheet, without an account. A photo opens full screen.
3. Only signed-in divers add or delete photos, on any pin or site, whoever created it (wiki, like the rest).
4. A photo passes an automatic filter (pornography, violence) before anyone else can see it.
5. Anyone, even without an account, can report a photo to the owner.

## Non-goals

- Captions, choice of a cover photo, reordering, cropping, albums, videos, comments.
- Adding a photo while creating a pin or a site: it is added from the sheet, once the pin or site exists.
- Photos in the pin list, the hover preview, the phone's short card, the map or the CSV/GeoJSON export.
- A moderation screen or an administrator role in the site.
- Undoing a photo's deletion.

## Anti-goals

- A refused image, or a photo whose filter could not run, must never be online, not even for a moment.
- The filter must never be silently off in production.
- A photo's hidden data (GPS position, date, device) must never be published.

## Approaches considered

| Approach | Trade-off | Outcome |
| --- | --- | --- |
| A. Immediate publication, reports only | Simplest; a shocking image is visible until someone reports it | Not chosen |
| B. Automatic filter before publication, plus reports | Needs a server function and an external service | **Chosen by the owner, 19 December** |
| C. The owner approves each photo | Nothing unseen goes online, but everything waits for one person | Not chosen |

The work reaches `main` step by step, and an ordinary release may happen in between. Two guards keep photos offline until
everything is in: from the first story the function refuses every photo when no filter is configured, and the photo row
is built only when a build setting is on, left off in the release workflow until the last story removes the setting.

Filter service: Azure AI Content Safety, resource in Switzerland North (Zurich). Image analysis is
[available there](https://learn.microsoft.com/en-us/azure/ai-services/content-safety/region-availability); Microsoft
[says](https://learn.microsoft.com/en-us/azure/foundry/responsible-ai/content-safety/data-privacy) images are neither
stored nor used for training and stay in the chosen region. The free tier gives 5,000 images a month, then stops
without billing. Sightengine was ruled out: its free plan (2,000 a month) may process images in the US or Canada.
Running a model inside a Supabase Edge Function was ruled out: 2 s of CPU and 256 MB.

To confirm when creating the Azure resource: that the free tier is offered in Switzerland North, and that image
analysis is not globally routed. This comes before the filter story starts. If either is false, work on the filter stops
and the owner chooses again (paid tier, another region or another service).

Limit of any such filter: it recognises nudity and violence, not "illegal" in general, and Azure states it must not be
used to detect child abuse images. Reports cover the rest.

## On screen

```
┌──────────────────────────────┐
│ ÉPAVE                      ✕ │
│ La Barque                    │
│ [photo 1] [photo 2] [  +  ]  │   "+": signed-in divers, fewer than 3 photos
│ Profondeur   Position        │
│ Note…                        │
│ Modifiée le … par …          │
│ [Modifier] [Déplacer] …      │
└──────────────────────────────┘

Full screen
┌──────────────────────────────┐
│                            ✕ │
│           (photo)            │
│  ‹                        ›  │
│ Ajoutée par Marin, 19.12.2026│
│ [Signaler]       [Supprimer] │   "Supprimer": signed-in divers only
└──────────────────────────────┘
```

- The row sits right under the name, same place on pin and site sheets. Square thumbnails, oldest first.
- No photo: a visitor sees no row at all; a signed-in diver sees only "+", labelled "Ajouter une photo".
- Photos load when the sheet opens, not with the map.
- "+" opens the device's own photo picker (camera included on a phone), one photo at a time. While the photo is checked
  and sent, its place shows "Envoi de la photo…".
- Messages, next to the row: refused by the filter ("Cette photo n'a pas été acceptée." and the contact address, for a
  wrong refusal); unreadable file; 3 photos already; too many photos today; service unavailable, try later.
- "Supprimer" asks for confirmation and says that the deletion is final.
- "Signaler" opens the visitor's e-mail app with a message to the contact address, holding the pin's link (or the
  site's name and lake, as sites have no link) and the photo's address. Same means as the Contact page: nothing is
  stored and no e-mail service is added. The owner then signs in and deletes the photo like any diver.
- Keyboard, focus and screen reader: the full-screen view is a native modal dialog; alternative text is "Photo 1 sur 2
  de La Barque". Every text exists in French, German and English.

## How it works

1. The browser redraws the chosen photo as a JPEG of 1,600 px at most on its long side (about 300 kB). Redrawing drops
   all hidden data. A file the browser cannot read gets the "unreadable" message.
2. It sends it to one Supabase Edge Function, the project's first server code. No other way to add a file exists:
   clients get no write right on the storage bucket or on the `photos` table.
3. The function, in order: checks the session and that the account is not deleted; checks that the file is a JPEG, 1 MB
   at most, and removes every metadata block (EXIF, XMP, IPTC, comments), as a caller may bypass the browser step and a
   browser may write its own; checks the pin or site is live, the 3-photo limit and the daily
   limit; asks the filter; stores the file; inserts the row. If the insert fails, it removes the file.
4. Deletion goes through the function too: file first, then row, so a failure can be retried.

The function uses the `service_role` key that Supabase gives it on the server. The key stays out of the site and the
repository, as today.

### Data

- `photos`: `id`, `pin_id` or `site_id` (exactly one, by a check constraint), `created_by`, `created_at`. The file is
  named after `id` in a public-read bucket in Zurich. Index on each parent.
- The limit of 3 is enforced in the database, with a lock on the parent so that two simultaneous sends cannot make 4.
- Read (RLS): visitors read the photos of live pins and sites; signed-in divers read all. No client writes.
- `photo_events`, written by the function only, readable by no client: who, what (added, refused, deleted), which pin
  or site, when. It never holds the image. It serves two needs: knowing who deletes photos, as deletion is final, and the
  daily limits.
- Daily limits per diver, over 24 hours: 30 photos sent (refused ones count, as they use the filter's quota) and 30
  deleted.
- A deleted pin or site hides its photos. Bringing the pin back brings them back. The files stay: someone who kept a
  photo's exact address can still open it. To erase such a photo for good, the owner deletes its file and row from the
  Supabase dashboard.
- `photo_events` lines are kept 12 months; the function removes older ones each time it writes.
- A deleted account keeps its photos, signed "divers-N", like its pins.
- Adding or deleting a photo does not change the pin's "Modifiée le" nor its history, and cannot cause an edit conflict.

### Filter

- Refused from severity 4 (scale 0, 2, 4, 6) in any of the four categories: sexual, violence, self-harm, hate. The
  threshold is one constant. Before the release, the owner supplies about 20 real dive photos (bare-chested divers,
  wetsuits, fish, wrecks) and runs a small script with their own key: none should be refused, else the owner decides on
  the threshold.
- Filter unreachable, quota used up or key missing: the photo is not accepted and the diver is told to try later.
- Local stack and CI use a fake filter service, reached through the same address setting. The release stops if the
  filter's key or address is missing online.

## Constraints

- Supabase free plan: 1 GB of files (about 3,000 photos) and 5 GB of traffic a month (about 5,000 openings of a sheet
  with 3 photos). `shortcut:` thumbnails use the full file; make a small one if traffic nears the limit.
- A deleted photo can stay in browsers and caches that already loaded it: cache time set to 1 hour.
- The weekly SQL export does not contain the photo files. They are not backed up.
- Local stack: storage and edge functions are switched off today and must be switched on.
- The release must deploy the function after the migrations and before the site.
- No new npm dependency.

## Legal texts (French, German, English)

- Terms: photos follow the pins' rules (own photo or right to share, CC BY-SA 4.0, signed with the nickname); no
  recognisable person without their consent; photos are checked automatically; deletion is final.
- Privacy: photos stored by Supabase in Zurich; each photo is analysed by Microsoft Azure (Zurich region, American
  company), which does not keep it; hidden data is removed; the 12-month log of additions, refusals and deletions; how to ask for a removal.

## Owner's part

1. Before the filter story: create the Azure account and resource, and confirm the two points above.
2. Before the release: test the filter on real photos, then enter its key and address as secrets of the hosted Supabase
   project.

## Stories

All are sub-issues of one epic, released together. SQL goes in its own pull request.

1. Add a photo to a pin and see it on its sheet (carries the table, the bucket and the function)
2. Filter photos automatically before they go online
3. Add a photo to a site and see it on its sheet
4. Open a photo full screen
5. Delete a photo
6. Report a photo
7. Update the terms of use and the privacy policy, and turn photos on

Order: 1 first; then 2, 3 and 4 in any order; 5 and 6 need 4; 7 is last. Story 1 includes a test on a real iPhone.

## Left to the builder

Component split, exact wording of messages, JPEG quality, function layout, the fake filter's form, test layout.

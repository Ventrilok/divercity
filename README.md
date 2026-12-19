# DiverCity

Collaborative map of dive sites, starting with Boudry plage (Lake Neuchâtel).
Site: [divercity.me](https://divercity.me)

- Bathymetric map with contour lines every metre, built from swisstopo's swissBATHY3D data.
- Pins placed and corrected by divers, like a wiki.
- Public reading, writing with an account.

## Documentation

- [Architecture](docs/architecture.md): decisions, data schema, delivery plan.
- [CLAUDE.md](CLAUDE.md): working rules for Claude Code.

## Development

```bash
npm install
npm run check   # lint, types, tests, formatting
```

## Viewing the map locally

1. `npm install`.
2. Put the tiles in `public/tiles/neuchatel/` (`isobaths.pmtiles` and `depth.pmtiles`). Either run the pipeline
   with `--out public/tiles/neuchatel`, or move the files from `data/neuchatel/`. Git ignores them.
3. Copy `.env.example` to `.env.local` and start the local stack with `supabase start` (see "Local database"). The
   site has needed it since the account button was added: without `.env.local`, the page stays empty.
4. `npm run dev`, then open the address shown.

For the end-to-end test, install Playwright's browser once with `npx playwright install chromium`, then run
`npm run e2e` with the local stack running. It builds the site, serves it on port 4173 and tests it on phone,
tablet and desktop. Without the tiles, it fails and says to run the pipeline; without the local stack, it says to
run `supabase start`. The GitHub check runs it too, with a saved copy of the tiles served by divercity.me.
It signs up three divers per screen size (nine per run) and then signs them in with a password; their sessions and
credentials are kept in `e2e/.auth/`. The pins the tests create are deleted at the end of each test, even after a
timeout, and each run starts by deleting the leftover test pins of its screen size;
two `npm run e2e` must therefore never run at the same time.

The map data pipeline is described in [pipeline/README.md](pipeline/README.md).

## Local database

Prerequisites: Docker and the Supabase CLI 3.4.0.

1. `supabase start` starts the local stack from the root of the repository. Studio is on port 54323; the emails
   sent by the application arrive in Mailpit, on port 54324.
2. `supabase test db` runs the SQL tests in `supabase/tests/`.
3. `supabase migration up` applies new migrations, then `npm run db:types` regenerates the TypeScript types.
   Never reset the local database: the owner's test data lives there.
4. `supabase stop` stops the stack.

## Signing in locally

With the local stack running and `.env.local` in place: `npm run dev`, « Se connecter » button, then « Créer un
compte » : nickname (2 to 30 characters, unique regardless of capitals or letter variants such as full-width « Ｍ »),
email address and password (at least 8 characters). The anti-robot check uses Cloudflare's test key, which always
succeeds. The confirmation link is not sent: it arrives in Mailpit (`http://127.0.0.1:54324`). Once opened, the
diver is signed in and their nickname replaces the button; after that, address and password are enough. A click
on the nickname opens « Mon compte », where the diver changes nickname, password (the current one is asked) and
language, and signs out. An expired or already used link opens the sign-in window with an explanation.

« Mot de passe oublié ? », under the sign-in form, sends a single-use link by email (Mailpit locally): opening it
signs the diver in and opens « Nouveau mot de passe ». An account created before passwords existed, through the old
sign-in link (the owner's), has no known password: it gets its first one this way.

« Mon compte » also offers « Supprimer mon compte », after a confirmation. The address, password and nickname are
erased and all devices signed out; the pins and their history stay on the map, signed « divers- » followed by a
number. The deletion is final.

## Site variables

Copy `.env.example` to `.env.local` (ignored by Git): `cp .env.example .env.local`. The site and the end-to-end
test read this file.

- `VITE_SUPABASE_URL`: address of the Supabase API (locally, `http://127.0.0.1:54321`).
- `VITE_SUPABASE_PUBLISHABLE_KEY`: public API key, meant to appear in the site (locally, the one shown by
  `supabase status`).
- `VITE_TURNSTILE_SITE_KEY`: site key of the Cloudflare Turnstile anti-robot check (locally, the test key
  `1x00000000000000000000AA`).

The example file contains the values of the local stack.

## Going live

A merge into `main` puts nothing online. The site goes online when the owner publishes a release on GitHub:

1. Claude prepares a draft release pinned to a commit of `main`, numbered `vMAJOR.MINOR.PATCH` (a fix raises the
   last number, a new feature the second), with notes in English for divers ("New", "Fixes").
2. The owner reads the notes, corrects them if needed and clicks « Publish release ».
3. Publishing reruns all the checks on that commit, builds the site with the online values and the version number
   (shown on « Comment ça marche »), checks that the Infomaniak hosting answers, pushes the migrations to the online
   Supabase database, then uploads the site to the hosting.

After a temporary failure (unstable scenario, interrupted upload), « Re-run jobs » reruns the same release. A
release older than the last published one refuses to go out, so the site does not roll back. A release is always
published as the latest (box « Set as latest release » ticked), never as a pre-release: otherwise this check refuses
it with a misleading message (« X is newer than Y ») and nothing goes online. The map files (`tiles/`) are uploaded by
hand and are never erased by this upload. Replacing the Neuchâtel tiles online means updating their checksums in
`.github/tiles.sha256`. A daily read query keeps the free Supabase project from being paused.

GitHub repository settings (Settings, Secrets and variables, Actions):

- Variables, public: `SUPABASE_PROJECT_REF` (identifier of the online project), `SUPABASE_PUBLISHABLE_KEY`,
  `TURNSTILE_SITE_KEY`, `DEPLOY_TARGET` (`user@server:site-folder`), `DEPLOY_KNOWN_HOSTS` (the server's
  fingerprint, given by `ssh-keyscan`).
- Secrets: `SUPABASE_ACCESS_TOKEN` (personal Supabase token), `SUPABASE_DB_PASSWORD` (password of the online
  database), `DEPLOY_SSH_KEY` (private key reserved for deployment; its public key is authorised on the hosting).

## Data sources

Bathymetric data and base maps: Office fédéral de topographie swisstopo.

Label glyphs: Noto Sans Regular, characters 0 to 255, taken from protomaps/basemaps-assets, SIL Open Font
License 1.1 (`public/fonts/OFL.txt`).

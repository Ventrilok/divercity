# Étape 3, Supabase : plan d'implémentation

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Une base Supabase locale (schéma, règles RLS, historique) et la connexion par lien e-mail sur le site :
lecture anonyme possible, écriture anonyme refusée.

**Architecture:** Le schéma vit en migrations SQL dans `supabase/migrations/`, appliquées par la CLI Supabase à une
pile Docker locale. Les règles se testent en SQL avec pgTAP (`supabase/tests/`), en CI sur la base seule. Le site
parle à Supabase par `src/data/` seulement ; `src/auth/` affiche le compte. Playwright vérifie le résultat et la
connexion sur trois tailles d'écran, en local.

**Tech Stack:** Supabase CLI 3.4.0, Postgres 17 avec PostGIS, pgTAP ; `@supabase/supabase-js` 2.119.2 ;
Cloudflare Turnstile ; React 19, Vite 8, Vitest 5, Playwright 1.65.

**Spec:** `docs/superpowers/specs/2026-12-05-etape-3-supabase-design.md`

## Global Constraints

- Code, identifiants, commentaires et messages de commit en anglais. Textes de l'interface en français, seulement
  dans `src/i18n/fr.ts`. Documentation et modèle d'e-mail en français, en vouvoyant.
- Dans `src/` : fichier de 200 lignes au plus, fonction de 50 lignes au plus, complexité 10, imbrication 3,
  4 paramètres. Ne jamais désactiver une règle ni un test. Pas de `any`, pas de `as` pour contourner le typage
  (`as const` et `satisfies` sont permis).
- `@supabase/supabase-js` ne s'importe que dans `src/data/` ; les bibliothèques de carte que dans `src/map/` ;
  `src/lib/` reste pur. Une fonctionnalité n'importe pas le dossier d'une autre ; `src/main.tsx` les assemble.
- Une seule dépendance nouvelle : `@supabase/supabase-js@2.119.2`, installée avec `npm install`, plage `^`.
  La CLI Supabase 3.4.0 est installée sur le poste, pas dans `package.json` ; en CI, `supabase/setup-cli@v1` avec
  `version: 3.4.0`.
- Migrations : `supabase/migrations/<horodatage>_<nom>.sql`, horodatages `20261205100000` et suivants, dans
  l'ordre des tâches. Chaque table active RLS dans sa migration de création, puis
  `revoke all on <table> from anon, authenticated;` et redonne ses droits un par un.
- Fonctions : `set search_path = ''`, noms qualifiés (`public.`, `extensions.`, `auth.`). `security definer`
  seulement pour `record_pin_revision` et `create_profile`. Pour chaque fonction de déclencheur :
  `revoke execute on function … from public, anon, authenticated;`. Les règles écrivent `(select auth.uid())`.
- Tests SQL : `supabase/tests/<sujet>.test.sql`, chacun `begin; select plan(n); … select * from finish();
  rollback;`. Identité : `set local role anon;`, ou `set local role authenticated;` suivi de
  `set local request.jwt.claims = '{"sub": "<uuid>", "role": "authenticated"}';`, retour par `reset role;`.
  Comptes de test insérés dans `auth.users (id, email)` : plongeur A `11111111-1111-1111-1111-111111111111`,
  plongeur B `22222222-2222-2222-2222-222222222222`, adresses en `@example.test`.
- Valeurs exactes : 60 écritures d'épingle par compte en 10 minutes, au-delà `PT429` ; nom d'épingle 1 à 80
  caractères ; note 2 000 au plus ; pseudonyme 2 à 30, unique sans tenir compte des majuscules ; pseudonyme par
  défaut `'Plongeur ' || left(replace(<id>::text, '-', ''), 8)` ; `locale` `^[a-z]{2}$`, `fr` par défaut ;
  `depth_m numeric(4,1)` > 0 ; `depth_source` présent si et seulement si `depth_m` l'est.
- Types : `pin_type` = `wreck`, `structure`, `relief`, `fauna_flora`, `landmark`, `hazard`, `other` ;
  `depth_source` = `model`, `measured` ; `revision_action` = `create`, `update`, `delete`.
- Boudry : `('boudry', 'Boudry plage', 'Lac de Neuchâtel', 429.30, <emprise>, '/tiles/boudry')`, emprise
  `extensions.st_transform(extensions.st_makeenvelope(2556400, 1199300, 2557600, 1201300, 2056), 4326)` en
  `geography`.
- Pile locale : `supabase start` depuis la racine du dépôt ; API `http://127.0.0.1:54321`, Studio
  `http://127.0.0.1:54323`, Mailpit `http://127.0.0.1:54324` ; clé publique locale
  `sb_publishable_ACJWlzQHlZjBrEguHvfOxg_3BJgxAaH`. Après une modification de migration : `supabase db reset`.
- Turnstile de test : clé de site `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`,
  jeton factice `XXXX.DUMMY.TOKEN.XXXX`. Script : `https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit`.
- Variables du site : `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_TURNSTILE_SITE_KEY`, valeurs
  locales dans `.env.example`, copiées dans `.env.local` (jamais dans Git).
- Au chargement de la carte, le site ne contacte que lui-même et `wmts.geo.admin.ch` (test de l'étape 2,
  inchangé). L'API Supabase seulement à la connexion et une fois connecté ; Cloudflare seulement après
  l'ouverture de la fenêtre de connexion.
- Fin de chaque tâche : `npm run check` ; tâches 1 à 5 : `supabase test db` ; à partir de la tâche 6 :
  `npm run e2e`, pile locale lancée et `.env.local` présent.
- Chaque demande de fusion reste sous 400 lignes modifiées, hors `package-lock.json` et fichier de types généré.
  Celles qui touchent `supabase/` expliquent chaque règle RLS en une phrase.
- Chaque message de commit se termine par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Chaque
  description de demande de fusion, en français, se termine par
  `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.

## Review Focus

1. Suppression douce par un plongeur : elle réussit, et le visiteur ne voit plus l'épingle. Test à la tâche 3.
2. Client qui envoie `created_by`, `created_at` ou un `deleted_at` de son choix : refusé, ou remplacé par
   l'heure de la base. Test à la tâche 3.
3. Plongeur qui modifie le profil d'un autre ou l'`id` du sien : aucune ligne modifiée, ou refus. Test à la tâche 2.
4. Lien de connexion expiré ou déjà utilisé : message clair, le site reste utilisable. Test à la tâche 8.
5. Pseudonyme déjà pris avec d'autres majuscules : refus en base, message sous le champ. Tests aux tâches 2 et 8.

## Demandes de fusion

| Demande | Branche, empilée sur la précédente | Tâches |
| --- | --- | --- |
| Conception et plan | `step-3-design`, depuis `main` | 0 |
| 3a, profils | `step-3a-profiles` | 1, 2 |
| 3b, épingles | `step-3b-pins` | 3, 4 |
| 3c, limite et résultat | `step-3c-access` | 5, 6 |
| 3d, connexion | `step-3d-sign-in` | 7 |
| 3e, compte | `step-3e-account` | 8 |

Arrêt : aucune de ces demandes n'est fusionnée avant la relecture ligne à ligne du propriétaire.

---

### Task 0: Conception et plan

Commit de la conception et de ce plan sur `step-3-design`. Fait par le contrôleur.

---

### Task 1: Projet Supabase local et table `sites`

**Files:**
- Create: `supabase/config.jsonc`, `supabase/templates/magic-link.html`
- Create: `supabase/migrations/20261205100000_sites.sql`, `supabase/tests/sites.test.sql`
- Modify: `.github/workflows/ci.yml`, `README.md`

**Interfaces:**
- Produces: extension PostGIS dans le schéma `extensions` ; table `public.sites` et la ligne `boudry`.

- [ ] **Step 1: Configuration locale**

`supabase/config.jsonc`, réglages validés par la maquette ; tout réglage absent garde la valeur de la CLI :

```jsonc
// Local Supabase stack. Settings not listed keep the CLI defaults.
{
  "project_id": "divercity",
  "db": { "major_version": 17, "seed": { "enabled": false } },
  "realtime": { "enabled": false },
  "storage": { "enabled": false },
  "edge_runtime": { "enabled": false },
  "analytics": { "enabled": false },
  "auth": {
    "site_url": "http://localhost:5173",
    "additional_redirect_urls": ["http://localhost:5173/**", "http://localhost:4173/**"],
    "rate_limit": { "email_sent": 60 },
    "captcha": {
      "enabled": true,
      "provider": "turnstile",
      // Cloudflare's public test secret: it accepts only the dummy token. The real secret lives in the
      // hosted project, never in this repository.
      "secret": "1x0000000000000000000000000000000AA",
    },
    "email": {
      "template": {
        "magic_link": {
          "subject": "Votre lien de connexion à DiverCity",
          "content_path": "./supabase/templates/magic-link.html",
        },
      },
    },
  },
}
```

`supabase/templates/magic-link.html` : titre « Connexion à DiverCity » ; « Ouvrez ce lien sur l'appareil où vous
voulez être connecté : » ; lien `{{ .ConfirmationURL }}` intitulé « Se connecter à DiverCity » ; « Ce lien ne sert
qu'une fois et expire au bout d'une heure. Si vous n'avez rien demandé, ignorez ce message. » Pas de code.
Formaté par Prettier.

- [ ] **Step 2: Écrire les tests de `sites`**

`supabase/tests/sites.test.sql`, assertions :
- `has_table('public', 'sites')` ; RLS activé (`pg_class.relrowsecurity`) ;
  `policies_are('public', 'sites', array['Everyone reads sites'])` ;
  `table_privs_are('public', 'sites', 'anon', array['SELECT'])`, de même pour `authenticated`.
- Visiteur : `results_eq('select id from public.sites', $$values ('boudry')$$)` ; `insert`, `update` et
  `delete` lèvent `42501`.
- Plongeur A : `insert`, `update` et `delete` lèvent `42501`.
- Ligne Boudry : `name` « Boudry plage », `lake` « Lac de Neuchâtel », `lake_level_m` 429.30, `tiles_url`
  `/tiles/boudry`.
- L'emprise couvre le centre de la carte `extensions.st_point(6.873768, 46.952388)::extensions.geography` et
  ne couvre pas Neuchâtel `extensions.st_point(6.9293, 46.9900)`.
- En `postgres`, un `id` `'Boudry Plage'` lève `23514`.

- [ ] **Step 3: Lancer les tests, constater l'échec**

Run: `supabase start` (première fois dans ce dossier), puis `supabase test db`.
Expected: FAIL, la table `public.sites` n'existe pas.

- [ ] **Step 4: Migration `sites`**

- `create extension if not exists postgis with schema extensions;`
- Colonnes : `id text primary key` avec `constraint sites_id_format check (id ~ '^[a-z0-9-]+$')`,
  `name text not null`, `lake text not null`, `lake_level_m numeric(6,2) not null`,
  `bounds extensions.geography(Polygon, 4326) not null`, `tiles_url text not null`.
- RLS, `revoke all`, `grant select on public.sites to anon, authenticated;`
- `create policy "Everyone reads sites" on public.sites for select to anon, authenticated using (true);`
- Insertion de Boudry avec les valeurs des Global Constraints.

- [ ] **Step 5: Lancer les tests**

Run: `supabase db reset`, puis `supabase test db`.
Expected: PASS.

- [ ] **Step 6: Tâche CI et README**

`.github/workflows/ci.yml`, troisième tâche :

```yaml
  database:
    name: Database tests
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: supabase/setup-cli@v1
        with:
          version: 3.4.0
      - run: supabase db start
      - run: supabase test db
```

`README.md`, section « Base de données locale » : Docker et la CLI Supabase 3.4.0 ; `supabase start` (Studio
sur le port 54323, e-mails reçus dans Mailpit sur le port 54324) ; `supabase test db` ; `supabase db reset`
après une modification de migration ; `supabase stop`.

- [ ] **Step 7: Vérifier et commiter**

Run: `npm run check` et `supabase test db`. Expected: PASS.
Commit : `Add the local Supabase project and the dive sites table`.

---

### Task 2: Profils

**Files:**
- Create: `supabase/migrations/20261205100100_profiles.sql`, `supabase/tests/profiles.test.sql`

**Interfaces:**
- Consumes: `auth.users` de Supabase.
- Produces: table `public.profiles (id, display_name, locale)` ; fonction `public.create_profile()` et
  déclencheur `create_profile` après insertion dans `auth.users`.

- [ ] **Step 1: Écrire les tests**

`supabase/tests/profiles.test.sql`. Les comptes A et B sont insérés dans `auth.users` en début de fichier ; si
`postgres` peut prendre le rôle `supabase_auth_admin` (celui du service d'authentification), B est inséré sous ce
rôle. Assertions :
- `columns_are('public', 'profiles', array['id', 'display_name', 'locale'])` : aucune adresse e-mail.
- RLS activé ; `policies_are('public', 'profiles', array['Everyone reads pseudonyms',
  'Divers edit their own profile'])` ; `table_privs_are` : `SELECT` pour `anon` et `authenticated`.
- A a le profil `Plongeur 11111111`, `locale` `fr` ; B a `Plongeur 22222222`.
- Visiteur : lit les deux profils ; `update` lève `42501`.
- A renomme son profil `Marin` : réussi et relu.
- A met à jour le profil de B (`where id = B`) : B garde `Plongeur 22222222`.
- A modifie son `id` : `42501`. A `insert` ou `delete` un profil : `42501`.
- B prend `MARIN` : `23505`.
- Contraintes, en `postgres` : `M`, 31 caractères, `' Marin'`, `E'Ma\nrin'` et la `locale` `fra` lèvent `23514`.
- Supprimer le compte B dans `auth.users` supprime son profil.

- [ ] **Step 2: Lancer les tests, constater l'échec**

Run: `supabase test db`. Expected: FAIL, `public.profiles` n'existe pas.

- [ ] **Step 3: Migration `profiles`**

- `id uuid primary key references auth.users (id) on delete cascade`, `display_name text not null`,
  `locale text not null default 'fr'`.
- Contraintes nommées : `profiles_display_name_length` (`char_length` entre 2 et 30),
  `profiles_display_name_trimmed` (`display_name = btrim(display_name)`), `profiles_display_name_printable`
  (`display_name !~ '[[:cntrl:]]'`), `profiles_locale_format` (`locale ~ '^[a-z]{2}$'`) ; index unique
  `profiles_display_name_unique` sur `lower(display_name)`.
- RLS, `revoke all`, `grant select on public.profiles to anon, authenticated;`,
  `grant update (display_name, locale) on public.profiles to authenticated;`
- Règles :

```sql
create policy "Everyone reads pseudonyms" on public.profiles
  for select to anon, authenticated using (true);
create policy "Divers edit their own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));
```

- `public.create_profile()` : `returns trigger`, `security definer`, insère `(new.id, <pseudonyme par défaut>)`,
  rend `new`. Déclencheur `create_profile` `after insert on auth.users for each row`.

- [ ] **Step 4: Lancer les tests**

Run: `supabase db reset`, puis `supabase test db`. Expected: PASS.

- [ ] **Step 5: Vérifier et commiter**

Run: `npm run check`. Expected: PASS. Commit : `Give every diver a public profile with a pseudonym`.

---

### Task 3: Épingles

**Files:**
- Create: `supabase/migrations/20261205100200_pins.sql`, `supabase/tests/pins.test.sql`

**Interfaces:**
- Consumes: `public.sites`, `public.profiles`.
- Produces: types `public.pin_type`, `public.depth_source` ; table `public.pins` ; fonction `public.stamp_pin()`
  et déclencheur `stamp_pin` avant chaque `insert` ou `update` de `public.pins`.

- [ ] **Step 1: Écrire les tests**

`supabase/tests/pins.test.sql`. Épingle de test : `insert into public.pins (site_id, name, type, geom) values
('boudry', 'Épave du Ver', 'wreck', 'SRID=4326;POINT(6.873768 46.952388)')`. Assertions :
- `columns_are` : les 13 colonnes de la conception ; RLS activé ; `policies_are('public', 'pins',
  array['Visitors read live pins', 'Divers read all pins', 'Divers create pins', 'Divers edit live pins'])` ;
  `table_privs_are` : `SELECT` pour `anon` et pour `authenticated` (l'écriture est accordée par colonne).
- A crée l'épingle : `created_by` et `updated_by` valent A, `created_at` et `updated_at` valent `now()`,
  `deleted_at` est vide.
- A crée en envoyant `created_by`, `created_at` ou `deleted_at` : `42501`.
- B renomme l'épingle de A : `updated_by` vaut B, `created_by` reste A. B modifie `site_id` : `42501`.
- A supprime avec `set deleted_at = '2000-01-01'` : réussi, `deleted_at` vaut `now()` ; le visiteur ne la voit
  plus ; A et B la voient encore.
- Épingle supprimée : A la renomme ou remet `deleted_at` à vide, aucune ligne modifiée.
- A `delete` : `42501`. Visiteur : `insert`, `update`, `delete` lèvent `42501`.
- Contraintes : nom `''`, de 81 caractères, `' Épave'` ou avec un saut de ligne, note de 2 001 caractères,
  profondeur 0, profondeur sans source et source sans profondeur lèvent `23514` ; type `'unknown'` lève
  `22P02` ; site `'nowhere'` lève `23503` ; 12.34 m est enregistré 12.3.
- Supprimer le compte A dans `auth.users` vide `created_by` de ses épingles, qui restent.

- [ ] **Step 2: Lancer les tests, constater l'échec**

Run: `supabase test db`. Expected: FAIL, `public.pins` n'existe pas.

- [ ] **Step 3: Migration `pins`**

- Types de la conception. Colonnes : `id uuid primary key default gen_random_uuid()`,
  `site_id text not null references public.sites (id)`, `name text not null`, `type public.pin_type not null`,
  `geom extensions.geography(Point, 4326) not null`, `depth_m numeric(4,1)`, `depth_source public.depth_source`,
  `note text not null default ''`, `created_by` et `updated_by uuid references public.profiles (id) on delete set
  null`, `created_at` et `updated_at timestamptz not null default now()`, `deleted_at timestamptz`.
- Contraintes nommées : `pins_name_length`, `pins_name_trimmed`, `pins_name_printable`, `pins_note_length`,
  `pins_depth_positive`, `pins_depth_source_with_depth` ; index `pins_site_live_idx` sur `site_id`
  `where deleted_at is null`.
- RLS, `revoke all`, puis :

```sql
grant select on public.pins to anon, authenticated;
grant insert (site_id, name, type, geom, depth_m, depth_source, note) on public.pins to authenticated;
grant update (name, type, geom, depth_m, depth_source, note, deleted_at) on public.pins to authenticated;

create policy "Visitors read live pins" on public.pins
  for select to anon using (deleted_at is null);
-- Divers also read deleted pins: Postgres requires the updated row to stay readable by its author,
-- otherwise a soft delete fails.
create policy "Divers read all pins" on public.pins
  for select to authenticated using (true);
create policy "Divers create pins" on public.pins
  for insert to authenticated with check (true);
create policy "Divers edit live pins" on public.pins
  for update to authenticated using (deleted_at is null) with check (true);
```

- `public.stamp_pin()`, `security invoker` : à l'insertion, `created_by := auth.uid()`, `created_at := now()`,
  `deleted_at := null` ; à la modification, `created_by` et `created_at` gardent l'ancienne valeur, et
  `deleted_at := now()` quand il passe de vide à rempli ; toujours `updated_by := auth.uid()`,
  `updated_at := now()`. Les tests, joués en `authenticated`, prouvent que le déclencheur s'exécute malgré le
  `revoke execute`.

- [ ] **Step 4: Lancer les tests**

Run: `supabase db reset`, puis `supabase test db`. Expected: PASS.

- [ ] **Step 5: Vérifier et commiter**

Run: `npm run check`. Expected: PASS. Commit : `Let signed-in divers write pins under row-level security`.

---

### Task 4: Historique des épingles

**Files:**
- Create: `supabase/migrations/20261205100300_pin_revisions.sql`, `supabase/tests/pin_revisions.test.sql`

**Interfaces:**
- Consumes: `public.pins`, `public.profiles`.
- Produces: type `public.revision_action` ; table `public.pin_revisions` ; fonction
  `public.record_pin_revision()` et déclencheur `record_pin_revision` après chaque `insert` ou `update` de
  `public.pins`.

- [ ] **Step 1: Écrire les tests**

`supabase/tests/pin_revisions.test.sql`, assertions :
- `columns_are` : `id`, `pin_id`, `action`, `snapshot`, `changed_by`, `changed_at` ; RLS activé ;
  `policies_are('public', 'pin_revisions', array['Divers read history'])` ; `table_privs_are` : aucun droit
  pour `anon`, `SELECT` pour `authenticated`.
- A crée, B renomme, A supprime : trois lignes, dans l'ordre `create`, `update`, `delete`, auteurs A, B, A.
- La version `create` rend l'épingle d'origine : `jsonb_populate_record(null::public.pins, snapshot)` a le nom,
  le type, le point (`st_astext`) et l'auteur de la création.
- Modification en `postgres`, sans session : une ligne `update` à l'auteur vide.
- Visiteur : lire l'historique lève `42501`. A : `insert`, `update`, `delete` dans `pin_revisions` lèvent `42501`.
- Supprimer le compte A vide `changed_by` de ses lignes, qui restent.
- En `postgres`, supprimer physiquement une épingle qui a un historique lève `23503`.

- [ ] **Step 2: Lancer les tests, constater l'échec**

Run: `supabase test db`. Expected: FAIL, `public.pin_revisions` n'existe pas.

- [ ] **Step 3: Migration `pin_revisions`**

- `id bigint generated always as identity primary key`, `pin_id uuid not null references public.pins (id)`,
  `action public.revision_action not null`, `snapshot jsonb not null`,
  `changed_by uuid references public.profiles (id) on delete set null`,
  `changed_at timestamptz not null default now()` ; index `(pin_id, changed_at)` et `(changed_by, changed_at)`.
- RLS, `revoke all`, `grant select on public.pin_revisions to authenticated;`,
  `create policy "Divers read history" on public.pin_revisions for select to authenticated using (true);`
- `public.record_pin_revision()`, `security definer` : insère `new.id`, l'action (`create` à l'insertion,
  `delete` quand `deleted_at` passe de vide à rempli, sinon `update`), `to_jsonb(new)` et `new.updated_by` ;
  rend `null`.

- [ ] **Step 4: Lancer les tests**

Run: `supabase db reset`, puis `supabase test db`. Expected: PASS, tests des tâches 1 à 3 compris.

- [ ] **Step 5: Vérifier et commiter**

Run: `npm run check`. Expected: PASS. Commit : `Record every pin change in the pin history`.

---

### Task 5: Limite d'écriture et administration

**Files:**
- Create: `supabase/migrations/20261205100400_pin_write_limit.sql`, `supabase/tests/pin_write_limit.test.sql`
- Create: `docs/administration.md`, `supabase/tests/administration.test.sql`

**Interfaces:**
- Consumes: `public.pin_revisions` et son index `(changed_by, changed_at)`.
- Produces: fonction `public.limit_pin_writes()` et déclencheur `limit_pin_writes` avant chaque `insert` ou
  `update` de `public.pins` (il passe avant `stamp_pin` : ordre alphabétique).

- [ ] **Step 1: Écrire les tests de la limite**

`supabase/tests/pin_write_limit.test.sql`, assertions :
- A fait 60 écritures (une création puis 59 modifications) : réussies. La 61ᵉ lève `PT429`.
- B écrit ensuite : réussi.
- En `postgres`, sans session : pas de limite.
- En `postgres`, les lignes d'historique de A reculées de 11 minutes : A écrit de nouveau.

- [ ] **Step 2: Lancer les tests, constater l'échec**

Run: `supabase test db`. Expected: FAIL à la 61ᵉ écriture, qui réussit.

- [ ] **Step 3: Migration de la limite**

`public.limit_pin_writes()`, `security invoker` : si `auth.uid()` n'est pas vide et que `pin_revisions` compte au
moins 60 lignes de ce compte depuis `now() - interval '10 minutes'`,
`raise exception 'Too many pin changes, try again in a few minutes' using errcode = 'PT429';` (PostgREST
répond 429). Rend `new`.

- [ ] **Step 4: `docs/administration.md` et son test**

Document en français : l'administrateur est le propriétaire du projet, dans le tableau de bord ; l'éditeur SQL
agit en `postgres`, sans règle RLS, et ses changements entrent dans l'historique avec un auteur vide. Sections :
lire l'historique d'une épingle (requête par `pin_id`, triée par `changed_at`) ; restaurer une version (requête
ci-dessous) ; bloquer un compte (Authentification, Utilisateurs, « Ban user » ; une session ouverte reste valable
jusqu'à une heure) ; supprimer un compte à la demande du plongeur (ses épingles restent, l'auteur devient vide).

```sql
update public.pins as pin
set name = old.name, type = old.type, geom = old.geom, depth_m = old.depth_m,
    depth_source = old.depth_source, note = old.note, deleted_at = old.deleted_at
from public.pin_revisions as revision,
     jsonb_populate_record(null::public.pins, revision.snapshot) as old
where revision.id = 123 and pin.id = revision.pin_id;
```

`supabase/tests/administration.test.sql` reprend cette requête mot pour mot, avec l'identifiant de la version
`create` : après création, renommage et suppression, l'épingle retrouve son premier nom, n'est plus supprimée,
redevient visible du visiteur, et l'historique gagne une ligne `update` à l'auteur vide. Le document dit que la
requête est testée par ce fichier.

- [ ] **Step 5: Lancer les tests**

Run: `supabase db reset`, puis `supabase test db`. Expected: PASS.

- [ ] **Step 6: Vérifier et commiter**

Run: `npm run check`. Expected: PASS.
Commit : `Limit pin writes per diver and document pin restoration`.

---

### Task 6: Résultat « lecture anonyme, écriture refusée »

**Files:**
- Create: `.env.example`, `e2e/supabase.ts`, `e2e/access.spec.ts`
- Modify: `README.md`

**Interfaces:**
- Produces: `supabaseEnv(): { url: string; publishableKey: string }` dans `e2e/supabase.ts`, lu dans
  `.env.local` par `loadEnv("production", process.cwd(), "VITE_")` de Vite, comme la compilation du site.
- Produces: `expectSupabaseRunning(request: APIRequestContext): Promise<void>` dans `e2e/supabase.ts` : échoue
  avec `Base locale absente : lancez « supabase start », puis copiez .env.example vers .env.local.` si l'API ne
  répond pas ou si les variables manquent.

- [ ] **Step 1: Variables**

`.env.example`, commentaire en anglais (« Local Supabase stack, see README. Copy to .env.local. »), puis
`VITE_SUPABASE_URL=http://127.0.0.1:54321` et `VITE_SUPABASE_PUBLISHABLE_KEY=<clé publique locale>`. Copier
dans `.env.local`. README : section « Variables du site » (copier, ce que contient chaque variable, l'étape 7
fournit les valeurs en ligne).

- [ ] **Step 2: Écrire le test**

`e2e/access.spec.ts`, sur les trois tailles, page `/` chargée, requêtes faites depuis la page
(`page.evaluate` et `fetch`, en-tête `apikey` comme supabase-js) :
- `lets a visitor read the dive site and the pins` : `GET /rest/v1/sites?select=id` donne 200 et
  `[{ id: "boudry" }]` ; `GET /rest/v1/pins?select=id` donne 200 et un tableau.
- `refuses every write from a visitor` : `POST /rest/v1/pins`, `PATCH` et `DELETE /rest/v1/pins?id=eq.<uuid>`,
  `POST /rest/v1/sites` et `GET /rest/v1/pin_revisions` donnent 401.
- Chaque test commence par `expectSupabaseRunning`.

- [ ] **Step 3: Lancer le test**

Run: `npm run e2e -- e2e/access.spec.ts`, pile lancée. Expected: 6 tests PASS.
Puis `supabase stop` et relance : FAIL avec le message de `expectSupabaseRunning`. Relancer `supabase start`.

- [ ] **Step 4: Vérifier et commiter**

Run: `npm run check` et `npm run e2e`. Expected: PASS.
Commit : `Prove that visitors read pins and cannot write them`.

---

### Task 7: Connexion par lien e-mail

**Files:**
- Modify: `package.json`, `package-lock.json`, `.env.example`, `eslint.config.js`, `.prettierignore`,
  `src/main.tsx`, `src/i18n/fr.ts`, `README.md`
- Create: `src/data/database.types.ts` (généré), `src/data/supabase.ts`, `src/data/session.ts`,
  `src/data/profiles.ts`
- Create: `src/auth/useAccount.ts`, `src/auth/Turnstile.tsx`, `src/auth/SignInDialog.tsx`,
  `src/auth/AccountButton.tsx`, `src/auth/auth.css`
- Create: `e2e/mailpit.ts`, `e2e/sign-in.spec.ts`

**Interfaces:**
- Produces: `supabase`, client `createClient<Database>` dans `src/data/supabase.ts` ; sans variables, il lève
  `Missing VITE_SUPABASE_URL or VITE_SUPABASE_PUBLISHABLE_KEY: copy .env.example to .env.local`.
- Produces: dans `src/data/session.ts`, `type Account = { userId: string; email: string }`,
  `watchAccount(onChange: (account: Account | null) => void): () => void` (donne l'état initial, rend la
  fonction de désabonnement) et `sendSignInLink(email: string, captchaToken: string): Promise<"sent" | "failed">`
  (`emailRedirectTo` : `window.location.origin + "/"`).
- Produces: `getDisplayName(userId: string): Promise<string | null>` dans `src/data/profiles.ts`.
- Produces: `useAccount(): { account: Account | null; displayName: string | null }` dans `src/auth/useAccount.ts`.
- Produces: `Turnstile({ siteKey, onToken }: { siteKey: string; onToken: (token: string | null) => void })` :
  charge le script une seule fois, rend le widget, `onToken(null)` à l'expiration ou en erreur, retire le widget
  au démontage. Types de `window.turnstile` écrits dans le fichier, sans `any`.
- Produces: `SignInDialog({ open, onClose })` et `AccountButton()`.

- [ ] **Step 1: Dépendance, types et variables**

- `npm install @supabase/supabase-js@2.119.2`.
- Script `"db:types": "supabase gen types typescript --local > src/data/database.types.ts"`, lancé une fois.
- Le fichier généré entre dans `ignores` d'ESLint et dans `.prettierignore`, avec un commentaire : il n'est pas
  écrit à la main. Il reste vérifié par `tsc`.
- `.env.example` : `VITE_TURNSTILE_SITE_KEY=1x00000000000000000000AA`, aussi dans `.env.local`.

- [ ] **Step 2: Écrire le test de bout en bout**

`e2e/mailpit.ts` : `signInLinkFor(email: string): Promise<string>`, cherche le message dans l'API de Mailpit
(`/api/v1/search?query=to:<email>`, puis `/api/v1/message/<ID>`) jusqu'à 10 s et rend le lien du message HTML.

`e2e/sign-in.spec.ts`, sur les trois tailles, avec `expectSupabaseRunning` :
- `signs a diver in with the link received by email` : bouton « Se connecter », adresse
  `diver-<projet>-<horodatage>@example.test`, « Recevoir le lien » devient actif (widget de test), clic, texte
  `Lien envoyé à <adresse>. Ouvrez-le sur cet appareil pour vous connecter.` ; ouvrir le lien de Mailpit ; le
  bouton de compte affiche un texte qui correspond à `/^Plongeur [0-9a-f]{8}$/`.
- `keeps the account button inside the screen, clear of the view switcher` : boîtes dans la fenêtre, sans
  chevauchement, aussi à 360 px de large.

- [ ] **Step 3: Lancer le test, constater l'échec**

Run: `npm run e2e -- e2e/sign-in.spec.ts`. Expected: FAIL, pas de bouton « Se connecter ».

- [ ] **Step 4: Données et interface**

- Textes `fr.auth` : « Se connecter », « Connexion », « Recevez un lien de connexion par e-mail, sans mot de
  passe. », « Adresse e-mail », « Recevoir le lien », « Envoi… », le message d'envoi ci-dessus, « Envoi impossible.
  Réessayez dans un moment. », « Vérification anti-robot » (libellé du widget), « Fermer ».
- `SignInDialog` : `<dialog>` modal, formulaire avec `<label>`, champ `type="email"` requis, widget, bouton
  désactivé tant qu'il n'y a pas de jeton ; après chaque envoi, le widget est remis à zéro (un jeton ne sert
  qu'une fois).
- `AccountButton` : déconnecté, bouton « Se connecter » qui ouvre la fenêtre ; connecté, le pseudonyme en texte.
  En haut à droite, 44 px de haut ; sous 600 px, sous le choix de la vue. Monté par `src/main.tsx` à côté de
  `MapView`.
- README : se connecter en local (le lien arrive dans Mailpit, port 54324).

- [ ] **Step 5: Lancer les tests**

Run: `npm run e2e`. Expected: PASS, tests des étapes 2 et 3 compris (le test « aucun autre service que swisstopo »
passe sans changement).

- [ ] **Step 6: Vérifier et commiter**

Run: `npm run check`. Expected: PASS. Commit : `Let divers sign in with a link sent by email`.

---

### Task 8: Mon compte, lien expiré, documentation

**Files:**
- Create: `src/auth/AccountDialog.tsx`, `src/lib/link-error.ts`, `src/lib/link-error.test.ts`,
  `e2e/account.spec.ts`
- Modify: `src/data/session.ts`, `src/data/profiles.ts`, `src/auth/AccountButton.tsx`,
  `src/auth/SignInDialog.tsx`, `src/i18n/fr.ts`, `e2e/sign-in.spec.ts`, `README.md`, `docs/architecture.md`

**Interfaces:**
- Produces: `signOut(): Promise<void>` dans `src/data/session.ts`.
- Produces: `saveDisplayName(userId: string, displayName: string): Promise<"saved" | "taken" | "invalid" |
  "failed">` dans `src/data/profiles.ts` : `23505` donne `taken`, `23514` donne `invalid`, le reste `failed`.
- Produces: `hasSignInLinkError(hash: string): boolean` dans `src/lib/link-error.ts`.
- Produces: `AccountDialog({ open, onClose, account, displayName })`.

- [ ] **Step 1: Écrire les tests**

`src/lib/link-error.test.ts` : `#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired`
donne `true` ; `#access_token=abc&type=magiclink` et `""` donnent `false`.

`e2e/account.spec.ts`, sur les trois tailles, connexion par le lien de Mailpit :
- `changes the pseudonym and keeps it after a reload`.
- `refuses a pseudonym already taken, whatever the case` : un second compte connecté dans un autre contexte ;
  le premier essaie le pseudonyme du second en majuscules ; `Ce pseudonyme est déjà pris.`
- `signs the diver out` : après « Se déconnecter » puis rechargement, « Se connecter » est visible.

`e2e/sign-in.spec.ts` : `explains an expired link` : `/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired`
affiche `Ce lien de connexion a expiré ou a déjà servi. Demandez-en un nouveau.` dans la fenêtre de connexion, et
la carte reste affichée.

- [ ] **Step 2: Lancer les tests, constater l'échec**

Run: `npx vitest run src/lib/link-error.test.ts` puis `npm run e2e -- e2e/account.spec.ts`. Expected: FAIL.

- [ ] **Step 3: Implémenter**

- Textes `fr.account` : « Mon compte », « Connecté avec », « Pseudonyme », « Visible par tous, 2 à
  30 caractères. », « Enregistrer », « Pseudonyme enregistré. », « Ce pseudonyme est déjà pris. », « Entre 2 et
  30 caractères, sans espace au début ni à la fin. », « Enregistrement impossible. Réessayez dans un moment. »,
  « Se déconnecter », « Fermer » ; `fr.auth.linkExpired`.
- `AccountButton` connecté : bouton au nom du pseudonyme, qui ouvre `AccountDialog`. Le pseudonyme saisi est
  débarrassé de ses espaces de début et de fin avant l'envoi.
- Lien expiré : le fragment est lu avant que le client Supabase ne l'efface ; la fenêtre de connexion s'ouvre
  avec le message, et le fragment est retiré de l'adresse.
- `README.md` : se déconnecter, changer de pseudonyme. `docs/architecture.md` : clé publique au nouveau format,
  administrateur dans le tableau de bord, limite de 60 écritures en 10 minutes, pseudonyme attribué d'office.

- [ ] **Step 4: Lancer les tests**

Run: `npm run e2e`. Expected: PASS.

- [ ] **Step 5: Vérifier et commiter**

Run: `npm run check` et `supabase test db`. Expected: PASS.
Commit : `Let divers change their pseudonym and sign out`.

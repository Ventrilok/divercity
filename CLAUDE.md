# DiverCity

Carte collaborative des sites de plongée (divercity.me). Un site web statique affiche une carte
bathymétrique et des épingles que tout plongeur inscrit peut créer et modifier, comme sur un wiki.

Le contexte complet est dans `docs/architecture.md`. Lis-le avant toute tâche qui touche à
l'architecture, au schéma de données ou au périmètre.

## Stack

- Front : Vite, TypeScript strict, React 19, MapLibre GL JS avec `react-map-gl`, `pmtiles`.
- Données : Supabase (Postgres, PostGIS, Auth), région Zurich. Pas de serveur applicatif.
- Cartes : fichiers PMTiles statiques générés par `pipeline/` (Python), fonds WMTS swisstopo.
- Hébergement : fichiers statiques sur Infomaniak, déployés par GitHub Actions.
- Tests : Vitest, Playwright pour les parcours de bout en bout.

## Structure

- `src/map/` : carte, couches, choix de la vue, profondeur sous le curseur. Seul dossier qui importe MapLibre.
- `src/pins/` : liste, éditeur, filtres, export des épingles.
- `src/data/` : accès à Supabase. Seul dossier qui importe `@supabase/supabase-js`.
- `src/auth/` : inscription, connexion, session.
- `src/links/` : adresse de la page : écran courant, liens entre écrans, vue de la carte. N'importe que `src/lib/`.
- `src/shell/` : barre du haut, menu de gauche, onglets du téléphone. Prend ses liens dans `src/links/`.
- `src/info/` : pages « À propos », « Contact » et « Mentions légales ».
- `src/screens/` : un fichier mince par écran. Seul dossier, avec `App.tsx`, qui assemble plusieurs fonctionnalités.
- `src/i18n/` : textes de l'interface, un fichier par langue.
- `src/theme/` : couleurs de la charte (`tokens.css`, seule source des couleurs), thème clair ou sombre.
- `src/ui/` : composants d'affichage partagés (icônes, boutons…). N'importe que `src/i18n/` et `src/lib/`.
- `src/lib/` : fonctions pures sans dépendance à React (coordonnées, distances, caps).
- `supabase/migrations/` : schéma et règles RLS en SQL.
- `pipeline/` : préparation des données swissBATHY3D vers PMTiles.

## Commandes

- `npm run check` : lint, types, tests et formatage. À lancer avant de dire qu'une tâche est finie.
- `npm run lint`, `npm run typecheck`, `npm run test`, `npm run format`.
- `pytest pipeline` : tests du pipeline Python.
- `npm run dev` : site en local. Il lui faut `.env.local` (copie de `.env.example`), la pile Supabase locale et les
  tuiles dans `public/tiles/boudry/` (voir `README.md`).
- Un seul test : `npx vitest run <fichier>` ou `npx vitest run -t "<nom>"`.
- `npm run e2e` : Playwright sur téléphone, tablette et ordinateur, pile locale et tuiles en place. Un seul fichier :
  `npx playwright test e2e/<fichier>.spec.ts`, une seule taille : `--project=phone`. Ne jamais lancer deux `e2e` en
  même temps : chacun supprime les épingles de test restantes.
- Base locale : `supabase start`, `supabase db reset` après toute modification de migration, `supabase test db` pour
  les tests SQL de `supabase/tests/`, puis `npm run db:types` pour régénérer les types TypeScript.

## Principes

1. Fais la chose la plus simple qui répond à la demande. Pas d'abstraction, d'option ni de couche « au cas où ».
2. Pas de fonction générique avant le troisième usage réel.
3. Ne touche que les fichiers nécessaires à la tâche. Pas de refactorisation en passant.
4. N'ajoute aucune dépendance sans le demander.
5. Les limites de taille et de complexité sont dans `eslint.config.js`. Si un fichier dépasse, découpe-le.
6. Ne désactive jamais une règle de lint, un test ou une vérification de type pour faire passer la CI.
7. Un comportement ajouté ou corrigé vient avec son test.

## Méthode de travail

- Une amélioration ou une correction correspond à une branche et à une demande de fusion.
- Propose un plan court et attends la validation avant d'écrire du code.
- Garde les demandes de fusion sous 400 lignes modifiées. Au-delà, découpe.
- Le périmètre du MVP est figé. Une idée hors périmètre se note dans la demande de fusion, elle ne se code pas.

## Points sensibles

- Les migrations SQL et les règles RLS sont relues ligne à ligne par le propriétaire. Explique chaque règle dans la demande de fusion.
- Une fusion dans `main` déploie le site et pousse les migrations vers la base hébergée, sans autre validation.
- Aucun secret dans le dépôt : ni clé `service_role`, ni accès SFTP, ni fichier `.env`.
- Les données bathymétriques brutes et les fichiers PMTiles ne vont pas dans Git.
- La mention « Source : Office fédéral de topographie swisstopo » reste visible sur la carte.

## Langue

- Code, identifiants, commentaires et messages de commit : anglais.
- Textes de l'interface : français, toujours dans `src/i18n/`, jamais écrits en dur dans un composant.
- Documentation du dépôt : français.

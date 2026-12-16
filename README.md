# DiverCity

Carte collaborative des sites de plongée, en commençant par Boudry plage (lac de Neuchâtel).
Site : [divercity.me](https://divercity.me)

- Carte bathymétrique avec isobathes tous les mètres, à partir des données swissBATHY3D de swisstopo.
- Épingles posées et corrigées par les plongeurs, sur le modèle d'un wiki.
- Lecture publique, écriture avec un compte.

## Documentation

- [Architecture](docs/architecture.md) : décisions, schéma de données, plan de réalisation.
- [CLAUDE.md](CLAUDE.md) : règles de travail pour Claude Code.

## Développement

```bash
npm install
npm run check   # lint, types, tests, formatage
```

## Voir la carte en local

1. `npm install`.
2. Placer les tuiles dans `public/tiles/neuchatel/` (`isobaths.pmtiles` et `depth.pmtiles`). Soit lancer le pipeline
   avec `--out public/tiles/neuchatel`, soit déplacer les fichiers de `data/neuchatel/`. Ils sont ignorés par Git.
3. Copier `.env.example` vers `.env.local` et lancer la pile locale avec `supabase start` (voir « Base de données
   locale »). Le site en a besoin depuis le bouton de compte : sans `.env.local`, la page reste vide.
4. `npm run dev`, puis ouvrir l'adresse affichée.

Pour le test de bout en bout, installer une fois le navigateur de Playwright avec
`npx playwright install chromium`, puis lancer `npm run e2e`, pile locale lancée. Il construit le site, le sert
sur le port 4173 et le teste sur téléphone, tablette et ordinateur. Sans les tuiles, il échoue et indique de
lancer le pipeline ; sans la pile locale, il indique de lancer `supabase start`. La vérification GitHub le lance
aussi, avec les tuiles servies par divercity.me.
Il inscrit trois plongeurs par taille d'écran (neuf par lancement) puis les connecte par mot de passe ; leurs
sessions et leurs identifiants sont gardés dans `e2e/.auth/`. Les épingles créées par les tests sont supprimées à
la fin de chaque test, même après un délai dépassé, et chaque lancement commence par supprimer les épingles de
test restantes de sa taille d'écran ;
deux `npm run e2e` ne doivent donc jamais tourner en même temps.

Le pipeline de données cartographiques est décrit dans [pipeline/README.md](pipeline/README.md).

## Base de données locale

Prérequis : Docker et la CLI Supabase 3.4.0.

1. `supabase start` lance la pile locale depuis la racine du dépôt. Studio est sur le port 54323 ; les e-mails
   envoyés par l'application arrivent dans Mailpit, sur le port 54324.
2. `supabase test db` exécute les tests SQL de `supabase/tests/`.
3. `supabase db reset` rejoue les migrations ; à lancer après toute modification de migration.
4. `supabase stop` arrête la pile.

## Se connecter en local

Pile locale lancée et `.env.local` en place : `npm run dev`, bouton « Se connecter », puis « Créer un compte » :
pseudonyme (2 à 30 caractères, unique sans tenir compte des majuscules ni des variantes de lettres comme « Ｍ » pleine
largeur), adresse e-mail et mot de passe (8 caractères au moins). La vérification anti-robot utilise la clé de test
de Cloudflare, qui réussit toujours. Le lien de confirmation n'est pas envoyé : il arrive dans Mailpit
(`http://127.0.0.1:54324`). Une fois ouvert, le plongeur est connecté et son pseudonyme remplace le bouton ; ensuite,
adresse et mot de passe suffisent. Un clic sur le pseudonyme ouvre « Mon compte » : on y change de pseudonyme et on
se déconnecte. Un lien expiré ou déjà utilisé ouvre la fenêtre de connexion avec une explication.

« Mot de passe oublié ? », sous le formulaire de connexion, envoie par e-mail (Mailpit en local) un lien à usage
unique : l'ouvrir connecte le plongeur et ouvre « Nouveau mot de passe ». Un compte créé avant les mots de passe,
par l'ancien lien de connexion (celui du propriétaire), n'a pas de mot de passe connu : il reçoit son premier ainsi.

« Mon compte » propose aussi « Supprimer mon compte », après une confirmation. L'adresse, le mot de passe et le
pseudonyme sont effacés et tous les appareils déconnectés ; les épingles et leur historique restent sur la carte,
signés « divers- » suivi d'un numéro. La suppression est définitive.

## Variables du site

Copier `.env.example` vers `.env.local` (ignoré par Git) : `cp .env.example .env.local`. Le site et le test de bout
en bout lisent ce fichier.

- `VITE_SUPABASE_URL` : adresse de l'API Supabase (en local, `http://127.0.0.1:54321`).
- `VITE_SUPABASE_PUBLISHABLE_KEY` : clé publique de l'API, faite pour figurer dans le site (en local, celle
  affichée par `supabase status`).
- `VITE_TURNSTILE_SITE_KEY` : clé de site du contrôle anti-robot Cloudflare Turnstile (en local, la clé de test
  `1x00000000000000000000AA`).

Le fichier d'exemple contient les valeurs de la pile locale.

## Mise en ligne

Une fusion sur `main` ne met rien en ligne. Le site part en ligne quand le propriétaire publie une version sur GitHub :

1. Claude prépare un brouillon de version fixé sur un commit de `main`, numéroté `vMAJEUR.MINEUR.CORRECTIF` (un
   correctif augmente le dernier chiffre, une nouveauté le deuxième), avec des notes en français pour les plongeurs
   (« Nouveautés », « Correctifs »).
2. Le propriétaire relit les notes, les corrige si besoin et clique « Publish release ».
3. La publication rejoue toutes les vérifications sur ce commit, compile le site avec les valeurs en ligne et le
   numéro de version (affiché sur « À propos »), envoie les migrations à la base Supabase en ligne, puis envoie le site
   sur l'hébergement Infomaniak.

Après un échec passager (scénario instable, envoi interrompu), « Re-run jobs » relance la même version. Une version
plus ancienne que la dernière publiée refuse de partir, pour ne pas faire revenir le site en arrière. Une version se
publie toujours comme la dernière (case « Set as latest release » cochée), jamais en pré-version : sinon ce contrôle
la refuse avec un message trompeur (« X is newer than Y ») et rien n'est mis en ligne. Les fichiers de carte (`tiles/`) s'envoient à la main et ne sont jamais effacés par cet
envoi. Une requête de lecture quotidienne empêche la mise en pause du projet Supabase gratuit.

Réglages du dépôt GitHub (Settings, Secrets and variables, Actions) :

- Variables, publiques : `SUPABASE_PROJECT_REF` (identifiant du projet en ligne), `SUPABASE_PUBLISHABLE_KEY`,
  `TURNSTILE_SITE_KEY`, `DEPLOY_TARGET` (`utilisateur@serveur:dossier-du-site`), `DEPLOY_KNOWN_HOSTS` (empreinte
  du serveur, donnée par `ssh-keyscan`).
- Secrets : `SUPABASE_ACCESS_TOKEN` (jeton personnel Supabase), `SUPABASE_DB_PASSWORD` (mot de passe de la base en
  ligne), `DEPLOY_SSH_KEY` (clé privée réservée au déploiement ; sa clé publique est autorisée sur l'hébergement).

## Sources des données

Données bathymétriques et fonds de carte : Office fédéral de topographie swisstopo.

Glyphes des étiquettes : Noto Sans Regular, signes 0 à 255, tirés de protomaps/basemaps-assets, licence SIL Open
Font License 1.1 (`public/fonts/OFL.txt`).

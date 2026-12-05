# Étape 3, Supabase : conception

Date : 5 décembre 2026. Mandat du propriétaire : réalisation autonome, plan envoyé sans attendre de validation.
Arrêt fixe : les migrations et les règles RLS sont relues ligne à ligne par le propriétaire avant toute fusion.

## Intention

Poser la base de données des épingles et l'inscription, sur l'ordinateur du propriétaire. Un visiteur sans compte
pourra lire les épingles, jamais les écrire. Un plongeur inscrit par lien e-mail pourra les écrire, et chaque
changement laissera une trace restaurable. L'étape 4 construit l'interface des épingles sur cette base.

## Objectifs

- Projet Supabase local (CLI et Docker) : schéma en migrations SQL, règles RLS, déclencheurs d'historique.
- Quatre tables : `sites` (Boudry), `profiles`, `pins`, `pin_revisions`, comme dans `docs/architecture.md`.
- Inscription et connexion par lien magique, protégées par le CAPTCHA Cloudflare Turnstile.
- Sur le site : bouton de compte, fenêtre de connexion, fenêtre « Mon compte » (pseudonyme, déconnexion).
- Un test par règle RLS, lancé par la CI à chaque demande de fusion.
- Résultat vérifiable : lecture anonyme possible, écriture anonyme refusée.

## Hors périmètre

- Interface des épingles (liste, éditeur, carte) : étape 4. Lien direct, distance, GPS : étape 5.
- Projet Supabase en ligne : il existe (Zurich), mais les migrations y seront appliquées à l'étape 7, avec les
  vraies clés CAPTCHA, l'expéditeur d'e-mails et les modèles d'e-mail du tableau de bord.
- Mention de Cloudflare dans la politique de confidentialité : étape 6.
- Suppression de son compte par le plongeur lui-même, choix de la langue : après le MVP.

## À éviter absolument

- Une écriture possible sans compte, ou une suppression physique d'épingle par un plongeur.
- Un auteur ou une date falsifiable par le client : ils sont posés par la base.
- Une adresse e-mail lisible par un autre que son titulaire.
- Un changement d'épingle sans ligne d'historique.
- Une clé autre que la clé publique dans le site, un secret dans le dépôt.

## Maquette jetable, mesurée le 5 décembre 2026

Projet jetable hors du dépôt, Supabase CLI 3.4.0, Docker 29.10, Postgres 17.12, supabase-js 2.119.2.

| Mesure | Résultat |
| --- | --- |
| Premier démarrage, images comprises | 46 s, 5 Go d'images ; 3,9 Go sans les journaux (désactivés) |
| Démarrage suivant | 5,3 s ; base seule (ce que lance la CI) : 2,1 s |
| Tests pgTAP (`supabase test db`) | Fonctionnent, image `pg_prove` de 78 Mo ; PostGIS disponible |
| Demande de lien sans jeton CAPTCHA | Refusée, 400 « no captcha_token found » |
| Avec le jeton de test Turnstile | Lien reçu dans Mailpit, ouvert : session ouverte sur `http://localhost:5173/` |
| Widget Turnstile de test, Chromium sans écran | Jeton obtenu en 1,7 s, ordinateur et téléphone |
| Déclencheur sur `auth.users` | Accepté ; le profil « Plongeur 1ed37c47 » est créé à l'inscription |
| Auteur envoyé par le client | Refusé, 403 « permission denied » |
| Suppression douce par un plongeur | 204 ; échoue si le plongeur ne peut plus lire la ligne supprimée (voir RLS) |
| Quatrième écriture au-delà d'une limite de trois | 429, code `PT429` |
| Anonyme : lecture, écriture, historique | 200 sans les épingles supprimées ; 401 ; 401 |
| Restauration d'une version | `jsonb_populate_record` rend l'épingle d'origine, point compris |

## Approches considérées

1. **Supabase local, tests pgTAP en SQL (retenue).** Les règles se testent dans la base, rôle par rôle, et la
   CI lance la base seule. Pas de dépendance npm de test.
2. Tests RLS en TypeScript avec supabase-js contre la pile complète : plus lents, et toute la pile en CI.
3. Fonctions SQL pour chaque écriture (créer, modifier, supprimer) au lieu de règles RLS : plus de code à relire,
   et l'architecture prévoit l'écriture directe dans les tables sous RLS.

## Schéma

`geography` vient de PostGIS, installé dans le schéma `extensions` comme le veut Supabase.

| Table | Colonnes |
| --- | --- |
| `sites` | `id text` (`boudry`, minuscules, chiffres, tirets), `name`, `lake`, `lake_level_m numeric(6,2)`, `bounds geography(Polygon, 4326)`, `tiles_url` |
| `profiles` | `id uuid` = compte (supprimé avec lui), `display_name` 2 à 30 caractères, unique sans tenir compte des majuscules, `locale` deux lettres, `fr` par défaut |
| `pins` | `id uuid`, `site_id`, `name` 1 à 80 caractères, `type`, `geom geography(Point, 4326)`, `depth_m numeric(4,1)` > 0, `depth_source`, `note` jusqu'à 2 000 caractères, `created_by`, `updated_by`, `created_at`, `updated_at`, `deleted_at` |
| `pin_revisions` | `id bigint`, `pin_id`, `action` (`create`, `update`, `delete`), `snapshot jsonb`, `changed_by`, `changed_at` |

- `type` : `wreck`, `structure`, `relief`, `fauna_flora`, `landmark`, `hazard`, `other` (épave, structure,
  relief, faune ou flore, repère, danger, autre). `depth_source` : `model` ou `measured`, présent si et
  seulement si `depth_m` l'est.
- Noms et pseudonymes sans espace au début ni à la fin, sans caractère de contrôle ni caractère invisible : tous
  ceux que la norme Unicode déclare ignorables, plus le blanc braille. Les emoji qui en contiennent sont refusés.
- `created_by`, `updated_by`, `changed_by` pointent vers `profiles` et deviennent vides si le compte est
  supprimé : l'épingle reste, l'auteur disparaît. Vide veut aussi dire « administrateur ».
- Boudry : `boudry`, « Boudry plage », « Lac de Neuchâtel », 429,30 m (provisoire), emprise LV95 du pipeline
  (E 2 556 400 à 2 557 600, N 1 199 300 à 1 201 300) convertie en WGS84, `/tiles/boudry`. Insérée par une
  migration, car le site en ligne en a besoin.

## Droits d'accès

Les droits de table (`grant`) disent qui peut lire ou écrire quelles colonnes ; les règles RLS disent quelles
lignes. Tous les droits par défaut de Supabase sur ces tables sont retirés puis redonnés un par un.

| Table | Visiteur (`anon`) | Plongeur (`authenticated`) |
| --- | --- | --- |
| `sites` | Lit tout | Lit tout |
| `profiles` | Lit tout | Lit tout ; modifie `display_name` et `locale` de son propre profil |
| `pins` | Lit les épingles non supprimées | Lit tout ; crée (`site_id`, `name`, `type`, `geom`, `depth_m`, `depth_source`, `note`) ; modifie les épingles non supprimées (mêmes colonnes sans `site_id`, plus `deleted_at`) ; remet en ligne une épingle qu'il a lui-même supprimée |
| `pin_revisions` | Rien | Lit tout |

- Personne ne supprime une ligne par l'API ; aucune écriture dans `sites` ni `pin_revisions` par l'API.
- Un plongeur lit aussi les épingles supprimées : sinon Postgres refuse la suppression douce, la ligne modifiée
  devant rester lisible par celui qui la modifie. Il lit déjà leur historique ; le site les filtre.
- Une épingle supprimée ne se modifie plus. Le plongeur qui l'a supprimée peut la remettre en ligne, sans limite
  de temps ; les autres plongeurs ne le peuvent pas. L'administrateur peut toujours la restaurer.
- L'adresse e-mail reste dans `auth.users`, que l'API n'expose pas.

## Déclencheurs

1. `limit_pin_writes`, avant chaque écriture d'épingle : au-delà de 60 écritures du même compte en 10 minutes,
   refus avec le code `PT429` (réponse HTTP 429).
2. `stamp_pin`, avant : pose `created_by`, `created_at` à la création, `updated_by`, `updated_at` toujours, avec
   le compte de la session (vide pour l'administrateur). `deleted_at` vaut l'heure de la base à la suppression.
   Refuse qu'un plongeur modifie une épingle qui reste supprimée : il peut seulement la remettre en ligne.
3. `record_pin_revision`, après : écrit l'action, l'épingle complète en JSON et l'auteur dans `pin_revisions`.
4. `create_profile`, après l'inscription dans `auth.users` : profil « Plongeur » suivi de 8 caractères de
   l'identifiant du compte.

Les fonctions 3 et 4 écrivent dans des tables fermées aux clients : elles s'exécutent avec les droits de leur
propriétaire (`security definer`), chemin de recherche vide, noms qualifiés.

## Administration

L'administrateur est le propriétaire du projet Supabase, depuis le tableau de bord : pas de rôle administrateur
dans le site ni dans la base au MVP. `docs/administration.md` donne, testées : la requête qui liste l'historique
d'une épingle, celle qui restaure une version, et le blocage d'un compte (menu Authentification).

## Connexion

- `signInWithOtp` avec l'adresse e-mail et le jeton Turnstile ; compte créé au premier lien. Lien seul dans
  l'e-mail, modèle français dans `supabase/templates/magic-link.html`.
- Le lien ouvre une session dans le navigateur où il est ouvert (flux implicite, réglage par défaut de
  supabase-js). La session reste sur l'appareil jusqu'à « Se déconnecter ».
- Clé publique au nouveau format (`sb_publishable_…`), qui joue le rôle de l'ancienne clé `anon`.
- Variables du site : `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_TURNSTILE_SITE_KEY`.
  `.env.example` donne les valeurs locales, à copier dans `.env.local` (ignoré par Git).
- Clés de test Turnstile de Cloudflare dans le dépôt (publiques, toujours acceptées) ; les vraies à l'étape 7.
- Le script Turnstile n'est chargé qu'à l'ouverture de la fenêtre de connexion : la carte seule ne contacte
  toujours que swisstopo.

## Interface

```
Ordinateur, tablette                              Téléphone
┌──────────────────────────────────────────────┐  ┌────────────────────────────┐
│ [Bathymétrie|Photo|Carte]     [Se connecter] │  │[Bathy][Photo aér.][Carte n]│
│                                              │  │             [Se connecter] │
│                  carte                       │  │           carte            │
```

- Bouton de compte en haut à droite, 44 px de haut ; sur téléphone, sous le choix de la vue. Connecté, il
  affiche le pseudonyme.
- Fenêtre « Connexion » : adresse e-mail, widget Turnstile, « Recevoir le lien » (actif quand le widget a validé),
  puis « Lien envoyé à … Ouvrez-le sur cet appareil pour vous connecter. »
- Lien expiré ou déjà utilisé (un antivirus de messagerie peut l'ouvrir avant le plongeur) : « Ce lien de
  connexion a expiré ou a déjà servi. Demandez-en un nouveau. »
- Fenêtre « Mon compte » : adresse de connexion (visible du seul titulaire), pseudonyme modifiable,
  « Enregistrer », « Se déconnecter ». Pseudonyme pris ou invalide : message sous le champ.
- Fenêtres modales natives (`<dialog>`), fermeture par Échap ou « Fermer », textes dans `src/i18n/fr.ts`.

## Tests

- pgTAP dans `supabase/tests/`, un fichier par sujet : chaque ligne du tableau des droits, en visiteur, en
  plongeur et en autre plongeur ; colonnes interdites ; déclencheurs ; contraintes ; requête de restauration.
- CI : nouvelle tâche « Base de données » : CLI 3.4.0, `supabase db start`, `supabase test db`.
- Playwright, en local, base lancée : depuis la page du site, un visiteur lit `sites` et `pins` et reçoit 401
  en écriture ; connexion par le lien lu dans Mailpit ; changement de pseudonyme ; déconnexion. Trois tailles.
- Sans base locale, les tests de bout en bout échouent avec un message qui dit de lancer `supabase start`.

## Réception

- `supabase test db` vert ; la tâche « Base de données » verte en CI.
- `npm run e2e` vert sur téléphone, tablette et ordinateur, base locale lancée.
- Relecture ligne à ligne des migrations et des règles par le propriétaire, puis fusion.

## Découpage

| Demande de fusion | Contenu |
| --- | --- |
| 3 | Cette conception et le plan |
| 3a | Configuration locale, modèle d'e-mail, `sites` et Boudry, `profiles`, tâche CI, tests |
| 3b | `pins`, `pin_revisions`, déclencheurs d'auteur et d'historique, tests |
| 3c | Limite d'écriture, `docs/administration.md`, test « lecture anonyme, écriture refusée » |
| 3d | supabase-js, client, types générés, variables, bouton de compte, connexion, Turnstile, test |
| 3e | « Mon compte » : pseudonyme, déconnexion, documentation |

## Dépendances

- `@supabase/supabase-js` 2.119.2, déjà approuvée avec la pile (9 paquets, 9,2 Mo installés).
  Version de deux semaines plutôt que la 2.120.0 du 30 novembre.
- Supabase CLI 3.4.0 et Docker, installés sur le poste ; action GitHub officielle `supabase/setup-cli` en CI.
- Script Turnstile chargé depuis `challenges.cloudflare.com`, sans paquet npm.

## Décisions

Prises par Claude, à corriger par le propriétaire :

- Pseudonyme attribué d'office, modifiable ; lien seul, sans code (questions posées le 5 décembre).
- Limite de 60 écritures d'épingle par compte en 10 minutes.
- Bornes des champs : nom 1 à 80, note 2 000, pseudonyme 2 à 30 caractères ; profondeur au décimètre.
- Pas de contrôle de position dans l'emprise du site : une épingle de parking ou de mise à l'eau reste possible.
- Configuration locale réduite aux réglages modifiés ; temps réel, stockage, fonctions et journaux désactivés.
- Le fichier de types généré par la CLI est exclu du lint et du formatage : il n'est pas écrit à la main.
- La « pile locale expérimentale » proposée par la CLI n'est pas utilisée.

## Laissé au développeur

- Noms des fichiers de migration et de test, ordre des tests, découpage des composants.
- Messages d'erreur techniques, tant que l'interface montre les textes de `src/i18n/`.

## Points ouverts, hors de cette étape

- Étape 7 : appliquer les migrations en ligne, vraies clés Turnstile, expéditeur d'e-mails, modèles d'e-mail
  français dans le tableau de bord (en ligne, la confirmation d'adresse envoie un autre modèle).
- Étape 6 : Turnstile (Cloudflare) dans la politique de confidentialité.

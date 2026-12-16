# DiverCity : architecture

Version condensée du document d'architecture, à l'usage du développement. État au 6 décembre 2026.

## Résumé

Un site web statique hébergé sur Infomaniak affiche la carte bathymétrique et lit les épingles dans Supabase
(région Zurich). Aucun serveur applicatif n'est à écrire ni à maintenir.

| Décision | Choix retenu |
| --- | --- |
| Produit | DiverCity, site web, pas d'application mobile |
| Modèle | Carte commune par site, de type wiki, pour des plongeurs individuels |
| Adresse | divercity.me |
| Langue | Français au lancement, textes extraits pour ajouter d'autres langues ensuite |
| Front | Vite, TypeScript, React 19, MapLibre GL JS |
| Données utilisateur | Supabase : Postgres avec PostGIS, Auth, Storage plus tard |
| Région des données | Zurich (eu-central-2) |
| Données de carte | Fichiers PMTiles statiques, générés à partir de swissBATHY3D |
| Niveau de référence du lac | Fixe, repris de swisstopo, un par lac |
| Fond de carte | WMTS swisstopo : photo aérienne et carte nationale |
| Hébergement | Hébergement web Infomaniak |
| Code source | Dépôt GitHub, déploiement par GitHub Actions |

## Périmètre du MVP

- Un seul site de plongée, Boudry plage, avec isobathes tous les mètres.
- Lecture publique : la carte et les épingles se consultent sans compte.
- Écriture de type wiki : tout plongeur inscrit peut créer, modifier, déplacer et supprimer n'importe quelle épingle,
  et annuler ses propres suppressions.
- Inscriptions ouvertes : adresse e-mail confirmée, mot de passe et pseudonyme choisi. Chaque plongeur peut supprimer
  son compte ; ses épingles restent.
- Historique de chaque modification, avec restauration à la main par l'administrateur.
- Choix de la vue : bathymétrie, photo aérienne, carte nationale.
- Outils de repérage : lien direct vers une épingle, distance et cap entre deux points, position GPS.
- Interface en français, prête pour d'autres langues, adaptée au téléphone, à la tablette et à l'ordinateur.
- Filtres par type et export en CSV et GeoJSON.

## Fonctionnalités par étape

Une fonctionnalité entre si elle aide à trouver un point sous l'eau ou à faire confiance à une épingle.

| Fonctionnalité | Étape |
| --- | --- |
| Carte bathymétrique, isobathes étiquetées | MVP |
| Profondeur et coordonnées sous le curseur | MVP |
| Choix de la vue : bathymétrie, photo aérienne, carte nationale | MVP |
| Consultation sans compte | MVP |
| Inscription et connexion par e-mail et mot de passe, mot de passe oublié, suppression du compte | MVP |
| Épingles en mode wiki : créer, modifier, déplacer, supprimer, annuler sa suppression | MVP |
| Historique des modifications, sans écran : restauration par l'administrateur | MVP |
| Filtres par type et export CSV, GeoJSON | MVP |
| Lien direct vers une épingle ou une vue | MVP |
| Distance et cap magnétique entre deux points | MVP |
| Ma position sur la carte | MVP |
| Interface multilingue | Juste après |
| Tracé de parcours : cap, distance et profondeurs par tronçon, distance totale | Juste après |
| Recherche d'épingle par nom | Juste après |
| Signalement d'une épingle | Juste après |
| Confirmation « vu le… » | Plus tard |
| Écran d'historique et restauration par les contributeurs | Plus tard |
| Profil de profondeur le long d'un trait | Plus tard |
| Photos sur les épingles | Plus tard |
| Carte imprimable | Plus tard |
| Commentaires par épingle | Plus tard |
| Visibilité restreinte des épingles sensibles | Plus tard, au premier cas |
| Lacs entiers, ajout d'un lac sans code ; sites en mode wiki (nom et point d'entrée) | Juste après |
| Consultation hors ligne | Plus tard |
| Sites sans bathymétrie publiée, bathymétrie relevée au sonar | Bien plus tard |
| Carnet de plongée, planification, météo, profils sociaux, messagerie | Écarté |

Deux précisions de calcul pour la distance et le cap :

- Le cap affiché est magnétique : le cap géographique est corrigé de la déclinaison locale.
- La distance est donnée à plat et le long du fond. Sur un tombant, la seconde est nettement plus longue ; elle se
  calcule avec les profondeurs lues sur la carte.

## Vue d'ensemble

Le navigateur parle directement à trois services, sans serveur applicatif.

```mermaid
flowchart TD
  B[Navigateur : React, MapLibre GL JS]
  I[Infomaniak : site statique et fichiers PMTiles]
  S[Supabase, Zurich : Auth, Postgres, PostGIS, RLS]
  T[swisstopo : WMTS photo aérienne et carte nationale]
  P[Pipeline Python, sur le poste de travail]
  C[Dépôt GitHub et GitHub Actions]
  B -->|fichiers statiques| I
  B -->|épingles, session| S
  B -->|fonds de carte| T
  P -->|PMTiles, SFTP| I
  C -->|site compilé| I
  C -->|migrations SQL| S
```

Le pipeline et la CI ne servent qu'à la préparation et au déploiement. Aucun n'est sollicité quand la carte est utilisée.

## Front

Une application monopage compilée en fichiers statiques : une carte plein écran et un panneau pour les épingles.

| Brique | Choix |
| --- | --- |
| Outil de build | Vite |
| Langage | TypeScript strict, types générés depuis le schéma Supabase |
| Interface | React 19 |
| Carte | MapLibre GL JS avec `react-map-gl` |
| Lecture PMTiles | Bibliothèque `pmtiles` |
| Accès Supabase | `@supabase/supabase-js` |
| Traductions | Fichier de textes français au MVP, `react-i18next` avec la deuxième langue |
| Tests | Vitest, Playwright |

Structure du code :

- `src/map/` : initialisation MapLibre, couches (fond, relief, isobathes, épingles), choix de la vue, lecture de la
  profondeur sous le curseur.
- `src/pins/` : liste, éditeur, filtres, export.
- `src/data/pins-repository.ts` : seul module qui parle à Supabase pour les épingles. Il expose `list`, `create`,
  `update`, `remove`.
- `src/auth/` : inscription, connexion et session.
- `src/i18n/` : un fichier de textes par langue. Seule l'interface est traduite ; le contenu des épingles reste dans
  la langue de son auteur.
- `src/lib/coords.ts` : conversions LV95 et WGS84.

La carte travaille en WGS84 (Web Mercator), comme MapLibre et les tuiles swisstopo. Les coordonnées LV95 sont
calculées pour l'affichage et l'export.

Le site est adaptatif : une seule version, utilisable sur téléphone, tablette et ordinateur.

| Écran | Mise en page |
| --- | --- |
| Ordinateur | Carte à gauche, panneau des épingles à droite, toujours visible |
| Tablette | Carte plein écran, panneau repliable sur le côté |
| Téléphone | Carte plein écran, panneau en tiroir qui monte du bas, boutons assez grands pour le doigt |

- Gestes tactiles gérés par MapLibre. Un appui long ou un clic droit ouvre un menu : ajouter, mesurer,
  partager ; sur une épingle : modifier, supprimer, mesurer, partager.
- Sur écran tactile, la profondeur s'affiche au point touché.
- La position GPS demande l'accord du navigateur et une connexion HTTPS.
- Chaque étape est vérifiée sur les trois tailles d'écran, avec un test Playwright par taille.

## Données cartographiques

Les données de carte sont préparées une fois sur un poste de travail, puis servies comme fichiers statiques.
Elles ne passent pas par Supabase.

| Couche | Source | Format servi | Usage |
| --- | --- | --- | --- |
| Isobathes | swissBATHY3D, grille 1 m | PMTiles vectoriel | Courbes et étiquettes de profondeur, pas adapté au zoom |
| Profondeur | swissBATHY3D | PMTiles raster, terrain-RGB | Profondeur sous le curseur et à la pose d'une épingle, ombrage |
| Photo aérienne | swisstopo SWISSIMAGE | WMTS en direct | Fond satellite des rives |
| Carte nationale | swisstopo | WMTS en direct | Fond topographique |

Pipeline de préparation, en Python :

1. Assembler les tuiles ASCII de swissBATHY3D en un raster unique.
2. Convertir l'altitude en profondeur avec le niveau de référence du lac, stocké dans `lakes.lake_level_m`.
3. Extraire les isobathes tous les mètres, avec un attribut `depth` et un attribut `rank` (1, 5 ou 10 m).
4. Reprojeter de LV95 (EPSG:2056) vers WGS84.
5. Générer les tuiles vectorielles avec tippecanoe, sortie PMTiles.
6. Générer les tuiles terrain-RGB, sortie PMTiles.

Le pipeline prend un lac et une emprise en paramètres. Ajouter un site revient à relancer le script et à déposer
deux fichiers.

## Supabase

Six tables. La carte d'un lac est commune à tous les plongeurs ; il n'y a pas de notion de projet.

| Table | Colonnes principales | Rôle |
| --- | --- | --- |
| `lakes` | `id`, `name`, `lake_level_m`, `bounds`, `tiles_url` | Un lac, son niveau de référence, son emprise et ses fichiers de carte |
| `sites` | `id`, `lake_id`, `name`, `entry`, `created_by`, `updated_by`, `created_at`, `updated_at`, `deleted_at` | Un site de plongée : un nom et un point d'entrée sur un lac |
| `site_revisions` | `id`, `site_id`, `action`, `snapshot`, `changed_by`, `changed_at` | Une ligne par création, modification ou suppression de site |
| `pins` | `id`, `site_id`, `name`, `type`, `geom`, `depth_m`, `depth_source`, `note`, `created_by`, `updated_by`, `created_at`, `updated_at`, `deleted_at` | Une épingle de la carte commune |
| `pin_revisions` | `id`, `pin_id`, `action`, `snapshot`, `changed_by`, `changed_at` | Une ligne par création, modification ou suppression |
| `profiles` | `id`, `display_name`, `locale`, `account_deleted` | Pseudonyme public et langue de chaque inscrit ; reste, renommé « divers-N », quand le compte est supprimé |

Détails du modèle :

- `geom` est un point PostGIS en WGS84 (`geography(Point, 4326)`).
- `type` est une énumération : épave, structure, relief, faune ou flore, repère, danger, autre.
- Le lac d'un site est calculé par la base : le plus petit lac dont l'emprise couvre le point d'entrée. Un site
  hors de tout lac (une rivière, par exemple) n'a pas de lac.
- Le nom d'un site est unique sur son lac, sans tenir compte des majuscules, des accents ni des lettres d'apparence
  identique. Les sites hors de tout lac partagent un seul espace de noms pour toute la Suisse. Pseudonymes, noms d'épingle et noms de site suivent les mêmes règles de caractères.
- Une épingle en ligne appartient à un site en ligne : un site qui a des épingles en ligne ne se supprime pas.
- `depth_source` vaut `model` (profondeur lue sur la carte) ou `measured` (profondeur relevée en plongée).
- Une suppression remplit `deleted_at` au lieu d'effacer la ligne.
- Un déclencheur écrit dans `pin_revisions` l'état complet de l'épingle (`snapshot`, en JSON) à chaque changement.
  Il doit exister dès la première épingle.
- Pas d'écran d'historique dans le MVP. L'administrateur restaure une version par une requête SQL.

Droits d'accès (RLS), activés sur toutes les tables :

- `lakes` : lecture publique, écriture réservée à l'administrateur.
- `sites` : lecture publique des sites non supprimés. Création et modification pour tout utilisateur connecté.
  Aucune suppression physique ; une suppression est définitive pour les plongeurs, seul l'administrateur peut
  revenir dessus. Un compte supprimé n'écrit plus rien.
- `pins` : lecture publique des épingles non supprimées. Création et modification pour tout utilisateur connecté.
  Aucune suppression physique. Une épingle supprimée ne revient que par le plongeur qui l'a supprimée, ou par
  l'administrateur. Un compte supprimé n'écrit plus rien, même avec un jeton encore valable.
- `pin_revisions` et `site_revisions` : lecture pour les utilisateurs connectés, écriture par le déclencheur
  uniquement.
- `profiles` : pseudonyme lisible par tous, modifiable par son propriétaire tant que son compte existe. L'adresse
  e-mail n'est jamais exposée.

Authentification :

- Inscriptions ouvertes : adresse e-mail, mot de passe de 8 caractères au moins et pseudonyme. L'adresse est
  confirmée par un lien envoyé par e-mail avant la première connexion.
- Connexion par adresse e-mail et mot de passe. « Mot de passe oublié » envoie un lien pour en choisir un nouveau.
  Les messages sont les mêmes qu'une adresse ait un compte ou non.
- Protection contre les robots (CAPTCHA de Supabase Auth) à l'inscription, à la connexion et à chaque demande de
  lien.
- Limite d'écriture : 60 modifications d'épingle, et 60 de site, par compte en 10 minutes. Elle est vérifiée à
  chaque requête : une requête qui ferait dépasser les 60 est refusée en entier, sans qu'aucune de ses
  modifications soit gardée.
- Le plongeur choisit son pseudonyme à l'inscription et peut le changer dans « Mon compte ». Il est unique, sans
  tenir compte des majuscules ni des variantes de lettres (« Ｍarin » pleine largeur vaut « Marin ») ; les noms
  qui commencent par « divers- » sont réservés aux comptes supprimés.
- « Supprimer mon compte » efface l'adresse, le mot de passe et les sessions. Le profil reste, renommé « divers-N »
  (un numéro par compte supprimé) : épingles et historique gardent leur auteur sans plus désigner personne, et
  aucune ligne d'historique n'est ajoutée. Une fonction de la base supprime le compte de la session qui l'appelle,
  et lui seul : aucune clé `service_role` dans le site.
- L'administrateur n'a pas de rôle dans l'application : il agit depuis le tableau de bord Supabase (requêtes SQL
  pour restaurer une épingle, blocage d'un compte).
- La clé publique, au nouveau format (`sb_publishable_…`, qui remplace la clé `anon`), est dans le code du site.
  La sécurité repose sur les règles RLS.

Le schéma et les règles vivent dans le dépôt, en migrations SQL appliquées avec la CLI Supabase.

## Hébergement et déploiement

| Élément | Où | Comment |
| --- | --- | --- |
| Site (HTML, JS, CSS) | Hébergement web Infomaniak | Dossier `dist/` produit par Vite, envoyé par SFTP ou rsync sur SSH |
| Fichiers PMTiles | Même hébergement, dossier `tiles/` | Envoyés à la main après chaque génération |
| Base, authentification | Supabase, projet en région Zurich | Migrations SQL appliquées avec la CLI |
| Code source | Dépôt GitHub | GitHub Actions compile et déploie à chaque publication de version |

À vérifier sur l'hébergement avant l'étape 7 :

- Le serveur répond aux requêtes partielles (`Range`) sur les fichiers `.pmtiles`.
- Un accès SSH ou SFTP est disponible pour le déploiement automatique.
- Le domaine divercity.me est rattaché à l'hébergement, HTTPS actif.

L'offre gratuite de Supabase met le projet en pause après une semaine sans activité. Un workflow GitHub Actions
fait chaque jour une requête de lecture sur la base pour l'éviter. Dans un dépôt public, GitHub désactive les
workflows planifiés après 60 jours sans activité dans le dépôt et prévient par e-mail avant.

## Sécurité, données personnelles, licences

| Sujet | Mesure |
| --- | --- |
| Accès aux données | RLS sur chaque table. Test : une requête anonyme lit les épingles mais ne peut rien écrire |
| Clés | Seule la clé publique est dans le site. La clé `service_role` reste dans les secrets GitHub |
| Inscriptions | Ouvertes, adresse confirmée par e-mail, avec CAPTCHA ; écritures limitées à 60 par compte en 10 minutes |
| Vandalisme et erreurs | Historique complet, suppression réversible, restauration par l'administrateur |
| Épingles sensibles | Aucune restriction dans le MVP. Un champ `visibility` s'ajoutera au premier cas |
| Licence des épingles | CC BY-SA 4.0, annoncée dans les conditions d'utilisation acceptées à l'inscription |
| Sauvegarde | Export SQL hebdomadaire par la CLI |
| Pages légales | Politique de confidentialité conforme à la nLPD, conditions d'utilisation, mention que les données sont indicatives et ne remplacent pas la planification d'une plongée |
| Sources | La mention « Source : Office fédéral de topographie swisstopo » figure en permanence sur la carte |

## Étapes de réalisation

Une étape correspond à une branche et à une demande de fusion. Le résultat vérifiable est le critère d'acceptation.

| Étape | Contenu | Résultat vérifiable |
| --- | --- | --- |
| 1. Données | Script Python : swissBATHY3D vers PMTiles (isobathes et terrain-RGB) pour Boudry | Deux fichiers `.pmtiles` ouverts dans le visualiseur PMTiles |
| 2. Carte | Projet Vite, MapLibre, couches, étiquettes, profondeur sous le curseur, choix de la vue | Carte qui fonctionne en local, sans épingles |
| 3. Supabase | Projet à Zurich, migrations, RLS, déclencheur d'historique, inscription par lien magique avec CAPTCHA (remplacée le 6 décembre par adresse et mot de passe) | Lecture anonyme possible, écriture anonyme refusée |
| 4. Épingles | Création, édition, déplacement, suppression réversible, liste, filtres, export | Un second compte modifie une épingle, la version précédente est dans l'historique |
| 5. Outils de repérage | Lien direct vers une épingle ou une vue, distance et cap entre deux points, position GPS | Un lien reçu par message ouvre la carte sur l'épingle ; la distance mesurée correspond à celle de map.geo.admin.ch |
| 6. Pages légales | Politique de confidentialité, conditions d'utilisation, mention des sources | Pages en ligne, liées depuis « À propos » et le formulaire d'inscription |
| 7. Finition | Mise en ligne sur divercity.me, GitHub Actions pour le déploiement et la requête quotidienne anti-pause, test de bout en bout sur trois tailles d'écran, sauvegarde hebdomadaire | Site en ligne, déploiement sur fusion, test vert sur téléphone, tablette et ordinateur |

## Décisions ouvertes

- Valeur exacte du niveau de référence du lac de Neuchâtel chez swisstopo, à reporter dans `lakes.lake_level_m`.
  La valeur provisoire est 429.3 m.
- Licence du code de ce dépôt.

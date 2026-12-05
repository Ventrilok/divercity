# Étape 4, épingles : conception

Date : 5 décembre 2026. Mandat du propriétaire : choix d'interface faits par Claude, captures montrées ensuite,
plan envoyé sans attendre de validation.

## Intention

Les plongeurs posent et entretiennent les épingles du site comme un wiki ; tout le monde les consulte, les filtre
et les exporte. L'étape s'appuie sur la base de l'étape 3 telle quelle. Résultat vérifiable, repris de
l'architecture : un second compte modifie une épingle, et la version précédente est dans l'historique.

## Objectifs

1. Voir les épingles sur la carte et dans un panneau, sur téléphone, tablette et ordinateur.
2. Ouvrir la fiche d'une épingle : nom, type, profondeur et sa source, coordonnées LV95, note, dernière
   modification (date et pseudonyme).
3. Filtrer par type ; la carte et la liste suivent le même filtre.
4. Exporter les épingles affichées en CSV et en GeoJSON.
5. Plongeur connecté : créer, modifier, déplacer et supprimer une épingle, puis remettre en ligne ses propres
   suppressions.
6. Finitions reportées de l'étape 3 : plus de « Se connecter » affiché un instant à un plongeur connecté, fenêtres
   du compte écartées des bords sur téléphone, message d'erreur du pseudonyme sous son champ.

## Hors périmètre

- Lien direct vers une épingle, distance et cap, position GPS : étape 5.
- Écran d'historique et restauration d'une version par les plongeurs : plus tard (architecture).
- Mise à jour en direct des changements des autres : les épingles se rechargent à l'ouverture de la page et après
  chaque écriture.
- Recherche par nom et signalement : « juste après » le MVP.
- Connexion par mot de passe : question du propriétaire, hors MVP.
- Aucune migration SQL, aucune dépendance nouvelle.

## À éviter absolument

- Écraser sans le dire la modification d'un autre plongeur.
- Perdre une saisie sur une erreur : le formulaire reste rempli.
- Montrer une épingle supprimée hors de « Mes suppressions ».
- Un export qui exécute une formule dans un tableur : un nom comme `=LIEN(…)` vient d'un autre plongeur.
- Un contrôle sans libellé, ou plus petit que 44 px sur écran tactile.
- Cacher la mention « Source : Office fédéral de topographie swisstopo ».
- Un texte français écrit dans un composant.

## Mesures du 5 décembre 2026, base locale

- Position : en JSON ordinaire, l'API renvoie l'EWKB hexadécimal, par exemple
  `0101000020E6100000522AE109BD7E1B402A8D98D9E7794740` pour `SRID=4326;POINT(6.873768 46.952388)`. Une conversion
  en JSON dans la requête est refusée (`cannot cast type geography to json`). Avec `Accept: application/geo+json`,
  l'API renvoie une `FeatureCollection`, mais les autres colonnes perdent leur type.
- Date de modification : renvoyée au millionième de seconde (`2026-12-05T06:37:41.209274+00:00`). Un filtre
  d'égalité avec ce texte exact retrouve la ligne.
- Pseudonyme du dernier auteur : `updated_by` référence `profiles`, lisible par tous ; la requête des épingles
  l'obtient par jointure (`profiles!pins_updated_by_fkey(display_name)`).
- Historique : les plongeurs connectés lisent `pin_revisions` (règle « Divers read history »), un instantané
  complet par écriture.
- La carte suit la taille de son conteneur (MapLibre observe le conteneur) : ouvrir ou fermer le panneau la
  redimensionne sans code.

## Approches considérées

1. **Marqueurs HTML de react-map-gl, un bouton par épingle (retenu).** Nom accessible, clavier, clic ; Playwright
   les trouve par leur nom. Limite : quelques centaines d'épingles, largement assez pour un site.
2. Couche MapLibre dessinée sur la carte : tient des milliers de points, mais ni clavier ni lecteur d'écran, et les
   tests doivent viser des pixels.
3. Vue SQL qui renvoie latitude et longitude : un décodage de moins côté site, mais une migration de plus à relire
   ligne à ligne pour remplacer une fonction pure de quelques lignes.

Lecture de la position : JSON ordinaire, et une fonction pure qui lit le point dans l'EWKB.

## Organisation du code

- `src/App.tsx` assemble la carte, le bouton de compte et le panneau ; `src/main.tsx` ne fait plus que l'afficher.
- `src/map/` reçoit des marqueurs génériques (identifiant, point, couleur, nom, libellé, choisi) et un mode pose ;
  il ignore ce qu'est une épingle.
- `src/pins/` tient l'état des épingles (liste chargée, filtre, épingle choisie, panneau ouvert, formulaire) et
  lit la session par `src/data/`, comme le bouton de compte : `src/pins/` n'importe ni `src/map/` ni
  `src/auth/`.
- `src/data/pins-repository.ts` est le seul module qui parle à Supabase pour les épingles.

## Mise en page

Le panneau des épingles est une colonne de la page ; ouvert, il réduit la carte au lieu de la couvrir, pour que
la mention swisstopo et les commandes de la carte restent visibles.

```
Ordinateur, 1024 px et plus           Tablette, 600 à 1023 px         Téléphone, moins de 600 px
┌──────────────────────┬────────┐     ┌────────────────────────┬─┐    ┌──────────────────┐
│[vues]       [compte] │Épingles│     │[vues]         [compte] │É│    │[vues            ]│
│                      │filtres │     │                        │p│    │        [compte]  │
│        carte         │liste   │     │         carte          │i│    │      carte       │
│[profondeur]   [+/-]  │ou fiche│     │[profondeur]     [+/-]  │n│    │[prof.]     [+/-] │
│                      │export  │     │                        │g│    ├──────────────────┤
└──────────────────────┴────────┘     └────────────────────────┴─┘    │ Épingles (12)  ▲ │
 panneau de 360 px, toujours ouvert    bande de 48 px, 360 px ouvert   └──────────────────┘
                                                                        ouvert : 60 % de la hauteur
```

- Ordinateur : panneau de 360 px à droite, toujours ouvert, sans bouton pour le fermer.
- Tablette : bande de 48 px à droite, bouton « Épingles (12) » en texte vertical ; ouvert, le panneau fait
  360 px et le même bouton, en haut, le referme.
- Téléphone : barre de 56 px en bas, bouton « Épingles (12) » sur toute la largeur ; ouvert, le panneau prend
  60 % de la hauteur et la carte le reste.
- L'architecture dit « carte plein écran » sur tablette et téléphone : panneau fermé, il n'en reste que la bande
  ou la barre.
- Le nombre entre parenthèses est celui des épingles affichées, filtre appliqué.
- Choisir une épingle sur la carte ouvre le panneau sur sa fiche.
- Les commandes de la carte se placent selon la largeur de la carte, non plus celle de l'écran : les seuils de
  l'étape 3 (728 px pour le bouton de compte, 600 px pour le sélecteur de vue) deviennent des requêtes de
  conteneur sur la zone de la carte.
- Les tests de l'étape 2 qui visent un point de la carte prennent le centre de la zone de carte, non plus celui
  de l'écran.

## Carte

- Un marqueur par épingle affichée : pastille de 20 px à bord blanc, couleur du type, dans une cible de 44 px. Nom
  accessible : « {nom}, {type} ». L'épingle choisie est agrandie et porte son nom en étiquette.
- Couleurs : épave `#b5651d`, structure `#5f6b7a`, relief `#8d6e63`, faune et flore `#2e7d32`, repère `#7b1fa2`,
  danger `#d32f2f`, autre `#0b2545`. Les filtres montrent la même pastille à côté de chaque type.
- Un clic sur un marqueur ne déclenche pas la lecture de profondeur de la carte.
- Quand l'épingle choisie change, depuis la liste ou la carte, la carte s'y centre sans changer le zoom.
- Pendant la création, un marqueur provisoire montre la position choisie ; pendant une modification, le marqueur
  de l'épingle suit la position du formulaire.

## Panneau

- Titre « Épingles ».
- Filtres : sept cases « Épave », « Structure », « Relief », « Faune et flore », « Repère », « Danger »,
  « Autre », toutes cochées au départ, non mémorisées d'une visite à l'autre.
- Liste triée par nom, ordre alphabétique français (accents ignorés, « Bouée 2 » avant « Bouée 10 ») : nom,
  type, profondeur. Un élément ouvre la fiche.
- États de la liste : « Chargement des épingles… » ; « Aucune épingle pour l'instant. » ; « Aucune épingle ne
  correspond aux filtres. » ; en cas d'échec, « Les épingles n'ont pas pu être chargées. » et « Réessayer ».
- Fiche : bouton « Toutes les épingles » pour revenir à la liste, puis nom, type, profondeur avec sa source
  (« lue sur la carte » ou « mesurée en plongée »), position LV95, note (texte brut, retours à la ligne gardés),
  « Modifiée le 5 décembre 2026 par Marin ». Sans pseudonyme (compte supprimé, administrateur), seulement la date.
  La date est celle de Zurich, écrite par `Intl.DateTimeFormat` en `fr-CH` : les noms de mois ne varient pas d'un
  navigateur à l'autre, contrairement aux séparateurs de milliers que l'étape 2 écrit à la main.
- À l'ouverture d'une fiche ou d'un formulaire, le focus va à son titre ; au retour à la liste, il revient à
  l'élément quitté.
- Si l'épingle affichée disparaît au rechargement (supprimée par un autre), le panneau revient à la liste.
- Plongeur connecté : « Ajouter une épingle » en haut du panneau, « Modifier » et « Supprimer » sur la fiche.
  Visiteur : « Connectez-vous pour ajouter ou modifier des épingles. » Tant que la session n'est pas lue, ni l'un
  ni l'autre.
- Export sous la liste : « Exporter en CSV » et « Exporter en GeoJSON ».
- « Mes suppressions » en bas de la liste, pour un plongeur qui a supprimé des épingles encore hors ligne :
  chacune avec « Remettre en ligne ».

## Créer, modifier, déplacer

- « Ajouter une épingle » passe la carte en mode pose : un bandeau, sous les commandes du haut de la carte,
  porte « Touchez la carte à l'endroit de l'épingle. », « Placer au centre » et « Annuler » ; une croix marque le
  centre de la carte. Sur tablette et téléphone, le panneau se replie pendant la pose et se rouvre ensuite.
- Un clic ou un toucher sur la carte pose l'épingle et ouvre le formulaire. « Placer au centre » pose au centre de
  la carte : c'est le chemin au clavier, la carte se déplaçant avec les flèches.
- Sur écran tactile, un appui long d'un plongeur connecté pose directement une épingle : 500 ms sans bouger de plus
  de 10 px, un seul doigt. À la souris, le bouton suffit : maintenir le bouton de la souris sert déjà à déplacer la
  carte.
- Formulaire « Nouvelle épingle » ou « Modifier l'épingle » :
  - « Nom », obligatoire, 80 caractères au plus, espaces du début et de la fin retirés à l'envoi (la base les
    refuse) ;
  - « Type », liste qui commence par « Choisir un type », obligatoire ;
  - « Profondeur (m) », facultative, de 0,1 à 999,9 au dixième ;
  - « Source de la profondeur » : « Lue sur la carte » ou « Mesurée en plongée », présente seulement avec une
    profondeur ;
  - « Note », 2 000 caractères au plus ;
  - « Position » en LV95, avec « Déplacer » ;
  - « Enregistrer » et « Annuler ».
- À la pose, la profondeur du modèle est proposée, arrondie au dixième, avec la source « Lue sur la carte » ; hors
  des données ou à moins de 0,1 m, aucune profondeur. Modifier le nombre passe la source à « Mesurée en plongée ».
  Après un déplacement, une profondeur lue sur la carte est relue ; une profondeur mesurée reste.
- « Déplacer » reprend le mode pose pour l'épingle en cours, puis revient au formulaire avec la saisie intacte.
- « Annuler » revient à la fiche (modification) ou à la liste (création).
- Pendant la saisie, choisir une autre épingle sur la carte ne quitte pas le formulaire ; le panneau affiche
  « Enregistrez ou annulez d'abord la saisie en cours. »

## Supprimer et remettre en ligne

- « Supprimer » demande confirmation dans la fiche : « Supprimer cette épingle ? », « Supprimer », « Garder ».
  Pas de fenêtre du navigateur.
- Après suppression, la liste s'affiche avec : « Épingle supprimée. Vous pouvez la remettre en ligne depuis
  « Mes suppressions ». »
- « Remettre en ligne » la rend visible à tous, et sa fiche s'ouvre.

## Écritures et erreurs

| Résultat | Cas | Message |
| --- | --- | --- |
| enregistrée | une ligne écrite | (la fiche s'ouvre) |
| conflit | aucune ligne : modifiée ou supprimée entre-temps | voir plus bas |
| refusée | contrainte de la base (`23514`) | « Vérifiez le nom (1 à 80 caractères, sans caractère invisible) et la note (2 000 caractères au plus). » |
| limitée | limite d'écriture (`PT429`) | « Trop de modifications en peu de temps. Réessayez dans quelques minutes. » |
| déconnectée | session absente ou expirée (HTTP 401) | « Votre session a expiré. Reconnectez-vous, puis enregistrez à nouveau. » |
| échec | toute autre erreur, réseau compris | « Enregistrement impossible. Réessayez dans un moment. » |

- Modifier, supprimer et remettre en ligne filtrent sur la date de modification lue, gardée telle que l'API l'a
  renvoyée : si elle a changé, la base n'écrit rien et le site annonce un conflit au lieu d'écraser.
- Conflit pendant une modification, épingle toujours en ligne : la saisie reste dans le formulaire, qui repart de
  la version rechargée. Au-dessus du formulaire : « Quelqu'un a modifié cette épingle pendant que vous l'éditiez
  ({champs}). Votre saisie est gardée : « Enregistrer » remplacera sa version, « Annuler » affichera la sienne. »
  `{champs}` nomme ce qui a changé entre la version de départ et la version rechargée, par exemple « nom, note ».
- Conflit pendant une modification, épingle supprimée entre-temps : le formulaire reste affiché pour qu'on puisse
  copier sa saisie, « Enregistrer » est désactivé, avec « Cette épingle a été supprimée entre-temps : votre saisie
  ne peut plus être enregistrée. » Seul celui qui l'a supprimée peut la remettre en ligne.
- Conflit sur une suppression ou une remise en ligne : la fiche ou la liste rechargée s'affiche avec « Cette
  épingle a changé entre-temps. Vérifiez-la avant de recommencer. »
- Après chaque écriture réussie, les épingles et « Mes suppressions » sont relues.
- Une connexion faite dans un autre onglet (lien de l'e-mail) est vue par l'onglet ouvert : la saisie survit à
  la reconnexion.

## Accès aux données

`src/data/pins-repository.ts` :

- `listPins(siteId)` : épingles non supprimées du site, avec le pseudonyme du dernier auteur ; `null` en cas
  d'échec.
- `listMyDeletedPins(siteId, userId)` : épingles supprimées dont le plongeur est le dernier auteur.
- `createPin(siteId, draft)`, `updatePin(pin, draft)`, `removePin(pin)`, `restorePin(pin)` : un des résultats du
  tableau ci-dessus.
- Le type `Pin` porte une position `Wgs84` et la date de modification en texte, jamais l'EWKB. Types d'épingle
  et sources viennent des types générés.
- Lecture du point : fonction pure dans `src/lib/`. Écriture : texte `SRID=4326;POINT(lon lat)`.
- Le classement des erreurs et la conversion d'une ligne en `Pin` sont des fonctions pures, dans des modules qui
  n'ouvrent pas de client Supabase, pour être testés sans base.

## Export

- Les épingles affichées (filtre appliqué), triées par nom. Fichiers `divercity-boudry-AAAA-MM-JJ.csv` et
  `.geojson`, date de Zurich.
- CSV pour tableur français : UTF-8 avec BOM, séparateur `;`, fins de ligne CRLF, virgule décimale. Colonnes
  `nom`, `type`, `profondeur_m`, `source_profondeur`, `est_lv95`, `nord_lv95`, `latitude`, `longitude`, `note`,
  `modifiee_le`. Types et sources en français, comme à l'écran, sauf la source d'une profondeur lue sur la carte :
  « Lue sur la carte (swissBATHY3D, swisstopo) ». LV95 au mètre, latitude et longitude à 6 décimales, profondeur
  au dixième, `modifiee_le` en date de Zurich au format `AAAA-MM-JJ`.
- Champ entre guillemets s'il contient `;`, `"` ou un retour à la ligne, guillemets doublés. Une valeur texte qui
  commence par `=`, `+`, `-`, `@`, une tabulation ou un retour chariot est précédée d'une apostrophe.
- GeoJSON (RFC 7946) : `FeatureCollection` de points `[longitude, latitude]` à 6 décimales ; propriétés `id`,
  `name`, `type`, `depth_m`, `depth_source`, `note`, `lv95_e`, `lv95_n`, `updated_at`, valeurs de la base
  (`wreck`, `model`…, `updated_at` tel que l'API le renvoie, en UTC). Membre `attribution` au niveau de la
  collection : « Profondeurs « model » : Source : Office fédéral de topographie swisstopo (swissBATHY3D) ».
- Les profondeurs lues sur la carte viennent de swissBATHY3D : les deux fichiers nomment cette source. Choix
  prudent, à confirmer par le propriétaire avec les licences de l'étape 6.
- Constructions de fichiers en fonctions pures, testées avec des valeurs de référence ; le téléchargement passe par
  un lien de fichier temporaire.

## Finitions de l'étape 3

- Tant que la session n'est pas lue, le bouton de compte n'est pas affiché : plus de « Se connecter » d'un instant.
- Fenêtres du compte : une marge de 16 px de chaque côté sur téléphone.
- Message d'un pseudonyme pris ou invalide : sous le champ, avant « Enregistrer ».

## Tests

- Vitest : lecture EWKB et écriture EWKT, conversion d'une ligne, classement des erreurs, CSV (BOM, guillemets,
  virgule décimale, formules neutralisées), GeoJSON, nom de fichier, tri, filtre, marqueurs, date en toutes
  lettres, détection de l'appui long.
- Playwright, sur les trois tailles : un visiteur voit les épingles sur la carte et dans la liste, ouvre une fiche,
  filtre, exporte ; un plongeur crée, modifie, déplace, supprime et remet en ligne ; un conflit est annoncé ; le
  panneau et les commandes de la carte ne se chevauchent pas.
- Réception : un second plongeur modifie une épingle, et la version précédente est lue dans l'historique.
- Le test de l'étape 2 « contacts no other service than swisstopo » change : au chargement, le site contacte
  aussi l'API Supabase pour lire les épingles. Cloudflare reste exclu jusqu'à l'ouverture de la connexion.
- Sessions : un projet Playwright préalable par taille d'écran connecte deux plongeurs neufs et garde leurs
  sessions, réutilisées pendant 15 minutes. Chaque compte a ainsi sa propre limite de 60 écritures en
  10 minutes, et un passage complet coûte six e-mails au plus sur les 60 par heure de la base locale.
- Les tests qui touchent la carte visent des points réservés, propres au test et à la taille d'écran, assez
  écartés pour que deux tests lancés en même temps ne touchent jamais l'épingle de l'autre.
- Aucune simulation de Supabase : les épingles des tests sont créées par l'API locale avec la session d'un
  plongeur, et chaque test supprime les siennes en fin de test.

## Réception

- `npm run check` et `npm run e2e` passent ; `supabase test db` ne change pas.
- Captures du panneau, de la fiche et du formulaire sur les trois tailles, montrées au propriétaire.

## Découpage

Branches empilées, chacune sous 400 lignes :

1. 4a : finitions du compte, mise en page du panneau, requêtes de conteneur.
2. 4b : lecture des épingles, test des services contactés.
3. 4c : marqueurs, sessions de test.
4. 4d : liste et fiche.
5. 4e : filtres.
6. 4f : export.
7. 4g : mode pose.
8. 4h : création.
9. 4i : modification, déplacement, appui long.
10. 4j : conflits.
11. 4k : suppression, « Mes suppressions » et test de réception.

## Dépendances

Aucune nouvelle : react-map-gl (marqueurs), supabase-js, Vitest et Playwright suffisent.

## Décisions prises par Claude, à corriger si besoin

- Marqueurs HTML plutôt que couche dessinée (accessibles et testables).
- Panneau en colonne qui réduit la carte, plutôt qu'une fenêtre par-dessus.
- Pose par mode explicite et « Placer au centre », plus l'appui long sur écran tactile ; pas de glisser-déposer.
- Conflit annoncé, saisie gardée avec les champs changés nommés, plutôt que dernière écriture gagnante ; saisie
  sur une épingle supprimée entre-temps : gardée à l'écran, plus enregistrable.
- Source swisstopo nommée dans les exports (à confirmer à l'étape 6).
- Export des épingles affichées, CSV pour tableur français.
- Auteur affiché : pseudonyme du dernier à avoir modifié l'épingle.
- Type à choisir à la création, sans valeur par défaut.
- Pas de mise à jour en direct.

## Laissé au développeur

- Découpage en composants et noms internes, dans les limites de taille du dépôt.
- Espacements, ombres et icônes, dans le style des commandes de l'étape 2.

## Points ouverts, hors de cette étape

- Connexion par mot de passe : possible plus tard sans toucher à la base.
- Comptes jamais ouverts : durée de conservation à fixer avec la politique de confidentialité (étape 6).

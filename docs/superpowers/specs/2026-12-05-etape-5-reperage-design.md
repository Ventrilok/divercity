# Étape 5, outils de repérage : conception

Date : 5 décembre 2026. Mandat du propriétaire : choix d'interface faits par Claude, captures montrées ensuite,
plan envoyé sans attendre de validation.

## Intention

Un plongeur prépare sa plongée à terre ou sur le bateau. Il doit savoir dans quelle direction partir et à quelle
distance se trouve le point visé. Il doit aussi pouvoir envoyer ce point à son binôme.

L'étape ajoute trois outils à la carte de l'étape 4 :
- un lien direct vers une épingle ou une vue ;
- la distance et le cap magnétique entre deux points ;
- la position GPS.

Résultat vérifiable, repris de l'architecture :
- un lien reçu par message ouvre la carte sur l'épingle ;
- la distance mesurée correspond à celle de map.geo.admin.ch.

## Objectifs

1. **Partager une épingle.**
   - La fiche d'une épingle offre « Partager » à tous, visiteurs compris.
   - Le lien ouvre la carte centrée sur l'épingle, avec sa fiche ouverte.
2. **Partager une vue.** L'adresse de la page suit la carte : position, zoom, fond choisi et épingle ouverte. Copier
   l'adresse partage donc la vue, et recharger la page la retrouve.
3. **Mesurer.** Entre deux points touchés sur la carte, ou deux épingles, le site affiche :
   - la distance à plat ;
   - la distance le long du fond ;
   - le cap magnétique à l'aller et au retour ;
   - la profondeur aux deux bouts.
4. **Ma position.** Un appui centre la carte une fois sur le plongeur et affiche un point bleu à la position donnée
   à ce moment. Il n'y a pas de suivi.
5. **Finition de l'étape 4.** Le point du premier test de profondeur passe dans les données sur ordinateur, et à
   200 m des points de `depth.spec.ts` sur téléphone.

## Hors périmètre

- **Tracé de parcours en plusieurs tronçons** : « juste après » le MVP, selon l'architecture.
- **Lien vers une mesure**, ni mesure enregistrée.
- **Retour sur l'épingle partagée après la connexion.** Le lien de connexion ramène à la racine du site, et l'adresse
  de retour est réglée en ligne par le propriétaire.
- **Raccourci « partir de ma position »** pour mesurer. On peut toucher le point bleu.
- **Profil de profondeur le long du trait** : « plus tard », selon l'architecture.
- Aucune migration SQL, aucune dépendance nouvelle.

## À éviter absolument

- Afficher un cap géographique sous le nom de cap magnétique, ou l'inverse.
- Inventer une distance « le long du fond » là où le modèle n'a pas de profondeur.
- Envoyer la position du plongeur à un serveur. Elle reste dans le navigateur.
- Ouvrir une épingle supprimée comme si elle existait.
- Toucher au fragment de l'adresse (après « # »). Supabase y lit le retour du lien de connexion.
- Un contrôle sans libellé, ou plus petit que 44 px sur écran tactile.
- Cacher la mention « Source : Office fédéral de topographie swisstopo ».
- Un texte français écrit dans un composant.

## Mesures du 5 décembre 2026

- **Déclinaison magnétique à Boudry.** Modèle WMM2025, calculateur du British Geological Survey, point 46,9524 N,
  6,8738 E, altitude 0,43 km :
  - 3,146° est au 1er janvier 2026 ;
  - 3,658° est au 1er janvier 2030 ;
  - variation annuelle : +7,7′ par an, vers l'est.
- **map.geo.admin.ch** mesure les longueurs sur l'ellipsoïde WGS84, avec geographiclib, dans le fichier
  `packages/mapviewer/src/utils/geodesicManager.js` de `geoadmin/web-mapviewer`.
- **Service de profil de swisstopo.** Il donne 500,0 m entre (2 557 000 ; 1 199 500) et (2 557 400 ; 1 199 800),
  c'est-à-dire la distance plane en LV95. Boudry est à la latitude de Berne et près de l'axe de la projection
  suisse : la distance plane en LV95 et la distance sur l'ellipsoïde y diffèrent de quelques millimètres au plus.
- **Profondeur.** Le modèle donne la profondeur au décimètre. Les tuiles lues pour la profondeur sont au zoom 16,
  soit environ 0,8 m par pixel à Boudry. Hors de l'eau, la profondeur est absente (`null`), jamais 0.
- **Adresse de la page.**
  - Supabase lit le fragment de l'adresse au démarrage, et le site l'efface quand le lien de connexion a expiré.
    Les paramètres après « ? » ne sont pas touchés.
  - Le lien de connexion ramène à l'origine du site suivie de « / ».
- **Taille des contrôles.** Sur écran tactile, les boutons du groupe de contrôles de MapLibre font déjà 44 px.

## Approches considérées

### Mesure

1. **Mode « Mesurer » de la carte (retenu).**
   - Les calculs sont des fonctions pures dans `src/lib/`.
   - Le trait est une couche MapLibre, les deux bouts des marqueurs.
   - Le mode réutilise la lecture de profondeur de l'étape 2.
2. **Extension de dessin ou de mesure pour MapLibre**, rejetée :
   - c'est une dépendance nouvelle ;
   - elle ne donne ni cap magnétique ni distance le long du fond ;
   - elle couvre bien plus que deux points.
3. **« Distance depuis cette épingle » sur la fiche seulement**, rejetée : plus simple, mais elle ne mesure pas entre
   deux points quelconques. Les épingles servent tout de même de points de mesure exacts dans l'approche 1.

### Liens

1. **Paramètres après « ? », adresse tenue à jour sans recharger la page (retenu).**
   - Aucun conflit avec le fragment que lit Supabase.
   - Aucun réglage du serveur : l'hébergement sert toujours la même page.
2. **Option `hash` de MapLibre** (`#zoom/lat/lon`), rejetée : la synchronisation est gratuite, mais elle écrit dans
   le fragment, là où arrive le retour du lien de connexion.
3. **Chemins comme `/epingle/<id>`**, rejetés : ils demandent des règles de réécriture chez Infomaniak pour une
   simple page statique.

### Position

1. **Bouton maison, point bleu dessiné par nous (retenu).** Le contrôle de MapLibre ne montre son point qu'en
   mode suivi, que le propriétaire a écarté. Le bouton a la même apparence que les autres contrôles et lit la
   position une seule fois.
2. **Contrôle de géolocalisation de MapLibre** : il impose le suivi pour afficher le point.

### Déclinaison

1. **Valeur WMM2025 au 1er janvier 2026, plus sa variation annuelle (retenu).**
   - Deux constantes.
   - L'erreur reste sous 0,1° jusqu'en 2030, date du prochain modèle mondial.
2. **Modèle WMM complet**, rejeté : une centaine de lignes de calcul et une table de coefficients, pour le même
   résultat sur un seul site.
3. **Ignorer la déclinaison (environ 3°)**, rejeté : contraire à l'architecture.

## Organisation du code

- **`src/lib/`, fonctions pures avec leurs tests :**
  - `geodesy.ts` : distance et cap géographique entre deux points WGS84, sur l'ellipsoïde, par approximation
    locale ;
  - `declination.ts` : déclinaison à une date et cap magnétique ;
  - `along-bottom.ts` : points d'échantillonnage du trajet et longueur le long du fond ;
  - `map-link.ts` : lecture et écriture des paramètres de l'adresse.
- **`src/map/` :**
  - le mode « Mesurer » : bouton, barre, trait, points, lecture des profondeurs ;
  - le contrôle de position et son message d'erreur ;
  - la vue de départ reçue d'un lien ;
  - le signal de chaque déplacement de la carte ou changement de fond.
  `src/map/` ignore toujours ce qu'est une épingle : il reçoit des marqueurs avec un point.
- **`src/pins/` :**
  - « Partager » sur la fiche ;
  - l'ouverture de l'épingle demandée par le lien ;
  - le message « épingle introuvable ».
- **`src/links/` :** lecture du lien au démarrage, et mise à jour de l'adresse. Il n'importe que `src/lib/`.
- **`src/App.tsx`** relie le lien, la carte et le panneau.

## Mesurer

- **Bouton.** « Mesurer » est un bouton texte en bas à gauche de la carte, au-dessus de la profondeur sous le
  curseur. Il est caché pendant la pose d'une épingle.
- **Barre de mesure.** Elle s'affiche en haut de la carte, à la place de la barre de pose :
  - « Touchez le point de départ. » ;
  - puis « Touchez le point d'arrivée. » ;
  - puis le résultat.
  « Terminer » ferme le mode, et Échap aussi.
- **Points.**
  - Un toucher sur la carte pose un point.
  - Un toucher sur une épingle pose un point exactement sur l'épingle, au lieu d'ouvrir sa fiche. Au clavier, on
    mesure ainsi d'une épingle à l'autre.
  - Un troisième toucher recommence une mesure depuis ce point.
- **Où vit la mesure.**
  - L'état de la mesure est dans `src/map/`. La carte connaît déjà le point de chaque marqueur : en mode mesure,
    un marqueur activé donne son point à la mesure, et le panneau n'est pas prévenu.
  - Une fiche ouverte reste ouverte pendant la mesure.
- **Pendant la mesure :**
  - l'appui long ne pose pas d'épingle ;
  - la profondeur sous le curseur et sa marque sont cachées ;
  - commencer la pose d'une épingle ferme la mesure.
- **Trait.** Une ligne bleu foncé bordée de blanc, lisible sur la photo aérienne, avec un point à chaque bout.
- **Résultat**, dans la barre, annoncé aux lecteurs d'écran :
  - « 124 m à plat » ;
  - « 131 m le long du fond » ;
  - « Cap magnétique 247°, retour 67° » ;
  - « De 8,2 m à 31,0 m de profondeur ».
- **Arrondis.** Distances au mètre, caps au degré, de 0° à 359°. Sous 1 m, aucun cap.
- **Calculs.**
  - **Distance à plat** : sur l'ellipsoïde WGS84, par approximation locale (rayons de courbure à la latitude
    moyenne). À Boudry, l'écart avec geographiclib et avec LV95 est négligeable.
  - **Cap géographique** : la direction du trajet dans le même plan local.
  - **Cap magnétique** : le cap géographique moins la déclinaison du jour, soit 3,146° + 0,1283° par an depuis le
    1er janvier 2026. Il est ramené entre 0° et 359°.
  - **Le long du fond** :
    - le trajet est échantillonné environ tous les mètres, avec au plus 2 000 points ;
    - la distance est la somme des segments en trois dimensions, chacun calculé à partir de son pas à plat et de
      l'écart de profondeur ;
    - si un seul point n'a pas de profondeur, elle est inconnue : « longueur le long du fond inconnue : une partie
      du trajet est hors des données ».
  - **Profondeurs aux bouts** : celles du premier et du dernier point. « — » quand l'un est hors des données.
  - **Lecture des profondeurs.** Les points passent par la lecture de profondeur de l'étape 2
    (`src/map/boudry-depth.ts`).
    - Elle lit n'importe quel point.
    - Elle attend la tuile, la garde en mémoire et la partage entre tous les points.
    - Une tuile en échec donne une profondeur absente, donc une distance le long du fond inconnue.
    - Pendant la lecture, la barre affiche déjà la distance à plat et le cap.
- **Croquis, téléphone, après deux touchers :**

```
┌────────────────────────────────┐
│ [Bathymétrie][Photo][Carte] [👤]│
│ ┌──────────────────────────────┐ │
│ │ 124 m à plat                 │ │
│ │ 131 m le long du fond        │ │
│ │ Cap magnétique 247°,         │ │
│ │ retour 67°                   │ │
│ │ De 8,2 m à 31,0 m de prof.   │ │
│ │ Touchez la carte pour        │ │
│ │ recommencer.     [Terminer]  │ │
│ └──────────────────────────────┘ │
│      A ●━━━━━━━━━━━━━● B         │
│                            [◎]   │
│                            [+]   │
│                            [−]   │
│ Source : Office fédéral …        │
└────────────────────────────────┘
```

## Liens

- **Format.**
  - Vue : `https://divercity.me/?lat=46.95239&lon=6.87377&zoom=15.2&view=aerial`.
  - Épingle ouverte : on ajoute `&pin=<identifiant>`.
  - Le lien de « Partager » ne contient que `?pin=<identifiant>`.
- **Précision.** Latitude et longitude à 5 décimales (environ 1 m), zoom à une décimale. `view` vaut
  `bathymetry`, `aerial` ou `national`.
- **Mise à jour de l'adresse.**
  - L'adresse est réécrite sans recharger la page et sans ajouter d'étape à l'historique du navigateur, donc
    « Retour » quitte le site comme avant.
  - Moments : à la fin de chaque déplacement de la carte, au changement de fond, et à l'ouverture ou la fermeture
    d'une fiche.
  - `pin` est présent pendant que la fiche ou le formulaire d'une épingle existante est ouvert. Il disparaît
    dans tous les autres cas : retour à la liste, nouvelle épingle, après une suppression.
  - Rien n'est écrit au premier affichage : un paramètre invalide reste dans l'adresse jusqu'à la première
    écriture, qui le remplace.
  - `view` reprend les noms des fonds existants : `bathymetry`, `aerial`, `national`.
- **Ouverture d'un lien.**
  - Une vue valide fixe la position, le zoom et le fond de départ.
  - `lat`, `lon` et `zoom` vont ensemble : s'il en manque un ou s'il est invalide, la position et le zoom par
    défaut s'appliquent. Un `view` invalide donne la bathymétrie.
  - Avec `pin` et une vue, le zoom et le fond viennent de la vue, et la carte se centre ensuite sur l'épingle.
  - Un `pin` ouvre l'épingle dès que les épingles sont chargées, comme un choix dans la liste : carte centrée,
    fiche ouverte, panneau déplié sur téléphone.
  - Si l'épingle n'est pas parmi les épingles en ligne, le panneau affiche « Cette épingle n'existe pas ou a été
    supprimée. ».
  - Si le chargement échoue, la demande attend le prochain chargement réussi, par exemple après « Réessayer ».
- **« Partager ».**
  - Le bouton est dans la rangée d'actions de la fiche, en premier. Un visiteur ne voit que lui.
  - Si le navigateur sait partager (`navigator.share` existe), il ouvre le partage du système avec le nom de
    l'épingle et le lien. C'est le cas des téléphones et des tablettes, et de certains ordinateurs.
  - Un partage annulé par le plongeur ne fait rien.
  - Sinon, ou si le partage échoue pour une autre raison, il copie le lien et affiche « Lien copié. ».
  - Si la copie échoue, il affiche le lien sélectionné, avec « Copiez ce lien : ».
  - La question « Supprimer cette épingle ? » remplace toute la rangée, « Partager » compris.

## Ma position

- **Contrôle.** Le bouton de position de MapLibre est dans le groupe en bas à droite, au-dessus du zoom. Ses textes
  sont en français : « Afficher ma position », « Position indisponible ».
- **Pas de suivi.**
  - Un appui : la carte se centre une fois sur le plongeur et un point bleu s'affiche à la position donnée à ce
    moment. La carte ne bouge plus d'elle-même ensuite.
  - Un nouvel appui relit la position et recentre la carte.
  - Le déplacement fait par le bouton n'est pas écrit dans l'adresse : elle garde ce qu'elle avait, et n'est
    réécrite qu'au prochain déplacement du plongeur, ou à tout autre déplacement (ouverture d'une épingle, lien).
- **Refus ou échec.** Un message s'affiche en haut de la carte, avec « OK » pour le fermer : « Position
  indisponible. Autorisez la localisation pour ce site dans les réglages du navigateur. » Le bouton reste utilisable
  quand le navigateur annonce déjà la permission refusée au chargement : le message ne s'affiche qu'à l'appui.
- **Vie privée.** La position ne quitte pas le navigateur : aucune écriture, aucun envoi, et jamais dans
  l'adresse de la page. Le site demande aussi au navigateur de ne transmettre que l'origine du site (et non
  l'adresse complète) aux requêtes qu'il émet. Les pages légales de l'étape 6 le diront.

## Finitions de l'étape 4

- **Point `depthTap`** de `e2e/spots.ts` :
  - ordinateur : (2 557 300 ; 1 200 400), profondeur 101,0 m ;
  - téléphone : (2 557 100 ; 1 200 400), profondeur 47,2 m ;
  - tablette : inchangé.
  Les deux nouveaux points sont à 200 m au moins de tous les points réservés et de `DEEP`.

## Points de test et valeurs de référence

- **Lecture des profondeurs.** Les profondeurs ont été lues directement dans `depth.pmtiles`, au zoom 16, avec la
  conversion LV95 vers WGS84 du site. Les données couvrent environ E 2 556 400 à 2 557 600 et N 1 199 300 à
  1 201 200, mais la terre et certains bords n'ont pas de profondeur.
- **Paire mesurée au toucher**, sur les trois tailles :
  - A (2 557 240 ; 1 201 120), profondeur 62,5 m ;
  - B (2 557 300 ; 1 201 200), profondeur 79,3 m ;
  - à 200 m au moins de tous les points réservés.
  Le test ouvre la carte par un lien de vue centré entre A et B, au zoom 17 (environ 0,4 m par pixel), puis touche
  A et B.
- **Paire d'épingles mesurée au clavier**, sur ordinateur seulement :
  - P (2 556 700 ; 1 199 300) ;
  - Q (2 557 000 ; 1 199 300) ;
  - à 200 m au moins de tous les points réservés.
- **Valeurs de référence.** Formule de Vincenty sur l'ellipsoïde WGS84, à partir de la conversion LV95 vers
  WGS84 du site :

  | Trajet | Distance | Cap géographique | Cap magnétique en décembre 2026 |
  | --- | --- | --- | --- |
  | A → B | 99,999 m | 36,460° | 33°, retour 213° |
  | P → Q | 299,997 m | 89,585° | 86°, retour 266° |
  | (2 557 000 ; 1 199 500) → (2 557 400 ; 1 199 800) | 499,995 m (swisstopo : 500,0 m) | 52,718° | 49°, retour 229° |

- **Écarts mesurés.**
  - L'approximation locale retenue s'écarte de Vincenty de moins de 0,1 mm sur la distance et de 0,005° sur le
    cap.
  - Une sphère de 6 371 km se tromperait de 0,9 m sur 500 m.
- **Cap magnétique attendu.** La déclinaison est d'environ 3,26° en décembre 2026. Les caps magnétiques attendus
  restent justes à ±1° jusque vers 2030 ; le test le dit en commentaire.

## Tests

- **Unitaires :**
  - distance et cap sur des couples de points de référence, avec les 500,0 m du service de profil de swisstopo ;
  - déclinaison au 1er janvier 2026 et au 1er janvier 2030 ;
  - cap magnétique ramené entre 0° et 359° ;
  - échantillonnage et longueur le long du fond, avec une profondeur inventée par le test (plat, pente régulière,
    point sans profondeur) ;
  - lecture et écriture des liens, y compris les paramètres invalides ;
  - transitions du panneau : épingle demandée par le lien, épingle introuvable.
- **De bout en bout, sur les trois tailles :**
  - mesure de A à B au toucher : « 100 m à plat » à ±1 m, distance le long du fond au moins égale, cap magnétique
    33° à ±1° ;
  - mesure de P à Q au clavier, sur ordinateur : « 300 m à plat », cap 86° à ±1° ;
  - un visiteur ouvre `/?pin=<id>` : la fiche s'affiche et l'épingle est visible sur la carte ;
  - lien vers une épingle introuvable ;
  - lien vers une vue : fond et position retrouvés ;
  - « Partager » :
    - sur téléphone et tablette, le test remplace `navigator.share` par un enregistreur et vérifie le lien reçu ;
    - sur ordinateur, le test retire `navigator.share`, autorise le presse-papiers et y lit le lien ;
  - position accordée : la carte se centre une fois, le point bleu est près du centre, l'adresse ne change pas
    et la carte ne bouge plus d'elle-même ; un déplacement du plongeur réécrit l'adresse ;
  - position refusée : message.
- **Vérification à la main.** Mesurer les deux points réservés sur map.geo.admin.ch et noter le résultat dans la
  demande de fusion de la mesure.

## Réception

- Un visiteur qui ouvre un lien de « Partager » voit la carte centrée sur l'épingle et sa fiche ouverte, sur
  téléphone, tablette et ordinateur.
- La distance mesurée entre deux points correspond, au mètre près, à celle de map.geo.admin.ch.

## Découpage

Une demande de fusion par partie, chacune sous 400 lignes :

1. Calculs : géodésie, déclinaison, le long du fond.
2. Liens de vue : lecture au démarrage, adresse tenue à jour. Ils viennent avant la mesure, car ses tests ouvrent
   la carte au zoom 17 par un lien.
3. Mode « Mesurer » : distance à plat et cap, avec la finition de l'étape 4.
4. Mesure le long du fond, profondeurs aux bouts, épingles comme points de mesure.
5. Lien et partage d'une épingle, avec le test de réception.
6. Ma position.

## Dépendances

Aucune. Le bouton de position est écrit dans le projet, avec les outils de MapLibre déjà installés.

## Décisions prises par Claude, à corriger si besoin

1. « Mesurer » est un bouton texte en bas à gauche, et la barre de mesure prend la place de la barre de pose.
2. Un troisième toucher recommence la mesure. Les épingles sont des points de mesure exacts.
3. Le résultat donne la distance à plat, la distance le long du fond, le cap magnétique aller et retour, et les
   profondeurs aux deux bouts.
4. La distance le long du fond est inconnue dès qu'une partie du trajet est hors des données.
5. La déclinaison est une valeur fixe plus sa variation annuelle, pas le modèle mondial.
6. Les liens passent par des paramètres après « ? », et l'adresse suit la carte.
7. « Partager » est sur la fiche, pour tous : partage du système, sinon copie.
8. Une épingle introuvable affiche un message dans le panneau.
9. La position n'est lue qu'une fois par appui, sans suivi, avec un point bleu dessiné par nous et un message en cas de refus.
10. Les distances sont arrondies au mètre et les caps au degré.

## Laissé au développeur

- Le pas exact d'échantillonnage, s'il reste près du mètre et sous 2 000 points.
- La forme du code du mode « Mesurer », dans les limites de taille du dépôt.
- Les styles, s'ils suivent ceux de la barre de pose et du contour de focus orange.

## Points ouverts, hors de cette étape

- **Retour sur le lien partagé après la connexion.** Il demande de régler les adresses de retour en ligne.
- **« Partir de ma position »** comme raccourci de mesure.
- **Vérification sur un vrai iPhone et un vrai iPad** : partage, position, appui long.

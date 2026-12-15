# Observations d'épingles : « Je l'ai vue »

Validée par le propriétaire le 2026-12-15 (refinement du backlog), découpée en user stories dans l’epic #193.

## Pourquoi

Un plongeur qui regarde une épingle doit savoir d'un coup d'œil si d'autres plongeurs l'ont vraiment trouvée sous
l'eau, et quand. L'épingle est-elle réelle ? Est-elle encore d'actualité ? C'est la « Confirmation vu le… » de la
feuille de route : elle aide à faire confiance à une épingle.

## Objectifs, non-objectifs, anti-objectifs

- Objectif : chaque épingle montre la date de sa dernière observation et le nombre de plongeurs qui l'ont vue.
- Non-objectifs de cette version : « Pas trouvée », signalement, statut « à vérifier », rôle de modérateur, file de
  modération, annulation en bloc, limites séparées par action. La suppression reste en mode wiki, comme aujourd'hui.
- Anti-objectifs : aucune épingle n'est masquée, grisée ou retirée par un décompte. Le badge informe, il ne décide
  rien. Pas de seuil « confirmée à partir de N ».

## Comportement

- Tout plongeur connecté peut dire « Je l'ai vue » sur une épingle en ligne, sauf sur une épingle qu'il a posée.
- Un plongeur compte une fois par épingle. S'il revient confirmer plus tard, la date se met à jour, le nombre ne change
  pas.
- La date est celle du jour où il appuie, fixée par la base. Pas de saisie de date de plongée.
- Le badge ne compte que les observations faites depuis la dernière remise à zéro. Une remise à zéro a lieu quand
  l'épingle est déplacée de plus de 3 m ou change de type. Changer le nom, la note ou la profondeur ne remet rien à
  zéro.
- Une épingle sans observation depuis plus d'un an a un badge en teinte « ancienne ». Seul le badge de la fiche change,
  pas l'épingle sur la carte. C'est un repère visuel, sans autre effet.
- Les visiteurs sans compte voient le badge, pas le bouton.

Textes du badge, sur la fiche de l'épingle, sous son titre :

```
✓ Vue le 2 nov. 2026 · 4 plongeurs
✓ Vue le 2 nov. 2026 · 1 plongeur
Jamais revue depuis le 3 mars 2025
```

Dans la troisième forme, la date est celle de la pose, ou de la dernière remise à zéro si elle est plus récente.

Un plongeur dont l'observation date d'avant la dernière remise à zéro revoit « Je l'ai vue », comme s'il n'avait
jamais confirmé : son ancienne observation ne compte plus.

Bouton, sur la fiche, pour un plongeur connecté qui n'a pas posé l'épingle :

```
[ Je l'ai vue ]                                  (jamais confirmée par lui)
Vue par toi le 2 nov. 2026 · Retirer   [ Je l'ai revue ]   (déjà confirmée)
```

« Retirer » efface son observation sans demander de confirmation : on peut toujours reconfirmer.

## Approches considérées

1. **Table d'observations à part** (retenue) : une ligne par plongeur et par épingle, avec la date de la dernière
   observation ; une date de remise à zéro sur l'épingle. On sait qui a vu quoi, rien ne compte double, une remise
   à zéro n'efface rien et se défait en SQL. Coût : une agrégation au chargement des épingles.
2. Deux compteurs sur l'épingle (nombre, dernière date) : lecture triviale, mais impossible d'empêcher le même
   plongeur de compter dix fois ou d'exclure le créateur sans savoir qui a confirmé.
3. Observations dans l'historique existant : l'historique stocke des copies complètes de l'épingle, ce serait du
   bruit, et chaque confirmation mangerait la limite des 60 modifications.

Le propriétaire a choisi l'approche 1.

## Données

- Nouvelle table `pin_sightings` : `pin_id`, `diver_id` (profil), `seen_at`. Clé primaire (`pin_id`, `diver_id`).
  Index pour l'agrégation par épingle et pour la limite par plongeur.
- `seen_at` est toujours `now()`, fixé par la base, à la création comme à la mise à jour.
- Nouvelle colonne `pins.sightings_reset_at`, remplie par la base (déclencheur des épingles) quand la position s'écarte
  de plus de 3 m du point de la dernière remise à zéro, ou quand le type change. Ce point est gardé dans une colonne
  `pins.sightings_anchor` (posée à la création, remise à jour à chaque remise à zéro) : mesurer depuis l'ancien point
  de chaque modification laisserait déplacer l'épingle par pas de 2,9 m sans jamais remettre à zéro. Les plongeurs ne
  peuvent écrire directement ni l'une ni l'autre. Elle apparaît dans les copies de l'historique, ce qui est voulu.
- Une observation compte si `seen_at` est postérieure à `sightings_reset_at` (ou si celle-ci est vide).
- Une observation ne touche ni `updated_at`, ni `updated_by`, ni l'historique des épingles.

## Droits d'accès (RLS)

- Un plongeur crée ou met à jour sa propre observation, et seulement la sienne, sur une épingle en ligne dont il n'est
  pas le créateur. Un compte supprimé n'écrit plus rien, comme pour les épingles.
- Un plongeur peut retirer sa propre observation (appui par erreur).
- Lecture : chacun lit ses propres lignes. Le public ne voit que l'agrégat par épingle (nombre, dernière date), pas
  qui a vu quoi : la liste nominative dirait où et quand chaque plongeur plonge.
- Limite : 30 observations par plongeur en 24 heures glissantes, refusée avec un message clair. Elle est séparée de la
  limite des modifications d'épingles.
- Un compte supprimé garde ses observations : elles restent vraies, et son profil subsiste sous « divers-N ».

## Interface

- Le badge et le bouton vont sur la fiche de l'épingle, téléphone, tablette et ordinateur.
- Après un appui, le badge se met à jour sans recharger la page. Un refus (limite, épingle supprimée entre-temps)
  s'affiche avec un message, comme les autres refus d'écriture.
- Hors de cette version : badge dans la liste des épingles, tri ou filtre par observation, colonnes dans l'export,
  aspect différent des épingles sur la carte.
- Textes en français dans les fichiers de langue.

## Découpage

1. Base : table, colonne de remise à zéro, règles d'accès, limite, agrégat lisible par tous, tests SQL. Le
   propriétaire relit chaque règle.
2. Interface : badge, bouton, retrait, teinte « ancienne », tests et un parcours de bout en bout.

Chaque demande de fusion reste sous 400 lignes.

## Laissé au constructeur

- La forme de l'agrégat public (vue ou fonction) et sa jointure avec le chargement des épingles, tant qu'il ne
  révèle pas les auteurs.
- Le message exact de la limite et des refus.
- Les détails visuels du badge et de la teinte, dans les couleurs du thème.

## Épingles importées

Les 56 épingles de Boudry importées le 11 décembre 2026 sont au nom du propriétaire. Pas d'exception : il ne peut pas
les confirmer, elles affichent « Jamais revue depuis le 11 déc. 2026 » jusqu'à la première observation d'un autre
plongeur. Choix du propriétaire.

## Lien avec le plan « lacs et sites »

Les observations portent sur l'épingle, pas sur le site. Le rattachement des épingles aux sites ne les touche pas.

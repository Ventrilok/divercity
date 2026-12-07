# Menu au clic droit — conception

Demandé par le propriétaire le 2026-12-07 : « Menu clique droit pour ajouter, supprimer, modifier une épingle,
mesure depuis ici, partager ». Croquis montré puis accepté (« ok »), avec la recommandation : sur écran tactile,
l'appui long ouvre le même menu.

## Intention

Les actions courantes sont à un geste du point qu'on regarde. Le plongeur n'a plus à passer par la fiche, la
liste ou les boutons de la carte. Le menu est un raccourci : chaque action reste disponible là où elle est
aujourd'hui.

## Ce qui ouvre le menu

- **Souris :** clic droit sur la carte ou sur une épingle.
- **Écran tactile :** appui long de 500 ms, sur la carte ou sur une épingle. Le menu s'ouvre au moment où le doigt
  se lève. Comme aujourd'hui, un glissement du doigt ou un second doigt annule l'appui.
- Le menu du navigateur ne s'affiche plus sur la carte ni sur les épingles.
- **Pas de menu** pendant la pose d'une épingle ni pendant une mesure : clic droit et appui long ne font rien
  de nouveau, comme aujourd'hui.
- Le glissement au clic droit qui fait tourner la carte n'ouvre pas de menu (règle déjà posée pour la pose).

## Ce que montre le menu

```
Sur la carte              Sur une épingle
┌───────────────────────┐ ┌───────────────────────┐
│ Ajouter une épingle   │ │ Modifier              │
│ Mesurer depuis ici    │ │ Supprimer             │
│ Partager ce lieu      │ │ Mesurer depuis ici    │
└───────────────────────┘ │ Partager              │
                          └───────────────────────┘
```

- **Visiteur non connecté :** seulement « Mesurer depuis ici » et « Partager ce lieu » / « Partager ».
- **Sur la carte, « Ajouter une épingle » :** fait exactement ce que fait le clic droit aujourd'hui. La carte
  glisse pour amener le point au centre, l'épingle provisoire y apparaît, puis la fiche d'ajustement et
  « Valider ici ».
- **Sur la carte et sur une épingle, « Mesurer depuis ici » :** ouvre la mesure, comme le bouton de mesure de la
  carte. Le premier point est déjà posé au point désigné, ou à la position exacte de l'épingle. Le plongeur touche
  ensuite le second point.
- **Sur la carte, « Partager ce lieu » :** partage, ou copie à défaut, un lien qui ouvre la carte centrée sur ce
  point. Il garde le zoom et le fond de carte du moment, et ne pose aucun repère. Le titre donné au partage est
  « DiverCity ». Les messages sont ceux du partage d'une épingle : « Lien copié », ou le lien affiché à copier à la
  main.
- **Sur une épingle, « Modifier » :** ouvre son formulaire, comme « Modifier » dans sa fiche.
- **Sur une épingle, « Supprimer » :** ouvre sa fiche avec la question de suppression déjà posée (« Supprimer
  définitivement » / « Garder »). Le menu ne supprime jamais directement.
- **Sur une épingle, « Partager » :** fait exactement ce que fait « Partager » dans sa fiche.

## Comportement du menu

- Il s'affiche au point désigné, sans sortir de la carte : il se retourne vers la gauche ou vers le haut près
  d'un bord.
- Un petit repère marque le point désigné, quand c'est un point de la carte. Sous un doigt, il apparaît dès que
  l'appui atteint 500 ms, comme l'épingle provisoire aujourd'hui. À la souris, il apparaît avec le menu. Il reste
  tant que le menu est ouvert.
- Un toucher ou un clic simple sur une épingle reste inchangé : il ouvre sa fiche.
- Il se ferme quand on choisit une action, avec Échap, en touchant ou cliquant ailleurs, ou quand la carte bouge.
- **Au clavier :** le focus va sur la première action. Les flèches haut et bas passent d'une action à l'autre,
  Entrée choisit. Après Échap, le focus revient où il était.
- **Ouvrir le menu ne change rien d'autre :** la sélection, la fiche et le panneau restent tels quels tant
  qu'on n'a pas choisi d'action.
- **Sur une épingle, « Modifier », « Supprimer » et « Partager » font d'abord ce que fait un toucher sur elle :**
  sa fiche s'ouvre et la carte vient sur elle. Ensuite seulement, le formulaire s'ouvre, la question de
  suppression s'affiche ou le partage part. Le message « Lien copié » s'affiche dans cette fiche.
- **Un formulaire déjà ouvert n'est jamais remplacé.** « Ajouter une épingle », « Modifier », « Supprimer » et
  « Partager » sur une épingle affichent alors le message actuel (« Enregistrez ou annulez d'abord la saisie en
  cours. ») et ne font rien d'autre, comme un toucher sur une autre épingle aujourd'hui.
- **« Mesurer depuis ici » fait ce que fait le bouton de mesure :** le panneau se replie et un formulaire ouvert
  reste derrière, intact.
- Cibles de 44 px au moins, contour de focus orange de 3 px, textes dans `src/i18n/`, mention swisstopo toujours
  visible.

## Ce qui change ailleurs

- Un clic droit ou un appui long sur la carte ne lance plus la pose directement : il faut un toucher de plus,
  « Ajouter une épingle ». Le bouton « Ajouter » du bandeau, ou celui de la colonne de boutons sur téléphone,
  pose toujours au centre sans menu.
- Pendant l'appui long sur la carte, l'épingle qui tombait sous le doigt est remplacée par le repère du point
  désigné, car le menu ne sert plus seulement à ajouter.
- `docs/architecture.md`, « Un appui long ou un clic droit lance la pose d'une épingle », devient « Un appui long
  ou un clic droit ouvre un menu : ajouter, mesurer, partager ; sur une épingle : modifier, supprimer, mesurer,
  partager ».

## Façons de le construire

1. **Un menu dessiné par le site (retenu).** Un petit composant React posé au-dessus de la carte, sans dépendance
   nouvelle. Le site garde la main sur l'apparence, le clavier et le tactile, et chaque action appelle le code qui
   la fait déjà.
2. **Une bibliothèque de menus.** Écartée : c'est une dépendance nouvelle, à faire accepter, pour un menu de
   quatre lignes. Elle gère mal l'appui long sur une carte.
3. **Une bulle MapLibre accrochée au point.** Écartée : elle suit le point quand la carte bouge, alors que le menu
   se ferme justement quand la carte bouge. Son apparence est plus dure à accorder au reste.

## Hors du périmètre

- Ouvrir le menu par une touche du clavier (touche Menu, Maj+F10) : les mêmes actions sont dans la fiche, la
  liste et les boutons de la carte.
- « Déplacer » dans le menu d'une épingle (non demandé).
- Un repère posé par le lien « Partager ce lieu ».
- Une action dans le menu pendant une pose ou une mesure.

## Choix faits sans le propriétaire (à corriger s'ils ne lui vont pas)

- Un formulaire ouvert bloque aussi « Supprimer » et « Partager » sur une autre épingle.
- Les actions sur une épingle ouvrent d'abord sa fiche.
- Le repère du point désigné apparaît sous le doigt à 500 ms.
- Le titre du partage d'un lieu est « DiverCity ».
- Pas d'ouverture du menu au clavier.

## Laissé au constructeur

- Dessin exact du menu (fond blanc, ombre, bordure, comme les autres fenêtres du site) et du repère du point.
- Libellé court de « Partager ce lieu » si la place manque sur téléphone.
- Place du message « Lien copié » pour un lieu de la carte, sans masquer la mention swisstopo ni les boutons.
- Découpage entre `src/map/` (seul dossier qui importe MapLibre : il dit où le menu a été demandé, sur un point
  ou sur une épingle) et les dossiers qui font déjà chaque action.

## Tests

Tests de bout en bout sur téléphone, tablette et ordinateur :

- clic droit ou appui long sur la carte, puis « Ajouter une épingle », jusqu'à « Valider ici » ;
- « Mesurer depuis ici » depuis la carte et depuis une épingle, puis un second point : la distance s'affiche ;
- « Partager ce lieu » donne un lien qui rouvre la carte centrée sur ce point ;
- « Modifier » et « Supprimer » depuis une épingle ; la suppression demande toujours sa confirmation ;
- le visiteur ne voit que mesurer et partager ;
- pas de menu pendant une pose ni pendant une mesure ;
- fermeture par Échap, par un toucher ailleurs et par un déplacement de la carte ;
- navigation au clavier dans le menu.

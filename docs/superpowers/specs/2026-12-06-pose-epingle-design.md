# Poser une épingle « à la Google Maps »

Retour du propriétaire après son premier essai en local, le 6 décembre 2026 : la pose d'une épingle n'est pas
naturelle. Il veut la mécanique de Google Maps.

## Intention

Poser ou déplacer une épingle doit ressembler à ce que les plongeurs connaissent : on appuie sur la carte, une
épingle apparaît, on ajuste, on valide. Le point visé doit rester visible et précis à chaque instant.

Aujourd'hui, il faut ouvrir la liste, toucher « Ajouter une épingle », puis toucher la carte : le formulaire
s'ouvre aussitôt, sans voir ni ajuster l'emplacement. Les épingles sont dessinées comme des points ronds, dont
on ne sait pas quel pixel est le bon.

## Décisions du propriétaire

- Ajuster en faisant glisser la carte sous une épingle fixe au centre de l'écran, et non en faisant glisser
  l'épingle.
- Une vraie épingle dont la pointe marque l'endroit exact, pas un point rond.

## Approches envisagées

1. **Carte qui glisse sous une épingle fixe (retenue par le propriétaire).** Le doigt ne cache jamais le point
   visé ; le geste est celui qui déplace déjà la carte ; le clavier déplace la carte avec les flèches.
2. Épingle que l'on fait glisser. Plus directe, mais sur téléphone le doigt couvre la pointe, et le geste se
   confond avec le déplacement de la carte.

## Mécanique

1. **Commencer.**
   - Appui long sur la carte (écran tactile) ou clic droit (souris) : la carte glisse pour amener le point
     désigné au centre, sous l'épingle.
   - « Ajouter une épingle » dans la liste : l'épingle apparaît au centre de la carte, la carte ne bouge pas.
   - « Déplacer » dans le formulaire : la carte se centre sur la position actuelle de l'épingle, l'épingle
     apparaît au centre et son repère d'origine est masqué.
2. **Ajuster.** L'épingle reste fixe au centre ; le plongeur fait glisser ou zoome la carte dessous. Une fiche
   en bas de la carte affiche la profondeur lue sous la pointe et les coordonnées LV95, mises à jour pendant le
   déplacement. Ses boutons : « Annuler » et « Valider ici ».
3. **Valider.** « Valider ici » prend le point sous la pointe et la profondeur lue à cet endroit :
   - pour une nouvelle épingle, le formulaire s'ouvre, profondeur remplie comme aujourd'hui ;
   - pour un déplacement, le formulaire revient avec la nouvelle position et la profondeur relue, comme
     aujourd'hui.
4. **Annuler.** « Annuler » ou Échap retirent l'épingle provisoire et rendent l'écran d'avant.

## Forme des épingles

Toutes les épingles de la carte prennent la forme d'une épingle (goutte renversée), de la couleur de leur type,
avec un contour blanc pour rester visibles sur le lac sombre. La pointe est exactement sur la position
enregistrée. L'épingle choisie est plus grande et garde son nom à côté, comme aujourd'hui. L'épingle provisoire a
la même forme.

## Règles qui ne changent pas

- Seul un plongeur connecté peut poser ou déplacer ; pour un visiteur, appui long et clic droit ne font rien de
  nouveau.
- Pendant une mesure, appui long et clic droit ne posent rien.
- Un formulaire déjà ouvert bloque une nouvelle pose avec le message actuel (« Enregistrez ou annulez d'abord la
  saisie en cours. »).
- Sur téléphone, la liste se replie pendant l'ajustement et revient à l'annulation.
- Cibles tactiles de 44 px au moins, focus visible (contour orange de 3 px), textes dans `src/i18n/fr.ts`,
  mention swisstopo toujours visible.

## Ce qui disparaît

La pose par simple toucher de la carte, la croix au centre, le bandeau du haut et le bouton « Placer au centre ».
Pendant l'ajustement, toucher la carte ne pose rien et ne lit pas de profondeur.

## Choix laissés au constructeur (à montrer en capture au propriétaire)

- Dessin exact de l'épingle et taille, dans les limites ci-dessus.
- Couleur de l'épingle provisoire avant le choix du type (bleu marine de l'interface, `#0b2545`).
- Place exacte de la fiche en bas de la carte sur chaque taille d'écran, sans masquer la mention swisstopo ni les
  boutons de zoom et de position.
- Durée de l'animation qui amène le point au centre (courte, de l'ordre de 300 ms).
- Le glissement à deux doigts ou au clic droit qui fait tourner la carte ne doit pas commencer une pose.

## Tests

Les tests de bout en bout de la pose et du déplacement sont réécrits pour la nouvelle mécanique, sur téléphone,
tablette et ordinateur : appui long ou clic droit, épingle au centre, fiche avec profondeur, carte déplacée puis
« Valider ici », annulation et Échap, déplacement d'une épingle existante, visiteur sans effet, pointe des
épingles sur la position enregistrée.

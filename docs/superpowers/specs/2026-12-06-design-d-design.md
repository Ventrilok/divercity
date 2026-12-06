# Design « D hybride »

Décision du propriétaire, le 6 décembre 2026 après son premier essai en local : l'interface adopte la maquette
« D hybride » de ses recherches de maquettes du 5 décembre (artefact claude.ai « DiverCity — recherches de
maquettes », fichiers `project/D-hybride-telephone.dc.html` et `project/D-hybride-ordinateur.dc.html`). Une
copie des deux maquettes est jointe : `docs/superpowers/specs/2026-12-06-design-d/telephone.html` et
`ordinateur.html` (elles chargent leurs polices chez Google pour l'aperçu ; le site, lui, ne le fera pas).

## Intention

Donner à DiverCity une interface claire et sobre, lisible au bord de l'eau : fond blanc, texte noir, un seul
accent orange pour les actions, chiffres en police à chasse fixe, carte bathymétrique dans des bleus plus clairs.
Le plongeur voit d'abord la carte et les épingles ; les actions sont à portée de pouce sur téléphone.

## Décisions du propriétaire

- La maquette D hybride, pour téléphone et pour ordinateur.
- Des épingles en goutte, pas les points ronds de la maquette : chaque type a sa couleur et une icône blanche
  dans la goutte (référence : goutte rouge à contour blanc avec un triangle « ! » blanc).
- On garde l'échelle de distance et le bouton de langue « FR ». Tant qu'il n'y a que le français, le bouton ne
  propose que cette langue.
- On ne fait pas « À 102 m de vous, cap 164° » (fonction retirée) ni les coordonnées en degrés.

## Ce que montre la maquette

### Partout

- Police IBM Plex Sans pour le texte, IBM Plex Mono pour les nombres (profondeurs, distances, caps,
  coordonnées). Les fichiers de police sont servis par le site lui-même, jamais par Google.
- Couleurs : texte `#111111`, texte secondaire `#555555`, bordures `#CCCCCC` et `#E6E6E6`, fonds de carte
  d'information `#F4F4F4`, accent orange `#FF7A1A` (actions principales, mesure, épingle choisie), orange
  foncé `#E2660A` pour une icône orange sur fond blanc, rouge `#B03024` pour « Supprimer ».
- Boutons : principal plein orange, texte noir ; secondaire blanc bordé de `#CCCCCC` ; coins arrondis de 8 à
  12 px ; cibles d'au moins 44 px.
- Carte bathymétrique plus claire : dégradé de `#C6E0EC` (peu profond) à `#37719A` (profond), courbes de
  profondeur `#1F4E79`, terre `#F4F4F2`.
- Échelle de distance en bas de la carte.
- Mention « Source : Office fédéral de topographie swisstopo » en bas à droite, toujours visible.

### Téléphone

- Bandeau blanc de 56 px : logo, « Boudry plage » et « Lac de Neuchâtel », bouton « FR », bouton du compte
  (initiales dans une pastille).
- Choix de la vue en barre segmentée sur toute la largeur, sous le bandeau.
- Colonne de boutons à droite : « Ma position », « Mesurer » (orange quand la mesure est active), « Ajouter une
  épingle » (orange). Pas de boutons de zoom : on zoome avec les doigts.
- En bas, la fiche de l'épingle choisie monte comme un tiroir : type en couleur, nom, deux cases (profondeur et
  sa source ; position LV95), note, boutons « Modifier » (orange), « Déplacer », « Lien », « … » (autres
  actions, dont « Supprimer »), puis « Voir les N épingles ».
- Pendant une mesure, une carte au-dessus de la mention swisstopo : cap magnétique, distance à plat, distance le
  long du fond, « départ → arrivée », « Effacer la mesure ».

### Ordinateur

- Bandeau blanc de 64 px : logo et « DiverCity », séparateur, « Boudry plage » et « Lac de Neuchâtel », bouton
  « FR », bouton orange « Ajouter une épingle », bouton du compte (pastille et pseudonyme).
- Carte à gauche ; choix de la vue en haut à gauche ; en haut à droite, zoom, « Ma position », « Mesurer ».
- En bas de la carte, une barre : profondeur sous le curseur en grand, position LV95, et pendant une mesure le
  trajet, le cap, les distances et « Effacer la mesure ».
- Panneau à droite : la fiche de l'épingle choisie (type, nom, cases profondeur et position, note, « Modifiée par
  X il y a 3 jours », « Modifier », « Déplacer », « Copier le lien », « Supprimer » en rouge), puis la liste :
  « N épingles », filtres en pastilles avec le nombre par type, lignes avec icône, nom, type et profondeur
  (« ≈ » devant une profondeur lue sur la carte), légende de ce signe.

## Épingles

| Type | Couleur | Icône |
| --- | --- | --- |
| Épave | `#6B4E9B` | ancre |
| Structure | `#1F2937` | cube |
| Relief | `#8B5E34` | sommet |
| Faune et flore | `#2E7D4F` | poisson |
| Repère | `#C9A227` | drapeau |
| Danger | `#C0392B` | triangle « ! » |
| Autre | `#9CA3AF` | point |

- Goutte de la couleur du type, contour blanc, ombre portée, icône blanche au centre de la partie ronde ; la
  pointe reste exactement sur la position.
- Le nom de chaque épingle est écrit à côté, comme dans la maquette, avec un liseré de la couleur du fond pour
  rester lisible.
- L'épingle choisie est plus grande et entourée de l'orange d'accent.
- L'épingle de pose (fixe au centre, ou tombée sous le doigt) est orange `#FF7A1A`, avec une icône « + ».
- Les icônes dessinées par nous, en SVG, sans bibliothèque. Les mêmes icônes remplacent les pastilles dans la
  liste et les filtres.

## Ce que la maquette ne montre pas

Tout ce qui existe garde sa fonction et prend le style D :

- Les textes actuels restent quand la maquette ne les change pas. « Partager » devient « Lien » sur téléphone et
  « Copier le lien » sur ordinateur, même fonction qu'aujourd'hui. La ligne « Modifiée le 6 décembre par X »
  garde sa date (la maquette écrit « il y a 3 jours », choix du constructeur, à corriger sur capture).
- La profondeur lue sur la carte s'écrit « ≈ 12,4 m » au lieu de « 12,4 m (lue sur la carte) », avec la légende
  de ce signe sous la liste, comme dans la maquette.
- Sur téléphone, « Supprimer » passe dans le menu « … » et les boutons de zoom disparaissent, comme dans la
  maquette ; ils restent sur ordinateur.

- Sur téléphone, sans épingle choisie, la liste reste accessible par une barre « N épingles » en bas.
- Les formulaires (épingle, connexion, compte), « Mes suppressions », l'export CSV et GeoJSON, les messages et
  confirmations.
- La fiche de pose (« Annuler », « Valider ici ») et le bandeau de position refusée.

## Contraintes

- Aucune dépendance nouvelle : pas de bibliothèque d'icônes ni de cadre CSS. Les polices sont des fichiers
  (licence OFL), comme la police des étiquettes de la carte aujourd'hui.
- Textes dans `src/i18n/fr.ts`, cibles de 44 px, contour orange de focus de 3 px, mention swisstopo visible.
- Les tests de bout en bout restent verts sur téléphone, tablette et ordinateur ; ceux qui vérifient la
  disposition sont mis à jour pour la nouvelle.

## Approches envisagées

1. **Restyler l'existant par zones, à partir de variables de style communes (retenue).** Couleurs, polices et
   boutons définis une fois ; chaque zone (bandeau, carte, épingles, fiche, liste, barres) passe au style D dans
   sa propre demande de fusion. Le comportement ne change pas, les tests restent le filet.
2. Réécrire l'enveloppe de l'interface d'un coup. Plus rapide à décrire, mais une seule énorme demande de
   fusion, et les régressions se cachent dans la masse.
3. Un cadre CSS (Tailwind ou autre). Dépendance nouvelle, et l'existant est déjà en CSS simple.

## Découpage proposé

1. Fondations : polices, couleurs, boutons, palette de la carte, échelle.
2. Épingles à icônes et noms affichés.
3. Bandeau, choix de la vue, colonne de boutons, bouton de langue.
4. Fiche de l'épingle et liste (téléphone et ordinateur).
5. Barre du bas (profondeur, mesure) et fiches de pose et de position.

## Laissé au constructeur

- Le dessin exact des icônes et du logo, dans l'esprit de la maquette.
- La police des étiquettes de la carte : si produire les glyphes d'IBM Plex pour la carte demande un outil
  nouveau, les étiquettes gardent Noto Sans.
- La tablette : disposition téléphone en portrait, ordinateur en paysage, selon la largeur.

## Choix du constructeur (montrés en capture au propriétaire, corrigés ensuite)

- **Largeur de bascule.** Disposition téléphone sous 900 px de large, ordinateur au-delà. La tablette en portrait
  (820 px) prend donc la disposition téléphone, sans boutons de zoom ; en paysage, celle de l'ordinateur.
- **Profondeur au toucher sur téléphone.** Elle reste : toucher la carte montre la profondeur dans une petite carte
  au-dessus de la mention swisstopo, à la place de celle de la mesure. Sur ordinateur, elle va dans la barre du bas.
- **Noms des épingles.** Écrits à côté de chaque épingle à partir du zoom 16 ; en dessous, seulement celui de
  l'épingle choisie, pour que les noms ne se chevauchent pas sur la carte entière. Toucher un nom choisit
  l'épingle, comme toucher la goutte.
- **Bandeau.** « Boudry plage » et « Lac de Neuchâtel » sont des textes fixes (un seul site). Logo : un repère
  simple en SVG, plus « DiverCity » sur ordinateur.
- **Bouton « FR ».** Un vrai bouton qui ouvre un menu à une seule ligne, « Français », cochée.
- **Compte.** Déconnecté : « Se connecter » dans le bandeau, à la place de la pastille. Les règles de disposition
  actuelles (bouton du compte sous le choix de la vue) et leurs tests sont remplacées.
- **« Ajouter une épingle » hors de la liste.** Lance la pose au centre, comme le bouton actuel de la liste. Pendant
  une pose, ce bouton, la fiche et la barre « N épingles » sont masqués ; « Annuler » rend l'écran d'avant.
- **Tiroir sur téléphone.** Hauteur fixe pour la fiche, sans glisser ; la liste et les formulaires prennent tout le
  panneau, comme aujourd'hui.
- **Couleurs des types.** Celles de la maquette, qui en changent plusieurs (épave violette, repère ocre, autre
  gris). Le type se lit aussi par l'icône et par son nom dans la fiche et la liste.
- **Dégradé de profondeur.** Les teintes de la maquette réparties de 0 à 60 m ; au-delà, la teinte la plus foncée.
- **Police des étiquettes de la carte.** IBM Plex si les glyphes se produisent avec l'outil déjà utilisé pour Noto
  Sans ; sinon Noto Sans reste, et la carte mélange les deux polices.

## Ajouts hors maquette (à valider par le propriétaire)

- Sur téléphone sans épingle choisie, une barre « N épingles » en bas pour ouvrir la liste (la maquette ne montre
  que l'écran avec une épingle choisie ; sans cette barre, la liste serait inaccessible).
- Le nombre d'épingles par type dans les filtres (présent dans la maquette, absent aujourd'hui).
- « Ajouter une épingle » dans le bandeau sur ordinateur et dans la colonne de boutons sur téléphone, en plus de
  l'appui long et du clic droit (présent dans la maquette ; aujourd'hui le bouton est dans la liste).

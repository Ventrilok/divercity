# Étape 1, données de carte : conception

Rédigé le 4 décembre 2026. Complète l'étape 1 de `docs/architecture.md` et `pipeline/README.md`.

## Intention

Produire, à partir des tuiles swissBATHY3D, les deux fichiers de carte d'un site : les isobathes en tuiles
vectorielles et la profondeur en tuiles raster terrain-RGB. Le premier site est Boudry plage.

Ces fichiers alimentent l'étape 2 (courbes étiquetées, ombrage du relief, profondeur sous le curseur), puis la
profondeur proposée à la pose d'une épingle et la distance le long du fond (étape 5). Ce qui compte pour le
plongeur : des courbes lisibles et alignées sur la photo aérienne, et une profondeur lue en un point fidèle à la
donnée swisstopo.

## Objectifs

- Une commande prend le dossier des tuiles d'un lac, une emprise LV95, le niveau de référence du lac et un dossier
  de sortie. Elle écrit `isobaths.pmtiles` et `depth.pmtiles` dans ce dossier.
- Rien n'est écrit en dur pour Boudry. La commande pour Boudry est documentée dans `pipeline/README.md`.
- Les deux fichiers respectent le contrat ci-dessous, sur lequel s'appuie l'étape 2.

## Hors périmètre

- La carte web, l'envoi des fichiers sur Infomaniak, la ligne du site dans la table `sites`.
- Le téléchargement des tuiles swisstopo : elles sont déposées à la main dans `data/<lac>/`.
- La valeur définitive du niveau du lac, décision encore ouverte : c'est un paramètre de la commande.
- Les autres sites.

## À éviter absolument

- Une profondeur lue sous le curseur altérée par le lissage. Elle reste la valeur brute swisstopo, interpolée.
- Des courbes décalées par rapport aux fonds swisstopo. La conversion de coordonnées est exacte.
- Des profondeurs fausses aux zooms inférieurs. Ils se calculent à partir des hauteurs, jamais en moyennant les
  couleurs codées.
- Des données brutes ou des fichiers PMTiles dans Git.

## Données, mesurées le 4 décembre 2026

- `data/lac-neuchatel/` : 311 tuiles ESRI ASCII swissBATHY3D du lac de Neuchâtel, en LV95 (EPSG:2056) avec des
  altitudes LN02 (EPSG:5728), plus un fichier `tiles.txt` à ignorer. Le dossier est ignoré par Git.
- Emprise de Boudry (E 2 556 400 à 2 557 600, N 1 199 300 à 1 201 300) : 6 tuiles complètes de 1000 × 1000
  cellules.
- Au niveau provisoire de 429.3 m : 61 % de l'emprise est sous l'eau, profondeur maximale 128.1 m. 17.5 % des
  cellules sont des terres avec une altitude (jusqu'à 435.6 m), 21 % n'ont pas de données.
- Pente du fond : 0.15 m par mètre en médiane, 0.51 au 95e centile.
- Un lissage gaussien d'écart-type 1 m change l'altitude de 2 cm en médiane, 8 cm au 95e centile, 13 cm au 99e.

## Approches considérées

| Approche | Pour | Contre | Décision |
| --- | --- | --- | --- |
| Cinq outils légers : contourpy, pyproj, Pillow, pmtiles en Python, tippecanoe par Homebrew | 11 Mo en tout ; versions figées, identiques en local et en CI ; un outil par tâche | tippecanoe absent de la CI | Retenue par le propriétaire |
| GDAL par Homebrew, avec Pillow et pmtiles | Outil de référence, moins de code pour les courbes | GDAL et 59 paquets à installer (1.7 Go à télécharger), réinstallé à chaque passage de CI dans une autre version ; pas de commande toute faite pour le codage terrain-RGB | Écartée |
| Formule approchée de swisstopo à la place de pyproj | Aucun outil à ajouter | Décalage d'environ 1 m avec la photo aérienne | Écartée |
| matplotlib, code maison (courbes, PNG, format PMTiles), GeoJSON servi sans découpage | | Lourd, risqué, ou contraire à l'architecture | Écartées |

Changer d'outils plus tard ne touche que `pipeline/` : le site ne voit que les fichiers. Les tests vérifient le
contenu des fichiers, pas la façon de les produire, pour que ce changement reste simple.

## Contrat des fichiers de sortie

Commun aux deux fichiers :

- Tuiles au schéma XYZ (ligne 0 au nord), zooms 12 à 16. Au-delà de 16, la carte agrandit les tuiles du zoom 16.
- Métadonnées : emprise et centre en WGS84, zooms, attribution « Source : Office fédéral de topographie
  swisstopo ».

`isobaths.pmtiles`, tuiles vectorielles :

- Une couche `isobaths` de lignes, en WGS84, coordonnées `[lon, lat]`.
- Propriété `depth` : entier en mètres, positif vers le bas, de 1 à la profondeur maximale de l'emprise.
- Propriété `rank` : 10 si `depth` est multiple de 10, 5 s'il est multiple de 5, 1 sinon.
- Zoom d'apparition par rang : rang 10 dès 12, rang 5 dès 14, rang 1 dès 15. L'étape 2 peut afficher moins, pas
  plus. Au zoom 16, aucune courbe n'est supprimée pour alléger les tuiles.

`depth.pmtiles`, tuiles raster :

- Tuiles PNG RGB de 512 × 512 pixels. L'étape 2 déclare `tileSize: 512` et l'encodage `mapbox`.
- Codage terrain-RGB de Mapbox : `h = -10000 + (R × 65536 + G × 256 + B) × 0.1`, soit une précision de 0.1 m.
- `h` est la hauteur du fond par rapport au niveau de référence du lac, en mètres, négative sous l'eau. Le site
  lit `profondeur = -h` si `h < 0`, sinon « pas de profondeur ».
- `h = 0` pour la terre, les cellules sans données et tout pixel hors emprise.
- Ce choix donne un ombrage du relief dans le bon sens et évite au site de connaître le niveau du lac.

## Traitement

1. Sélection des tuiles : lire l'en-tête de chaque `*.asc` du dossier et garder celles qui touchent l'emprise.
   Ne pas se fier au nom des fichiers.
2. Assemblage : `read_tile` et `mosaic` existants, sur l'emprise.
3. Isobathes :
   - Lisser l'altitude avec un noyau gaussien d'écart-type 1 m, en ignorant les cellules sans données
     (convolution normalisée). Une cellule sans données le reste. Le lissage s'écrit avec numpy, sans nouvelle
     dépendance.
   - Tracer avec contourpy les courbes de l'altitude lissée aux niveaux `niveau du lac - d`, pour `d` de 1 à la
     profondeur maximale. Les cellules de terre gardent leur altitude et seules les cellules sans données sont
     masquées, pour que les courbes peu profondes ne soient pas coupées au bord de l'eau.
   - Placer les sommets aux centres des cellules en LV95, puis les convertir en WGS84 avec pyproj
     (EPSG:2056 vers EPSG:4326).
   - Écrire un GeoJSON avec `depth`, `rank` et le zoom d'apparition de chaque ligne au format attendu par
     tippecanoe, puis le découper avec tippecanoe.
4. Profondeur :
   - Pour chaque zoom de 12 à 16 et chaque tuile qui touche l'emprise, convertir le centre de chaque pixel en LV95
     avec pyproj (EPSG:3857 vers EPSG:2056), lire l'altitude brute par interpolation bilinéaire et en déduire `h`.
   - Les zooms inférieurs se calculent à partir des hauteurs : échantillonnage direct ou moyenne, au choix du
     développeur.
   - Coder `h` en RGB, écrire chaque PNG avec Pillow et l'archive avec la bibliothèque pmtiles.

Paramètres de la commande : dossier des tuiles ; emprise LV95 (ouest, sud, est, nord, en mètres entiers) ; niveau
du lac en mètres LN02 ; dossier de sortie. Pour Boudry : `data/lac-neuchatel`, `2556400 1199300 2557600 1201300`,
`429.3`, `data/boudry`.

## Tests

Tous sur de petites grilles inventées, placées à de vraies coordonnées LV95, sans les données réelles (règle du
pipeline). Ils vérifient des comportements :

- Sélection : seules les tuiles qui touchent l'emprise sont lues, d'après leur en-tête ; un fichier qui n'est pas
  un `.asc` est ignoré.
- Lissage : loin des bords et des trous, un plan incliné reste inchangé ; une cellule sans données le reste ; près
  d'un trou, les valeurs ne sont pas tirées vers zéro.
- Rang : 10 et 20 donnent 10 ; 5 et 15 donnent 5 ; 1 et 7 donnent 1.
- Courbes : sur un plan qui descend de 1 m tous les 10 m, la courbe des 3 m passe à 30 m de la ligne du niveau
  du lac ; chaque courbe porte sa profondeur et son rang ; un trou dans les données ne produit pas de courbe.
- Coordonnées : l'origine LV95 (2 600 000, 1 200 000) donne 46.95108° N, 7.43864° E à 2e-5° près (environ 2 m),
  repères repris de `src/lib/coords.test.ts`.
- Codage : une hauteur de -12.34 m se relit -12.3 m ; la terre et le hors emprise se relisent « pas de
  profondeur ».
- Bout en bout de la profondeur : grille inventée, écriture de `depth.pmtiles`, relecture d'une tuile avec la
  bibliothèque pmtiles ; à chaque zoom, la profondeur décodée en un point connu est juste à 0.1 m près.

L'appel à tippecanoe n'est pas couvert par les tests automatiques, faute de tippecanoe en CI. Il est vérifié à la
réception. Pas de test Playwright : cette étape n'a pas de page web.

## Réception

- `pytest pipeline` et `npm run check` passent.
- Les deux fichiers de Boudry s'ouvrent dans le visualiseur PMTiles, au bon endroit.
- En trois points (plateau peu profond, tombant, fond), la profondeur décodée de `depth.pmtiles` correspond à la
  valeur brute swisstopo au même point, à 0.1 m près hors des pentes fortes. Le relevé figure dans la demande de
  fusion.
- Le propriétaire compare, dans le visualiseur, la forme des courbes avec son essai du 4 décembre. Cet essai est
  une image hors du dépôt, faite avec matplotlib : courbes au mètre, « lissage léger » aux réglages inconnus. Seule
  la forme compte ici : le gras tous les 10 m est un style de l'étape 2, que le visualiseur n'affiche pas. Si le
  lissage paraît trop faible ou trop fort, seul l'écart-type change.

## Découpage

- 1a, isobathes : sélection des tuiles, lissage, courbes, conversion, appel à tippecanoe, commande, README, ajout
  de contourpy et pyproj.
- 1b, profondeur : tuiles Web Mercator, échantillonnage, codage, PNG, archive PMTiles, extension de la commande,
  README, ajout de Pillow et pmtiles.
- Chaque demande de fusion reste sous 400 lignes modifiées. Au-delà, découper encore.

## Installation

- Versions figées (`==`) dans `pipeline/requirements.txt`, numpy et pytest compris.
- Le README explique l'environnement virtuel `.venv` (ignoré par Git), `pip install -r pipeline/requirements.txt`
  et `brew install tippecanoe`.
- La CI installe les bibliothèques comme aujourd'hui, avec le cache pip. Si une version figée n'existe pas pour le
  Python de la CI (3.12), aligner la CI sur la version locale (3.14).

## Décisions

Prises par le propriétaire :

- Les cinq outils légers, conversion exacte comprise. Conséquence acceptée : tippecanoe n'est pas testé en CI.

Choix du concepteur, à vérifier :

- Lissage d'écart-type 1 m pour les courbes seulement ; profondeur brute sous le curseur.
- Deux demandes de fusion, pas de test Playwright à cette étape.
- Hauteur négative par rapport au niveau du lac dans `depth.pmtiles`, valeur 0 pour « pas de profondeur ».
- Zooms 12 à 16, tuiles raster de 512 pixels, interpolation bilinéaire.
- Zooms d'apparition des rangs (12, 14, 15), à ajuster à l'étape 2 en relançant la commande.
- Sortie dans `data/<site>/`, noms `isobaths.pmtiles` et `depth.pmtiles`.
- Versions figées pour toutes les dépendances Python du pipeline.

## Laissé au développeur

- Noms et découpage des modules Python, dans la limite de 200 lignes par fichier.
- Options exactes de tippecanoe, tant que le contrat est respecté.
- Méthode de calcul des zooms inférieurs de la profondeur, à partir des hauteurs.
- GeoJSON intermédiaire en fichier temporaire ou transmis directement à tippecanoe.
- Sort de `to_depth` s'il n'a plus d'usage : pas de code mort.

## Points ouverts, hors de cette étape

- Niveau de référence définitif du lac de Neuchâtel, à exprimer en LN02 comme les tuiles. Changer la valeur
  revient à relancer la commande.
- Zooms d'apparition des courbes par rang, à revoir à l'étape 2 en voyant la carte.

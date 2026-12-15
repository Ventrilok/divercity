# Plusieurs lacs entiers, et des sites de plongée

Validé par le propriétaire le 2026-12-13.

## Pourquoi

La carte ne couvre que la zone de Boudry plage. Le propriétaire veut tout le lac de Neuchâtel. Les plongeurs parlent
de sites (Boudry, Vaumarcus, Saint-Aubin), qui n'ont pas de frontière. Plus tard viendront des informations par site,
une barre de recherche et d'autres lacs (données du Léman, de Thoune, de Zoug et de Zurich déjà téléchargées).

## Modèle

- Un **lac** porte la carte : niveau de référence, emprise et fichiers de carte. Les plongeurs ne le modifient pas.
  Ajouter un lac ne demande que des données : préparer ses fichiers, les envoyer sur l'hébergement, ajouter sa
  ligne en base. Aucun code.
- Un **site** est un nom et un seul point d'entrée, sans frontière. Il peut être sur un lac, sur un lac sans carte ou
  sur une rivière. Son nom est unique sur son lac, sans tenir compte des majuscules, des accents ni des lettres
  d'apparence identique ; les sites sans lac forment un seul ensemble pour cette règle.
- Une **épingle** appartient à un seul site.
- Le lac d'un site est celui dont la carte couvre son point d'entrée, calculé par la base. Hors de tout lac connu
  (rivière, lac sans carte), le site n'a pas de lac : la profondeur n'y est pas lue sur la carte, elle se saisit à la
  main ou reste vide.
- La fiche actuelle « Boudry plage » donne le lac « Lac de Neuchâtel » et le site « Boudry plage ». Les épingles
  restent rattachées à Boudry.

## Carte

- La carte montre tous les lacs connus. On passe d'un lac à l'autre en se déplaçant sur la carte (la recherche
  viendra plus tard). Elle s'ouvre toujours sur Boudry plage.
- Les cartes d'un lac ne sont téléchargées que pour la zone affichée : un lac hors de l'écran ne coûte rien. La
  profondeur sous le curseur est lue dans les fichiers du lac survolé.
- Toutes les épingles et tous les sites sont chargés d'un coup : leur volume est petit. Le chargement par zone
  viendra quand le volume le justifiera.
- Toutes les épingles sont affichées. Le regroupement des épingles proches quand on dézoome reste l'issue 184.
- Chaque site est affiché à son point d'entrée, avec son nom, à tous les zooms.
- Le titre de l'écran et le menu latéral deviennent « Carte des lacs ». L'adresse de la carte ne change pas, pour que les liens déjà
  partagés marchent encore.

## Sites

Tout plongeur inscrit peut, comme pour les épingles :

- créer un site ;
- toucher le nom d'un site pour ouvrir sa fiche : nom, nombre d'épingles ;
- renommer le site ;
- déplacer son point d'entrée : après « Déplacer », le prochain toucher sur la carte donne le nouveau point. Le
  déplacement est refusé si une épingle du site se retrouverait à plus de 1 km, avec le nombre d'épingles concernées ;
- supprimer le site, seulement s'il n'a aucune épingle en ligne. La suppression est définitive pour les plongeurs.

Chaque création, modification et suppression laisse une ligne d'historique, comme pour les épingles, et compte dans
une limite de 60 changements de sites par 10 minutes.

## Épingle et site

- Une épingle est à 1 km au plus du point d'entrée de son site. La base refuse une épingle plus éloignée, à la
  pose comme au déplacement : pas d'épingle isolée sans site proche, même sans carte de profondeur (issue 174).
- Le formulaire de l'épingle gagne un champ « Site ». Il propose les sites à 1 km au plus de l'épingle, du plus
  proche au plus loin, puis par ordre alphabétique à distance égale, et « Nouveau site ».
- À la pose : le site le plus proche à moins de 1 km est présélectionné. Si aucun site n'est à moins de 1 km,
  « Nouveau site » est présélectionné, avec un champ pour son nom. Son point d'entrée est d'abord la position de
  l'épingle, et se corrige depuis la fiche du site.
- En modification : le site actuel de l'épingle est présélectionné, et le plongeur peut en changer.
- Une épingle ne peut ni être posée ni être remise en ligne sur un site supprimé.

## Liste des épingles

Elle montre toutes les épingles, avec deux nouveaux filtres : par lac et par site (« Tous » par défaut). Le filtre
de lac propose aussi « Autres plans d'eau » pour les sites sans lac. L'export
suit les filtres, comme aujourd'hui.

## Préparation des cartes

Le programme de préparation traite le lac par blocs, pour tenir en mémoire sur un poste de travail. Le résultat est
identique à un traitement d'un seul tenant. Les fichiers du lac vont dans un nouveau dossier de l'hébergement.
Estimation : 100 à 200 Mo.

## Mise en ligne

1. Le propriétaire vérifie que les épingles déjà en ligne sont toutes à 1 km au plus du point d'entrée de
   Boudry plage (requête fournie dans la demande de fusion de la base). Sinon, le point d'entrée est corrigé avant.
2. Le propriétaire envoie les fichiers du lac dans le nouveau dossier de l'hébergement. Cela ne change rien en ligne,
   et les vérifications automatiques en ont besoin dès la demande de fusion de la carte.
3. Il publie la version : la base passe au modèle lac et site, et le site lit les fichiers du lac.
4. Les fichiers de Boudry restent sur l'hébergement jusqu'à ce que le propriétaire les retire.

## Essai local

Après les cinq demandes de fusion, le lac de Zoug et le lac de Thoune sont ajoutés en local seulement (fichiers et
ligne en base), pour vérifier qu'un nouveau lac ne demande aucun code. Rien n'est mis en ligne.

## Points à confirmer

- Le point d'entrée de Boudry plage : par défaut, le centre de la carte actuelle. Il se corrige depuis la fiche du
  site.
- Le niveau de référence du lac, 429,30 m, est toujours provisoire. Ceux de Zoug et de Thoune sont à trouver chez
  swisstopo ; l'essai local peut partir de valeurs approchées.

## Laissé de côté

La barre de recherche, le chargement des épingles par zone, les informations par site, la restauration d'un site supprimé et le
regroupement des épingles (issue 184).

## Découpage

1. Préparation des cartes par blocs, puis fabrication des fichiers du lac.
2. Base : lacs, sites, historique et limite des sites, site modifiable sur une épingle.
3. Carte de tous les lacs connus, toutes les épingles.
4. Sites sur la carte, fiche du site.
5. Champ « Site » dans le formulaire de l'épingle, filtres par lac et par site sur la liste.

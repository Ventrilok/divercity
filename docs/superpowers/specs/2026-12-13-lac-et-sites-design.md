# Le lac de Neuchâtel entier, et des sites de plongée

Validé par le propriétaire le 2026-12-13.

## Pourquoi

La carte ne couvre que la zone de Boudry plage. Le propriétaire veut tout le lac de Neuchâtel. Les plongeurs parlent
de sites (Boudry, Vaumarcus, Saint-Aubin), qui n'ont pas de frontière. Plus tard viendront des informations par site,
une barre de recherche et d'autres lacs (données du Léman, de Thoune, de Zoug et de Zurich déjà téléchargées).

## Modèle

- Un **lac** porte la carte : niveau de référence, emprise et fichiers de carte. Les plongeurs ne le modifient pas.
- Un **site** est un nom et un seul point d'entrée, sans frontière, sur un lac. Son nom est unique sur le lac, sans
  tenir compte des majuscules, des accents ni des lettres d'apparence identique.
- Une **épingle** appartient à un seul site.
- La fiche actuelle « Boudry plage » donne le lac « Lac de Neuchâtel » et le site « Boudry plage ». Les épingles
  restent rattachées à Boudry.

## Carte

- La carte couvre tout le lac. Elle s'ouvre toujours sur Boudry plage.
- Toutes les épingles du lac sont affichées. Le regroupement des épingles proches quand on dézoome reste l'issue 184.
- Chaque site est affiché à son point d'entrée, avec son nom, à tous les zooms.
- Le titre de l'écran devient « Lac de Neuchâtel ». L'adresse de la carte ne change pas, pour que les liens déjà
  partagés marchent encore.

## Sites

Tout plongeur inscrit peut, comme pour les épingles :

- créer un site ;
- toucher le nom d'un site pour ouvrir sa fiche : nom, nombre d'épingles ;
- renommer le site ;
- déplacer son point d'entrée : après « Déplacer », le prochain toucher sur la carte donne le nouveau point ;
- supprimer le site, seulement s'il n'a aucune épingle en ligne. La suppression est définitive pour les plongeurs.

Chaque création, modification et suppression laisse une ligne d'historique, comme pour les épingles, et compte dans
une limite de 60 changements de sites par 10 minutes.

## Épingle et site

- Le formulaire de l'épingle gagne un champ « Site ». La liste est triée du plus proche au plus loin de l'épingle,
  puis par ordre alphabétique à distance égale.
- À la pose : le site le plus proche à moins de 1 km est présélectionné. Si aucun site n'est à moins de 1 km,
  « Nouveau site » est présélectionné, avec un champ pour son nom. Son point d'entrée est d'abord la position de
  l'épingle, et se corrige depuis la fiche du site.
- En modification : le site actuel de l'épingle est présélectionné, et le plongeur peut en changer.
- Une épingle ne peut ni être posée ni être remise en ligne sur un site supprimé.

## Liste des épingles

Elle montre toutes les épingles du lac, avec un nouveau filtre par site (« Tous les sites » par défaut). L'export
suit les filtres, comme aujourd'hui.

## Préparation des cartes

Le programme de préparation traite le lac par blocs, pour tenir en mémoire sur un poste de travail. Le résultat est
identique à un traitement d'un seul tenant. Les fichiers du lac vont dans un nouveau dossier de l'hébergement.
Estimation : 100 à 200 Mo.

## Mise en ligne

1. Le propriétaire envoie les fichiers du lac dans le nouveau dossier de l'hébergement. Cela ne change rien en ligne,
   et les vérifications automatiques en ont besoin dès la demande de fusion de la carte.
2. Il publie la version : la base passe au modèle lac et site, et le site lit les fichiers du lac.
3. Les fichiers de Boudry restent sur l'hébergement jusqu'à ce que le propriétaire les retire.

## Points à confirmer

- Le point d'entrée de Boudry plage : par défaut, le centre de la carte actuelle. Il se corrige depuis la fiche du
  site.
- Le niveau de référence du lac, 429,30 m, est toujours provisoire.

## Laissé de côté

Le choix d'un autre lac, la barre de recherche, les informations par site, la restauration d'un site supprimé et le
regroupement des épingles (issue 184).

## Découpage

1. Préparation des cartes par blocs, puis fabrication des fichiers du lac.
2. Base : lacs, sites, historique et limite des sites, site modifiable sur une épingle.
3. Carte du lac entier, épingles de tout le lac.
4. Sites sur la carte, fiche du site.
5. Champ « Site » dans le formulaire de l'épingle, filtre par site sur la liste.

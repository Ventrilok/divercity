---
paths:
  - "pipeline/**"
---

# Pipeline de données

- Le pipeline tourne sur le poste du propriétaire, à la demande. Il n'est jamais lancé par le site.
- Entrée : tuiles swissBATHY3D au format ESRI ASCII, en LV95 (EPSG:2056), altitude en mètres.
- Sortie : deux fichiers PMTiles par site, les isobathes en vectoriel et la profondeur en terrain-RGB.
- Les données brutes (`data/`) et les tuiles du site (`public/tiles/<site>/`) restent hors de Git (dossiers ignorés).
- La profondeur vaut le niveau de référence du lac moins l'altitude. Le niveau est un paramètre, un par lac.
- Les tuiles ne font pas toutes 1000 sur 1000 cellules : lis toujours l'en-tête.
- Le pipeline prend un lac et une emprise en paramètres. Rien n'est écrit en dur pour Boudry.
- Chaque fonction est testée sur une petite tuile synthétique, sans dépendre des données réelles.

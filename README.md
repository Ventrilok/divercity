# DiverCity

Carte collaborative des sites de plongée, en commençant par Boudry plage (lac de Neuchâtel).
Site : [divercity.me](https://divercity.me)

- Carte bathymétrique avec isobathes tous les mètres, à partir des données swissBATHY3D de swisstopo.
- Épingles posées et corrigées par les plongeurs, sur le modèle d'un wiki.
- Lecture publique, écriture avec un compte.

## Documentation

- [Architecture](docs/architecture.md) : décisions, schéma de données, plan de réalisation.
- [CLAUDE.md](CLAUDE.md) : règles de travail pour Claude Code.

## Développement

```bash
npm install
npm run check   # lint, types, tests, formatage
```

## Voir la carte en local

1. `npm install`.
2. Placer les tuiles dans `public/tiles/boudry/` (`isobaths.pmtiles` et `depth.pmtiles`). Soit lancer le pipeline
   avec `--out public/tiles/boudry`, soit déplacer les fichiers de `data/boudry/`. Ils sont ignorés par Git.
3. `npm run dev`, puis ouvrir l'adresse affichée.

Pour le test de bout en bout, installer une fois le navigateur de Playwright avec
`npx playwright install chromium`, puis lancer `npm run e2e`. Il construit le site, le sert sur le port 4173 et
le teste sur téléphone, tablette et ordinateur. Sans les tuiles, il échoue et indique de lancer le pipeline.
Il tourne en local uniquement ; il passera dans la CI à l'étape 7.

Le pipeline de données cartographiques est décrit dans [pipeline/README.md](pipeline/README.md).

## Sources des données

Données bathymétriques et fonds de carte : Office fédéral de topographie swisstopo.

Glyphes des étiquettes : Noto Sans Regular, signes 0 à 255, tirés de protomaps/basemaps-assets, licence SIL Open
Font License 1.1 (`public/fonts/OFL.txt`).

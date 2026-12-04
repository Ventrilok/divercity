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

Le pipeline de données cartographiques est décrit dans [pipeline/README.md](pipeline/README.md).

## Sources des données

Données bathymétriques et fonds de carte : Office fédéral de topographie swisstopo.

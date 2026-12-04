# Clean code

Ces règles valent pour tout le dépôt. Les limites chiffrées sont vérifiées par ESLint.

## Taille et complexité

- Un fichier : 200 lignes au plus. Une fonction : 50 lignes au plus.
- Complexité cyclomatique de 10 au plus, 3 niveaux d'imbrication, 4 paramètres.
- Un fichier fait une chose. Si son nom demande un « et », il faut le découper.

## Simplicité

- Écris le code pour le besoin d'aujourd'hui. Pas de paramètre, d'option ou d'interface pour un besoin supposé.
- Préfère trois lignes répétées à une abstraction prématurée. Factorise au troisième usage.
- Préfère une fonction pure à une classe, et une donnée simple à un objet configurable.
- Pas de code mort, pas de code commenté, pas de `TODO` sans ticket.

## Lisibilité

- Les noms disent l'intention : `distanceAlongBottom`, pas `calc2`.
- Pas de `any`, pas de `as` pour contourner le typage. Si le type est faux, corrige le type.
- Un commentaire explique pourquoi, jamais ce que fait la ligne.
- Les valeurs métier ont un nom et une unité : `lakeLevelM`, `depthM`, `bearingDeg`.

## Évolutivité

- Une fonctionnalité vit dans son dossier et n'importe pas le contenu d'un autre dossier de fonctionnalité.
- Le code partagé entre fonctionnalités va dans `src/lib/`, sans dépendance à React, MapLibre ou Supabase.
- Les dépendances externes sont isolées : MapLibre dans `src/map/`, Supabase dans `src/data/`.

## Quand une règle bloque

Découpe, simplifie ou renomme. Ne désactive pas la règle. Si elle semble vraiment inadaptée,
explique pourquoi dans la demande de fusion et laisse le propriétaire décider.

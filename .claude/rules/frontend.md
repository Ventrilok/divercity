---
paths:
  - "src/**/*.ts"
  - "src/**/*.tsx"
---

# Front (React, TypeScript)

- Composants fonctionnels uniquement. Un composant par fichier, nommé comme le fichier.
- Un composant affiche. Le calcul va dans `src/lib/`, l'accès aux données dans `src/data/`.
- État local avec `useState`. Pas de bibliothèque d'état global tant qu'un besoin réel ne l'impose pas.
- Pas de `useEffect` pour dériver une valeur : calcule-la pendant le rendu.
- Les textes affichés viennent de `src/i18n/`. Aucune chaîne en français dans un composant.
- Le site est adaptatif : chaque écran fonctionne sur téléphone, tablette et ordinateur.
  - Ordinateur : carte à gauche, panneau des épingles à droite.
  - Tablette : carte plein écran, panneau repliable.
  - Téléphone : carte plein écran, panneau en tiroir depuis le bas, cibles tactiles d'au moins 44 px.
- Accessibilité : chaque contrôle a un libellé, le focus clavier est visible, les formulaires utilisent `<label>`.
- Tout texte venant d'un utilisateur est affiché comme texte, jamais injecté comme HTML.

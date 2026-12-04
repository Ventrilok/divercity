---
paths:
  - "**/*.test.ts"
  - "**/*.test.tsx"
  - "e2e/**"
  - "pipeline/test_*.py"
---

# Tests

- Un test vérifie un comportement, pas une implémentation. Son nom décrit ce comportement.
- Le fichier de test est à côté du fichier testé : `coords.ts`, `coords.test.ts`.
- Les fonctions de `src/lib/` sont testées avec des valeurs de référence vérifiables.
- Pas de simulation de Supabase dans les tests unitaires : teste la logique pure, et couvre l'accès aux données
  par un test de bout en bout.
- Chaque étape du plan ajoute un test Playwright de son résultat vérifiable, exécuté sur trois tailles d'écran :
  téléphone, tablette et ordinateur.
- Un test qui échoue se corrige ou se discute. Il ne se désactive pas et ne se supprime pas en silence.

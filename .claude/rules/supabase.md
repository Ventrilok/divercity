---
paths:
  - "supabase/**"
  - "src/data/**"
  - "src/auth/**"
---

# Supabase

## Accès aux données

- `src/data/` est le seul dossier qui importe `@supabase/supabase-js`.
- Le reste du code appelle des fonctions métier (`listPins`, `createPin`, `updatePin`, `removePin`) et ne voit
  jamais une requête Supabase.
- Les types de la base sont générés par la CLI Supabase, jamais écrits à la main.

## Schéma

- Toute modification du schéma passe par une migration SQL dans `supabase/migrations/`. Rien n'est modifié
  à la main dans le tableau de bord.
- Une migration appliquée ne se modifie plus : on en ajoute une nouvelle.
- Une épingle ne se supprime jamais physiquement : la suppression remplit `deleted_at`.
- Le déclencheur d'historique écrit l'état complet de l'épingle dans `pin_revisions` à chaque changement.

## Sécurité

- RLS activé sur chaque table, dans la même migration que sa création.
- Lecture publique des épingles non supprimées. Écriture réservée aux utilisateurs connectés.
- `pin_revisions` n'est écrit que par le déclencheur.
- L'adresse e-mail d'un utilisateur n'est jamais exposée : seul le pseudonyme de `profiles` est public.
- Seule la clé publique (`anon`) apparaît dans le code du site. La clé `service_role` reste dans les secrets GitHub.
- Chaque règle RLS a un test : une requête anonyme lit les épingles et ne peut rien écrire.

## Demande de fusion

Une demande de fusion qui touche à `supabase/` explique chaque règle RLS en une phrase. Le propriétaire les
relit ligne à ligne avant de fusionner.

# Administration des épingles

L'administrateur est le propriétaire du projet Supabase, dans le tableau de bord en ligne. L'éditeur SQL
y agit en tant que `postgres` : aucune règle d'accès (RLS) ne s'applique, et la limite d'écriture ne le
concerne pas. Ses changements entrent quand même dans l'historique, avec un auteur vide, puisqu'aucun
plongeur n'est connecté.

## Lire l'historique d'une épingle

Chaque création, modification et suppression d'une épingle ajoute une ligne à l'historique, avec une copie
complète de l'épingle à ce moment (la colonne `snapshot`). Remplacez l'identifiant par celui de l'épingle :

```sql
select id, action, changed_by, changed_at, snapshot
from public.pin_revisions
where pin_id = '00000000-0000-0000-0000-000000000000'
order by changed_at;
```

`action` vaut `create`, `update` ou `delete`. `changed_by` est l'identifiant du plongeur, vide si le
changement vient de l'éditeur SQL ou d'un compte supprimé depuis.

## Restaurer une version

Repérez dans l'historique la ligne dont la copie est celle à retrouver, puis remplacez `123` par son
`id`. L'épingle reprend alors le contenu de cette version, y compris sa suppression éventuelle :

```sql
update public.pins as pin
set name = old.name, type = old.type, geom = old.geom, depth_m = old.depth_m,
    depth_source = old.depth_source, note = old.note, deleted_at = old.deleted_at
from public.pin_revisions as revision,
     jsonb_populate_record(null::public.pins, revision.snapshot) as old
where revision.id = 123 and pin.id = revision.pin_id;
```

La restauration est elle-même un changement : elle ajoute une ligne `update` à l'historique, sans auteur.
Cette requête est testée mot pour mot par `supabase/tests/administration.test.sql`.

## Bloquer un compte

Dans le tableau de bord : Authentification, Utilisateurs, puis « Ban user » sur le compte. Une session déjà
ouverte reste valable jusqu'à une heure ; le blocage joue pleinement ensuite.

## Supprimer un compte à la demande du plongeur

Dans le tableau de bord : Authentification, Utilisateurs, puis suppression du compte. Ce qui se passe :

- Ses épingles restent sur la carte.
- Leur auteur devient vide, sur les épingles comme sur ses lignes d'historique.
- Aucune ligne n'est ajoutée à l'historique, et les attributions des autres plongeurs sont conservées.
- Son profil (pseudonyme) disparaît avec le compte.
- Les copies de versions (la colonne `snapshot` de chaque ligne d'historique) contiennent encore
  l'identifiant interne du compte supprimé. Ce n'est ni un nom ni une adresse e-mail, mais c'est une
  question ouverte à trancher à l'étape de la vie privée.

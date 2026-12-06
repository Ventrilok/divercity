# Administration des épingles

L'administrateur est le propriétaire du projet Supabase, dans le tableau de bord en ligne. L'éditeur SQL
y agit en tant que `postgres` : aucune règle d'accès (RLS) ne s'applique, et la limite d'écriture ne le
concerne pas. Ses changements entrent quand même dans l'historique, avec un auteur vide, puisqu'aucun
plongeur n'est connecté. Seule exception : une modification qui ne touche que des colonnes fermées aux
plongeurs (le site, les auteurs, les dates de création et de modification) n'ajoute aucune ligne à
l'historique.

## Lire l'historique d'une épingle

Chaque création, modification et suppression d'une épingle ajoute une ligne à l'historique, avec une copie
complète de l'épingle à ce moment (la colonne `snapshot`). Remplacez l'identifiant par celui de l'épingle :

```sql
select id, action, changed_by, changed_at, snapshot
from public.pin_revisions
where pin_id = '00000000-0000-0000-0000-000000000000'
order by changed_at, id;
```

`action` vaut `create`, `update` ou `delete`. `changed_by` est l'identifiant du plongeur, vide seulement si le
changement vient de l'éditeur SQL. Un compte supprimé garde ses lignes, sous le nom « divers-N ». Les lignes écrites dans une même
transaction ont la même heure : le tri par `id` les garde dans l'ordre.

## Restaurer une version

Un plongeur remet lui-même en ligne une épingle qu'il a supprimée, depuis « Mes suppressions » en bas de la
liste des épingles : l'historique montre alors une ligne `update` à son nom. La requête ci-dessous sert pour le
reste : une épingle supprimée par un autre plongeur ou par un compte supprimé depuis, ou le retour à une version
plus ancienne.

Repérez dans l'historique la ligne dont la copie est celle à retrouver, puis remplacez `123` par son
`id`. L'épingle reprend alors le contenu de cette version, y compris sa suppression éventuelle :

```sql
update public.pins as pin
set name = old.name, type = old.type, geom = old.geom, depth_m = old.depth_m,
    depth_source = old.depth_source, note = old.note, deleted_at = old.deleted_at
from public.pin_revisions as revision,
     jsonb_populate_record(null::public.pins, revision.snapshot) as old
where revision.id = 123 and pin.id = revision.pin_id
returning pin.id, pin.name, pin.deleted_at;
```

La requête renvoie l'épingle restaurée (identifiant, nom, date de suppression vide si elle est visible) :
vérifiez que c'est la bonne. Si elle ne renvoie aucune ligne, l'`id` de version était faux et rien n'a
changé.

La restauration est elle-même un changement, inscrit dans l'historique sans auteur : une ligne `update` en
général. Mais restaurer, sur une épingle visible, une version où elle était supprimée la supprime de
nouveau et ajoute une ligne `delete`. Cette requête est testée mot pour mot par
`supabase/tests/administration.test.sql`.

## Bloquer un compte

Dans le tableau de bord : Authentification, Utilisateurs, puis « Ban user » sur le compte. Une session déjà
ouverte reste valable jusqu'à une heure ; le blocage joue pleinement ensuite.

## Supprimer un compte à la demande du plongeur

Le plongeur le fait lui-même dans « Mon compte ». Depuis le tableau de bord (Authentification, Utilisateurs,
« Delete user »), le résultat est le même : ce n'est pas une suppression douce. Ce qui se passe :

- Ses épingles restent sur la carte, et gardent son identifiant comme auteur.
- Son profil reste, renommé « divers-N » et marqué comme compte supprimé ; N est unique.
- Ses lignes d'historique restent, sous ce nom.
- Aucune ligne n'est ajoutée à l'historique.
- Ses sessions sont supprimées. Son jeton d'accès, valable jusqu'à une heure, ne peut plus rien écrire.
- Les copies de versions (la colonne `snapshot`) contiennent encore l'identifiant interne du compte. Il ne mène
  plus qu'à « divers-N » : ce n'est ni un nom ni une adresse e-mail.

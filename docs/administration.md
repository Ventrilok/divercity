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

## Avant la mise en ligne : comptes

Contrôles à faire sur le projet Supabase hébergé avant d'ouvrir les inscriptions (étape 7).

**Base de données**

- `supabase db push` accepte les déclencheurs sur `auth.users` et la fonction `delete_my_account`.
- Essai en ligne : inscrire un plongeur de test, puis le supprimer depuis le site. Il faut obtenir un profil
  « divers-N », plus aucune session, un ancien jeton refusé (403) sur les épingles, et plus de lignes dans le
  journal d'audit du compte. Les règles RLS de `auth.audit_log_entries` peuvent rendre cette purge sans effet,
  sans erreur : le vérifier.
- `lower('ÉLODIE')` donne `élodie` en ligne comme en local (unicité sans tenir compte des majuscules).
- `normalize('Ｍarin', nfkc)` donne `Marin` en ligne comme en local (unicité sans tenir compte des variantes de
  lettres).
- Un profil refusé par la base à l'inscription se lit toujours « Ce pseudonyme n'a pas pu être enregistré ».

**Réglages Authentification**

- Confirmation de l'adresse activée.
- Mot de passe : 8 caractères au moins, sans règle de composition.
- « Secure password change » désactivé, ou vérifier que le lien de réinitialisation enregistre bien le mot de passe.
- Durée de validité des liens e-mail : 3600 s. Durée du jeton d'accès (JWT) : 3600 s.
- Connexions anonymes désactivées. Contrôle des mots de passe divulgués désactivé.
- Délai entre deux e-mails à la même adresse : 60 s.
- URL du site et liste des redirections autorisées : `https://divercity.me/`, avec le retour par fragment
  (`#access_token=…`).
- CAPTCHA exigé aussi sur `/resend`.
- L'e-mail du lien magique reste le modèle anglais par défaut de Supabase : plus personne ne le reçoit.
- E-mail de confirmation (« Confirm signup ») : il contient un code, plus de lien. Coller
  `supabase/templates/confirmation.html` et le sujet « Votre code pour DiverCity » dans le tableau de bord au moment
  de publier la version qui l'introduit (pas avant : l'ancien site attend un lien ; pas après : le nouveau attend un
  code). Longueur du code (« Email OTP length ») : 6 chiffres attendus, le site accepte de 6 à 10.

**Envoi des e-mails**

- Brancher un SMTP avant d'ouvrir les inscriptions : sans lui, une adresse inconnue reçoit une erreur et une
  adresse connue « envoyé », ce qui révèle quelles adresses ont un compte.
- Le plafond horaire d'e-mails : une fois atteint, « Mot de passe oublié » répond « envoyé ».
- Réponse en ligne à une inscription sur une adresse déjà confirmée (200 sans identité, ou 422) : le site répond
  « Cette adresse a déjà un compte » dans les deux cas. Choix du propriétaire (2026-12-13) : n'importe qui peut
  ainsi savoir si une adresse a un compte.
- Les antivirus et filtres de messagerie (Outlook) peuvent ouvrir un lien à usage unique avant le plongeur : si
  des plongeurs signalent des liens expirés, c'est la première piste.

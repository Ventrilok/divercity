# Comptes : adresse e-mail, mot de passe et pseudonyme

Décision du propriétaire, le 6 décembre 2026 après son premier essai en local : le lien de connexion envoyé par
e-mail (« lien magique ») laisse la place à un compte classique. Rien n'est encore en ligne : seule la pile Supabase
locale existe, avec le compte du propriétaire et les comptes de test.

## Décisions du propriétaire

- Inscription par adresse e-mail, mot de passe et pseudonyme choisi à l'inscription, unique.
- On garde la confirmation de l'adresse par e-mail à l'inscription, et « Mot de passe oublié ».
- Seul un plongeur connecté ajoute, modifie ou supprime des épingles, comme aujourd'hui.
- « Supprimer mon compte » : les épingles du plongeur et leur historique restent ; le nom d'auteur affiché devient
  un « divers-xxx » généré, un par compte supprimé.
- Pas de questions au propriétaire : le rédacteur tranche, et liste chacun de ses choix plus bas
  (« Choix du rédacteur ») pour que le propriétaire les vérifie. Rien d'autre n'est construit ; les idées vont dans
  « Hors périmètre ».

## Ce qui change pour un plongeur

- « Se connecter » ouvre une fenêtre adresse et mot de passe, au lieu d'envoyer un lien.
- « Créer un compte » demande pseudonyme, adresse et mot de passe. Un lien de confirmation arrive par e-mail ;
  l'ouvrir active le compte et connecte le plongeur.
- « Mot de passe oublié » envoie un lien qui ouvre « Nouveau mot de passe ».
- « Mon compte » garde le pseudonyme modifiable et gagne « Supprimer mon compte ».
- Visiteurs, épingles, historique, limite d'écriture : rien ne change.

## Écrans

Une seule fenêtre de connexion, qui passe d'un écran à l'autre sans se fermer. Même largeur qu'aujourd'hui
(360 px au plus, 16 px des bords sur téléphone), mêmes boutons et contour de focus.

```
┌ Connexion ──────────────────────┐   ┌ Créer un compte ────────────────┐
│ Adresse e-mail [_____________]  │   │ Pseudonyme     [_____________]  │
│ Mot de passe   [_____________]  │   │ Visible par tous sur les        │
│ [vérification anti-robot]       │   │ épingles, 2 à 30 caractères.    │
│ [      Se connecter      ]      │   │ Adresse e-mail [_____________]  │
│ Mot de passe oublié ?           │   │ Jamais affichée sur le site.    │
│ Pas encore de compte ?          │   │ Mot de passe   [_____________]  │
│ Créer un compte                 │   │ 8 caractères au moins.          │
│ [         Fermer         ]      │   │ [vérification anti-robot]       │
└─────────────────────────────────┘   │ [     Créer le compte    ]      │
                                      │ Déjà un compte ? Se connecter   │
┌ Mot de passe oublié ────────────┐   │ [         Fermer         ]      │
│ Recevez par e-mail un lien pour │   └─────────────────────────────────┘
│ choisir un nouveau mot de passe.│
│ Adresse e-mail [_____________]  │   ┌ Nouveau mot de passe ───────────┐
│ [vérification anti-robot]       │   │ Nouveau mot de passe [________] │
│ [    Recevoir le lien    ]      │   │ 8 caractères au moins.          │
│ Retour à la connexion           │   │ [       Enregistrer      ]      │
│ [         Fermer         ]      │   │ [         Fermer         ]      │
└─────────────────────────────────┘   └─────────────────────────────────┘
```

« Mot de passe oublié ? », « Créer un compte », « Se connecter » et « Retour à la connexion » sont des boutons
d'aspect lien, de 44 px de haut, qui changent d'écran dans la même fenêtre.

### Connexion

- Bonne adresse et bon mot de passe : la fenêtre se ferme, la pastille du compte apparaît (comme aujourd'hui).
- Adresse inconnue ou mauvais mot de passe : un seul et même message, qui ne dit pas lequel des deux est faux.
- Adresse pas encore confirmée (le mot de passe est juste) : un message, et le bouton « Renvoyer l'e-mail de
  confirmation ».
- Trop d'essais : un message ; Supabase refuse pendant quelques minutes.

### Créer un compte

- Avant tout envoi, le site vérifie le pseudonyme : longueur, préfixe « divers- » réservé, et déjà pris (sans tenir
  compte des majuscules). Un pseudonyme refusé n'envoie rien, ni requête d'inscription ni e-mail ; le message
  s'affiche sous le champ, qui est marqué invalide (comme dans « Mon compte » aujourd'hui).
- Ensuite, la réponse est la même que l'adresse ait déjà un compte ou non : « si cette adresse n'a pas encore de
  compte, un lien vient d'y être envoyé ». Une adresse déjà inscrite ne reçoit rien et aucun compte n'est créé.
- Mot de passe trop court : le navigateur bloque l'envoi (8 caractères au moins) ; si Supabase le refuse quand
  même, un message.
- Si la base refuse malgré tout le pseudonyme (pris à la même seconde par un autre, caractère invisible), un message
  invite à en choisir un autre.

### Confirmation de l'adresse

Le lien de l'e-mail active le compte et connecte le plongeur sur l'appareil où il l'ouvre. Un lien expiré ou déjà
servi ouvre la fenêtre de connexion avec une explication, comme aujourd'hui (texte mis à jour).

### Mot de passe oublié

- Même réponse que l'adresse ait un compte ou non.
- Le lien de l'e-mail connecte le plongeur et ouvre aussitôt « Nouveau mot de passe ». S'il ferme sans
  enregistrer, il reste connecté et son ancien mot de passe reste valable.

### Mon compte

```
┌ Mon compte ─────────────────────┐        après « Supprimer mon compte » :
│ Connecté avec lea@exemple.ch    │        ┌─────────────────────────────────┐
│ Pseudonyme [ lea.r          ]   │        │ Supprimer votre compte ?        │
│ Visible par tous, 2 à 30 car.   │        │ Votre adresse e-mail, votre mot │
│ [       Enregistrer      ]      │        │ de passe et votre pseudonyme    │
│ [     Se déconnecter     ]      │        │ sont effacés … C'est définitif. │
│ [         Fermer         ]      │        │ [ Supprimer définitivement ]    │
│ ─────────────────────────────── │        │ [   Garder mon compte      ]    │
│ Supprimer mon compte            │        └─────────────────────────────────┘
└─────────────────────────────────┘
```

- « Supprimer mon compte » (texte rouge `--danger`, sous un trait) remplace ce bas de fenêtre par la confirmation ;
  le focus va sur « Garder mon compte ».
- « Supprimer définitivement » (bouton rouge) : la fenêtre se ferme, le bandeau revient à « Se connecter ».
- Échec : message sous les boutons, le compte reste.

## Textes de l'interface

Dans `src/i18n/fr.ts`, avec l'espace insécable devant « : », « ? » et à l'intérieur de « » (règle du fichier).

| Écran | Texte |
| --- | --- |
| Connexion | Titre « Connexion » ; champs « Adresse e-mail », « Mot de passe » ; bouton « Se connecter », pendant l'envoi « Connexion… » |
| Connexion | « Adresse e-mail ou mot de passe incorrect. » |
| Connexion | « Cette adresse n'est pas encore confirmée : ouvrez le lien reçu par e-mail à l'inscription. » ; bouton « Renvoyer l'e-mail de confirmation » ; après envoi « Nouveau lien envoyé à {adresse}. » |
| Connexion | « Mot de passe oublié ? » ; « Pas encore de compte ? » ; « Créer un compte » |
| Toutes | Trop d'essais : « Trop d'essais. Réessayez dans quelques minutes. » |
| Connexion | Autre échec : « Connexion impossible. Réessayez dans un moment. » |
| Lien expiré | « Ce lien a expiré ou a déjà servi. Connectez-vous pour en recevoir un nouveau, ou utilisez « Mot de passe oublié ». » |
| Créer un compte | Titre « Créer un compte » ; « Pseudonyme », aide « Visible par tous sur les épingles, 2 à 30 caractères. » ; « Adresse e-mail », aide « Jamais affichée sur le site. » ; « Mot de passe », aide « 8 caractères au moins. » |
| Créer un compte | Bouton « Créer le compte », pendant l'envoi « Création… » ; « Déjà un compte ? » ; « Se connecter » |
| Créer un compte | Envoyé : « Presque fini : si {adresse} n'a pas encore de compte, un lien de confirmation vient d'y être envoyé. Ouvrez-le pour activer votre compte. » |
| Créer un compte | Pseudonyme pris : « Ce pseudonyme est déjà pris. » (texte actuel de « Mon compte ») ; invalide : le texte « invalide » de « Mon compte » ci-dessous |
| Créer un compte | Refus de la base : « Ce pseudonyme n'a pas pu être enregistré. Choisissez-en un autre. » ; mot de passe : « Mot de passe trop court : 8 caractères au moins. » ; autre échec : « Création impossible. Réessayez dans un moment. » |
| Mot de passe oublié | Titre « Mot de passe oublié » ; « Recevez par e-mail un lien pour choisir un nouveau mot de passe. » ; « Adresse e-mail » ; bouton « Recevoir le lien », pendant l'envoi « Envoi… » ; « Retour à la connexion » |
| Mot de passe oublié | Envoyé : « Si un compte existe pour {adresse}, un lien vient d'y être envoyé. Il sert une fois et expire au bout d'une heure. » ; échec : « Envoi impossible. Réessayez dans un moment. » |
| Nouveau mot de passe | Titre et champ « Nouveau mot de passe » ; aide « 8 caractères au moins. » ; « Enregistrer » ; « Fermer » |
| Nouveau mot de passe | « Mot de passe enregistré. Vous êtes connecté. » ; « Choisissez un mot de passe différent de l'ancien. » ; trop court : le texte de « Créer un compte » ; échec : « Enregistrement impossible. Réessayez dans un moment. » |
| Mon compte | Invalide (remplace le texte actuel) : « Entre 2 et 30 caractères, sans espace au début ni à la fin, et sans « divers- » au début. Certains emoji ne sont pas acceptés. » |
| Mon compte | « Supprimer mon compte » ; « Supprimer votre compte ? » ; « Votre adresse e-mail, votre mot de passe et votre pseudonyme sont effacés, et vos appareils sont déconnectés. Vos épingles et leur historique restent sur la carte, signés « divers- » suivi d'un numéro. C'est définitif. » |
| Mon compte | « Supprimer définitivement » ; « Garder mon compte » ; échec : « Suppression impossible. Réessayez dans un moment. » |

Le texte actuel « Recevez un lien de connexion par e-mail, sans mot de passe. » et le bouton « Recevoir le lien » de
la connexion disparaissent.

## E-mails

En français, en vouvoyant, dans `supabase/templates/`. Le modèle du lien magique est retiré.

| E-mail | Objet | Corps |
| --- | --- | --- |
| Confirmation | « Confirmez votre adresse pour DiverCity » | « Bienvenue sur DiverCity. Ouvrez ce lien pour confirmer votre adresse et activer votre compte : » lien « Confirmer mon adresse ». « Ce lien ne sert qu'une fois et expire au bout d'une heure. Si vous n'avez pas créé de compte sur DiverCity, ignorez ce message. » |
| Mot de passe oublié | « Nouveau mot de passe pour DiverCity » | « Ouvrez ce lien pour choisir un nouveau mot de passe : » lien « Choisir un nouveau mot de passe ». « Ce lien ne sert qu'une fois et expire au bout d'une heure. Si vous n'avez rien demandé, ignorez ce message : votre mot de passe ne change pas. » |

## Pseudonyme

- Les règles de l'étape 3 restent : 2 à 30 caractères, lettres de tout alphabet, chiffres, signes, espaces à
  l'intérieur, emoji simples ; refusés : espace au début ou à la fin, caractères de contrôle ou invisibles.
- Unique sans tenir compte des majuscules : « Marin », « MARIN » et « marin » sont un seul pseudonyme (index
  existant sur la version en minuscules).
- Réservé : tout pseudonyme qui commence par « divers- », majuscules comprises. Seul un compte supprimé en porte un,
  et un compte supprimé ne porte que cela.
  Les sosies sont refusés aussi : lettres pleine chasse (« ｄｉｖｅｒｓ- »), autres traits d'union (U+2010 à U+2015,
  U+2212, U+FE63, U+FF0D), le nom étant comparé après normalisation Unicode NFKC.
- Choisi à l'inscription, modifiable ensuite dans « Mon compte », avec les mêmes règles.
- Pris dès l'inscription, avant même la confirmation de l'adresse.
- Un compte créé sans pseudonyme (tableau de bord de Supabase, appel direct de l'API) reçoit le nom automatique
  d'aujourd'hui, « Plongeur » suivi de huit caractères. Le formulaire, lui, en exige un.
- Le pseudonyme saisi voyage avec l'inscription dans les métadonnées du compte Supabase Auth ; il n'y est lu qu'une
  fois, à la création du profil, et disparaît avec le compte.
- Limite connue, inchangée : un sosie écrit dans un autre alphabet (« Маrin » avec un « М » cyrillique) n'est pas
  bloqué.

## Comptes existants

- **Compte du propriétaire** (pseudonyme « Plongeur 537ac3b9 », deux épingles, créé par lien magique) : il garde son
  identifiant, son adresse, son pseudonyme et ses épingles. Il n'a pas de mot de passe connu (Supabase en tire un au
  hasard pour un compte par lien magique) : il en choisit un une fois avec « Mot de passe oublié » ; en local, le
  lien arrive dans Mailpit. Il peut ensuite changer de pseudonyme dans « Mon compte ».
- Les migrations s'appliquent par-dessus la base locale existante (`supabase migration up`), jamais par remise à
  zéro (`supabase db reset`), qui effacerait ce compte.
- **Comptes de test** (environ 3 000 adresses en `example.test` dans la base locale) : laissés tels quels, leurs
  pseudonymes automatiques restent valables ; ils ne gênent rien.
- **En ligne** : aucune donnée ; rien à reprendre.

## Supprimer mon compte : ce que fait la base

1. Le site appelle la fonction `delete_my_account`, sans paramètre : elle ne peut supprimer que le compte de la
   session qui l'appelle. Elle s'exécute avec les droits du propriétaire de la base (`security definer`) : aucune
   clé `service_role` n'entre dans le navigateur, et aucun serveur n'est ajouté.
2. Elle efface la ligne du compte dans Supabase Auth : adresse, mot de passe, et par cascade les identités et les
   sessions de tous les appareils.
3. Un déclencheur sur cette suppression renomme le profil « divers-N », N étant le numéro suivant d'une séquence, et
   le marque « compte supprimé ». Le même déclencheur agit quand l'administrateur supprime un compte depuis le
   tableau de bord : même résultat.
4. Épingles et historique ne changent pas : ils désignent toujours le même profil, qui s'affiche désormais
   « divers-N ». Aucune ligne d'historique n'est ajoutée, la limite d'écriture n'est pas touchée.
5. Le site efface la session de l'appareil : la fenêtre se ferme, le bandeau revient à « Se connecter ».
6. Sur un autre appareil, le jeton d'accès déjà délivré reste valable jusqu'à une heure (durée Supabase), mais il
   ne peut plus être renouvelé. Pendant ce temps, trois règles RLS refusent toute écriture d'un compte supprimé :
   épingle créée, modifiée, supprimée ou remise en ligne, profil renommé. Ses lectures restent celles de tout
   visiteur.

Ce qui reste : le profil (« divers-N » et la langue), les épingles, l'historique. Les copies de versions gardent
l'identifiant interne du compte, qui ne mène plus qu'à « divers-N » : la question ouverte de `docs/administration.md`
sur cet identifiant est close. Les épingles que le plongeur avait supprimées restent supprimées ; seul
l'administrateur peut les remettre. Une personne qui avait noté le pseudonyme avant la suppression peut encore
relier les épingles à lui : c'est le prix des épingles qui restent.

## Base de données : ce qui change

Deux migrations, relues ligne à ligne par le propriétaire.

**Pseudonyme à l'inscription**

| Objet | Ce qu'il fait | Raison |
| --- | --- | --- |
| `create_profile` (déclencheur existant, modifié) | Le profil prend le pseudonyme envoyé avec l'inscription (clé `display_name` des métadonnées) ; sans pseudonyme, le nom automatique d'aujourd'hui. Un pseudonyme invalide ou pris fait échouer l'inscription entière. | Le pseudonyme est choisi à l'inscription ; les règles et l'unicité restent celles de la table. |
| `display_name_taken(candidat)` → oui ou non | Dit si un pseudonyme est pris, sans tenir compte des majuscules. Ouverte aux visiteurs et aux connectés. | Le formulaire dit « déjà pris » avant d'envoyer quoi que ce soit : Supabase ne rend, pour un refus de la base à l'inscription, qu'une erreur générique. Ne révèle rien de plus que la liste publique des pseudonymes. |

**Suppression du compte**

| Objet | Ce qu'il fait | Raison |
| --- | --- | --- |
| Clé étrangère `profiles.id` → `auth.users` retirée | Le profil ne disparaît plus avec le compte. | Le profil doit survivre pour signer « divers-N ». Seul le déclencheur d'inscription crée des profils. |
| Colonne `profiles.account_deleted` (oui ou non, non modifiable par les plongeurs) et contrainte | Un nom « divers-… » si et seulement si le compte est supprimé. | Personne ne peut prendre ce nom ; un compte supprimé ne peut pas en changer. |
| Séquence `deleted_account_number` | Fournit N. Aucun droit pour visiteurs et plongeurs. | Numéros uniques sans tirage ni nouvel essai. |
| Déclencheur `anonymise_profile`, après suppression d'un compte | Renomme le profil « divers-N » et le marque supprimé. | Même résultat par le site ou par le tableau de bord. |
| Fonction `delete_my_account()` | Supprime le compte de la session, et lui seul. Réservée aux connectés. | Pas de clé `service_role` dans le navigateur, pas de serveur. |

**Règles RLS** : trois règles ajoutées, aucune règle existante modifiée. Elles sont « restrictives » : elles
s'ajoutent en ET aux règles existantes et ne donnent aucun droit. Chacune passe seulement si le profil de la
session existe et n'est pas marqué supprimé.

| Table | Règle | Pour qui, quoi | Raison |
| --- | --- | --- | --- |
| `pins` | « Deleted accounts create no pins » | Connectés, création | Un jeton survit jusqu'à une heure à la suppression : il ne doit plus créer d'épingle au nom de « divers-N ». |
| `pins` | « Deleted accounts edit no pins » | Connectés, modification (donc aussi suppression et remise en ligne) | Même jeton : il ne doit plus modifier, supprimer ni remettre en ligne une épingle. |
| `profiles` | « Deleted accounts rename nothing » | Connectés, modification | Même jeton : il ne doit pas renommer le profil anonymisé. Cette règle lit la table des profils ; elle ne vaut donc que pour la modification, sans quoi Postgres la refuserait comme récursive. |

Règles existantes relues, inchangées : « Everyone reads pseudonyms » montre aussi la colonne oui ou non, qui n'en dit
pas plus que le nom « divers-N » ; « Divers edit their own profile » reste, et la contrainte empêche d'y prendre un
nom « divers-… ». Aucun visiteur ni plongeur n'a de droit sur la table des comptes Supabase Auth : les adresses
e-mail restent hors de portée, et aucune des deux fonctions ne renvoie autre chose que oui, non ou rien.

## Réglages de l'authentification

Dans `supabase/config.jsonc` pour la pile locale. En ligne, les mêmes réglages sont à reporter dans le projet à
l'étape 7.

| Réglage | Valeur | Raison |
| --- | --- | --- |
| Confirmation de l'adresse | Activée (désactivée par défaut en local) | Décision du propriétaire. Sans elle, Supabase répond « déjà inscrit » et trahit les adresses. |
| Longueur minimale du mot de passe | 8 caractères | Recommandation courante (NIST) ; le défaut de Supabase est 6. |
| Règle de composition | Aucune | La longueur protège mieux que des chiffres ou symboles imposés. |
| CAPTCHA (Cloudflare Turnstile) | Déjà activé : il protège l'inscription, la connexion par mot de passe, « Mot de passe oublié » et le renvoi de confirmation | Robots, essais de mots de passe en masse, e-mails envoyés en masse. |
| Durée des liens (confirmation, mot de passe oublié) | 1 heure (défaut) | Inchangée. |
| Durée du jeton d'accès | 1 heure (défaut) | Borne le temps pendant lequel un compte supprimé garde un jeton, déjà sans effet en écriture. |
| Inscriptions et connexions par adresse IP | En ligne : 30 par 5 minutes (défaut). En local : 300. | Freine les essais de mots de passe ; en local, une suite de tests complète part d'une seule adresse. |
| Vérifications de lien par adresse IP | En ligne : 30 par 5 minutes (défaut). En local : 300. | Même raison. |
| E-mails envoyés | En local : 60 par heure (inchangé). En ligne : selon l'expéditeur de l'étape 7. | |
| Mots de passe divulgués (HaveIBeenPwned) | Non | Option payante de Supabase. |

Supabase ne permet pas de couper le lien magique sans couper toute connexion par e-mail. Le site ne le propose plus ;
un appel direct de l'API reste possible, protégé par le CAPTCHA, et ne connecte que le titulaire de l'adresse.

Côté API, Supabase laisse deviner si une adresse a un compte (forme de sa réponse à une inscription). Le site n'en
tient jamais compte ; le CAPTCHA et les limites par adresse IP rendent la recherche en masse coûteuse.

## E-mails en local et en ligne

- En local, Mailpit (`http://127.0.0.1:54324`) reçoit tout : confirmations, liens « Mot de passe oublié », et le lien
  magique d'un appel direct. Rien ne part vers une vraie boîte.
- En ligne, hors de ce travail (étape 7) : un expéditeur d'e-mails (Supabase sans expéditeur n'écrit qu'aux membres
  de l'équipe du projet, quelques e-mails par heure), indispensable avant d'ouvrir l'inscription à d'autres ; les
  deux modèles français et les réglages ci-dessus à reporter dans le projet en ligne ; les vraies clés Turnstile.

## Tests

- Base (pgTAP, `supabase/tests/`, en CI dans « Database tests » : `supabase db start` puis `supabase test db`) :
  chaque objet et chaque règle ci-dessus a son test, y compris les refus.
- Bout en bout (Playwright, en local, téléphone, tablette et ordinateur) : inscription, connexion, lien expiré,
  mot de passe oublié, suppression du compte.
- Plongeurs de test. Aujourd'hui, chaque lancement crée neuf plongeurs (trois rôles, trois tailles) par lien
  magique, et chaque test qui veut un plongeur à lui en crée un autre : un e-mail chaque fois. Désormais, la
  préparation inscrit les neuf plongeurs par le formulaire (pseudonyme `a-phone-<horodatage>`, mot de passe de test
  commun, confirmation lue dans Mailpit) et garde leurs identifiants. Un test qui veut une session à lui reconnecte
  un plongeur préparé par mot de passe, sans e-mail. Seuls les tests qui changent un pseudonyme ou qui portent sur
  l'inscription, le mot de passe oublié ou la suppression créent un compte. Les comptes restent neufs à chaque
  lancement, à cause de la limite de 60 écritures par 10 minutes.

## Approches envisagées

Pour la suppression :

1. **Garder le profil et le renommer « divers-N » (retenue).** Une ligne modifiée ; épingles et historique
   intacts ; les identifiants des copies de versions mènent à « divers-N ».
2. Créer un profil neuf et y rattacher épingles et lignes d'historique. Réécrit l'historique et touche autant de
   lignes que le plongeur en a écrit.
3. Garder le compte Supabase Auth désactivé (adresse brouillée, compte bloqué). L'adresse resterait en base sous une
   forme ou une autre, et Supabase ne le prévoit pas depuis le navigateur.

Pour « pseudonyme déjà pris » :

1. **Demander à la base avant d'envoyer l'inscription (retenue).** Message précis, aucun e-mail envoyé pour rien.
2. Laisser échouer l'inscription. Supabase répond une erreur générique : le site ne pourrait pas dire pourquoi.

## Choix du rédacteur

1. On se connecte avec l'adresse e-mail et le mot de passe ; le pseudonyme reste le nom public, le mot
   « Pseudonyme » reste à l'écran, et il reste modifiable dans « Mon compte ».
2. Règles du pseudonyme inchangées (2 à 30 caractères, tout alphabet, unique sans tenir compte des majuscules),
   « divers- » réservé ; un compte créé hors du formulaire garde le nom automatique d'aujourd'hui.
3. Mot de passe de 8 caractères au moins, sans règle de composition, saisi une seule fois (« Mot de passe oublié »
   rattrape une faute de frappe).
4. Les liens de confirmation et de « Mot de passe oublié » durent une heure et connectent directement ;
   « Renvoyer l'e-mail de confirmation » est proposé à la connexion d'une adresse non confirmée (seul élément
   d'écran ajouté : sans lui, un lien expiré bloquerait le compte).
5. Messages identiques que l'adresse ait un compte ou non (inscription, mot de passe oublié) ; « adresse ou mot de
   passe incorrect » sans dire lequel.
6. « divers- » suivi d'un numéro d'ordre (divers-1, divers-2…), unique par construction ; même renommage quand
   l'administrateur supprime un compte dans le tableau de bord.
7. « Supprimer mon compte » : une confirmation, sans redemander le mot de passe ; adresse, mot de passe et sessions
   effacés, profil gardé sous « divers-N » ; retour à « Se connecter » sans autre message ; les épingles que le
   plongeur avait supprimées restent supprimées.
8. Un appareil qui garde un jeton d'un compte supprimé (une heure au plus) ne peut plus rien écrire : trois règles RLS
   restrictives, seules règles ajoutées.
9. CAPTCHA sur connexion, inscription, mot de passe oublié et renvoi ; limites Supabase par défaut en ligne,
   relevées en local pour les tests.
10. Le compte du propriétaire reste tel quel (pseudonyme, épingles) ; il choisit son mot de passe une fois par
    « Mot de passe oublié » ; les migrations s'appliquent sans remise à zéro de la base.
11. Plongeurs de test inscrits par le formulaire à chaque lancement, puis reconnectés par mot de passe.

## Hors périmètre

- Se connecter avec son pseudonyme au lieu de l'adresse.
- Changer de mot de passe ou d'adresse depuis « Mon compte ».
- Déconnecter les autres appareils après un nouveau mot de passe.
- Bouton « afficher le mot de passe ».
- Redemander le mot de passe avant « Supprimer mon compte ».
- Message « Compte supprimé » après la suppression.
- Libérer les pseudonymes des comptes jamais confirmés.
- Bloquer les sosies d'autres alphabets dans les pseudonymes.
- Vérification des mots de passe divulgués (option payante de Supabase).
- Double authentification, connexion par Google ou Apple.
- Effacer les comptes de test de la base locale.

## Découpage

1. Base : pseudonyme choisi à l'inscription (migration, tests).
2. Base : suppression du compte, « divers-N », trois règles restrictives (migration, tests, documentation
   d'administration).
3. Écran « Créer un compte » et confirmation de l'adresse.
4. Connexion par mot de passe à la place du lien magique ; plongeurs de test par mot de passe.
5. « Mot de passe oublié » et « Nouveau mot de passe ».
6. « Supprimer mon compte » dans « Mon compte ».

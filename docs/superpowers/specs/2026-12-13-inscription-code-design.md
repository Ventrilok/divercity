# Inscription en trois écrans avec un code

Validé par le propriétaire le 2026-12-13.

## Pourquoi

Aujourd'hui, après « Créer le compte », seule une petite phrase sous le bouton dit qu'un lien a été envoyé. Le
plongeur ne voit pas qu'il change d'étape. Le propriétaire veut un parcours en trois écrans, dans la mise en page
actuelle, et un code à recopier plutôt qu'un lien.

## Parcours

1. **Créer un compte** : pseudonyme, adresse, mot de passe, et un nouveau champ « Confirmer le mot de passe ».
   - Deux mots de passe différents : message sous le champ de confirmation, rien n'est envoyé.
   - Adresse qui a déjà un compte confirmé : « Cette adresse a déjà un compte », avec les liens « Se connecter »
     et « Mot de passe oublié ».
   - Adresse inscrite mais jamais confirmée : traitée comme une nouvelle inscription, un nouveau code part.
2. **Vérifiez vos e-mails** : « Code envoyé à x@y.ch », champ du code, « Valider ». Dessous : « Renvoyer le
   code » (60 s entre deux envois) et « Changer d'adresse » (retour à l'écran 1, champs conservés).
   - Code faux ou périmé : message, le plongeur réessaie. Le code expire au bout d'une heure.
   - Recharger la page ramène à l'écran 1 : l'adresse n'est jamais mise dans la barre d'adresse.
3. **Bienvenue** : « Bienvenue sur DiverCity, [pseudo] ! » et « Explorer la carte », qui ramène là où le
   plongeur était avant l'inscription.

Connexion d'un compte jamais confirmé : au lieu de « Renvoyer l'e-mail de confirmation », le plongeur passe à
l'écran 2 avec un nouveau code.

## E-mail

Le modèle de confirmation ne contient plus de lien, seulement le code, en grand. Même habillage qu'aujourd'hui.
« Mot de passe oublié » garde son lien.

## Décisions du propriétaire

- Code seul dans l'e-mail, pas de lien.
- Une adresse déjà inscrite est refusée à l'écran 1, ce qui révèle qu'elle a un compte. Le propriétaire
  l'accepte. La documentation d'administration est corrigée en conséquence.

## Approches

Une seule approche sensée : le service de comptes envoie déjà un code avec le même e-mail et signale une
adresse déjà inscrite (réponse sans identité). Aucun changement de base de données ni de règle d'accès. Garder
le lien en plus du code a été écarté par le propriétaire (deux chemins, l'écran 3 sauté).

## Mise en ligne

Le modèle d'e-mail en ligne se règle dans le tableau de bord Supabase. Le propriétaire le colle au moment de
publier la version : sinon les plongeurs reçoivent un lien alors que le site attend un code, ou l'inverse. Vérifier aussi la longueur du code en ligne (6 chiffres attendus).

## Découpage

- Demande de fusion 1 : confirmation du mot de passe, refus d'une adresse déjà inscrite.
- Demande de fusion 2 : écran du code, écran de bienvenue, connexion d'un compte non confirmé, nouvel e-mail.

## Laissé au développeur

Textes exacts des messages, découpage en composants, tests unitaires et parcours de bout en bout.

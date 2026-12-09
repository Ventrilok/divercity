# DiverCity · spécification d'interface

Ce dossier décrit l'interface à construire. Les maquettes de `maquettes/` sont la référence visuelle. Ce fichier donne ce qu'elles ne montrent pas : structure, comportements, règles.

## 1. Le produit en bref

- Carte bathymétrique partagée d'un site de plongée (premier site : Boudry plage, lac de Neuchâtel).
- Les plongeurs y placent des **épingles** (épave, relief, danger…). Fonctionnement **wiki** : tout le monde lit sans compte, tout utilisateur connecté peut ajouter, modifier, déplacer ou supprimer, et chaque changement est historisé et annulable.
- Site web, pas d'application. Français d'abord, puis allemand et anglais.
- Stack : React, Supabase (auth + données), hébergement Infomaniak.

## 2. Charte « Bouée »

Toutes les valeurs sont dans `tokens.css`, en variables CSS pour les deux thèmes. **N'utiliser aucune couleur en dur dans les composants.**

- Thèmes : clair et sombre. Défaut = préférence système (`prefers-color-scheme`), avec un choix manuel mémorisé dans `localStorage`. Bascule via `data-theme` sur `<html>`.
- Typo : Inter pour l'interface, JetBrains Mono pour toute valeur chiffrée de plongée (profondeur, cap, distance, coordonnées).
- L'orange (`--accent`) est réservé à : bouton « Ajouter une épingle », épingle sélectionnée, outil et trait de mesure, pastilles de compteur. Le texte posé sur l'orange est toujours `--on-accent` (noir), dans les deux thèmes.
- Boutons pleins neutres (`--inverse`) : actions principales secondaires (Modifier, Se connecter, Enregistrer, entrée active du menu). Ils s'inversent en sombre.
- Formes : surfaces principales à 20 px de rayon, boutons et barres flottantes en pilule, champs à 12 px.
- Fond de page gris (`--bg`) et surfaces blanches posées dessus avec 16 px d'écart : la carte est une surface arrondie parmi d'autres, elle ne touche pas les bords de l'écran.
- Planche de référence : `maquettes/charte-bouee.html`.

## 3. Structure commune (ordinateur)

```
┌──────────────────────────────────────────────────────────────────┐
│ Logo DiverCity · [Recherche] · Accueil Contact À propos · FR ▾ · Compte │  barre du haut
├──────────┬───────────────────────────────────────────────────────┤
│ Menu     │  Contenu de la page (carte, liste, journal, formulaire)│
│ gauche   │                                                       │
└──────────┴───────────────────────────────────────────────────────┘
```

**Barre du haut** (toutes les pages)
- Logo, recherche (épingles et sites), liens Accueil / Contact / À propos, langue (FR, DE, EN), compte.
- Déconnecté : « Se connecter » + bouton « Créer un compte » à la place du compte.

**Menu de gauche** (pages de l'application seulement, pas sur Accueil, Contact, À propos ni sur les écrans de connexion)
- Deux états : **étendu** (248 px, icône + libellé) et **réduit** (76 px, icônes seules, compteurs en pastille orange). Bouton en bas pour basculer, état mémorisé.
- Contenu : sélecteur de site (« Boudry plage ▾ »), Carte, Épingles (compteur), Modifications (compteur de nouveautés), Mes contributions ; en bas « Comment contribuer ».

**Téléphone** (`maquettes/F-telephone.html`)
- Barre du haut compacte : logo, recherche (icône), langue, compte, menu ☰ (Accueil, Contact, À propos).
- Le menu de gauche devient une **barre d'onglets en bas** : Carte, Épingles, Modifs, Moi.
- Seuil indicatif : en dessous de 768 px.

## 4. Écrans

| Route proposée | Écran | Maquettes |
|---|---|---|
| `/` | Accueil | *pas encore dessinée* |
| `/:site` (ex. `/boudry-plage`) | Carte | `F-menu-etendu`, `F-menu-reduit`, `F-telephone` |
| `/:site/epingles` | Liste des épingles | `G-epingles` |
| `/:site/modifications` | Journal des modifications | `G-modifications` |
| `/moi` | Mes contributions | `G-mes-contributions` |
| `/connexion` | Connexion | `H-connexion` |
| `/inscription` | Inscription | `H-inscription` |
| `/mot-de-passe-oublie` | Mot de passe oublié | `H-mot-de-passe-oublie` |
| `/profil` | Mon profil | `H-profil` |
| `/contact` | Contact | `I-contact` |
| `/a-propos` | À propos | `I-a-propos` |

Chaque maquette existe en clair (`X.html`) et en sombre (`X-sombre.html`).

### 4.1 Carte
Éléments posés sur la carte (surface arrondie) :
- **Filtres** en haut à gauche, listes déroulantes : Type, Profondeur (plage min–max), Source (mesurée / lue sur carte), Mise à jour.
- **Couches** sous les filtres : Bathymétrie / Photo aérienne / Carte nationale (une seule active).
- **Outils** en haut à droite : « Ajouter une épingle » (orange), zoom +/−, ma position, mesure.
- **Fiche flottante** de l'épingle sélectionnée, ancrée près du point avec une petite flèche : type, nom, profondeur + source, position (WGS84 + LV95), description, auteur et date de dernière modification, actions Modifier / Déplacer / Copier le lien / ⋯.
- **Barre du bas** : profondeur et coordonnées sous le curseur ; si une mesure est active : trajet, cap magnétique, distance à plat, distance le long du fond, bouton « Effacer la mesure ».
- Mention « Source : Office fédéral de topographie swisstopo » toujours visible.
- Une épingle sélectionnée a un anneau orange. L'URL reflète la sélection (`?epingle=<id>`) pour que « Copier le lien » fonctionne.

### 4.2 Épingles
Tableau triable (nom, profondeur + source, mise à jour + auteur, lien « Voir sur la carte »), recherche par nom, mêmes filtres que la carte, aperçu de l'épingle sélectionnée à droite avec mini-carte.

### 4.3 Modifications (le journal du wiki)
- Liste chronologique groupée par jour. Chaque entrée : auteur, type de changement (Ajout, Modification, Déplacement, Suppression, chacun avec sa pastille), épingle, résumé.
- Filtres : type de changement, auteur.
- Panneau de détail : tableau avant / après par champ modifié, actions « Voir sur la carte », « Annuler ce changement », « Signaler », historique des versions de l'épingle.
- **Annuler crée une nouvelle version** (on ne supprime jamais d'historique).

### 4.4 Mes contributions
Alerte en tête si quelqu'un a modifié une de mes épingles depuis ma dernière visite, trois compteurs, mes épingles, mon activité récente.

### 4.5 Compte
- Inscription : pseudo public, e-mail privé, mot de passe (8 caractères minimum), acceptation des règles. « Continuer avec Google » en option.
- Connexion : e-mail, mot de passe avec bouton afficher/masquer, « Mot de passe oublié ? », « Rester connecté ».
- Mot de passe oublié : le message de confirmation ne révèle pas si l'adresse existe.
- Profil : photo, pseudo, niveau de plongée (facultatif), e-mail, mot de passe, langue, alerte e-mail quand une de mes épingles change, suppression du compte (les épingles restent, attribuées à « ancien membre »).
- La carte reste consultable sans compte ; toute action d'écriture redirige vers la connexion puis revient.

### 4.6 Contact et À propos
Voir maquettes. Textes à compléter : `[QUELQUES LIGNES SUR VOUS]`, `[ADRESSE]@divercity.me`, `github.com/[COMPTE]/divercity`.

## 5. Données utiles à l'interface

- **Épingle** : id, site, type (épave, structure, relief, faune et flore, repère, danger, autre), nom, description, position (lat/lon ; LV95 calculé pour l'affichage), profondeur en m, source de la profondeur (`mesuree` | `lue_carte`), auteur de la dernière modification, date de mise à jour, numéro de version.
- **Révision** : id, épingle, version, auteur, date, type de changement, valeurs avant et après par champ. Alimente le journal, l'historique et l'annulation.
- Affichage : une profondeur lue sur la carte est précédée de « ≈ », une profondeur mesurée est affichée telle quelle avec la mention « mesurée en plongée ».
- Format suisse : virgule décimale (18,5 m), espace pour les milliers (2 555 731).

## 6. Règles d'accessibilité et de qualité

- Contraste texte ≥ 4,5:1 dans les deux thèmes (déjà vérifié pour les valeurs de `tokens.css`).
- Cibles cliquables ≥ 44 px.
- Vrais `<button>`, `<a href>`, `<input>` avec `<label>` ; `aria-label` sur les boutons à icône seule ; `aria-current` sur l'entrée de menu et l'onglet actifs.
- Icônes en SVG au trait (`currentColor`), jamais d'emoji.
- Toutes les chaînes affichées passent par la traduction dès le départ (FR seul au lancement).

## 7. À propos des fichiers de maquettes

Les fichiers `.html` de `maquettes/` sont des maquettes statiques au format de l'outil de design (balise `<x-dc>`, styles en ligne). Ils ne s'ouvrent pas tels quels dans un navigateur. Il faut les lire comme une **référence de mise en page, de textes et de couleurs**, sans les copier dans le code. La carte qu'ils contiennent est un dessin SVG de démonstration : la vraie carte viendra des données swisstopo.

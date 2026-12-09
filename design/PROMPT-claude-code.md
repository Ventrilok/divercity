# Prompts à donner à Claude Code

Copier le dossier `design/` à la racine du dépôt `divercity`, le committer, puis lancer Claude Code dans le dépôt. Un prompt par étape : vérifier le résultat avant de passer à la suivante.

---

## Étape 0 · Plan (en mode plan)

> Lis `design/DESIGN.md`, `design/tokens.css` et parcours les maquettes de `design/maquettes/`. Propose-moi un plan d'implémentation de l'interface en React : structure des dossiers, liste des composants réutilisables, routing, gestion du thème clair/sombre et de la traduction. Respecte les règles de `CLAUDE.md` (fichiers courts, code lisible). Ne code rien avant que j'aie validé le plan.

## Étape 1 · Fondations

> Mets en place le thème : importe `design/tokens.css`, bascule clair/sombre selon la préférence système avec choix manuel mémorisé, polices Inter et JetBrains Mono. Crée la mise en page commune : barre du haut, menu de gauche repliable (étendu/réduit, état mémorisé), zone de contenu, et la version téléphone avec onglets en bas. Toutes les chaînes passent par la traduction (FR seulement pour l'instant). Les pages sont vides pour l'instant.

## Étape 2 · Pages simples

> Construis les pages Contact, À propos, Connexion, Inscription, Mot de passe oublié et Mon profil d'après leurs maquettes (clair et sombre). Les formulaires sont branchés sur Supabase Auth. Garde les textes à compléter entre crochets.

## Étape 3 · Carte

> Construis l'écran Carte d'après `F-menu-etendu`, `F-menu-reduit` et `F-telephone` : filtres, couches, outils, fiche flottante de l'épingle sélectionnée, barre de mesure. Pour cette étape, utilise des épingles de démonstration en dur et un fond de carte provisoire ; on branchera les données swisstopo et Supabase ensuite.

## Étape 4 · Données et wiki

> Crée dans Supabase les tables épingles et révisions décrites au §5 de `DESIGN.md`, avec les règles d'accès (lecture publique, écriture pour les utilisateurs connectés). Branche la carte dessus, puis construis les écrans Épingles, Modifications (avec avant/après et « Annuler ce changement », qui crée une nouvelle version) et Mes contributions.

## Étape 5 · Vérification

> Passe en revue tous les écrans par rapport à leurs maquettes, en clair et en sombre, sur ordinateur et à 390 px de large. Liste les écarts avant de les corriger.

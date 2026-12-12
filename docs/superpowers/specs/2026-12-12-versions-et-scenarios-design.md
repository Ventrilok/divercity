# Versions du site et scénarios de bout en bout — conception

Demandé par le propriétaire le 2026-12-12 : « comment optimiser les tests e2e en temps d'exécution, et sont-ils
nécessaires à chaque fusion vers main ? », puis « mettre en place un système de version du site, et publier
uniquement quand on tague une version ».

## Intention

- Ne plus lancer les scénarios de bout en bout quand un changement ne touche pas le site (documentation,
  consignes). C'est la gêne principale du propriétaire.
- Raccourcir les scénarios quand ils sont nécessaires (aujourd'hui 19 min, dont 18 min de scénarios joués deux à
  la fois sur une seule machine).
- Mettre en ligne seulement par un geste conscient du propriétaire, au moment qu'il choisit, avec un numéro de
  version et des notes qui annoncent aux plongeurs ce qui change.

Cela remplace la décision du 2026-12-11 « chaque fusion sur `main` part en ligne ».

## Objectifs

1. Un changement qui ne touche que des fichiers listés comme « hors site » passe la vérification « End-to-end
   scenarios » en quelques secondes, sans jouer de scénario.
2. Les scénarios, quand ils tournent, sont répartis sur trois machines (une par taille d'écran).
3. Une fusion sur `main` ne met plus rien en ligne : ni le site, ni la base.
4. La publication d'une version GitHub (« Publish release ») rejoue toutes les vérifications sur le commit de la
   version, puis pousse la base, puis envoie le site.
5. Le numéro de version est affiché en bas de la page « À propos », avec un lien vers les notes de cette version.

## Non-objectifs

- Pas de page « Nouveautés » sur le site (hors du périmètre figé de la première version).
- Pas de retour arrière automatique vers une version précédente : republier une ancienne version n'est pas prévu.
- Pas de rédaction automatique des notes à partir des titres de demandes de fusion : les notes sont rédigées en
  français pour des plongeurs, sur brouillon de Claude relu par le propriétaire.
- Pas de réduction du nombre de scénarios ni des tailles d'écran jouées.

## Anti-objectifs (échec même si « ça marche »)

- Une demande de fusion qui reste bloquée parce que la vérification obligatoire « End-to-end scenarios » ne
  rapporte jamais de résultat.
- Un fichier affiché par le site, ou qui change son comportement, classé à tort « hors site » et fusionné sans
  scénario.
- Un site en ligne dont la base n'a pas reçu les migrations dont il a besoin, ou l'inverse.
- Une mise en ligne déclenchée sans que le propriétaire ait publié la version lui-même.

## Contraintes

- La protection de `main` exige quatre vérifications par leur nom : « Lint, types, tests », « Pipeline tests »,
  « Database tests », « End-to-end scenarios ». Elle n'exige pas que la branche soit à jour avec `main`
  (`strict: false`). Un flux de travail qui ne démarre pas laisse la vérification « en attente » pour toujours ;
  un job qui démarre et se termine sans rien jouer compte comme réussi.
- Modifier la protection de `main` est un réglage du dépôt : seulement avec l'accord explicite du propriétaire.
  La conception doit fonctionner sans la changer.
- Les scénarios de chaque taille d'écran créent leurs propres comptes et effacent leurs propres épingles de test
  (`e2e/divers.setup.ts`) : chaque taille sur sa propre machine, avec sa propre base locale, ne gêne pas les autres.
- Les secrets de déploiement et les variables (`SUPABASE_*`, `DEPLOY_*`, `TURNSTILE_SITE_KEY`) existent déjà
  dans le dépôt et restent les mêmes.
- Le dépôt est public : les minutes de GitHub Actions ne coûtent rien.
- Le texte visible (« Version 1.1.0 ») passe par `src/i18n/`.
- Les règles des consignes (`CLAUDE.md`, propriétaire seul à taguer et publier) s'appliquent : Claude crée le
  brouillon de version, le propriétaire publie.

## Approches considérées

**Scénarios inutiles.**
- *Retenu : sauter les scénarios selon une liste explicite de fichiers hors site.* Le job démarre toujours, compare
  les fichiers changés à la liste et s'arrête au vert si tous y sont.
- *Écarté : empêcher le flux de travail de démarrer sur ces fichiers.* La vérification obligatoire resterait en
  attente et bloquerait la fusion.

**Durée.**
- *Retenu : trois machines, une par taille d'écran.* Environ 7 min attendues au lieu de 19, sans rien retirer.
- *Écarté : plus de scénarios en parallèle sur la même machine.* Machine petite, base partagée : surtout des
  échecs aléatoires.
- *Écarté : jouer une seule fois les scénarios indépendants de la taille d'écran.* Choix de couverture que le
  propriétaire n'a pas demandé.

**Déclenchement de la mise en ligne.**
- *Retenu (choix du propriétaire) : publication d'une version GitHub.* Relire les notes et publier sont un seul
  geste.
- *Écarté (choix du propriétaire) : Claude publie sur demande dans la conversation.* Rien ne garantit la relecture
  des notes finales.
- *Écarté : ne plus rejouer les scénarios après fusion tout en gardant la mise en ligne à chaque fusion.* Sans
  branche à jour obligatoire, deux changements testés séparément partiraient ensemble sans test commun.

**Où vivent les notes.**
- *Retenu (choix du propriétaire) : page de la version sur GitHub, en français, lien depuis « À propos ».*
- *Écartés : notes générées en anglais sur GitHub ; page « Nouveautés » sur le site (hors périmètre).*

## Ce que le propriétaire a décidé

- Sauter les scénarios pour la documentation et les consignes ; trois machines quand ils tournent.
- Mise en ligne seulement à la publication d'une version, par lui, sur GitHub.
- Notes en français pour les plongeurs, sur la page de la version GitHub, liées depuis « À propos ».
- Ordre de livraison : d'abord les deux changements sur les scénarios, puis les versions.
- « Seul le propriétaire publie une version » est une règle écrite dans `CLAUDE.md`, sans verrou technique : Claude
  utilise le compte GitHub du propriétaire, un verrou (environnement avec approbation) ne l'arrêterait pas et
  ajouterait un clic.

## Conception

### 1. Sauter les scénarios hors site (première demande de fusion)

Liste des fichiers hors site, et seulement eux :
- `docs/**`
- `*.md` à la racine (`README.md`, `CLAUDE.md`) ; aucun fichier Markdown n'est lu par le site
- `.claude/**`

Tout autre fichier, même inconnu, déclenche les scénarios. Sur une demande de fusion, les fichiers changés sont
ceux de la demande entière par rapport à `main`, pas seulement du dernier commit. Lors de la publication d'une
version, les scénarios tournent toujours, sans exception.

### 2. Trois machines (deuxième demande de fusion)

Une machine par taille d'écran (`phone`, `tablet`, `desktop`), chacune avec sa base locale, ses fichiers de carte
et `--project=<taille>` (ce qui entraîne la préparation de cette taille). `--retries=1` reste. La vérification
obligatoire « End-to-end scenarios » doit toujours rapporter un seul résultat sous ce nom exact, vert seulement si
les trois tailles sont vertes ou si les scénarios ont été sautés.

### 3. Versions (troisième demande de fusion, éventuellement deux)

- **Numérotation** (proposition de Claude, non contestée) : `vMAJEUR.MINEUR.CORRECTIF`. Un correctif augmente le
  dernier chiffre, une nouveauté le deuxième. Le site actuellement en ligne devient `v1.0.0` à la première
  publication.
- **Brouillon** : quand le propriétaire dit « prépare une version », Claude crée un brouillon de version GitHub
  fixé sur le commit de `main` du moment (pas sur `main` mouvant : ce qui part en ligne est exactement ce que
  décrivent les notes relues ; choix de Claude). Si d'autres fusions arrivent avant la publication, Claude refait
  le brouillon sur le nouveau commit. Le brouillon porte le numéro proposé et des notes en français en deux rubriques, « Nouveautés » et
  « Correctifs », une ligne par changement visible pour un plongeur. Les changements invisibles (tests,
  documentation, outillage) n'y figurent pas.
- **Publication** : le propriétaire relit, corrige si besoin et clique « Publish release ». Cela déclenche, sur le
  commit de la version : les quatre vérifications, puis la construction du site avec le numéro de version, puis
  `supabase db push`, puis l'envoi sur l'hébergement. Construire avant de pousser la base évite qu'un échec de
  construction laisse la base en avance sur le site. Deux publications rapprochées partent l'une après l'autre.
- **Relance** (choix de Claude) : après un échec passager (scénario instable, téléchargement des cartes, envoi
  interrompu), le propriétaire relance la même version avec « Re-run jobs » sur GitHub. La mise en ligne doit donc
  supporter d'être rejouée (`db push` ne réapplique rien de déjà appliqué). Elle refuse de partir si une version
  plus récente a été publiée depuis : relancer une ancienne version ne doit pas faire revenir le site en arrière.
- **Fusion sur `main`** : plus de mise en ligne. Les vérifications après fusion sur `main` ne sont plus utiles et
  sont retirées.
- **Numéro sur le site** : en bas de la page « À propos », une ligne « Version 1.1.0 » dont le numéro mène à la
  page de cette version sur GitHub. Le numéro est fixé à la construction du site. Hors publication (poste local,
  demande de fusion), la ligne ne s'affiche pas.
- **Échec après publication** : si une vérification échoue, rien ne part en ligne et la version reste publiée sur
  GitHub sans être en ligne. Le propriétaire est prévenu par GitHub. Un échec passager se relance (ci-dessus) ; un
  vrai défaut se corrige dans une version suivante (ex. `1.1.1`). Les notes de la version échouée sont corrigées à la main si besoin.
- **Documentation à mettre à jour** : `README.md` (section mise en ligne), `docs/architecture.md` (hébergement et
  déploiement), `CLAUDE.md` (point sensible « une fusion sur main déploie » remplacé par « la publication d'une version déploie »,
  et la règle « Claude prépare les brouillons de version, ne publie jamais »).

## Laissé au constructeur

- La manière de détecter les fichiers changés et de combiner les trois machines en une seule vérification nommée.
- Le découpage en flux de travail GitHub (un seul fichier ou deux) tant que les noms des vérifications
  obligatoires sur les demandes de fusion ne changent pas.
- La manière de faire passer le numéro de version à la construction du site.
- Les tests : la logique « fichiers hors site » et l'affichage du numéro sur « À propos » ont chacun le leur.

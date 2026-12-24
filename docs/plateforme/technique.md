# Mode d'emploi technique

Pour les personnes qui travaillent sur la plateforme. Les choix sont expliqués dans
`docs/plateforme/conception.md`.

## Organisation du dépôt

| Dossier | Contenu |
|---|---|
| `themes/` | Un dossier par thème (voir conception, point 1). `essai-etirements/` est un thème **fictif** de test. |
| `schemas/` | Le modèle unique des fichiers de thème et de la fiche (Zod), et son export JSON Schema dans `schemas/json/`. |
| `outils/` | Lecture et contrôle des thèmes, export des schémas, commandes des contrôles, point d'entrée du robot (`robot.ts`). |
| `outils/guichet/` | Le guichet : règles, places (tickets), contrôle d'un envoi, traitement de confiance, accès à GitHub. |
| `outils/scelle/` | Le scellé des lectures (age). |
| `cles/lectures.age.pub` | La clé publique du projet (la clé secrète est le secret GitHub `OSE_AGE_SECRET_KEY`). |
| `outils/controles/` | Les contrôles automatiques : `format.ts`, `citations.ts`, `article.ts` (PDF et pages web), `comparer.ts`, `fiche.ts` (désaccords et fiche finale), `tirage.ts`, `lectures.ts`. |
| `themes/<thème>/lectures/<étude>/<compte>.json` | Les lectures publiées (A, B, et C s'il y en a une). |
| `themes/<thème>/decisions/<étude>.yaml` | Les décisions humaines sur les points que la 3e lecture n'a pas réglés. |
| `tests/fixtures/articles/` | Faux articles du thème fictif, pour tester la recherche des citations. |
| `.github/workflows/controles.yml` | Les contrôles lancés par GitHub à chaque pull request. |
| `.github/workflows/guichet.yml` | Le robot du guichet : /book, /release, /extend, /decide, expiration, création des places. |
| `.github/workflows/lectures.yml` | Le robot des lectures : contrôle et fusion, puis traitement de confiance. |
| `regles/` | La règle du sens (`sens.ts`) et la règle des verdicts (`verdict.ts`), versionnées et testées (`tests/regles.test.ts`). |
| `site/` | Le site Astro, construit à partir de `themes/`. |
| `tests/` | Les tests automatiques. |

## Commandes

Prérequis : Node.js 22.23 ou plus récent.

```bash
npm install          # une fois
npm run valider      # contrôle tous les thèmes (format et cohérence)
npm test             # tests automatiques
npm run schemas      # régénère schemas/json/ après une modification des modèles
npm run build        # construit le site dans dist/, puis l'index de recherche (Pagefind)
npm run preview      # sert dist/ en local (la recherche ne marche qu'ici, pas avec dev)
npm run dev          # site en local, rechargé à chaque modification
npm run check        # vérification des types
npm run controler -- <lecture.json> [--article <PDF, HTML ou texte>]
                     # contrôle une lecture : format, puis citations (0 acceptée, 1 refusée, 2 en attente)
npm run fiches       # fabrique les fiches à partir des lectures (--verifier : contrôle sans écrire)
npm run tirage -- <graine>   # tire au sort les fiches à relire par un humain
npm run liens        # liens internes du site construit (après npm run build)
npm run places-site  # exporte l'état des tickets pour la page Contribute (GITHUB_TOKEN requis)
```

## Versions (vérifiées le 08/12/2026)

Astro 7.4.14, Pagefind 1.6.0, pdf.js (pdfjs-dist) 6.5.438, age-encryption 0.3.1, Zod 4.6.7, yaml 2.9.1, Vitest 5.1.2, TypeScript 6. Les versions sont figées dans
`package.json` et `package-lock.json`.

## Le site

Tout est généré à partir de `themes/` : ajouter un thème ou une fiche crée ses pages au prochain
`npm run build`, sans toucher au code.

| Adresse | Fichier | Contenu |
|---|---|---|
| `/` | `site/src/pages/index.astro` | Accueil |
| `/themes/` | `pages/themes/index.astro` | Liste des thèmes |
| `/themes/<thème>/` | `pages/themes/[theme]/index.astro` | Bilan, questions, carte des preuves, trous |
| `/themes/<thème>/<question>/` | `pages/themes/[theme]/[question]/index.astro` | Verdict, calcul pas à pas, graphique des études |
| `/themes/<thème>/studies/<étude>/` | `pages/themes/[theme]/studies/[etude]/index.astro` | Fiche d'étude, vérification, bouton « Report an error » (ticket GitHub prérempli) |
| `/method/`, `/contribute/`, `/about/` | `pages/<nom>/index.astro` | Pages fixes, avec les seuils et les chiffres tirés des règles et des fiches |
| `/search/` | `pages/search/index.astro` | Recherche Pagefind, sans serveur |

- Données : `site/src/lib/donnees.ts` (lecture des thèmes, verdicts, statistiques) ; textes et libellés
  anglais : `site/src/lib/textes.ts`.
- Styles : `site/src/styles/commun.css` plus une feuille par page ; icônes : `components/Icones.astro`.
- Une page à exclure de la recherche : `<Base indexer={false}>`.
- Dates à tenir à jour à la main : versions de la méthode (`pages/method/index.astro`, `METHODE`) et
  date de la déclaration d'intérêts (`pages/about/index.astro`, `MAJ_DECLARATION`).

### Contrôles faits avant chaque livraison
`npm run check`, `npm test`, `npm run build`, puis toutes les pages à 1440 et 390 px de large (aucune
erreur, aucun débordement, aucun lien interne mort) et le détecteur Impeccable sur chaque type de page.

## Les contrôles automatiques (C4)

Ordre, à chaque pull request (`.github/workflows/controles.yml`, aussi lançable à la main) :
1. `npm run valider` : thèmes, lectures publiées et décisions suivent les modèles ;
2. `npm run schemas` puis aucune différence dans `schemas/json/` ;
3. `npm run fiches -- --verifier` : chaque fiche publiée est exactement celle que donnent ses lectures ;
4. `npm test`, `npm run check`, `npm run build`, `npm run liens`.

Un résumé en anglais, avec quoi faire en cas d'échec, s'affiche dans l'onglet « Checks » de la pull
request. Les actions GitHub sont figées par leur empreinte de commit (checkout 7.0.1, setup-node 7.2.0).

Règles appliquées (versionnées dans le code) :
- **Citations** (`VERSION_CONTROLE_CITATIONS`) : retrouvées après normalisation (ligatures, guillemets,
  tirets, signe moins, point médian des décimales, espaces, mots coupés, majuscules). Une forme de secours
  ne garde que lettres et chiffres, dans l'ordre, pour les PDF mal extraits (8 caractères minimum).
  Vérifié le 09/12/2026 sur un vrai PDF d'arXiv : phrase recopiée trouvée, même phrase avec un chiffre
  changé refusée.
- **Comparaison** (`VERSION_COMPARAISON`) : 26 points pour une étude à un résultat (accès, type, sexe,
  effectifs, 7 champs par résultat, module, chaque critère, qualité globale, nombre d'anomalies, données,
  code, préenregistrement, réplication). Les textes libres et les citations ne sont pas comparés.
- **Fiche** : la lecture A sert de base ; un point gagné par B reprend le résultat ou le critère entier de
  B (avec sa citation). Une décision humaine choisit la réponse de A, B ou C.
- **Tirage** : 1 fiche sur 10, au moins 5 par thème ; classement par SHA-256 de « graine:fiche ».

Lectures du thème fictif : fabriquées à partir de ses fiches (B rédige autrement les textes libres et
écrit « 0,92 » au lieu de « 0.92 », pour montrer que ce n'est pas un désaccord). Okafor 2021 : 2 désaccords
réglés par la 3e lecture. Hamid 2022 : la 3e lecture diffère de A et B, un humain tranche.

## Le guichet et le scellé (C5)

Une place de lecture = un ticket GitHub (étiquette `reading slot`), dont l'état est un bloc caché
`<!-- ose-place {...} -->` à la fin du corps, écrit par le robot seul. Une lecture envoyée :

```
themes/<thème>/lectures/<étude>/<compte>.json.age     lecture scellée (age, format texte)
themes/<thème>/lectures/<étude>/<compte>.recu.json    reçu public (schemas/json/recu.schema.json)
themes/<thème>/lectures/<étude>/<compte>.controle.json  ajouté par le traitement de confiance
themes/<thème>/lectures/<étude>/<compte>.json         la lecture en clair, une fois l'étude terminée
```

Tests : `tests/guichet.test.ts` simule GitHub (`DepotSimule`) et rejoue le parcours complet d'une étude,
les règles du guichet et les tentatives de triche (citation inventée, lecture modifiée après son reçu,
pull request qui touche au code). Le pas à pas de mise en service est dans `mise-en-service.md`.

## L'outil du contributeur (C6)

Dossier `ose/` : paquet npm `open-sports-evidence` (commande `ose`). Le code source est dans `ose/src/`
et réutilise directement les contrôles (`outils/controles/`), le scellé (`outils/scelle/`) et les règles
du guichet (`outils/guichet/regles.ts`) : un contributeur passe exactement les mêmes contrôles que le robot.

- `plateforme.ts` : appels à GitHub avec le jeton du contributeur (`gh auth token`, ou `GH_TOKEN`).
  Envoi sans git : branche, fichiers et pull request par l'API (copie « fork » si le compte n'a pas le
  droit d'écrire). `OSE_REPO` change le dépôt visé, pour les essais.
- `commandes.ts` : start, book, article, check, send, release, status. Codes de sortie : 0 fait,
  1 à corriger, 2 il faut le contributeur, 3 limite ou arrêt, 4 rien à lire.
- `etat.ts` : état local dans `~/.ose/` (`OSE_HOME`) et limites d'usage (`LIMITES`).
- `installer.ts` : `ose install` (consignes dans chaque agent), lectures programmées (cron).
- Consignes : `ose/consignes/evidence/SKILL.md` ; `{{OSE}}` y est remplacé par la commande de l'outil
  (`OSE_COMMANDE`, par défaut `npx -y open-sports-evidence@latest`).

```bash
npm run ose -- help              # l'outil, depuis les sources
npm run ose:construire           # un seul fichier, ose/dist/ose.mjs (esbuild ; pdf.js reste à part)
(cd ose && npm pack --dry-run)   # ce qui partirait sur npm
```

Thème fictif : chaque étude ouverte a un article inventé (`themes/essai-etirements/articles/`, champ
`article_essai` de `etudes.yaml`, permis seulement si `fictif: true`). `ose article` le donne à l'agent,
et le traitement de confiance y cherche les citations au lieu de télécharger.

Tests : `tests/ose.test.ts` suit une lecture de bout en bout (vrai robot du guichet et vrai traitement de
confiance sur un GitHub simulé), les limites d'usage et l'installation. Publication : workflow
« Publish ose » (`.github/workflows/publier-ose.yml`, secret `NPM_TOKEN`).

## Règles réglables par thème (C8)

`regles/qualite.ts` (note globale), `resultatsRetenus` dans `regles/sens.ts` (mesure principale,
résultat global, sens favorable), options de `calculerVerdict` dans `regles/verdict.ts` (`OptionsVerdict` :
`qualite`, `regles`), contexte « pays » et regroupement (`contextesDe`, `couplesDe`, `matchsDe`,
`memesMatchs`). Le site passe ces options depuis `site/src/lib/donnees.ts`. Détail et noms des champs :
`conception.md`, partie 8.

## Le site en ligne

GitHub Pages, https://opensportsevidence.org/. Le domaine est écrit dans `site/public/CNAME` : il fait
partie du site construit, car la branche `gh-pages` est remplacée en entier à chaque publication.
Le workflow « Website » (`.github/workflows/site.yml`) exporte l'état du guichet, construit le site avec
`OSE_BASE=/` et `OSE_SITE=https://opensportsevidence.org`, et l'envoie sur la branche `gh-pages`, à chaque
changement de main et toutes les 2 heures. Les liens écrits « /page/ » dans le code sont complétés par la base après la
construction (`astro.config.mjs`) ; `npm run liens` vérifie aussi les liens avec la base.
Réglage, une fois : Settings → Pages → Source « Deploy from a branch », branche `gh-pages`, dossier `/`.

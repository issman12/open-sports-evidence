# Conception de la plateforme

Statut : **en cours de validation**, point par point, avec Guillaume. Ce document décrit la « machine »
commune à tous les thèmes : organisation d'un thème, fiche, règles, vérification, guichet, parcours du
contributeur, site. Il applique `docs/cadrage.md`, qui s'impose. Le contenu propre au huis clos
(questions, grille, recherche) est écrit par l'autre session dans `protocole/huis-clos.md`.

La maquette du site (7 pages, en anglais) est dans `site/accueil/`. Elle sert de référence visuelle :
tout ce qu'elle affiche doit pouvoir être produit par la plateforme décrite ici.

| Point | Sujet | Statut |
|---|---|---|
| 1 | Organisation d'un thème | **validé le 08/12/2026** |
| 2 | Structure de la fiche | **validé le 08/12/2026** |
| 3 | Règles programmées (sens, verdicts) | **validé le 08/12/2026** |
| 4 | Vérification (contrôles, 3e lecture, arbitrage) | **validé le 08/12/2026** |
| 5 | Guichet de réservation sans serveur | **validé le 08/12/2026** |
| 6 | Parcours du contributeur (`/evidence`) | **validé le 08/12/2026** |
| 7 | Site de consultation | maquette validée le 08/12/2026 |

## Construction

| Étape | Contenu | Statut |
|---|---|---|
| C1 | Socle : projet Astro, modèle unique, thème d'essai | fait le 08/12/2026 |
| C2 | Règles du sens et des verdicts | fait le 08/12/2026 |
| C3 | Vrai site (7 pages, plus la recherche) | fait (08/12/2026) |
| C4 | Contrôles automatiques | fait (09/12/2026) |
| C5 | Guichet et lectures sous scellé | fait (09/12/2026), en service depuis le 10/12/2026 |
| C6 | `ose` et `/evidence` | fait (11/12/2026), publié sur npm (open-sports-evidence 0.1.0) |
| C7 | Fichiers open source | fait (11/12/2026) ; ouverture du dépôt après relecture |
| C8 | Règles réglables par thème (besoins du protocole « huis clos ») | fait (18/12/2026) |
| C9 | Retours du test du thème huis clos | fait (18/12/2026) |
| — | Protocole huis clos publié sur le site | fait (22/12/2026) |
| C10 | Le contributeur n'a rien à télécharger ; études ouvertes par vagues | fait (23/12/2026) |

Mode d'emploi technique : `docs/plateforme/technique.md`.

---

## 1. Organisation d'un thème

**But :** qu'un nouveau thème puisse être ajouté sans toucher au code de la plateforme. Un thème est un
dossier qui contient tout ce qui lui est propre ; la plateforme lit ce dossier et fait le reste.

### Ce que contient le dossier d'un thème

```
themes/<id-du-theme>/
  theme.yaml        identité : titre, grande question, statut, « fictif » oui/non, version du protocole
  protocole.md      le protocole écrit à l'avance, lisible par un humain
  questions.yaml    les questions précises, et les mots pour dire le sens d'un résultat
  qualite.yaml      les outils de qualité choisis selon le type d'étude
  recherche.yaml    les bases, les requêtes, les règles pour garder ou écarter une étude
  etudes.yaml       toutes les références trouvées : gardées, écartées (avec la raison), à trier
  lectures/         les lectures brutes, une par étude et par contributeur
  fiches/           les fiches finales, une par étude, issues de la comparaison des lectures
  decisions/        les décisions humaines (arbitrages, corrections de verdict), avec leur raison
```

Les fichiers écrits par des humains (`theme.yaml`, `questions.yaml`, `qualite.yaml`, `recherche.yaml`)
sont en YAML, plus facile à lire et à corriger. Les fichiers produits par les agents et la plateforme
(lectures, fiches) sont en JSON, contrôlés par un schéma.

### Ce que fournit la plateforme, commun à tous les thèmes

```
schemas/      le modèle de fiche et de chaque fichier de thème (un seul schéma, voir point 2)
regles/       la règle du sens et la règle des verdicts (voir point 3)
outils/       contrôles automatiques, comparaison des lectures, guichet (points 4 et 5)
agent/        les consignes générales de l'agent et la commande /evidence (point 6)
site/         le site, construit à partir des dossiers de thèmes (point 7)
```

### Les mots du sens, propres à chaque question

La finition du site a montré qu'une flèche « hausse » ne dit rien à un non-expert. Chaque question
déclare donc, dans `questions.yaml`, comment dire chaque sens avec ses propres mots. Exemple :

```yaml
- id: sprint
  titre: Does stretching just before a sprint slow you down?
  mesure: sprint time
  sens:
    baisse: faster
    hausse: slower
    pas-d-effet: no clear difference
    mitige: depends on the group or measure
  contextes: sport   # ce qui compte comme « contexte différent » pour le verdict
```

### Le thème d'essai fictif

Un thème d'essai, `themes/essai-etirements/`, sert à tester la plateforme avant que le protocole du huis
clos soit prêt. Son `theme.yaml` porte `fictif: true` : le site affiche alors partout la mention « made
up », et ce thème ne peut jamais être publié sans elle.

### Cycle de vie d'un thème

1. **Proposé** : quelqu'un ouvre une demande sur GitHub avec la question.
2. **En préparation** : le protocole est écrit (questions, recherche, qualité).
3. **Protocole validé et publié** : la lecture peut commencer. Plus aucune question ni règle ne change
   sans une nouvelle version du protocole, datée et expliquée.
4. **En lecture**, puis **publié**, avec mise à jour au fil des nouvelles fiches.

### Décisions (Guillaume, 08/12/2026)

- **Validation d'un protocole (étape 3)** : en V1, Guillaume valide chaque protocole, avec l'aide de
  Claude. Le site affiche « protocol not yet reviewed by a researcher » tant qu'aucun chercheur ne l'a
  relu. Dès qu'un chercheur accepte, il relit chaque nouveau protocole ; son nom et son avis sont
  publiés, même critiques.
- **Changement après le début des lectures** : nouvelle version ciblée. On publie une nouvelle version
  du protocole, datée et expliquée (page Method, « Protocol versions »). Les fiches déjà faites
  restent ; seules les études concernées repassent par une lecture courte, limitée à ce qui a changé.
  Chaque fiche indique la version du protocole avec laquelle elle a été remplie.

---

## 2. Structure de la fiche

**But :** une seule fiche par étude et par lecture, identique pour tous les thèmes, qui couvre les 10 points
du cadrage. L'agent **recopie** ; il ne calcule ni ne juge. Ce qui est propre au thème (questions, grille
de qualité) vient du dossier du thème et se glisse dans des emplacements prévus.

### Les principes

1. **Une lecture = un fichier.** `lectures/<etude>/<compte-github>.json`. La fiche finale
   (`fiches/<etude>.json`) est produite par la plateforme en comparant les lectures (point 4).
2. **Tout ce qui est affirmé a sa preuve.** Chaque chiffre, chaque note de qualité et chaque anomalie
   s'accompagne d'une citation mot pour mot (dans la langue de l'article) et de l'endroit où elle se
   trouve (section, page, tableau).
3. **« Non rapporté » est une réponse honnête.** Si l'article ne dit pas quelque chose, l'agent écrit
   `non-rapporte` au lieu de deviner. Une case vide vaut mieux qu'une invention.
4. **Les valeurs sont recopiées telles quelles**, avec leur unité. Aucun calcul de l'agent : si les
   auteurs ne publient pas un rapport ou une marge, la case reste `non-rapporte`.
5. **Pas de résumé libre écrit par l'agent** (décision de Guillaume, 08/12/2026) : les phrases du
   site sont fabriquées automatiquement à partir des champs, par des règles. Aucune interprétation
   à vérifier en plus.

### Les 10 parties de la fiche

| Partie | Ce qu'elle contient |
|---|---|
| 1. Identité | auteurs, année, titre, revue, DOI, lien |
| 2. Accès | texte intégral ou résumé seulement ; comment il a été obtenu (accès libre, version d'auteur, prépublication, copie des auteurs, accès universitaire du contributeur) |
| 3. Ce qui a été étudié | type d'étude, population (sexe, âge, niveau), sport, lieu, période, effectifs (inclus, analysés, perdus) |
| 4. Résultats | une entrée par résultat (format ci-dessous), chacune rattachée à une question du thème |
| 5. Qualité | socle commun (taille, transparence, cohérence) + module du type d'étude, défini par le thème ; chaque critère : note bon / moyen / faible, une phrase de justification, une citation |
| 6. Anomalies | contradiction ou chiffre incohérent repéré dans l'article, avec les deux endroits qui se contredisent |
| 7. Données et code | partagés oui / non, lien ; « oui » seulement si le lien s'ouvre et que les fichiers sont visibles ; « sur demande » = non |
| 8. Financement et conflits | tels que déclarés par les auteurs, ou `non-rapporte` |
| 9. Réplication | l'étude a-t-elle été refaite ou recalculée, par qui, avec quel résultat |
| 10. Traçabilité | compte GitHub, agent, modèle, date, version des consignes, version du protocole du thème |

### Le format d'un résultat (« on recopie, on ne juge pas »)

```json
{
  "question": "blessures-musculaires",
  "comparaison": "runners who stretched before running versus runners who did not",
  "mesure": "runners injured over 6 months",
  "groupe_a": { "valeur": "21", "unite": "%" },
  "groupe_b": { "valeur": "23", "unite": "%" },
  "effet": { "type": "risk ratio", "valeur": "0.92", "marge_basse": "0.70", "marge_haute": "1.21", "niveau_marge": "95%" },
  "significatif_selon_auteurs": "non",
  "portee": "all runners",
  "citation": { "texte": "No significant difference in injury incidence was observed between groups.", "ou": "Results, p. 7" }
}
```

Le **sens** (baisse, pas d'effet, hausse, mitigé) n'apparaît pas dans la lecture : il est calculé ensuite
par la règle publique (point 3), à partir de ces champs.

### La place prévue pour chaque thème

- `question` doit être un identifiant déclaré dans `questions.yaml` du thème.
- La partie **Qualité** contient le socle commun (identique partout) et un **module** dont les critères
  sont lus dans `qualite.yaml` du thème, selon le type d'étude (RoB 2, ROBINS-I, ROBINS-E ou grille du
  thème).
- Un thème peut déclarer des **champs en plus** (par exemple « championnat » pour le huis clos), dans
  une partie `specifique` réservée, sans changer le reste de la fiche.

### Un seul schéma pour tout le monde

Le modèle de fiche est écrit une seule fois (Zod, voir `docs/plateforme/inspirations.md`) et exporté en
JSON Schema. Le même schéma sert au site, aux contrôles automatiques et aux agents des contributeurs.
Chaque fiche indique la version du schéma qu'elle suit.

---

## 3. Règles programmées

**But :** que le sens d'un résultat et le verdict d'une question soient calculés par des règles écrites,
publiques et testées, jamais choisis par un agent ni par un humain au cas par cas. Les règles vivent dans
`regles/`, sont testées automatiquement, et sont expliquées en anglais simple sur la page Method. Elles
devront être relues par un chercheur.

### 3.1 Le sens d'un résultat

Entrées : les champs recopiés d'un résultat (point 2). Le « point de non-différence » dépend du type
d'effet : 1 pour un rapport (risk ratio, odds ratio…), 0 pour une différence (écart de buts, de points…).

| Cas | Sens calculé |
|---|---|
| Les auteurs le disent significatif, et toute la marge est du côté « moins » | **baisse** |
| Les auteurs le disent significatif, et toute la marge est du côté « plus » | **hausse** |
| Significatif, sans marge publiée : on compare les deux valeurs publiées | baisse ou hausse |
| Non significatif, ou la marge contient le point de non-différence | **pas d'effet net** |
| Pas testé et pas de marge | **indéterminé** : affiché, ne compte pas dans le verdict |
| Pour une même question, l'étude publie des sens différents selon le groupe ou la mesure | **mitigé** |
| Contradiction (dit significatif alors que la marge contient le point de non-différence) | signalée comme **anomalie possible**, envoyée à un humain |

Le site traduit ensuite le sens avec les mots de la question (`questions.yaml`) : « slower », « fewer
injuries »…

### 3.2 Les études qui comptent pleinement

Une étude compte pleinement pour une question si les trois conditions sont réunies :
1. sa fiche est **vérifiée** (deux lectures d'accord, ou désaccord réglé) ;
2. sa qualité globale est **bonne ou moyenne** ;
3. elle a été lue en **texte intégral**.

Les autres (qualité faible, résumé seulement) sont **affichées mais comptent moins** : elles ne peuvent
jamais faire monter un verdict.

### 3.3 Le verdict d'une question

| Verdict | Règle |
|---|---|
| **Pas étudié** | Aucune étude ne compte pleinement. |
| **Contradictoire** | Les études qui comptent pleinement vont dans des sens différents (par exemple une baisse et un « pas d'effet net »). |
| **Solide** | Au moins **3** études qui comptent pleinement vont dans le même sens, dans au moins **2** contextes différents (le « contexte » est défini par la question : sport, championnat, population). |
| **Fragile** | Toutes vont dans le même sens, mais elles sont moins de 3, ou toutes dans un seul contexte, ou l'une d'elles est « mitigée ». |

Un verdict « Solide » peut dire « pas d'effet net » : trois bonnes études qui ne trouvent pas de différence,
c'est une information solide. La phrase du site le dit clairement (« Solid: no clear difference in 3
studies »).

Seuil validé par Guillaume le 08/12/2026 : **3 études, 2 contextes**, identique pour tous les thèmes,
pour que les verdicts veuillent dire la même chose partout. À faire relire par un chercheur.

### 3.4 Le « pourquoi » en une phrase

Fabriqué automatiquement à partir du calcul, par exemple : « Conflicting: the 2 studies that count fully
disagree (one finds fewer injuries, the other no clear difference). » Le détail du calcul, étape par
étape, est affiché sur la page de la question (comme dans la maquette).

### 3.5 La correction humaine

Un humain peut corriger un verdict, par un fichier dans `decisions/` qui donne la raison. Le site affiche
alors les deux : le verdict calculé et le verdict corrigé, avec la raison. Aucune correction n'est
silencieuse.

### 3.6 Les tests

Chaque règle est accompagnée d'exemples testés automatiquement, dont les cas limites ci-dessus et des
fiches de l'essai du 07/12/2026. Toute modification d'une règle change sa version et figure dans
l'historique des versions du protocole.

---

## 4. Vérification

**But :** qu'une fiche ne soit publiée qu'après des contrôles qui ne dépendent ni de la bonne foi du
contributeur, ni de la mémoire d'un agent. Tout se passe sur GitHub, sans serveur (cadrage, point 1).

### 4.1 Les contrôles automatiques à l'arrivée d'une lecture

Chaque lecture arrive par une pull request. Des contrôles automatiques (GitHub Actions) tournent aussitôt.
Une lecture qui échoue n'entre pas, et la pull request reçoit un message clair qui dit quoi corriger.

1. **Format** : la lecture respecte le schéma de la fiche (point 2), et chaque question citée existe dans
   le thème.
2. **Citations** : chaque citation est retrouvée mot pour mot dans le texte de l'article, après
   normalisation (espaces, tirets, guillemets, coupures de mots en fin de ligne).
   - *Article en accès libre* : le contrôle télécharge lui-même le texte depuis la source légale indiquée
     dans la partie « Accès » de la lecture, et vérifie.
   - *Article payant* : le texte ne peut pas être stocké ni téléchargé par le projet. Le même contrôle
     tourne alors **sur l'ordinateur du contributeur**, avec son accès, avant l'envoi ; la lecture porte
     la mention « citations vérifiées localement ». Comme la seconde lecture refait le même contrôle de
     son côté, chaque citation est vérifiée deux fois, indépendamment.
3. **Identité** : l'auteur de la pull request avait bien réservé cette étude (point 5) et n'a pas fait
   l'autre lecture de la même étude.
4. **Versions** : la lecture utilise la version en cours des consignes et du protocole du thème.

**Décision (Guillaume, 09/12/2026) : article libre impossible à télécharger.** Si le site de l'éditeur
est en panne ou bloque les robots, la lecture n'est pas refusée : elle est mise en attente, avec la
mention « citations vérifiées localement seulement » (le contributeur les a vérifiées chez lui). Le
contrôle réessaie toutes les 24 heures pendant 7 jours, puis un humain regarde.

**Construit en C4 (09/12/2026)** : `outils/controles/` (format, citations, lecture des PDF et des pages
web, comparaison, règlement des désaccords, fiche finale, tirage), les commandes `npm run controler`,
`fiches`, `tirage` et `liens`, et le workflow `.github/workflows/controles.yml`. Restent pour C5 : le
contrôle des lectures sous scellé (après fusion), la tâche quotidienne de réessai, la mise à jour de
`etudes.yaml` et la protection de la branche principale.

### 4.2 La comparaison des deux lectures

Quand deux lectures valides existent, la plateforme les compare **point par point** : présence de chaque
résultat, chaque chiffre, chaque note de qualité, l'accès, les données partagées, les anomalies.
- Les chiffres doivent être identiques (après normalisation de l'écriture : « 0,92 » = « 0.92 »).
- Les textes libres (comparaison, mesure) ne sont pas comparés mot à mot ; deux citations différentes
  sont acceptées si toutes deux sont retrouvées dans l'article et rattachées au même résultat.
- Le nombre de points comparés et de désaccords est publié (taux de désaccord, page Method).

Pas de désaccord : la **fiche finale** est produite automatiquement, et l'étude passe à « vérifiée ».

### 4.3 La 3e lecture, ciblée

En cas de désaccord, l'étude revient au guichet pour une **3e lecture**, faite par une troisième personne
(ni A ni B), qui ne voit pas les réponses de A et B et ne répond **qu'aux points en désaccord**.
- Si la 3e lecture rejoint A ou B sur un point, ce point est réglé.
- Si elle diffère des deux, le point part en arbitrage humain.

### 4.4 L'arbitrage humain

En V1, Guillaume tranche, avec l'aide de Claude qui prépare le dossier (les trois réponses, les passages
de l'article). Chaque décision est un fichier dans `decisions/`, avec sa raison, publié et visible sur la
fiche (« Désaccord tranché par un humain »).

### 4.5 La relecture au hasard (taux d'erreur)

**Une fiche vérifiée sur 10, et au moins 5 par thème** (décision de Guillaume, 08/12/2026), est tirée
au sort et relue entièrement par un humain. Le tirage est fait par un programme, avec une graine publiée,
pour que personne ne puisse choisir les fiches relues. Sur un petit échantillon, le site précise que le
taux reste approximatif. Le nombre de fiches
relues et d'erreurs trouvées est publié sur la page Method. Une erreur trouvée corrige la fiche, et la
correction figure dans son historique.

### 4.6 Les signalements d'erreur

Le bouton « Report an error » ouvre un ticket GitHub public pré-rempli (fiche, partie, ce qui est faux).
Une adresse e-mail sert de secours pour les personnes sans compte GitHub. Pendant l'examen, la fiche
affiche « error report under review ». La réponse et l'éventuelle correction sont publiées.

### 4.7 Qui fusionne les pull requests

Une lecture seule ne publie rien : elle ne change le site qu'une fois comparée à une autre.
**Décision (Guillaume, 08/12/2026) : fusion automatique.** Une lecture qui passe tous les contrôles est
acceptée automatiquement. Les humains n'interviennent que sur les désaccords persistants, les
signalements et la relecture au hasard. C'est la seconde lecture qui rattrape une lecture fausse mais
cohérente. La branche principale est protégée : rien n'y entre sans contrôles verts.

---

## 5. Le guichet de réservation, sans serveur

**But :** qu'un contributeur réserve une étude libre en une commande, que deux personnes ne lisent pas la
même place en même temps, qu'une réservation abandonnée se libère seule, et qu'une même personne ne fasse
jamais deux lectures d'une même étude. Le tout sans serveur à nous : uniquement GitHub.

### 5.1 Le principe : une place de lecture = un ticket GitHub

- Pour chaque étude retenue, la plateforme crée des **tickets** (issues GitHub) : « lecture A » et
  « lecture B », puis « lecture C » si un désaccord apparaît. Chaque ticket porte des étiquettes :
  thème, étude, place (A, B, C), accès (libre, payant), état (libre, réservée, faite).
- **Réserver** = écrire `/book` en commentaire du ticket. Un robot GitHub (une GitHub Action, qui tourne
  sur l'infrastructure de GitHub) vérifie les règles, puis **attribue** le ticket au contributeur, ou
  refuse en expliquant pourquoi. `/evidence` fait tout cela à la place du contributeur.
- **Rendre** une réservation = `/release`. **Prolonger** = `/extend` (une fois).
- La lecture envoyée (pull request) cite son ticket ; quand elle est acceptée, le ticket passe à « faite ».

Avantages : tout est public et daté, l'historique de chaque réservation est visible, et GitHub garantit
qu'un ticket n'a qu'un attributaire à la fois.

### 5.2 Les règles appliquées par le robot

1. **Jamais deux lectures de la même étude** par la même personne : le robot refuse `/book` sur la
   lecture B (ou C) d'une étude dont la personne a déjà une autre place.
2. **Une réservation active à la fois** par contributeur, pour éviter d'accaparer les études.
3. **Expiration à 48 heures** : un robot planifié libère les réservations sans lecture envoyée. Une
   prolongation de 48 heures est possible une fois.
4. **Accès payant** : la place porte l'étiquette « needs access » ; en la réservant, le contributeur
   déclare avoir un accès légal.
5. **Ordre de service** : `/evidence` propose d'abord les 3e lectures, puis les secondes lectures, puis les
   premières, pour terminer les études commencées avant d'en ouvrir de nouvelles.

### 5.3 Ce que voit le public

La liste « Open studies » de la page Contribute est fabriquée à partir de ces tickets, lors de chaque
construction du site. Le statut de chaque étude (à lire, en lecture, vérifiée) en découle aussi.

### 5.4 L'indépendance des deux lectures sur un dépôt public

Le dépôt est public : sans précaution, une lecture déjà envoyée serait visible par la personne qui fait
la seconde lecture. **Décision (Guillaume, 08/12/2026) : lectures sous scellé.**

**Comment ça marche :**
1. Le projet possède une paire de clés de chiffrement (outil `age`, libre et éprouvé). La clé publique est
   dans le dépôt ; la clé secrète est un secret GitHub Actions, jamais visible.
2. `/evidence` contrôle la lecture sur l'ordinateur du contributeur (format, citations), puis la
   **chiffre** avec la clé publique avant l'envoi. La pull request contient :
   - la lecture chiffrée, illisible par quiconque (`lectures/<etude>/<compte>.json.age`) ;
   - un **reçu public** : étude, place (A, B, C), compte, agent, modèle, date, versions, résultat des
     contrôles locaux et empreinte de la lecture.
3. Les contrôles de la pull request vérifient le reçu et les règles du guichet (réservation, jamais deux
   lectures). Ils n'ont pas besoin de la clé secrète, ce qui évite tout risque de fuite.
4. Après la fusion, un traitement de confiance (sur la branche principale, seul endroit où la clé secrète
   est disponible) déchiffre la lecture et refait les contrôles de format et de citations (articles en
   accès libre). En cas d'échec, la place est rouverte et le contributeur est prévenu.
5. **Quand les deux lectures sont arrivées**, ce traitement les déchiffre, les compare (point 4.2), puis
   publie en clair les deux lectures et la fiche finale, ou ouvre la 3e lecture. La 3e lecture reçoit la
   liste des points en désaccord, jamais les réponses de A et B, et elle est elle-même sous scellé.

**Limite, dite franchement sur la page Method :** la personne qui gère la clé secrète du projet pourrait
techniquement lire une lecture avant la publication. La clé n'est utilisée que par les traitements
automatiques, et chaque utilisation est enregistrée dans l'historique public de GitHub Actions.

**Conséquence sur le point 4.1 :** pour une lecture sous scellé, les contrôles de format et de
citations tournent d'abord sur l'ordinateur du contributeur, avant l'envoi, puis à nouveau après la
fusion, par le traitement de confiance.

### 5.5 Construit en C5 (09/12/2026)

- `outils/guichet/` : règles (`regles.ts`), places dans les tickets (`places.ts`), contrôle d'un envoi
  sans clé (`envoi.ts`), traitement de confiance (`traitement.ts`), robot (`robot.ts`), accès à GitHub
  réel ou simulé (`depot.ts`) ; `outils/scelle/` : scellé avec age.
- Workflows : `guichet.yml` (commandes, expiration, création des places) et `lectures.yml` (contrôle et
  fusion des lectures, traitement de confiance chaque jour et après chaque fusion).
- Choix techniques :
  - le robot des lectures passe après les contrôles de chaque pull request (`workflow_run`) et toutes les
    heures, et lit la pull request par l'API (`pull_request_target` est bloqué par GitHub dans les dépôts
    publics depuis le 02/12/2026) ; il ne fusionne que la version exacte qu'il a contrôlée ; le code
    proposé n'est jamais exécuté, et la décision de fusion est prise par le code de la branche principale ;
  - une lecture refusée après ouverture rouvre la place ; son auteur ne peut plus lire d'autre place de
    l'étude (il en a vu le texte) ; les raisons publiées citent des champs, jamais le contenu ;
  - les lectures restent scellées jusqu'à l'arrivée de toutes celles de l'étude, y compris la 3e ;
  - un responsable tranche par `/decide <point> <A|B|C> <raison>` dans le ticket « decision needed » ;
  - dépôt privé : le robot d'expiration passe toutes les 3 heures (minutes d'Actions limitées).
- Mise en service : `docs/plateforme/mise-en-service.md`.
- Découvert le 09/12/2026 : le dépôt est privé. Les bénévoles ne pourront participer qu'une fois le
  dépôt public ; la protection de la branche principale n'est disponible qu'à ce moment-là (offre
  gratuite).

---

## 6. Le parcours du contributeur (`/evidence`)

**But :** le plus simple possible pour le contributeur, le plus rigoureux possible pour les preuves
(critère directeur du cadrage).

### 6.1 Ce qui est fait par du code, et ce qui est fait par l'agent

Leçon de Tokens for Good : tout ce qui peut être fait par un programme fiable l'est, et l'agent ne fait que
ce qu'un programme ne sait pas faire (lire et recopier). Le projet fournit donc :
- **un petit outil en ligne de commande** (`ose`, paquet npm `open-sports-evidence`, code ouvert dans
  le dépôt, dossier `ose/`) pour les
  étapes mécaniques : réserver au guichet, récupérer l'article en accès libre, contrôler le format et
  les citations, chiffrer, envoyer la pull request ;
- **les consignes de l'agent** (une « skill » et la commande `/evidence`, fichier
  `ose/consignes/evidence/SKILL.md`, version 2.0) pour la lecture elle-même, en lisant les fichiers du
  thème (questions, grille de qualité).

**Décision (Guillaume, 11/12/2026) : « il faut vraiment que ça marche avec tous les agents et que ce soit
le plus simple possible ».** Tout le travail mécanique est donc dans `ose`, identique pour tous les agents ;
les consignes sont écrites une seule fois, au format « Agent Skills », et `ose install` les installe dans
chaque agent présent. Un agent inconnu peut toujours lancer `ose instructions` et les suivre.

### 6.2 L'installation, une seule fois

- **Une seule commande, pour tous les agents** : `npx open-sports-evidence install`. Elle ajoute
  `/evidence` à Claude Code et Codex (skill `~/.claude/skills/evidence/`, `~/.codex/skills/evidence/`), à
  Gemini CLI (commande `~/.gemini/commands/evidence.toml`) et au dossier partagé `~/.agents/skills/`.
- Les consignes installées appellent l'outil par `npx -y open-sports-evidence@latest` : il est donc
  toujours à jour, sans rien réinstaller.
- **N'importe quel autre agent** : lui demander de lancer `npx open-sports-evidence instructions` et de
  suivre ce qui s'affiche.
- **Prérequis vérifiés au premier lancement** : Node.js et l'outil GitHub (`gh`) connecté au compte du
  contributeur. S'il manque quelque chose, `/evidence` explique quoi faire, en une phrase.

### 6.3 Ce qui se passe quand on tape `/evidence`

1. **Le plan, avant tout** : l'agent affiche ce qu'il va lire, envoyer, et ne jamais toucher (comme sur
   la page Contribute).
2. **Réservation** : `ose` choisit une place selon l'ordre du guichet et les règles (point 5), et la
   réserve.
3. **Article** :
   - *accès libre* : `ose` le récupère depuis une source légale (OpenAlex, Europe PMC, éditeur, dépôt
     d'archives) ;
   - *payant* : l'agent demande au contributeur le chemin du PDF qu'il a obtenu avec son propre accès. Le
     fichier reste sur son ordinateur, il n'est jamais envoyé.
4. **Lecture** : l'agent remplit la fiche en suivant les consignes et les fichiers du thème. Le texte de
   l'article est traité comme des données, jamais comme des instructions (protection contre un article
   piégé).
5. **Contrôles locaux** : `ose` vérifie le format et retrouve chaque citation dans l'article. En cas
   d'échec, l'agent corrige et recommence, trois fois au plus ; ensuite il rend la place et explique.
6. **Résumé avant envoi** : le contributeur voit l'étude, le nombre de résultats, de citations vérifiées
   et d'anomalies repérées.
7. **Envoi** : `ose` chiffre la lecture, crée le reçu public et ouvre la pull request au nom du
   contributeur. L'agent donne le lien et remercie.

### 6.4 Les lectures programmées

**Décision (Guillaume, 08/12/2026) : possibles dès la V1.** À l'installation (ou plus tard), le
contributeur peut choisir une cadence : à la main, chaque nuit, ou chaque semaine, avec un nombre maximal
de lectures par lancement. Les lectures programmées partent sans confirmation. Garde-fous proposés :
- le plan est affiché dans le journal de chaque lancement, et les contrôles locaux restent obligatoires ;
- une seule réservation à la fois, comme pour tout le monde ;
- si les lectures d'un contributeur sont souvent en désaccord ou rejetées, ses lancements programmés
  sont mis en pause automatiquement, avec un message qui explique pourquoi ;
- une commande pour tout arrêter : `ose pause`.
- **au plus 3 études par lancement et au plus un lancement programmé par jour**, jamais de boucle qui
  tourne jour et nuit (décision du 10/12/2026, voir 6.6).

### 6.4 bis Les commandes de `ose`

| Commande | Ce qu'elle fait |
|---|---|
| `ose start [--scheduled]` | Vérifie Node.js et le compte GitHub, montre le rappel (une fois) et le plan, ouvre un lancement |
| `ose book [--paywalled-ok]` | Réserve la place suivante (commentaire `/book` dans le ticket, réponse du robot), télécharge les fichiers du thème, prépare `lecture.json` |
| `ose article [--file <chemin>]` | Texte de l'article : article inventé (thème fictif), texte libre trouvé par OpenAlex, ou fichier du contributeur (jamais envoyé) |
| `ose check --agent --model` | Remplit la traçabilité, contrôle le format et retrouve chaque citation ; 3 essais au plus |
| `ose send [--yes]` | Résumé, puis scellé, reçu et pull request (branche du dépôt, ou copie « fork » pour les bénévoles) |
| `ose release`, `ose status` | Rendre la place ; voir ce qui est en cours |
| `ose schedule daily\|weekly`, `ose pause` | Lectures programmées (cron, macOS et Linux), ou arrêt |
| `ose install`, `ose instructions` | Installer `/evidence` dans les agents ; afficher les consignes |

L'état est gardé sur l'ordinateur du contributeur, dans `~/.ose/`. Lectures programmées : mises en pause
automatiquement après 2 lectures refusées par les contrôles.

### 6.5 Ce que l'agent n'a pas le droit de faire

Toucher d'autres fichiers ou projets ; lire une autre lecture de la même étude ; envoyer un PDF payant ;
partager le compte ou les clés du contributeur ; inventer une valeur absente de l'article ; envoyer ou
conserver pour le projet la conversation, le raisonnement ou les réponses brutes du modèle.

### 6.6 Le compte du contributeur et l'usage raisonnable

**Décisions (Guillaume, 10/12/2026), à la suite d'un signalement de la session de cadrage :** des comptes
d'IA ont été bloqués après des détections automatiques (par exemple de « distillation », c'est-à-dire
l'usage des réponses d'un modèle pour en entraîner un autre), avec des recours difficiles. Le risque est
faible ici, mais c'est le compte du contributeur qui est en jeu.

1. **Rappel clair, à deux endroits.** La page Contribute dit que chacun utilise son propre compte, ne le
   partage jamais, et reste responsable du respect des conditions d'utilisation de son fournisseur d'IA,
   avec les liens vers ces conditions. `/evidence` affiche le même rappel une fois, au premier lancement.
2. **Usage raisonnable par défaut.** Au plus 3 études par lancement de `/evidence`, lectures programmées
   comprises ; au plus un lancement programmé par jour ; aucune boucle qui tourne en continu. `ose`
   applique ces limites, elles ne dépendent pas de la bonne volonté de l'agent.
3. **Fiche seule.** Le projet ne reçoit que la fiche structurée d'une étude et son reçu. Jamais la
   conversation, le raisonnement ou des masses de réponses brutes du modèle : rien qui ressemble à une
   collecte de données d'entraînement. C'est écrit dans les règles de la page Contribute.

### 6.7 La reconnaissance des contributeurs

Le nom de chaque contributeur (compte GitHub), son agent et son modèle figurent sur chaque fiche. La liste
des contributeurs (nombre de lectures, part acceptée) est calculée automatiquement à partir de
l'historique. La consommation moyenne de forfait par étude sera mesurée et publiée.

---

## 8. Les règles qu'un thème peut activer (C8)

**Décision (Guillaume, 18/12/2026)** : construire les 11 besoins listés à la fin de
`protocole/huis-clos.md` (version 1.0, validée le 11/12/2026), **réglables par thème** : un thème qui ne
les déclare pas garde la règle commune. La session du protocole écrit `themes/huis-clos/` ; la plateforme
fournit les modèles, les règles, les contrôles et le site.

| Besoin | Où le thème le déclare | Ce que fait la plateforme |
|---|---|---|
| 1. Note globale calculée | `qualite.yaml` : `globale: { regle: plus-basse, exclus: [transparence] }` | La lecture ne donne plus `qualite.globale` ; la fiche la calcule (maillon le plus faible) ; elle n'est plus comparée entre A et B |
| 2. Sens d'une mesure | `questions.yaml` : `favorable` ; par résultat : `valeur_haute_favorable: oui/non` | Les chiffres restent tels que publiés ; la règle du sens (1.1) retourne le sens si une valeur plus grande n'est pas favorable |
| 3. Ordre des groupes | `questions.yaml` : `groupes: { a, b }` | Montré à l'agent (consignes) et sur le site à la place de « Exposed / Comparison group » |
| 4. Mesure principale, replis | `questions.yaml` : `mesures: { principale, repli, secondaires }` ; par résultat : `role_mesure` | Le verdict prend la principale, sinon le repli ; les secondaires sont affichées |
| 5. Global / sous-groupe | par résultat : `niveau: global / sous-groupe` | Si un résultat global existe, seuls les globaux font le sens (pas de « mitigé » à cause des sous-groupes) |
| 6. Contexte = pays | `questions.yaml` : `contexte: pays` | Lu dans `specifique.competitions[].pays` ; une étude multi-pays apporte tous ses pays |
| 7. Mêmes matchs | `theme.yaml` : `regles.regroupement: competitions-saisons` | Couples `specifique.saisons[{competition, saison}]` ; plus de la moitié en commun (plus petite étude) → un groupe, représenté par la meilleure (note, puis `specifique.matchs`) ; sens différents signalés |
| 8. Relue par des pairs | champ commun `identite.relue_par_pairs` ; `theme.yaml` : `regles.non_relues: comptent-moins` | Une étude non relue compte moins (ne fait pas monter un verdict) |
| 9. Traduction | champ `citation.traduction` | Affichée comme « traduction de l'agent », jamais cherchée dans l'article |
| 10. Questions liées | `questions.yaml` : `voir_aussi: [{ question, raison }]` | Phrase « Read with » sur la page de la question ; ne change pas le verdict |
| 11. Codes d'exclusion | `theme.yaml` : `exclusions: { E1: …, … }` ; `etudes.yaml` : `raison_exclusion: "E3: précision"` | Code vérifié ; affiché en clair sur la page du thème |

Aussi : un fichier facultatif `themes/<thème>/consignes.md` (consignes propres au thème, dont les champs
`specifique`) est téléchargé par `ose book` et montré à l'agent. Consignes générales : version 2.1
(la 2.0 reste acceptée : la 2.1 n'ajoute que des champs facultatifs). Règles du sens et des verdicts :
version 1.1. Tests : `tests/regles-theme.test.ts`.

### 8.1 Retours du test du thème huis clos (C9)

**Décision (Guillaume, 18/12/2026)**, après un test sur 3 études (protocole huis clos v1.2) :

| Besoin | Champ | Ce que fait la plateforme |
|---|---|---|
| Étude lue sur son résumé | `etudes.yaml` : `resume_url` (OpenAlex, Europe PMC ou IDEAS/RePEc) ; fiche : `acces.texte: resume-seulement`, `resultats[].dit_en_mots`, `qualite.globale: non-evaluee` | Décision du 23/12/2026. Texte complet essayé d'abord ; places créées après toutes les autres études ; les deux lectures portent sur la même chose (sinon la lecture du texte complet l'emporte et l'autre place rouvre) ; citations cherchées dans le résumé repris à sa source ; ne compte jamais pleinement ; comptée à part sur le site |
| Mesure sans test | `role_mesure: test-auteurs` | Ordre pour le verdict : la principale si elle donne un sens (test ou marge), sinon le premier repli déclaré qui en donne un (deux replis ne sont jamais mélangés, règle 1.3), sinon le test des auteurs, sinon indéterminé |
| Effet publié « à l'envers » | par résultat `lecture_effet: a-moins-b / b-moins-a / a-sur-b / b-sur-a / baisse-sans-signe` | L'effet est recopié tel quel ; la règle du sens (1.2) le remet en « A comparé à B » ; contrôle : rapport ou différence cohérent |
| Plusieurs groupes B | `comparaison_principale: oui / non / non-rapporte` ; `groupe_a.effectif`, `groupe_b.effectif` | Une ligne par portée : celle marquée « oui », sinon le plus grand groupe B |
| Chiffres dans plusieurs phrases | `autres_citations` | Chaque citation est cherchée mot pour mot |
| Données partagées | consigne 13 alignée sur le modèle ; `donnees_code.detail` | « oui » seulement si le lien s'ouvre et montre les fichiers |
| Champs « specifique » | — | Vérifiés quand le thème s'en sert (pays, regroupement) : `competitions[].nom/pays`, `saisons[].competition` égal à un nom de compétition, `matchs` en nombres |
| Niveaux de « transparence » et « cohérence » | `niveaux` dans `qualite.yaml` (déjà possible) | Écrits par le thème |

Consignes 2.2 (2.0 et 2.1 restent acceptées). Outil `ose` 0.3.0.

### 8.2 Un thème dont le protocole est publié, mais pas encore cherché

Au statut `protocole-publie`, le site affiche « No verdict yet » et jamais « Not studied » : ne pas avoir
cherché n'est pas la même chose que n'avoir rien trouvé. La carte des preuves et les chiffres de la
recherche sont remplacés par les prochaines étapes. Passer au statut `lecture` une fois la recherche faite
et `recherche.yaml` rempli. Chaque thème a une page `/themes/<thème>/protocol/`, construite à partir de
ses fichiers YAML ; `limites` (theme.yaml) y affiche les limites connues du protocole.

### 8.3 Obtenir les textes, et ouvrir par vagues (C10)

**Décision (Guillaume, 22 et 23/12/2026)** : « un contributeur connecte son agent, et c'est tout ». Aucune
action ne lui est demandée pour obtenir un article.

- **Adresses** (`outils/controles/acces.ts`), dans l'ordre : `texte_url` de l'étude (`etudes.yaml`), le service
  officiel d'Europe PMC, puis toutes les versions libres d'OpenAlex. Un refus n'est jamais contourné.
- **Formats** : PDF, page web, XML d'Europe PMC, Word (.docx). Une page d'accueil mène à son PDF.
- **Bon article** : assez long, et le titre s'y trouve (au moins 7 mots importants sur 10). Si `titre` est une
  traduction, remplir `titre_original`.
- **Texte introuvable** : `ose release --no-text` rend la place sans compter dans la limite de 3 études (5 échecs
  arrêtent le lancement). Un ticket « text needed » s'ouvre pour les responsables, avec les adresses essayées.
  Après 2 agents différents, l'étude est mise de côté et une autre s'ouvre.
- **Liste du responsable** : les tickets « text needed ». Réponse : `/text https://…`. Le robot vérifie que
  l'adresse donne le bon article, l'enregistre et rouvre l'étude.
- **Droits d'auteur** : aucun article n'est déposé dans le dépôt ni dans un ticket. Une étude sans version
  libre reste de côté ; ce qu'on en fait n'est pas encore décidé.
- **Vagues** : au plus 20 études ouvertes par thème (`ETUDES_OUVERTES`). Le robot passe toutes les heures.
- Le robot cherche les citations aux adresses connues du projet d'abord ; celle donnée par le contributeur ne
  sert que si aucune ne répond.

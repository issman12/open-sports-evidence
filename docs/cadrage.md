# Cadrage de la V1

Statut : **validé par Guillaume le 07/12/2026**. Ce document remplace les choix faits
trop vite dans `docs/plan-v1.md`. Rien n'est construit avant que le cadrage soit complet et validé.

## Pourquoi ce cadrage

Le 07/12/2026, une première série de fiches a été lancée sans méthode discutée : 12 études lues
par deux agents. Cet **essai** est conservé (`data/essai-2026-12-07/`), mais pas publié. Voici ce qu'il a appris :

1. **Un tiers des articles n'est pas lisible en entier** (accès payant ou site bloqué). Une fiche
   faite sur un résumé reste faible.
2. **« Baisse / pas d'effet / hausse » est trop grossier.** Les agents hésitent quand l'effet n'est
   pas significatif, quand il varie selon le championnat, ou pour le public partiel.
3. **Rien ne mesure la qualité d'une étude.** Une étude sur 83 matchs pèse autant qu'une étude sur 4 000.
4. **Les agents trouvent des erreurs dans les articles** (contradictions internes, chiffres mal
   recopiés). La fiche ne le prévoyait pas.
5. **« Données partagées » est mal défini** : des agents ont mis « oui » sans pouvoir ouvrir le lien.

## 1. La plateforme

**Décidé :**
- La V1 comprend **la consultation et la contribution**.
- La contribution est **ouverte à tous**. Conséquence : chaque fiche doit être vérifiée de façon
  indépendante, et une même personne ne peut jamais faire les deux lectures d'une même étude.
- **Parcours du contributeur** (inspiré de pequalnp pour l'envoi, de Tokens for Good pour la qualité) :
  1. Une seule fois : installer le projet dans son agent avec une commande, et se connecter à GitHub.
  2. À chaque session : taper `/preuves`. Son agent réserve une étude libre (jamais une étude qu'il
     a déjà lue), la lit, remplit la fiche, vérifie lui-même le format et la présence des citations
     dans l'article, puis l'envoie automatiquement (pull request GitHub, invisible pour lui).
  3. Le contrôle croisé, la relecture humaine et la publication se font côté projet.
- **Pas de serveur en V1.** Un serveur pourra remplacer GitHub plus tard, sans changer le parcours du
  contributeur.
- Le dépôt devra devenir **public**.

**Critère directeur (Guillaume) :** le plus simple et le plus fluide possible pour le contributeur,
tout en étant le plus rigoureux possible et fidèle aux bonnes pratiques scientifiques.

**Risque noté :** la V1 grossit (lecteurs et contributeurs à la fois) pour une date fixée au 20/12/2026,
et il faudra trouver des contributeurs en plus des 15 lecteurs.

## 2. Les études

**Décidé :**
- **Recherche systématique et publiée**, dans l'esprit de PRISMA. Avant de chercher, on écrit dans le
  protocole du thème : les bases interrogées (au minimum OpenAlex et Europe PMC), les mots-clés,
  les règles pour garder ou écarter une étude. On ajoute les références des revues de synthèse
  existantes. Chaque étude écartée l'est avec une raison publiée. Le tri peut être fait par deux
  agents indépendants.
- Conséquence : sans doute **30 à 60 études** sur le huis clos, au lieu de 15.
- **Articles qu'on ne peut pas lire en entier**, quatre tentatives dans l'ordre :
  1. Chercher une version gratuite et légale (version d'auteur, prépublication, dépôt d'université).
  2. Écrire aux auteurs pour demander poliment une copie.
  3. Réserver l'étude à un contributeur qui a un accès légal (par exemple via son université). Il
     lit avec son propre accès et ne partage jamais le PDF.
  4. Sinon, fiche « résumé seulement », bien visible, qui compte moins dans le verdict.
- Effet utile : écrire aux auteurs crée un premier contact avec les chercheurs du domaine.

## 3. La fiche

**Décidé — juger la qualité d'une étude :**
- **Socle commun à tous les thèmes** : taille de l'étude, transparence (données, code, analyse
  annoncée à l'avance), cohérence (contradictions internes, erreurs de chiffres).
- **Module selon le type d'étude** (pas selon le sujet) : l'outil officiel quand il existe (RoB 2
  pour les essais avec tirage au sort, ROBINS-I ou ROBINS-E pour les études sans tirage au sort),
  sinon une grille adaptée, écrite pour le thème et relue par un chercheur.
- **Chaque thème annonce ses outils** dans son protocole, avant de lire la moindre étude.
- **Chaque critère est noté « bon / moyen / faible »**, avec une phrase de justification et une
  citation de l'article.
- Pour le huis clos : socle commun, plus une grille adaptée (comparaison avant/après, autres
  explications possibles, solidité du résultat avec d'autres méthodes).

**Décidé — noter un résultat : l'agent recopie, il ne juge pas.** Pour chaque résultat :
- la **comparaison**, écrite clairement (« stades vides contre stades pleins », « avec programme de
  prévention contre sans »…), ce qui marche pour tous les thèmes ;
- la **mesure exacte** (par exemple « points pris à domicile par match ») ;
- les **chiffres publiés** des deux côtés, la différence et sa marge d'incertitude ;
- la **significativité selon les auteurs** (oui / non / pas testé) ;
- la **portée** (tous les championnats, ou seulement certains) ;
- la **phrase exacte** de l'article et l'endroit où elle se trouve.

Le sens (« baisse / pas d'effet / hausse / mitigé ») est ensuite **calculé par une règle publique**, pas
choisi par l'agent.

**Décidé — ce que chaque fiche documente (tous thèmes) :**
1. Identité : auteurs, année, titre, revue, DOI.
2. Accès : texte intégral ou résumé seulement, et comment le texte a été obtenu.
3. Ce qui a été étudié : type d'étude, qui (hommes / femmes, niveau), où, quand, combien.
4. Résultats : voir ci-dessus.
5. Qualité : la grille (socle + module), chaque note justifiée.
6. Anomalies : contradictions, chiffres incohérents, erreurs repérées dans l'article, avec l'endroit précis.
7. Données et code : « oui » seulement si le lien s'ouvre et que les fichiers sont visibles. « Sur
   demande » compte comme « non ».
8. Financement et conflits d'intérêts déclarés par les auteurs.
9. Réplication : l'étude a-t-elle été refaite ou recalculée ?
10. Traçabilité : qui a rempli la fiche (compte GitHub), avec quel agent et quel modèle, quand, et
    avec quelle version des consignes.

## 4. La vérification

**Décidé :**
1. **Contrôles automatiques à l'arrivée** : format correct, et chaque citation retrouvée mot pour mot
   dans l'article. Une fiche qui échoue n'entre pas.
2. **Deux lectures indépendantes** par deux contributeurs différents, qui ne voient pas le travail
   l'un de l'autre. Si possible avec des modèles d'IA différents.
3. **En cas de désaccord** : une 3e lecture, ciblée sur les seuls points en désaccord. Si le
   désaccord persiste, un relecteur humain tranche.
4. **Pas de relecture humaine systématique** avant publication : l'humain n'intervient que sur les
   désaccords persistants.

**Garde-fous liés au point 4 (proposés) :**
- chaque fiche affiche clairement son statut (par exemple « vérifiée par 2 lectures indépendantes,
  non relue par un humain ») ;
- un bouton « signaler une erreur » sur chaque fiche ;
- des fiches relues au hasard par un humain, pour mesurer et publier le taux d'erreur réel.

## 5. Les verdicts

**Décidé — règle publique inspirée de GRADE, appliquée automatiquement :**
1. Seules les études de qualité « bonne » ou « moyenne » comptent pleinement. Les études « faibles »
   et les fiches « résumé seulement » sont affichées, mais comptent moins.
2. Le verdict tient compte du nombre d'études, de leur accord et du nombre de championnats couverts
   (plus largement : des contextes couverts, selon le thème).
3. Chaque verdict affiche son « pourquoi » en une phrase (par exemple « fragile : 2 études
   seulement, dans 1 championnat »).
4. Un humain peut corriger un verdict ; la correction est affichée et justifiée.
5. Pas de méta-analyse (calcul d'un effet moyen) en V1.

La règle exacte sera écrite dans la méthode et devra être relue par un chercheur.

## 6. La crédibilité

**Décidé :**
- **Relecture par un chercheur après la mise en ligne**, pas avant. Le site affiche clairement
  « protocole pas encore relu par un chercheur » tant que ce n'est pas fait. On cherche un relecteur
  en parallèle, en priorité parmi les auteurs des études (qu'on contacte déjà pour obtenir des
  copies d'articles). Une fois la relecture faite, son nom et son avis sont affichés, même critiques.
- **Anomalies trouvées dans un article : règle des 15 jours.** On écrit d'abord aux auteurs,
  poliment et avec les détails. On attend 15 jours. On publie ensuite l'anomalie avec la réponse des
  auteurs (ou l'absence de réponse), mot pour mot. Le ton reste factuel : « anomalie », jamais « faute ».
- **Déclaration d'intérêts complète** sur la page Méthode : qui porte le projet (Guillaume), son lien
  avec VoxBall, le financement (aujourd'hui aucun : forfaits personnels des contributeurs), et le fait
  que VoxBall n'intervient pas dans les verdicts.

## 7. Le rythme

**Décidé :** pas de date limite. On avance pas à pas, en faisant bien les choses, et on livre quand
c'est prêt.

**Règle d'ordre (proposée, pour remplacer la date) :** dès que la consultation tient debout avec
quelques études faites selon la nouvelle méthode, on la montre aux 15 personnes prévues, sans
attendre la contribution ouverte. Le risque n°2 du bilan (« construire au lieu de parler ») est plus
fort sans date, cette règle sert à le contenir.

## Sources consultées

- pequalnp / OpenGoat (sources secondaires seulement, site inaccessible depuis la session) :
  https://ai-tldr.dev/releases/pequalnp-agent-swarm/ et
  https://openchallengelist.com/c/open-goat-pequalnp-proofs-529cfdd011232bcc
- Tokens for Good : https://github.com/Tokens-for-Good/tokens-for-good (lu le 07/12/2026)

## Mises à jour après validation

- **07/12/2026 — Langue du site : anglais uniquement** (décision de Guillaume). Le site public, le nom
  du projet et la commande des contributeurs sont en anglais. Les documents de travail du projet
  (cadrage, plan, conception) restent en français. Voir aussi `PRODUCT.md`.
- **07/12/2026 — Nom provisoire : Open Sports Evidence** (remplace « Preuves sport »). La commande des
  contributeurs devient `/evidence` (au lieu de `/preuves`).
- **09/12/2026 — Fusion des pull requests de Claude** (décision de Guillaume) : Claude fusionne lui-même
  ses pull requests vers la branche principale, une fois tous les contrôles automatiques au vert, et le
  dit dans son compte rendu.

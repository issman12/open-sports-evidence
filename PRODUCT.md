# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Délégué par Guillaume (07/12/2026) avec une consigne : utiliser les meilleures techniques et la
meilleure infrastructure, tout documenter, tout publier en open source. Choix retenu : **Astro**
(site statique généré à partir des fiches, hébergement statique gratuit). Les détails (schéma des
données, recherche, hébergement, contrôles automatiques) seront fixés dans
`docs/plateforme/conception.md`.

## Users

Le site s'adresse à plusieurs publics à la fois. Chaque page choisit à qui elle parle d'abord, et
son vocabulaire s'adapte :

- **Le curieux exigeant** : membre d'une association de supporters, journaliste sportif, juriste du
  sport. Pas chercheur. Il veut une réponse claire, qu'il peut citer, et pouvoir vérifier d'où elle
  vient. C'est le public de la première expérience (15 personnes contactées). Pages : accueil,
  thèmes, questions, verdicts.
- **Le chercheur** : auteur d'études, relecteur potentiel. Il veut les chiffres exacts, la grille de
  qualité, la méthode, les anomalies et la traçabilité. Pages : fiches d'études, méthode.
- **Le contributeur bénévole** : il a un agent d'IA (Claude Code ou autre) et un forfait qu'il
  n'utilise pas en entier. Il veut comprendre en deux minutes comment aider, puis taper `/preuves`.
  Page : Contribuer.

## Product Purpose

Une plateforme ouverte, dédiée au sport, où des bénévoles font tourner leurs agents d'IA pour lire,
vérifier et recalculer la recherche existante, thème par thème. Chaque étude reçoit une fiche
remplie selon un protocole publié, vérifiée par deux lectures indépendantes. Les fiches
s'assemblent en verdicts par question (solide, fragile, contradictoire, pas étudié), calculés par
une règle publique inspirée de GRADE.

Succès de la V1 : au moins 3 des 15 personnes contactées font quelque chose de concret avec le site
(demander une autre étude, partager, citer, proposer leur aide).

## Positioning

Aucune plateforme de ce genre n'existe dans le sport (recherche du 05/12/2026). Ce qui la distingue :
la vérification est indépendante et visible (deux lectures par deux personnes différentes, citations
retrouvées mot pour mot dans l'article), l'agent recopie au lieu de juger, le verdict est calculé
par une règle publique, et tout est public : fiches brutes, désaccords, taux d'erreur mesuré.

## Operating Context

- Les fiches sont des fichiers dans un dépôt GitHub public ; le site est reconstruit à partir d'eux.
- Les contributeurs envoient leurs fiches par pull request, de façon automatique via `/preuves`.
- Pas de serveur en V1, pas de comptes utilisateurs.
- Signalements d'erreur publics.
- Règle des 15 jours : une anomalie trouvée dans un article est d'abord envoyée aux auteurs, puis
  publiée avec leur réponse.

## Capabilities and Constraints

- Plusieurs thèmes ; le premier est le huis clos (protocole en cours, autre session). Un thème
  d'essai fictif sert aux tests et doit toujours être marqué comme fictif.
- Statut de vérification visible sur chaque fiche ; bouton « signaler une erreur » sur chaque fiche.
- Mention « protocole pas encore relu par un chercheur » tant que ce n'est pas fait.
- Pas de méta-analyse en V1.
- Vocabulaire (site en anglais) : « anomaly », jamais « mistake » ou « error » pour un article ;
  « record » (fiche), « reading » (lecture), « verdict », « abstract only » (résumé seulement).
- Langue du site : **anglais uniquement** (décision de Guillaume, 07/12/2026), en anglais simple ; tout
  terme technique est expliqué en quelques mots. Les documents de travail du projet restent en français.
- Noms des verdicts en anglais : Solid, Weak, Conflicting, Not studied (à confirmer).
- Nom provisoire : **Open Sports Evidence** (choisi par Guillaume le 07/12/2026, remplace « Preuves
  sport »). Commande des contributeurs : `/evidence`. Le nom doit pouvoir changer en un seul endroit.
  Le dépôt GitHub public s'appelle `open-sports-evidence` (depuis le 18/12/2026).

## Brand Commitments

- Marque séparée de VoxBall. VoxBall n'intervient pas dans les verdicts ; la déclaration
  d'intérêts est complète et visible.
- Ton factuel, jamais militant ni accusateur envers les auteurs d'études.

## Evidence on Hand

- Aucune donnée publiable pour l'instant. L'essai du 07/12/2026 n'est pas publié (gardé dans l'archive
  privée du projet). Deux recalculs (Bilalić et coll. 2021 ; Wolaver et Magee 2022) existent.
- Aucun témoignage, partenaire, chercheur relecteur ni financement : ne jamais en inventer.
- Tout contenu d'exemple doit être marqué comme inventé.

## Product Principles

1. **Montrer d'où vient chaque affirmation.** Tout chiffre et tout verdict mène, en un ou deux
   clics, à la fiche et à la phrase exacte de l'article.
2. **Dire ce qu'on ne sait pas.** Les limites, le statut de relecture, les trous et le taux d'erreur
   sont aussi visibles que les verdicts.
3. **Une page, un public d'abord.** Le premier niveau parle au curieux exigeant ; le détail pour le
   chercheur est toujours à un clic.
4. **Contribuer doit être simple, vérifier doit être rigoureux.** La simplicité côté contributeur ne
   se paie jamais en rigueur côté preuves.
5. **Tout est public et reproductible.** Code, données, méthode et décisions humaines.

## Accessibility & Inclusion

Niveau visé : WCAG 2.2 AA. Lisible sur téléphone (375 px). Couleurs de verdict jamais seules : un
mot accompagne toujours la couleur.

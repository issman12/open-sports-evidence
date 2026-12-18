# Plan de la V1 « huis clos »

Statut : **validé par Guillaume le 07/12/2026** · Version 2 · Fondé sur `docs/cadrage.md`.
Pas de date limite : on avance jalon par jalon, et on livre quand c'est prêt.

## Règles de travail

1. **Un jalon à la fois.** On ne commence un jalon que lorsque le précédent remplit son critère
   « Terminé quand ». Si quelque chose doit changer, on modifie d'abord le cadrage ou ce plan.
2. **Tes décisions sont marquées 🟡.** Je m'arrête et je te pose la question, une à la fois, en
   français simple, avec ma recommandation.
3. **Petit essai avant tout lancement en grand.** Toute méthode nouvelle est d'abord testée sur 2 ou
   3 études, avant d'être appliquée à toutes.
4. **Coût annoncé.** Avant de lancer des agents, j'annonce combien et pour quoi faire.
5. **Sauvegarde.** Un commit à la fin de chaque jalon, envoyé sur la branche
   `claude/blissful-davinci-jyjxmt` dès que l'envoi est autorisé dans les réglages de la session.
6. **Règle d'ordre.** Dès que le jalon 6 est terminé, on montre la consultation aux 15 personnes,
   sans attendre la contribution ouverte (jalon 8).

## Jalons

### Jalon 1 : le protocole du thème 🟡
Un document de 3 à 4 pages, écrit **avant** de lire la moindre étude : la question et les
sous-questions, les règles pour garder ou écarter une étude, les bases et les mots-clés de recherche,
les outils de qualité (socle commun et grille huis clos), le format des résultats, la règle qui calcule
le sens, la règle des verdicts, et la déclaration d'intérêts.
**Terminé quand :** tu as relu et validé `protocole/huis-clos.md`.

### Jalon 2 : les outils
- Modèle de fiche v2 (les 10 points du cadrage) et consignes v2 pour les agents.
- Contrôle automatique : le format, et la présence de chaque citation dans le texte de l'article.
- Comparateur A / B v2 (chiffres, significativité, notes de qualité).
- Règle du sens et règle des verdicts, programmées et testées.
**Terminé quand :** chaque outil passe ses tests sur des exemples, y compris des fiches de l'essai
du 07/12 pour vérifier qu'il attrape les problèmes déjà vus.

### Jalon 3 : la recherche systématique
Recherche dans OpenAlex et Europe PMC, plus les références des deux revues de synthèse existantes.
Tri des résultats par deux agents indépendants, désaccords tranchés.
**Terminé quand :** la liste complète des études retenues et écartées est publiée, avec la raison de
chaque exclusion et un schéma simple du tri (combien trouvées, combien écartées, pourquoi).

### Jalon 4 : l'essai de la méthode
3 études lues en A / B avec la nouvelle méthode, de profils différents (une en accès libre et
simple, une complexe, une payante). On regarde les désaccords et les hésitations, et on corrige le
protocole ou les consignes.
**Terminé quand :** le taux de désaccord est connu et les corrections sont faites. 🟡 Tu valides le
passage à l'échelle.

### Jalon 5 : le premier lot d'études 🟡
10 à 15 études lues en A / B. Pour les articles illisibles : version légale, puis courriel aux
auteurs, puis lecture par un contributeur ayant un accès légal. Les désaccords persistants te sont
présentés un par un. Les anomalies trouvées sont envoyées aux auteurs (règle des 15 jours).
**Terminé quand :** chaque étude du lot a une fiche finale et aucune n'est « à trancher ».

### Jalon 6 : le site de consultation v2
Mise à jour du site : fiches complètes (qualité, chiffres, anomalies, traçabilité), statut de
vérification sur chaque fiche, bouton « signaler une erreur », verdicts avec leur « pourquoi », liste
des études « à venir », méthode, déclaration d'intérêts, mention « protocole pas encore relu par un
chercheur ».
**Terminé quand :** la liste de contrôle ci-dessous est entièrement cochée.

### Jalon 7 : la mise en ligne et les 15 personnes 🟡
Choix de l'hébergement. Le dépôt devient public. Liste des 15 personnes à contacter et message type,
préparés pendant les jalons 4 à 6.
**Terminé quand :** le site est en ligne et les 15 messages sont partis.

### Jalon 8 : la contribution ouverte
La commande d'installation, `/preuves` (réservation d'une étude, lecture, contrôle, envoi automatique
par pull request), le guichet de réservation, et les contrôles automatiques à l'arrivée. Testé d'abord
par toi, comme premier contributeur, puis ouvert à tous.
**Terminé quand :** un contributeur extérieur a pu envoyer une fiche de bout en bout sans aide.

## Liste de contrôle du site (jalon 6)

- [ ] Aucune erreur dans la console du navigateur, sur toutes les pages
- [ ] Lisible sur téléphone (écran de 375 px de large)
- [ ] Tous les liens vers les articles fonctionnent
- [ ] Chaque chiffre affiché correspond à une fiche
- [ ] Texte relu : français simple, sans jargon non expliqué
- [ ] Limites, déclaration d'intérêts et statut de relecture bien visibles

## En parallèle, tout au long

- Retrouver les fichiers de tes deux recalculs (code et données), ou refaire celui de Bilalić et
  coll. à partir des données publiques.
- Chercher un chercheur relecteur, en priorité parmi les auteurs contactés.
- Autoriser l'envoi sur GitHub dans les réglages de la session.

## Hors de la V1

- Deuxième thème, comptes utilisateurs, serveur, financement.
- Méta-analyse (calcul d'un effet moyen).

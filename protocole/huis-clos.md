# Protocole du thème « Huis clos et avantage du terrain »

Statut : **validé par Guillaume le 11/12/2026** (version 1.0). Version 1.2 du 18/12/2026, après un test sur 3 études ; version 1.3 du 22/12/2026, avant l'enregistrement sur OSF ; versions 1.4 et 1.5 du 23/12/2026, après le tri : voir la fin. **Pas encore relu par un chercheur.**
**Enregistré sur OSF** (version 1.3) le 22/12/2026, avant la recherche systématique :
https://doi.org/10.17605/OSF.IO/FRXDB
Écrit **avant** la lecture de toute étude retenue par la recherche systématique (jalon 3).
Ce document applique `docs/cadrage.md` au thème du huis clos ; en cas de conflit, le cadrage l'emporte.
Toute modification sera inscrite à la fin, dans « Modifications du protocole ».

## Résumé en une page

**La question.** Quand un match de football se joue sans public, l'équipe qui reçoit perd-elle une
partie de son avantage ? Football à onze seulement, hommes et femmes, tous niveaux.

**Sept sous-questions**, chacune avec une mesure principale fixée à l'avance :

| | Sous-question | Mesure principale |
|---|---|---|
| Q1 | L'équipe qui reçoit gagne-t-elle moins sans public ? | points par match |
| Q2 | L'arbitre la favorise-t-il moins ? | écart de cartons jaunes |
| Q3 | Domine-t-elle moins le match ? | écart de tirs |
| Q4 | Un stade partiellement rempli fait-il comme un stade plein ? | celle de Q1 |
| Q5 | Retrouve-t-on ces effets dans le football féminin ? | celle de Q1 |
| Q6 | Les huis clos hors Covid (sanctions…) ont-ils le même effet ? | celle de Q1 |
| Q7 | L'avantage revient-il avec le public ? | celle de Q1 |

**Les études gardées.** Des études originales sur de vrais matchs officiels, qui comparent des matchs
avec et sans public, dans toutes les langues. Les prépublications sont gardées mais comptent moins.
Sont écartées, avec un code de raison publié : les expériences en laboratoire, les revues de
synthèse, les questionnaires, les autres sports.

**La recherche.** OpenAlex, Europe PMC et RePEc, avec des mots-clés fixés à l'avance, plus le suivi
des références des deux revues de synthèse existantes et des études gardées. Le tri est fait par
deux agents indépendants. Un troisième tranche les désaccords, et un humain si le doute persiste. Un
schéma du tri est publié ([résultat du tri](huis-clos-selection.md)).

**La qualité.** Un socle commun (taille, transparence, cohérence), plus 6 critères propres au thème,
inspirés de l'outil officiel ROBINS-I : la comparaison, les autres explications, le classement des
matchs, les matchs analysés, la source des chiffres, la solidité du résultat. La note globale d'une
étude est sa note la plus basse. La transparence est affichée, mais ne fait pas baisser cette note.

**Les verdicts.** On applique la règle commune de la plateforme. « Solide » demande au moins 3 études
qui comptent pleinement, dans au moins 2 pays. Les études sur les mêmes matchs comptent pour une
seule. C'est le résultat global d'une étude qui compte, pas ses résultats par championnat. Il n'y a
pas de calcul d'un effet moyen.

**Les limites principales.** Le protocole n'est pas encore relu par un chercheur. Il n'a pas été
écrit « à l'aveugle » : certains résultats étaient déjà connus. Les lectures sont faites par des
agents d'IA. Certains seuils sont fixés sans données. Le Covid est une situation à part.

**Intérêts.** Le porteur du projet a fondé VoxBall (vote des supporters). VoxBall n'intervient pas
dans les verdicts. Il n'y a aucun financement ni aucun autre lien déclaré.

---

## 1. La question et les sous-questions

### Question générale

**Quand un match de football se joue sans public, l'équipe qui reçoit perd-elle une partie de son
avantage ?**

Écrite comme le font les revues systématiques (méthode « PICO » : qui, quoi, comparé à quoi, mesuré comment) :

| | |
|---|---|
| **Qui** | des matchs officiels de football (championnats, coupes), hommes ou femmes |
| **Quoi** | des matchs joués sans public (huis clos), ou avec un public réduit |
| **Comparé à** | des matchs comparables joués avec public (même compétition, autres saisons ou même saison) |
| **Mesuré par** | l'écart entre l'équipe qui reçoit et l'équipe qui se déplace |

**Le thème ne porte que sur le football** (décision du 08/12/2026). Les études sur d'autres sports
(basket, hockey sur glace, rugby…) ne sont pas lues. Elles restent une piste pour un thème futur.

### Une mesure principale par sous-question

Pour chaque sous-question, on fixe **dès maintenant** une mesure principale : c'est elle qui décide
du verdict. Les autres mesures sont recopiées dans les fiches et affichées, mais ne font pas le
verdict à elles seules. C'est ce que recommandent PRISMA et GRADE. Cela empêche de choisir après coup
la mesure qui donne le résultat voulu.

Une étude qui ne donne pas la mesure principale est prise en compte avec la **mesure de repli**
suivante dans l'ordre indiqué. La fiche dit laquelle a servi.

**Le test des auteurs, en dernier recours** (version 1.2, décision du 18/12/2026). Beaucoup d'études
publient la mesure principale sans test statistique, et testent l'effet autrement : un modèle, une
mesure voisine, des variables combinées. Pour le verdict, on prend donc, dans l'ordre :
1. la mesure principale, si elle a un test ou une marge d'incertitude ;
2. sinon, la première mesure de repli qui en a un ;
3. sinon, **le test que les auteurs font sur la même sous-question**, recopié tel quel ;
4. sinon, le résultat reste « indéterminé ».

La fiche dit toujours laquelle a servi.

### Sous-questions

**Q1. Avantage du terrain.** Sans public, l'équipe qui reçoit gagne-t-elle moins ?
- Comparaison : matchs sans public contre matchs avec public (période Covid).
- Mesure principale, puis replis dans l'ordre : **points par match** (écart entre l'équipe qui reçoit
  et celle qui se déplace, ou part des points pris à domicile) → part de victoires à domicile →
  différence de buts.

**Q2. Arbitrage.** Sans public, l'arbitre favorise-t-il moins l'équipe qui reçoit ?
- Comparaison : la même.
- Mesure principale, puis replis : **écart de cartons jaunes** entre les deux équipes → écart de
  fautes sifflées → écart de tous les cartons.
- Mesures secondaires : cartons rouges, penalties, temps additionnel.

**Q3. Jeu des équipes.** Sans public, l'équipe qui reçoit domine-t-elle moins le match ?
- Comparaison : la même.
- Mesure principale, puis replis : **écart de tirs** → écart de tirs cadrés → écart de corners.
- Mesures secondaires : possession, occasions, buts attendus (« xG », une estimation du nombre de
  buts qu'auraient dû donner les occasions).

**Q4. Public partiel.** Un stade partiellement rempli a-t-il le même effet qu'un stade plein ?
- Comparaison : jauges réduites (par exemple 25 % ou 50 %) contre stades vides et contre stades pleins.
- Mesures : celles de Q1 (principale comprise), puis de Q2 et Q3.

**Q5. Football féminin.** Retrouve-t-on ces effets dans les compétitions féminines ?
- Comparaison : la même, dans des compétitions féminines.
- Mesures : celles de Q1 à Q3.

**Q6. Huis clos hors Covid.** Les huis clos prononcés pour d'autres raisons (sanction contre un club,
mesures après des violences…) ont-ils le même effet ?
- Comparaison : matchs à huis clos hors Covid contre matchs avec public des mêmes compétitions.
- Mesures : celles de Q1 à Q3.
- Pourquoi à part : le Covid est un cas extrême (tous les matchs à la fois, peur du virus, calendrier
  serré). Un huis clos par sanction ressemble davantage aux situations réelles d'aujourd'hui. On
  s'attend à peu d'études, donc à un verdict « fragile » ou « pas étudié ».

**Q7. Retour du public.** Quand les supporters reviennent, l'avantage du terrain revient-il à son
niveau d'avant le Covid ?
- Comparaison : saisons après le retour du public (2021-22 et suivantes) contre saisons d'avant le Covid.
- Mesure principale : celle de Q1 (et ses replis).
- C'est la contre-épreuve : si l'effet baisse quand on enlève le public et revient quand on le
  remet, l'explication par le public devient plus solide.

---

## 2. Les règles pour garder ou écarter une étude

Le tri se fait en deux temps : d'abord sur le titre et le résumé, puis sur le texte complet. Chaque
étude écartée l'est avec **une raison tirée de la liste ci-dessous** (la première qui s'applique),
publiée avec la liste des études.

### On garde une étude si elle remplit toutes ces conditions

1. **Sport** : football à onze (hommes ou femmes). Le futsal, le football de plage et les jeux vidéo
   sont écartés.
2. **Vrais matchs** : elle analyse des matchs officiels (championnat, coupe, compétition
   internationale), **quel que soit le niveau** (professionnel, amateur, jeunes). Le niveau est
   noté dans la fiche.
3. **Comparaison** : elle compare des matchs sans public (ou avec public réduit) à des matchs avec
   public, ou des saisons après le retour du public à des saisons d'avant le Covid (Q7). L'interdiction
   d'une partie du public seulement (par exemple les supporters visiteurs) compte comme un public réduit,
   pas comme un huis clos.
4. **Mesure** : elle donne au moins un chiffre pour une mesure des sous-questions Q1 à Q3 (points,
   victoires, buts, cartons, fautes, tirs, corners…). Les études sur les cotes des paris, par
   exemple, ne sont gardées que si elles donnent aussi l'une de ces mesures. Un indice construit
   uniquement avec ces mesures suffit. Une note globale qui les mélange à d'autres actions (par exemple
   une note par joueur) ne suffit pas.
5. **Étude originale** : elle produit ses propres chiffres, à partir de données de matchs.
6. **Période** :
   - pour Q1 à Q5 et Q7 (Covid et retour du public) : publiée à partir du 1er janvier 2020 ;
   - pour Q6 (huis clos hors Covid) : pas de limite de date.
7. **Type de publication** : article de revue, chapitre de livre, **prépublication, document de
   travail ou thèse de doctorat**. Ces trois derniers sont gardés, mais portent l'étiquette « non relue par des pairs »
   et comptent moins dans le verdict.
8. **Langue** : **toutes les langues**, si le texte est lisible. La citation est recopiée dans la
   langue d'origine, et la fiche en donne une traduction.

### On écarte (raisons publiées, dans cet ordre)

| Code | Raison |
|---|---|
| E1 | Autre sport que le football à onze |
| E2 | Pas de vrais matchs (expériences en laboratoire, vidéos montrées à des arbitres, simulations sans données réelles) |
| E3 | Pas de comparaison avec ou sans public |
| E4 | Aucune mesure des sous-questions Q1 à Q3 |
| E5 | Pas une étude originale publiée sous une forme acceptée : revue de synthèse, méta-analyse, commentaire, éditorial, lettre, article de presse, livre grand public, recueil d'actes de colloque |
| E6 | Avis, questionnaires ou entretiens (ce que les joueurs ou les arbitres ressentent), sans chiffres de matchs |
| E7 | Seulement un résumé de colloque, ou un mémoire d'étudiant (licence, master ; les thèses de doctorat sont gardées) |
| E8 | Hors période (Covid publié avant 2020) |
| E9 | Doublon : une autre version de la même étude est déjà gardée |
| E10 | Étude retirée par la revue (« rétractée ») |

### Précisions

- **Les expériences en laboratoire** (E2) sont listées avec leur raison, sans fiche. Elles éclairent
  le « pourquoi » de l'effet sur l'arbitrage, mais ne portent pas sur de vrais matchs.
- **Les revues de synthèse** (E5), notamment Leitner et coll. (2022) et Wang et Qin (2023), ne
  reçoivent pas de fiche. Elles servent à trouver des études (partie 3). Les compter dans les
  verdicts reviendrait à compter deux fois les mêmes études.
- **Plusieurs versions d'une même étude** (document de travail puis article, par exemple) : on lit
  la version publiée dans une revue si elle existe, sinon la plus récente. L'étude ne compte qu'une
  fois. Les autres versions sont notées dans la fiche.
- **Plusieurs études sur les mêmes matchs** (par exemple, plusieurs équipes qui étudient la
  Bundesliga 2019-20) : elles sont toutes gardées. Le chevauchement des données est noté et traité
  dans la règle des verdicts (partie 6).
- **Pas de taille minimale** : une petite étude n'est pas écartée. Sa taille est prise en compte
  par la grille de qualité (partie 4).
- **Un article qu'on ne peut pas lire en entier n'est pas écarté.** Les agents cherchent une version
  gratuite et légale. **Aucune action n'est demandée à un contributeur.** Le responsable du projet peut,
  s'il le souhaite, indiquer une adresse légale ou écrire aux auteurs. Sinon :
  - si le résumé suffit à voir que l'étude remplit les conditions, elle est lue sur son résumé
    (fiche « résumé seulement », qui compte moins) ;
  - si le résumé laisse un doute, elle est seulement listée, avec la mention « texte non obtenu ».
- **En cas de doute** sur le titre et le résumé, l'étude passe à l'étape du texte complet.

---

## 3. La recherche

La recherche elle-même sera faite au jalon 3. Cette partie fixe **à l'avance** où l'on cherche, avec
quels mots, et comment on trie. Tout changement après coup sera daté et expliqué dans une section
« Modifications du protocole ».

### Les sources

| Source | Ce qu'elle apporte | Comment |
|---|---|---|
| **OpenAlex** (openalex.org) | Base gratuite et ouverte, très large (revues, prépublications, une partie des documents de travail) | Recherche dans le titre et le résumé, par son interface automatique (API) |
| **Europe PMC** (europepmc.org) | Revues de médecine et de sciences du sport | Recherche dans le titre et le résumé (champ `TITLE_ABS`), par son API |
| **RePEc**, via son moteur IDEAS (ideas.repec.org) | Documents de travail des économistes, très nombreux sur le huis clos | Recherche simplifiée (ce moteur accepte moins d'opérateurs) ; la recherche tapée exactement et la date sont enregistrées |
| **Les deux revues de synthèse** | Leitner et coll. 2022 (*Management Review Quarterly*, doi 10.1007/s11301-021-00254-5, 95 références) ; Wang et Qin 2023 (*PLoS ONE*, doi 10.1371/journal.pone.0289899, 67 références). Nombres de références lus dans OpenAlex le 10/12/2026 | Voir « Suivre les références » plus bas |

La base payante SPORTDiscus et Google Scholar ne sont pas utilisées. La première demande un abonnement.
Le second donne des résultats qui changent d'un jour à l'autre et ne permet pas de lire plus de 1 000
résultats. C'est une limite déclarée (partie 7).

### Les mots-clés exacts

La recherche croise trois idées : **le football**, **l'absence ou la présence du public**, et
**l'avantage du terrain ou l'arbitrage**. Elle ne demande pas le mot « Covid », pour trouver aussi les
huis clos hors Covid (Q6).

**OpenAlex (titre et résumé)**, recherche principale :

```
(football OR soccer)
AND (covid OR "covid-19" OR pandemic OR crowd OR crowds OR spectator OR spectators OR fans
     OR attendance OR "closed doors" OR "ghost games" OR "ghost matches" OR "empty stadiums")
AND ("home advantage" OR "home bias" OR "home disadvantage" OR "home team" OR referee OR referees)
```

OpenAlex ramène lui-même les mots à leur racine (« stadium » trouve aussi « stadiums »).

**OpenAlex, recherche complémentaire dans d'autres langues** (titre et résumé) :

```
("Fußball" OR "Fussball" OR football OR "fútbol" OR futbol OR calcio OR futebol OR soccer)
AND ("Heimvorteil" OR "avantage du terrain" OR "avantage à domicile" OR "ventaja local"
     OR "ventaja de local" OR "fattore campo" OR "vantaggio casalingo" OR "vantagem de jogar em casa"
     OR "vantagem em casa" OR "Geisterspiele" OR "huis clos" OR "a porte chiuse"
     OR "a puerta cerrada" OR "portões fechados")
```

**Europe PMC** (même logique, avec le signe `*` pour « tous les mots qui commencent par ») :

```
TITLE_ABS:((football OR soccer)
  AND (covid OR "covid-19" OR pandemic OR crowd* OR spectator* OR fans OR attendance
       OR "closed doors" OR "ghost game*" OR "ghost match*" OR "empty stadium*")
  AND ("home advantage" OR "home bias" OR "home disadvantage" OR "home team*" OR referee*))
```

**RePEc (IDEAS)** : `"home advantage" (football | soccer)`, puis `referee (football | soccer)
(crowd | spectators | covid | "closed doors")`. Ce moteur ne permet pas d'écrire la recherche aussi
finement. On garde donc deux recherches simples, plus larges, et le tri fait le reste.

**Pas de limite de date dans la recherche** (Q6 couvre toutes les époques). La règle de période de la
partie 2 est appliquée au tri. Pas de limite de langue non plus.

### Le test de réglage (fait le 10/12/2026, sans lire aucune étude)

Pour vérifier que les mots-clés ne ratent pas des études évidentes, on a regardé si la recherche
principale OpenAlex retrouvait les 15 études déjà connues (liste en annexe).
- Elle retrouve **les 14 qui ont un DOI** (un identifiant unique d'article). La 15e (Wolaver et Magee
  2022) n'a pas de DOI et doit être cherchée par son titre.
- Elle donne **942 résultats** au total, toutes années confondues (Europe PMC : 122 ; recherche dans
  d'autres langues : 53).
- Elle **rate** une étude connue sur les huis clos italiens de 2007 (Pettersson-Lidbom et Priks,
  *Economics Letters* 2010, doi 10.1016/j.econlet.2010.04.023). OpenAlex n'a pas son résumé, et son
  titre ne contient pas le mot « football ». C'est pour rattraper ce genre de cas qu'on suit les
  références (ci-dessous).

### Suivre les références

1. On prend **toutes les références** des deux revues de synthèse, et **tous les articles qui les
   citent**.
2. Une fois le tri terminé, on fait de même, **en un seul tour**, pour chaque étude gardée : ses
   références et les articles qui la citent.
3. Ces listes sont obtenues automatiquement par OpenAlex. Elles passent par le même tri que le reste.

### Refaire la recherche

Les mêmes recherches sont relancées **12 mois après la première, puis chaque année**, tant que le thème
est en ligne. Le site affiche la date de la dernière recherche. Les nouvelles études passent par le même
tri et les mêmes règles.

### Le tri

1. **Regroupement et doublons** : tous les résultats sont rassemblés dans une seule liste. Les doublons
   sont retirés automatiquement (même DOI, puis même titre une fois simplifié). Une étude présente en
   plusieurs versions (document de travail puis article) est regroupée en une seule entrée.
2. **Tri sur titre et résumé** : **deux agents indépendants**, qui ne voient pas le travail l'un de
   l'autre, avec si possible deux modèles d'IA différents. Chacun répond « garder », « écarter »
   (avec le code E1 à E10 de la partie 2) ou « doute ». Le doute vaut « garder » pour cette étape.
3. **Tri sur texte complet** : même principe, sur l'article entier.
4. **Désaccords** : une troisième lecture, ciblée sur le seul point de désaccord. Si le désaccord
   persiste, Guillaume tranche, et sa décision est notée.
5. **Petit essai d'abord** : les deux agents trient d'abord **50 résultats** tirés au hasard. Ils
   doivent être d'accord sur **au moins 45 sur 50** (90 %). Sinon, on précise les consignes et on refait
   un essai sur 50 autres résultats, avant de trier le reste.
6. **Ce qui est publié** :
   - les recherches exactes, avec leur date et le nombre de résultats ;
   - la liste complète des études gardées et écartées, avec le code de raison ;
   - le taux d'accord entre les deux agents ;
   - un schéma simple du tri, à la manière de PRISMA (combien trouvées, combien de doublons, combien
     écartées et pourquoi, combien gardées).
   Les résultats bruts des recherches sont conservés dans le dépôt.

---

## 4. La grille de qualité

### Le principe

Comme le prévoit le cadrage, chaque étude reçoit **le socle commun** (identique pour tous les thèmes :
taille, transparence, cohérence) **plus un module** propre à son type d'étude. Chaque critère est noté
**bon / moyen / faible**, avec une phrase de justification et une citation de l'article.

Les études du huis clos sont toutes du même type : elles **observent** des matchs, sans tirage au sort.
L'outil officiel pour ce genre d'études est **ROBINS-I** (Sterne et coll., *BMJ* 2016, 355:i4919). Une
version 2 a été lancée fin 2024 ; son nombre exact de domaines n'a pas été vérifié ici. ROBINS-I a été
conçu pour des traitements donnés à des personnes, et beaucoup de ses questions ne s'appliquent pas à
des matchs. On utilise donc **une grille adaptée** (module « huis clos »), dont chaque critère reprend
un domaine de ROBINS-I. Comme les expériences en laboratoire sont écartées (partie 2), il n'y a **qu'un
seul module** pour ce thème. Cette grille devra être relue par un chercheur.

### Le module « huis clos » : 6 critères

**H1. La comparaison.** Avec quoi les matchs sans public sont-ils comparés ? *(ROBINS-I : confusion
et sélection)*
- **Bon** : les mêmes compétitions, avec au moins deux saisons de référence, ou un groupe de
  comparaison au même moment (par exemple des matchs restés avec public), ou un modèle qui suit chaque
  équipe d'une période à l'autre.
- **Moyen** : les mêmes compétitions, avec une seule période de référence (par exemple la première
  partie de la même saison).
- **Faible** : des compétitions différentes dans les deux groupes, ou une période de référence non
  précisée.

**H2. Les autres explications.** L'étude tient-elle compte de ce qui a changé en même temps que
l'absence de public ? *(ROBINS-I : confusion)* Liste fixée à l'avance pour ce thème :
1. la **force des équipes** (classement, cotes des paris, classement « Elo ») ;
2. le **calendrier resserré** et la fatigue (matchs plus rapprochés) ;
3. les **changements de règles** à la même période (cinq remplacements, arrivée de l'arbitrage vidéo) ;
4. l'**enjeu** des matchs (fin de saison, matchs sans enjeu) ;
5. la **période de l'année** (matchs joués l'été 2020).
- **Bon** : la force des équipes **et** au moins deux autres explications de la liste, par le calcul ou
  par le choix des matchs comparés.
- **Moyen** : la force des équipes seulement, ou deux autres explications sans la force des équipes.
- **Faible** : aucune.
- *Pour Q6 (huis clos hors Covid)* : s'y ajoute la **raison du huis clos**. Un club sanctionné n'est
  pas un club comme les autres (supporters violents, mauvaise passe…). Pour être « bon », l'étude doit
  en tenir compte.
- *Pour Q7 (retour du public)* : les changements de règles (point 3) comptent double, car les saisons
  comparées sont éloignées de plusieurs années. Pour être « bon », l'étude doit en tenir compte.

**H3. Le classement des matchs.** Sait-on bien quels matchs avaient du public ? *(ROBINS-I :
classement des interventions)*
- **Bon** : le public (absent, réduit, plein) est connu match par match, ou par compétition et par
  date avec les exceptions vérifiées ; les matchs à public réduit sont traités à part.
- **Moyen** : le classement suit une date de décision (« tous les matchs après le 13 mars ») sans
  vérifier les exceptions, ou des matchs à public réduit sont mêlés aux autres, mais l'étude le dit.
- **Faible** : le classement n'est pas expliqué, ou des matchs à public réduit sont mêlés aux matchs
  sans public sans que l'étude le dise.

**H4. Les matchs analysés.** Des matchs ont-ils été retirés ou perdus ? *(ROBINS-I : sélection et
données manquantes)*
- **Bon** : tous les matchs des compétitions et saisons choisies sont analysés, ou les matchs retirés
  sont expliqués et font moins de 5 % du total.
- **Moyen** : les matchs retirés sont expliqués, mais font 5 % ou plus, ou le nombre total est donné
  sans détail.
- **Faible** : des matchs manquent sans explication, ou le choix des compétitions n'est pas justifié.

**H5. La source et la mesure.** D'où viennent les chiffres, et sont-ils mesurés de la même façon dans
les deux périodes ? *(ROBINS-I : mesure du résultat)*
- **Bon** : une source nommée et reconnue (ligue, fédération ou fournisseur de données nommé) ; une
  mesure identique dans les deux périodes.
- **Moyen** : une source nommée mais non officielle et non décrite.
- **Faible** : la source n'est pas dite, ou la façon de mesurer change entre les deux périodes sans que
  l'étude en tienne compte (par exemple les penalties avant et après l'arrivée de l'arbitrage vidéo).

**H6. La solidité du résultat.** Le résultat tient-il si l'on calcule autrement ? *(ROBINS-I :
sélection du résultat publié ; c'est aussi le critère « solidité avec d'autres méthodes » du cadrage)*
- **Bon** : le résultat principal est vérifié d'au moins deux autres façons (un autre modèle, une
  autre période, le retrait de certains matchs…), et tous les résultats annoncés dans la méthode sont
  donnés.
- **Moyen** : une seule autre façon de calculer.
- **Faible** : une seule analyse, ou des résultats annoncés dans la méthode qui ne sont pas donnés.

Le domaine de ROBINS-I sur les « écarts au traitement prévu » ne s'applique pas : les équipes ne
choisissent pas de jouer à huis clos, et ne peuvent pas s'y soustraire.

### Ce que le thème précise dans le socle commun

- **Taille** : elle se compte en **matchs**, dans le plus petit des deux groupes comparés (en général,
  les matchs sans public).
  - **Bon** : 1 000 matchs ou plus.
  - **Moyen** : de 300 à 999 matchs.
  - **Faible** : moins de 300 matchs.
  
  Raison (calcul approximatif, à faire relire par un chercheur) : l'avantage du terrain vaut environ un
  demi-point par match, et l'écart de points d'un match à l'autre est très grand. Avec moins de 300
  matchs, seule une disparition presque complète de l'avantage se distingue du hasard. Il faut
  environ 1 000 matchs pour voir une baisse de l'ordre de 40 %. C'est l'ordre de grandeur publié par
  Bilalić et coll. (2021), que le projet a retrouvé en refaisant les calculs de cette étude à partir
  de ses données publiques.
- **Transparence** (validé le 18/12/2026) :
  - **Bon** : données et code partagés, avec un lien qui s'ouvre et montre les fichiers, ou analyse
    annoncée à l'avance avec données partagées.
  - **Moyen** : données ou code partagés avec un lien qui s'ouvre, ou analyse annoncée à l'avance sans
    données partagées.
  - **Faible** : rien de partagé (« sur demande », ou annoncé « en annexe » sans lien qui fonctionne).
- **Cohérence** (validé le 18/12/2026) :
  - **Bon** : aucune anomalie relevée.
  - **Moyen** : des anomalies mineures qui ne touchent pas les chiffres du résultat principal (renvoi
    erroné, erreur dans la liste des références, arrondi, figure mal légendée).
  - **Faible** : une anomalie qui touche un chiffre du résultat principal, ou une conclusion qui
    contredit les résultats de l'étude elle-même.

### La note globale : le maillon le plus faible

Décision du 11/12/2026, sur le modèle de ROBINS-I : **la note globale d'une étude est la plus basse de
ses notes**.
- un seul critère « faible » → l'étude est « faible » ;
- sinon, au moins un critère « moyen » → l'étude est « moyenne » ;
- tous les critères « bons » → l'étude est « bonne ».

Les critères pris en compte sont les six critères du module (H1 à H6), plus la **taille** et la
**cohérence** du socle commun.

La **transparence** (données, code, analyse annoncée à l'avance) est notée et affichée, mais **ne fait
pas baisser** la note globale. Moins de 5 % des études de sciences du sport partagent leurs données.
Avec cette règle-là, presque toutes les études seraient « faibles », et la note ne distinguerait plus
rien. Le partage des données reste visible sur chaque fiche.

La note globale est **calculée par une règle**, pas donnée par l'agent : l'agent note chaque critère,
la plateforme en déduit la note globale.

### Lien avec GRADE

La grille juge **chaque étude**. GRADE, lui, juge **l'ensemble des études** d'une question : leur
qualité (cette grille), leur accord, leur nombre, le fait qu'elles répondent bien à la question posée.
GRADE permet aussi de renforcer la confiance dans deux cas qui concernent ce thème :
- un **effet qui grandit avec la dose** : plus il y a de public, plus l'avantage du terrain est grand
  (Q4) ;
- une **contre-épreuve** : l'effet revient quand le public revient (Q7).

Ces points sont traités dans la règle des verdicts (partie 6).

---

## 5. Les points propres au thème pour la fiche

La fiche suit la structure commune de la plateforme (`docs/plateforme/conception.md` : 10 parties, et un format de résultat qui recopie sans juger). Cette partie dit
comment la remplir pour le huis clos, et quels champs propres au thème vont dans la partie
`specifique` prévue par la plateforme.

### 5.1 Quels résultats recopier

Pour chaque sous-question que l'étude aborde :
1. **La mesure principale** (partie 1), ou à défaut la **première mesure de repli** disponible. La
   fiche indique laquelle a servi. Si cette mesure n'a ni test ni marge, l'agent recopie aussi la
   première mesure de repli qui en a une. À défaut, il recopie **le test des auteurs** sur la même
   sous-question (partie 1).
2. **Le résultat global** (toutes compétitions ensemble) **et le résultat de chaque compétition**, si
   l'étude le donne. Le détail par compétition n'est recopié que **pour la mesure principale**
   (décision du 11/12/2026).
3. **Les mesures secondaires**, résultat global seulement, si l'étude les donne.

Si l'étude ne donne pas de résultat global, chaque compétition est recopiée séparément, et la fiche le
dit.

**Plusieurs groupes de comparaison** (version 1.2, décision du 18/12/2026). Si l'étude compare les
matchs sans public à plusieurs groupes avec public (par exemple le début de la même saison, et la
saison précédente), l'agent recopie **une ligne par groupe de comparaison**. Pour le verdict, une seule
compte : celle que les auteurs présentent comme leur comparaison principale. S'ils ne le disent pas,
c'est celle qui couvre le plus de matchs avec public. L'étude ne compte donc jamais double.

**Pas de groupe B, pas de résultat.** Une étude qui compare l'équipe qui reçoit et celle qui se
déplace **seulement entre matchs sans public** ne répond pas à la sous-question (il n'y a pas de
matchs avec public à comparer). Ce résultat n'est pas recopié.

**Ce qui n'est pas recopié** : les chiffres qui ne figurent que dans un graphique, ou que dans les
annexes en ligne non lues.

### 5.2 Le sens des groupes A et B : toujours le même

Pour que la règle du sens fonctionne de la même façon pour toutes les études :

| Sous-question | Groupe A | Groupe B |
|---|---|---|
| Q1, Q2, Q3, Q5, Q6 | matchs **sans public** | matchs **avec public** |
| Q4 | matchs **à public réduit** (la jauge est notée) | matchs **avec public plein**, ou **sans public**, selon ce que l'étude compare (une ligne par comparaison) |
| Q7 | saisons **après le retour du public** | saisons **d'avant le Covid** |

### 5.3 Dans quel sens va une mesure

Une même mesure peut être publiée « dans un sens ou dans l'autre ». Par exemple, l'écart de cartons
« équipe qui reçoit moins équipe qui se déplace » est négatif quand l'arbitre favorise l'équipe qui
reçoit. L'agent **recopie le chiffre tel quel**, sans le retourner, et note en plus dans quel sens il
se lit : « une valeur plus grande favorise l'équipe qui reçoit : oui / non ». La plateforme en
déduit, par une règle, si l'avantage du terrain a baissé ou augmenté. Le site dit le sens avec les mots
de la question : « l'équipe qui reçoit gagne moins », « l'arbitre favorise moins l'équipe qui
reçoit »…

Une **part** (par exemple la part des points pris par l'équipe qui reçoit, ou la part des cartons
qu'elle reçoit) compte comme la mesure d'écart correspondante. Pour une part de cartons ou de fautes,
une valeur plus grande ne favorise **pas** l'équipe qui reçoit.

**Le sens de l'effet** (version 1.2, décision du 18/12/2026). L'effet publié peut se lire « A moins
B », « B moins A » (avant moins après) ou être une baisse donnée sans signe (« une baisse de 1,47
tir »). L'agent **recopie le chiffre tel quel** et indique comment il se lit. La plateforme en déduit
le sens. Si l'article ne donne que les valeurs des deux groupes, l'effet est « non rapporté » :
l'agent ne fait jamais la soustraction.

### 5.4 Les résultats tirés d'un modèle statistique

Beaucoup d'études ne donnent pas deux moyennes, mais un **coefficient de modèle**. C'est un chiffre
qui résume l'effet du huis clos une fois tenu compte d'autres éléments, comme la force des équipes.
L'agent recopie :
- le coefficient et sa marge (ou son erreur type, telle que publiée) ;
- le type de modèle tel que nommé par les auteurs ;
- la phrase de l'article qui dit ce que représente le coefficient.

Il ne transforme rien : par exemple, il ne convertit pas un coefficient en points par match.

### 5.5 Le public partiel

- **Une étude qui compare explicitement des jauges** (vide, réduite, pleine) → ses résultats vont
  dans **Q4**, une ligne par comparaison. La fiche note la jauge telle que publiée : un pourcentage de
  la capacité, un nombre de spectateurs, une limite fixée par les autorités ou une affluence
  réellement mesurée. L'étude doit dire lequel des deux : une limite ou une affluence réelle.
- **Une étude dont le groupe « sans public » contient en fait des matchs à public réduit** → ses
  résultats restent dans Q1 à Q3, mais la fiche coche « groupe mêlé », avec la part de matchs à public
  réduit si elle est connue. Cela pèse aussi sur le critère de qualité H3.
- **Une saison coupée en deux** (par exemple 2019-20 : avec public jusqu'en mars 2020, sans public
  ensuite) → la fiche recopie les dates de coupure exactes données par l'étude.

### 5.6 Les champs propres au thème (partie `specifique`)

| Champ | Contenu |
|---|---|
| `competitions` | pour chaque compétition : nom, pays, division (1re, 2e…), hommes ou femmes, niveau (professionnel, amateur, jeunes) |
| `saisons` | les saisons ou périodes étudiées, avec les dates de coupure |
| `matchs` | nombre de matchs sans public, à public réduit, avec public plein (`non-rapporte` si inconnu) |
| `raison_huis_clos` | Covid, sanction disciplinaire, sécurité, autre (utile pour Q6) |
| `groupe_mele` | oui / non : le groupe « sans public » contient-il des matchs à public réduit ? |
| `terrain_neutre` | des matchs sur terrain neutre (sans équipe qui reçoit vraiment) sont-ils inclus ? oui / non / non rapporté |
| `arbitrage_video` | l'arbitrage vidéo était-il en place pendant les périodes comparées ? (tel que dit par l'étude) |
| `source_donnees` | la source des chiffres de matchs, telle que nommée |
| `relue_par_pairs` | oui (revue) / non (prépublication, document de travail) |
| `mesure_utilisee` | pour chaque sous-question : la mesure principale, ou quel repli a servi |

Le couple « compétition + saison » sert aussi à repérer **les études qui utilisent les mêmes matchs**
(partie 6).

### 5.7 Les citations dans une autre langue

La citation est recopiée **dans la langue de l'article**, pour que le contrôle automatique la retrouve
mot pour mot. La fiche y ajoute une **traduction en anglais ou en français**, marquée comme traduction
de l'agent.

### 5.8 Les études lues sur leur résumé

Version 1.5. Seulement quand aucun texte complet libre n'est trouvé et que le résumé suffit pour garder
l'étude (partie 2).
- **Un seul résultat par sous-question** : la conclusion d'ensemble des auteurs.
- **Si le résumé donne des chiffres**, ils sont recopiés comme d'habitude.
- **S'il ne donne que des mots**, l'agent note le sens que disent les auteurs (baisse, hausse, pas
  d'effet net, ou cela dépend), avec la phrase exacte du résumé.
- Si le résumé ne nomme pas la mesure, le résultat est noté comme « test des auteurs ».
- **La qualité n'est pas évaluée** : un résumé ne suffit pas pour la juger.
- Ces études sont lues **après toutes les autres**. Elles sont affichées, avec leur étiquette, mais
  **ne changent jamais un verdict**. Si un texte complet devient accessible avant la lecture, c'est lui
  qui est lu.

---

## 6. Les points du thème pour la règle des verdicts

La règle des verdicts est **commune à tous les thèmes**. Elle est écrite et programmée par la
plateforme (`docs/plateforme/conception.md`, point 3, validé le 08/12/2026) :
- **pas étudié** : aucune étude ne compte pleinement ;
- **contradictoire** : les études qui comptent pleinement vont dans des sens différents ;
- **solide** : au moins 3 études qui comptent pleinement vont dans le même sens, dans au moins 2
  contextes différents ;
- **fragile** : tous les autres cas où les études vont dans le même sens.

Cette partie dit seulement comment cette règle s'applique au huis clos.

### 6.1 Seule la mesure principale fait le verdict

Pour chaque sous-question, le verdict se calcule sur la **mesure principale**, ou sur la mesure qui la
remplace selon l'ordre de la partie 1 : mesure de repli testée, puis test des auteurs. Les mesures
secondaires sont affichées à côté, sans changer le verdict. Quand une étude a plusieurs groupes de
comparaison, une seule ligne compte (partie 5.1).

### 6.2 Un « contexte différent » = un pays différent

Décision du 11/12/2026. Deux compétitions du même pays (par exemple la 1re et la 2e division
allemandes) forment **un seul contexte**. Un pays a sa propre culture d'arbitrage, ses supporters et ses
règles sanitaires. Trouver l'effet dans au moins deux pays montre qu'il ne tient pas à un seul cas.

Une étude qui couvre plusieurs pays apporte tous les pays dont les matchs entrent dans son résultat
global.

### 6.3 Les études sur les mêmes matchs comptent pour une

Décision du 11/12/2026. Deux études **partagent leurs données** si plus de la moitié des couples
« compétition + saison » de la plus petite des deux se retrouvent dans l'autre (champ `competitions`
et `saisons` de la fiche, partie 5).
- Les études qui partagent leurs données forment un **groupe**. Si A partage avec B, et B avec C, alors
  A, B et C sont dans le même groupe.
- Dans le calcul du verdict, un groupe compte pour **une seule étude**. Elle est représentée par sa
  meilleure étude : la meilleure note globale, puis le plus grand nombre de matchs.
- Toutes les études restent **affichées**, avec la mention « utilise en grande partie les mêmes matchs
  que… ».
- Si des études d'un même groupe trouvent **des sens différents** sur les mêmes matchs, c'est affiché
  (« mêmes matchs, résultats différents ») et signalé à un humain. C'est une information sur la
  fragilité des calculs, pas sur le football.

### 6.4 Le résultat global fait le sens d'une étude

Le sens d'une étude pour le verdict est celui de son **résultat global** (toutes compétitions
ensemble). Les résultats par compétition sont affichés, mais **ne rendent pas l'étude « mitigée »**.
Pris un par un, les championnats ont peu de matchs : un « pas d'effet net » dans un seul championnat
vient souvent d'un manque de matchs, pas d'une vraie absence d'effet. Si l'étude ne donne **pas** de
résultat global, la règle commune s'applique à ses résultats par compétition : des sens différents
donnent « mitigé ».

### 6.5 Les études qui comptent moins

En plus des règles communes (qualité « faible », fiche « résumé seulement », voir 5.8), **les prépublications
et documents de travail** (`relue_par_pairs: non`) sont affichés mais **ne peuvent pas faire monter un
verdict**. Décision du 10/12/2026 : ils « comptent moins ». Si une version publiée dans une revue
paraît ensuite, l'étude est relue dans cette version.

### 6.6 Ce que GRADE ajoute, affiché sans changer le verdict

Deux éléments renforcent la confiance selon GRADE. Ils sont **affichés** sur la page de Q1, mais
**ne changent pas le verdict calculé** en V1, pour garder une règle simple et identique pour tous les
thèmes :
- **l'effet grandit avec la dose** : le verdict de Q4 montre que plus il y a de public, plus l'avantage
  du terrain est grand ;
- **la contre-épreuve** : le verdict de Q7 montre que l'avantage revient avec le public.

Un humain peut corriger un verdict en s'appuyant sur ces éléments, selon la règle commune : correction
affichée et justifiée.

### 6.7 Q6 n'est pas mélangée au reste

Les huis clos hors Covid (Q6) ont leur propre verdict, et ne comptent pas pour Q1 à Q3. Un huis clos de
pandémie et un huis clos par sanction ne sont pas la même situation : les mélanger rendrait le verdict
moins juste.

---

## 7. Les limites connues et la déclaration d'intérêts

### 7.1 Les limites connues, avant de commencer

1. **Protocole pas encore relu par un chercheur.** Il a été écrit par le porteur du projet, qui n'est
   pas chercheur, avec l'aide d'une IA (Claude, d'Anthropic). Le site l'affichera tant qu'un chercheur
   ne l'aura pas relu. Son nom et son avis seront alors publiés, même critiques.
2. **Le protocole n'a pas été écrit « à l'aveugle ».** Avant de l'écrire, le projet avait déjà choisi
   15 études à la main, refait les calculs de deux d'entre elles, et fait lire 12 études lors d'un
   essai (non publié ; voir l'annexe pour la liste des 15 études). Les rédacteurs connaissaient donc déjà certains résultats, par
   exemple la baisse de l'avantage du terrain chez Bilalić et coll. (2021). Ces connaissances ont pu
   influencer certains choix. Pour limiter ce risque, toutes les règles sont fixées ici avant la
   recherche systématique, et toute modification ultérieure sera datée et expliquée.
3. **Des lectures faites par des agents d'IA.** Les fiches sont remplies par des agents, vérifiées par
   une deuxième lecture indépendante, et un humain n'intervient que sur les désaccords. Le taux
   d'erreur réel sera mesuré par des relectures au hasard, et publié.
4. **Des sources incomplètes.** Les bases payantes (SPORTDiscus, Scopus, Web of Science) et Google
   Scholar ne sont pas interrogées. Sur RePEc, la recherche est simplifiée. Le suivi des références
   compense en partie.
5. **Des articles payants.** Certaines études ne pourront être lues qu'à partir de leur résumé. Ces
   fiches sont bien signalées et comptent moins. Au tri de décembre 2026, 107 études étaient sans texte
   complet, dont 45 au résumé clairement dans le sujet. Les études en accès libre ne donnent peut-être
   pas les mêmes résultats que les autres.
6. **Pas de calcul d'un effet moyen.** Les verdicts comptent des études qui vont dans le même sens.
   Cette méthode est simple, mais connue pour ses limites : elle ne dit pas **de combien**
   l'avantage du terrain baisse, et une étude sur 300 matchs pèse autant qu'une étude sur 5 000 dès
   qu'elles comptent pleinement toutes les deux. Les chiffres de chaque étude restent affichés.
7. **Des seuils fixés sans données.** La taille (300 et 1 000 matchs), la part de matchs retirés (5 %)
   et le partage des matchs (plus de la moitié) sont des choix raisonnés, mais pas testés. Ils sont
   à faire relire par un chercheur.
8. **Le Covid est une situation à part.** Des stades vides partout en même temps, la peur du virus, un
   calendrier serré. Ce qu'on en apprend ne s'applique pas forcément aux huis clos d'aujourd'hui. Q6
   (huis clos hors Covid) aura sans doute peu d'études.
9. **Le biais de publication.** Les études qui ne trouvent « rien » sont moins souvent publiées. Garder
   les prépublications et documents de travail réduit ce risque, sans le supprimer.
10. **Des langues mal relues.** Les études en langues étrangères sont lues par des agents. En cas de
    désaccord, l'humain qui tranche ne lit pas forcément la langue de l'article.
11. **Une grille adaptée.** La grille de qualité du thème s'inspire de ROBINS-I, mais n'est pas un outil
    validé. Elle est à faire relire par un chercheur.

### 7.2 Déclaration d'intérêts

- **Porteur du projet** : Guillaume, fondateur de **VoxBall**, un site où les supporters votent
  pour le meilleur joueur des matchs. Le sujet du huis clos touche au monde des supporters, donc au
  domaine de VoxBall. Le projet est porté sous une marque séparée.
- **VoxBall n'intervient pas** dans le choix des études, les fiches, ni les verdicts.
- **Financement** : aucun. Le travail est fait avec les forfaits d'IA personnels du porteur et des
  contributeurs.
- **Autres liens** : aucun lien avec un club, une association de supporters, une instance du football
  (fédération, ligue), un opérateur de paris, un média ou un auteur des études (déclaration de
  Guillaume, 11/12/2026).
- **Outils** : le protocole et les lectures utilisent des agents d'IA, notamment Claude (Anthropic).
  Chaque fiche indique l'agent et le modèle utilisés.

---

## Besoins pour la plateforme

Ce que ce protocole demande et que la conception actuelle de la plateforme (`docs/plateforme/conception.md`,
lue le 11/12/2026) ne prévoyait pas encore. **Tous ces besoins ont été construits le 18/12/2026**
(étapes C8 et C9, `docs/plateforme/conception.md`, partie 8) :

1. **Note globale calculée, pas donnée par l'agent** (partie 4). La note globale = la plus basse des
   notes de H1 à H6, de la taille et de la cohérence. La transparence est exclue. Le 11/12/2026, la fiche
   avait un champ `globale` rempli par la lecture. Il fallait que `qualite.yaml` puisse dire quels
   critères entrent dans la note globale.
2. **Sens d'une mesure** (partie 5.3) : un champ par résultat, « une valeur plus grande favorise
   l'équipe qui reçoit : oui / non ». La règle du sens doit en tenir compte. Plus généralement : « une
   valeur plus grande est-elle favorable ? », utile à tous les thèmes.
3. **Ordre des groupes A et B fixé par question** (partie 5.2) : pouvoir le déclarer dans
   `questions.yaml`.
4. **Mesure principale et mesures de repli par question** (parties 1 et 6.1) : les déclarer dans
   `questions.yaml`. Seule la mesure utilisée compte pour le verdict.
5. **Résultat global et résultats par sous-groupe** (parties 5.1 et 6.4) : pouvoir marquer un résultat
   comme « global » ou « par compétition ». Quand un résultat global existe, la règle « mitigé » ne
   s'applique pas aux résultats par sous-groupe.
6. **Contexte = pays** (partie 6.2) : `contextes: pays` dans `questions.yaml`, lu dans le champ
   `specifique.competitions`.
7. **Regroupement des études qui partagent leurs matchs** (partie 6.3) : à programmer dans la règle des
   verdicts (plus de la moitié des couples « compétition + saison » en commun → un seul groupe).
8. **Étiquette « relue par des pairs »** (partie 6.5) : un champ commun utile à tous les thèmes. Une
   étude non relue par des pairs ne compte pas pleinement.
9. **Traduction des citations** (partie 5.7) : un champ « traduction » à côté de la citation en langue
   originale.
10. **Affichage des éléments GRADE** (partie 6.6) : une phrase sur la page d'une question qui renvoie
    aux verdicts d'autres questions (Q4 et Q7 pour Q1).
11. **Codes de raison d'exclusion** (partie 2, E1 à E10) : `etudes.yaml` a un champ
    `raison_exclusion` libre. Il faudrait y accepter ces codes.

### Besoins ajoutés par la version 1.2

Tous construits ou réglés le 18/12/2026 (étape C9 de la plateforme ; point 15 réglé dans ce protocole, partie 4).

12. **Le test des auteurs** : une valeur de plus pour `role_mesure` (par exemple `test-auteurs`), et la
    règle d'ordre de la partie 1 : mesure principale si elle est testée, sinon premier repli testé,
    sinon test des auteurs.
13. **Le sens de l'effet** : un champ par résultat qui dit comment se lit l'effet publié (« A moins B »,
    « B moins A », « A divisé par B », « B divisé par A », « baisse sans signe »), utilisé par la règle
    du sens.
14. **Plusieurs groupes de comparaison** : un champ par résultat qui dit si c'est la comparaison
    principale des auteurs (oui / non / non précisé), et le nombre de matchs du groupe B ; une seule
    ligne compte pour le verdict.
15. **Définitions bon / moyen / faible** pour la transparence et la cohérence (socle commun).
16. **Données et code** : la règle générale 13 (« un lien suffit ») contredit le schéma (« le lien doit
    s'ouvrir »).
17. **Contrôle de `specifique`** : vérifier les noms de champs et que chaque saison renvoie à une
    compétition déclarée.

## Modifications du protocole

### Version 1.1 (18/12/2026) : changements de forme, aucune règle modifiée

Ces changements viennent de la construction, par la plateforme, des 11 besoins listés plus haut
(étape C8, `docs/plateforme/conception.md`, partie 8). Le dossier du thème est `themes/huis-clos/`.
1. **« Relue par des pairs »** devient un champ commun à toutes les fiches (`identite.relue_par_pairs`),
   au lieu d'un champ propre au thème (partie 5.6).
2. **Les saisons** sont notées sous la forme d'une liste de couples « compétition + saison »
   (`specifique.saisons`), avec les dates de coupure à côté (parties 5.5 et 5.6). C'est sur ces couples
   que se fait le regroupement des études qui utilisent les mêmes matchs (partie 6.3).
3. **Le nombre de matchs** est noté en trois nombres : sans public, public réduit, public plein
   (`specifique.matchs`).
4. **Les consignes propres au thème**, destinées aux agents, sont écrites en anglais dans
   `themes/huis-clos/consignes.md`. Elles reprennent les parties 4 et 5, sans rien y ajouter, sauf une
   précision : l'effet doit toujours comparer A à B. Si l'article ne le donne que dans l'autre sens,
   l'agent ne le retourne pas, et note l'effet comme « non rapporté ». *(Remplacé par la version 1.2,
   point 2 : l'effet est recopié tel quel, et l'agent dit comment il se lit.)*
5. **Les textes affichés sur le site** (questions, groupes, raisons d'exclusion) sont en anglais, comme
   le reste du site.

### Version 1.2 (18/12/2026) : trois règles précisées après un test

Un test a été fait sur 3 études déjà lues lors de l'essai du 07/12 (Tilp et Thaller 2020, Sors et
coll. 2021, Bilalić et coll. 2021). Chacune a été lue par deux agents indépendants, avec ce protocole
et les consignes du thème. Ces lectures de test ne sont pas publiées : elles ont servi à régler les
consignes, et ces études seront relues normalement après la recherche systématique. Il a montré trois trous dans les règles.
Guillaume a décidé de les combler ainsi :
1. **Le test des auteurs en dernier recours** (parties 1, 5.1 et 6.1). Quand la mesure principale et
   les mesures de repli n'ont pas de test statistique, le verdict utilise le test que les auteurs
   font sur la même sous-question. Sans cela, des études sérieuses restaient « indéterminées ».
2. **Le sens de l'effet** (partie 5.3). L'agent recopie l'effet tel que publié, même « à l'envers »
   ou sans signe, et indique comment il se lit. La plateforme en déduit le sens.
3. **Plusieurs groupes de comparaison** (partie 5.1). Une ligne par groupe ; une seule compte pour le
   verdict.

Guillaume a aussi validé les définitions bon / moyen / faible de la transparence et de la cohérence
(partie 4), que la plateforme laisse à chaque thème.

S'y ajoutent des précisions qui ne changent aucune règle (partie 5.1 et consignes du thème) : une étude
sans matchs avec public ne répond pas à la sous-question ; une part compte comme un écart ; les
chiffres lus seulement sur un graphique ou dans des annexes non lues ne sont pas recopiés.

### Version 1.3 (22/12/2026) : trois points fixés avant l'enregistrement sur OSF

Le formulaire d'enregistrement d'OSF a montré que le protocole laissait des points ouverts. Aucune
recherche ni aucun tri n'avait commencé.
1. **Seuil d'accord du tri** (partie 3) : au moins 45 résultats sur 50 lors de l'essai. C'est un choix
   raisonné, pas une norme.
2. **Mise à jour annuelle de la recherche** (partie 3).
3. **Les thèses de doctorat sont gardées** (partie 2), traitées comme des études non relues par une
   revue. C'était l'intention depuis la version 1.0, mais ce n'était pas écrit.

Cette version a été enregistrée sur OSF le 22/12/2026 (doi 10.17605/OSF.IO/FRXDB). L'enregistrement
prend deux engagements de plus : un contributeur ne lit pas une étude dont il est l'auteur, et toute
modification ultérieure du protocole est aussi signalée sur OSF.

### Version 1.4 (23/12/2026) : quatre points précisés après le tri

Ces changements viennent **après** la recherche et le tri. Aucune fiche n'existait. Une seule lecture
avait été reçue (Colella et coll. 2023, lecture A) ; elle est chiffrée et n'a pas été consultée pour
écrire cette version. Les points 1 à 3 écrivent des décisions prises pendant le tri : aucune étude n'est
ajoutée ni retirée.
1. **Articles de presse, livres grand public et recueils d'actes** (partie 2). Le protocole ne les
   acceptait pas, mais aucun code ne le disait. Ils sont en E5. Trois résultats sont concernés.
2. **Notes globales** (partie 2, condition 4). Une note qui mélange nos mesures et d'autres actions ne
   suffit pas. Décision prise par Guillaume pour Wendt et coll. 2026 ; Caselli et coll. 2022 avait été
   écartée pour la même raison.
3. **Interdiction d'une partie du public** (partie 2, condition 3) : c'est un public réduit, pas un huis
   clos. Une telle étude répond donc à Q4, pas à Q6. Cas rencontré en Argentine (Colella et coll. 2023),
   que le tri avait aussi notée en Q6.
4. **Études sans texte complet** (partie 2). Le protocole suivait les quatre tentatives du cadrage, dont
   deux demandent une action humaine. Pour ce thème, elles deviennent facultatives et réservées au
   responsable : un contributeur connecte son agent, et c'est tout. La lecture sur résumé, prévue depuis
   le début, est réservée aux études dont le résumé suffit pour décider.
   Elle concerne 45 études ; les 62 autres sont listées. Décision de Guillaume du 23/12/2026.

### Version 1.5 (23/12/2026) : comment lire une étude sur son résumé

La version 1.4 gardait la lecture sur résumé pour 45 études, sans dire comment la faire. La partie 5.8
le précise. Aucune de ces 45 études n'avait encore été lue par la plateforme, mais leurs résumés avaient
été lus pendant le tri. Aucune autre règle ne change, et aucun verdict n'est touché, puisque ces études
n'y comptent pas.

---

## Annexe : les 15 études connues avant d'écrire ce protocole

Choisies à la main le 06-07/12/2026, avant tout cadrage de la méthode. Elles ont servi au test de
réglage des mots-clés (partie 3) et à l'essai du 07/12. Elles n'ont aucun statut particulier : elles
n'entrent dans le thème que si la recherche systématique les trouve et que le tri les garde.

| Auteurs | Année | Titre | Revue | DOI |
|---|---|---|---|---|
| Merim Bilalić, Bartosz Gula, Nemanja Vaci | 2021 | Home advantage mediated (HAM) by referee bias and team performance during covid | Scientific Reports | 10.1038/s41598-021-00784-8 |
| Amy Wolaver, Christopher Magee | 2022 | Ghost Games: Crowds, Referee Bias, and Home Advantage in European Football Leagues | Journal of Sport Behavior 45(3):91-107 | — |
| Marek Endrich, Tobias Gesche | 2020 | Home-bias in referee decisions: Evidence from “Ghost Matches” during the Covid19-Pandemic | Economics Letters | 10.1016/j.econlet.2020.109621 |
| Alex Bryson, Peter Dolton, J. James Reade, Dominik Schreyer, Carl Singleton | 2020 | Causal effects of an absent crowd on performances and refereeing decisions during Covid-19 | Economics Letters | 10.1016/j.econlet.2020.109664 |
| J. James Reade, Dominik Schreyer, Carl Singleton | 2021 | Eliminating supportive crowds reduces referee bias | Economic Inquiry | 10.1111/ecin.13063 |
| Dane Jamie McCarrick, Merim Bilalić, Nick Neave, Sandy Wolfson | 2021 | Home advantage during the COVID-19 pandemic: Analyses of European football leagues | Psychology of sport and exercise | 10.1016/j.psychsport.2021.102013 |
| Fabrizio Sors, Michele Grassi, Tiziano A. Agostini, Mauro Murgia | 2020 | The sound of silence in association football: Home advantage and referee bias decrease in matches played without spectators | European Journal of Sport Science | 10.1080/17461391.2020.1845814 |
| Fabrizio Sors, Michele Grassi, Tiziano A. Agostini, Mauro Murgia | 2022 | A complete season with attendance restrictions confirms the relevant contribution of spectators to home advantage and referee bias in association football | PeerJ | 10.7717/peerj.13681 |
| Fabian Wunderlich, Matthias Weigelt, Robert Rein, Daniel Memmert | 2021 | How does spectator presence affect football? Home advantage remains in European top-class football matches played without spectators during the COVID-19 pandemic | PLoS ONE | 10.1371/journal.pone.0248590 |
| Markus Tilp, Sigrid Thaller | 2020 | Covid-19 Has Turned Home Advantage Into Home Disadvantage in the German Soccer Bundesliga | Frontiers in Sports and Active Living | 10.3389/fspor.2020.593499 |
| Kai Fischer, Justus Haucap | 2021 | Does Crowd Support Drive the Home Advantage in Professional Football? Evidence from German Ghost Games during the COVID-19 Pandemic | Journal of Sports Economics | 10.1177/15270025211026552 |
| Michael Leitner, Fabio Richlan | 2021 | No Fans–No Pressure: Referees in Professional Football During the COVID-19 Pandemic | Frontiers in Sports and Active Living | 10.3389/fspor.2021.720488 |
| Luke Benz, Michael J. Lopez | 2021 | Estimating the change in soccer’s home advantage during the Covid-19 pandemic using bivariate Poisson regression | AStA Advances in Statistical Analysis | 10.1007/s10182-021-00413-9 |
| Merim Bilalić, Mario Graf, Nemanja Vaci | 2023 | The effect of COVID-19 on home advantage in high- and low-stake situations: Evidence from the European national football competitions | Psychology of sport and exercise | 10.1016/j.psychsport.2023.102492 |
| Thorsten Schänk, Vivien Voigt, Christian Orthey | 2024 | During and after COVID-19: What happened to the home advantage in Germany's first football division? | RePEc: Research Papers in Economics | 10.48550/arXiv.2411.12509 |

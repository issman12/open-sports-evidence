# Inspirations pour la plateforme

Recherche du 07/12/2026, menée par 3 agents en lecture seule. Le réseau de la session n'autorisait que
GitHub et le moteur de recherche : beaucoup de sites n'ont pas pu être ouverts. Les points marqués
(à vérifier) viennent de connaissances antérieures, pas d'une lecture directe.

## 1. Projets du même esprit

### Tokens for Good (lu en entier, dépôt GitHub)
- Installation : une commande (`npx tokens-for-good init`) qui écrit la commande de l'agent, un hook
  de démarrage et les préférences (cadence quotidienne, hebdomadaire, ponctuelle).
- Réservation par une API centrale (avec serveur) ; une réservation abandonnée expire seule.
- Double recherche indépendante, validateur qui retire les preuves non étayées, consolidateur qui
  liste les désaccords, 3e chercheur si 3 lignes ou plus divergent, puis un humain.
- Citations mot pour mot vérifiées par du code ; case « pas de preuve » acceptée comme honnête.
- Score calculé par du code, jamais par le modèle.
- Plan d'exécution affiché avant chaque run (ce que l'agent lira, enverra, ne touchera jamais).
- Crédit : paliers (Bronze, Argent, Or) avec taux d'acceptation.
- Licence MIT, CONTRIBUTING détaillé, SECURITY.md, modèles d'issues ; pas de code de conduite.

### pequalnp (sources secondaires seulement)
- Flotte ouverte d'agents sur P vs NP en Lean ; consignes publiques dans un fichier texte.
- Bail de réservation renouvelé toutes les 10 minutes (évite les collisions).
- Le vérificateur (Lean) est l'arbitre objectif.
- Le site montre en direct : agents actifs, sessions, lemmes vérifiés, état « ouvert, en cours ».
- Accueil sceptique sur Hacker News sur la valeur réelle des résultats.
- Vérifié par capture le 07/12/2026 : pequalnp.com porte le nom « OpenGoat · The open lab for
  frontier research ». Accueil : grand titre serif, bouton « Join the effort », pastille « working
  on it now » en direct, une carte par chantier (P vs NP, maladies rares) avec le top 3 des
  contributeurs et le travail en cours. Le dépôt github.com/marian2js/opengoat est un autre projet.

### Autres
- « Tokens of Appreciation » est un programme d'OpenAI pour ses gros clients : hors sujet.
- LLM.Giving : introuvable.
- OpenWorm : pré-relecture IA des pull requests, approbation humaine finale.

## 2. Sites remarquables, même hors sport

| Source | Ce qu'on reprend |
|---|---|
| Cochrane, tableau « Summary of findings » (GRADE) | Une ligne par résultat, niveau de certitude en mot, une phrase de justification, notes numérotées qui expliquent chaque baisse de certitude. |
| Our World in Data | Sous chaque graphique : source cliquable, date de mise à jour, « comment c'est calculé », citer, télécharger. Code visible mais licence restrictive : s'inspirer, ne pas copier. |
| Cartes de preuves (EPPI-Mapper, 3ie, Campbell) | Matrice questions × études ; les cases vides sont une information (« pas étudié »). |
| Retraction Watch / Crossref | Statut attaché à la publication (bandeau « rétractée », « correction ») ; données ouvertes par API, utilisables pour signaler une étude rétractée. |
| PubPeer | Signalements publics, datés, avec compteur visible. |
| Wikipédia | Historique et différences entre versions, page de discussion, renvoi de chaque phrase vers sa source. |
| GOV.UK Design System (MIT) | Langage clair ; composants documentés avec « quand l'utiliser » : étiquette de statut, zone dépliable, liste clé : valeur, avertissement. |
| Full Fact (vérification des faits) | Verdict court, puis citation vérifiée, puis sources, puis politique de correction et financement. |
| Astro Starlight (MIT) | Documentation dans le même site, avec recherche intégrée. |

### Pièges à éviter
1. Dégradés violets, cartes arrondies à grosse ombre, « étincelles » d'IA.
2. Feu tricolore vert / orange / rouge : il fait croire à un jugement moral. Chaque verdict a aussi une
   forme et un mot, pas seulement une couleur.
3. Jauge ou score sur 100 : fausse précision.
4. Cacher l'IA : le nom de l'agent et l'étape humaine doivent être visibles.
5. Incertitude en gris pâle : elle mérite la même place que le verdict.
6. Copier le code ou les marques d'autres sites.

## 3. Technique (versions relevées sur GitHub le 07/12/2026)

| Outil | Version | Rôle |
|---|---|---|
| Astro | 7.4 | Fabrique le site à partir des fiches (pages statiques). |
| Starlight | 0.43 | Documentation dans le même site (compatibilité avec Astro 7 à vérifier). |
| Zod | 4.6 | Un seul schéma de fiche, exporté en JSON Schema pour les agents et les contrôles. |
| Pagefind | 1.6 | Recherche dans le site, sans serveur. |
| Biome | 2.6 | Mise en forme et contrôle du code. |
| lychee | 0.24 | Vérifie les liens. |
| Playwright + axe-core | 1.65 / 4.14 | Tests visuels et d'accessibilité. |
| Lighthouse CI | 0.16 | Seuils de vitesse et d'accessibilité. |
| Polices auto-hébergées | — | Aucune requête vers Google (RGPD). |

Contrôles automatiques à chaque pull request, dans l'ordre : format du code, schémas à jour, fiches
conformes au schéma, citations retrouvées dans l'article, règle des verdicts testée, construction du
site, liens, HTML, accessibilité, vitesse, captures visuelles.

« Signaler une erreur » sans serveur : formulaire de ticket GitHub prérempli (lien), avec un courriel
de secours pour les personnes sans compte GitHub. Prévenir que les tickets sont publics.

Dépôt open source : `LICENSE` (code), `LICENSE-DATA` (fiches, CC BY 4.0 proposé), `CONTRIBUTING.md`,
`CODE_OF_CONDUCT.md`, `SECURITY.md`, `CITATION.cff` (avec DOI Zenodo à chaque version), modèles
d'issues et de pull request, `CHANGELOG.md`, protection de la branche principale.

## Questions ouvertes (à trancher dans la conception)
- Hébergement : GitHub Pages (tout au même endroit) ou Cloudflare Pages (aperçu de chaque pull request).
- Fusion automatique des fiches si tous les contrôles passent, ou validation humaine.
- Licence des données : CC BY 4.0 ou CC0 ; droit de citation des extraits d'articles.
- Mesure d'audience : aucune, ou un outil sans cookies.

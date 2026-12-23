# Mise en service du guichet et du scellé

Pour Guillaume, pas à pas. Chaque étape se fait une seule fois. Les étapes marquées « Claude » sont
faites par Claude dans la conversation ; les autres demandent ton compte GitHub, dans le navigateur.

État au 09/12/2026 : le dépôt est **privé**, sur l'offre GitHub gratuite.

## 1. La clé du scellé (toi, 5 minutes)

1. Ouvre la page « La clé du scellé » donnée par Claude (elle fabrique les clés dans ton navigateur ;
   rien n'est envoyé).
2. Range la **clé secrète** dans GitHub : Settings → Secrets and variables → Actions → New repository
   secret. Nom : `OSE_AGE_SECRET_KEY`. Ne la colle nulle part ailleurs.
3. Donne la **clé publique** (elle commence par `age1`) à Claude.
4. Claude la range dans `cles/lectures.age.pub`.

Si la clé secrète est perdue ou exposée : fabriquer une nouvelle paire et remplacer les deux. Les
lectures encore sous scellé avec l'ancienne clé devront être renvoyées.

## 2. Mettre le travail sur la branche principale (Claude ouvre, toi tu valides)

Les robots ne tournent que depuis la branche principale (`main`). Claude ouvre une pull request de
`claude/plateforme` vers `main` ; tu la fusionnes (bouton « Merge pull request »).

## 3. Vérifier les réglages des Actions (toi, 2 minutes)

Settings → Actions → General :
- **Actions permissions** : « Allow all actions and reusable workflows » (réglage par défaut).
- Rien d'autre à changer : chaque robot déclare lui-même les droits dont il a besoin (écrire dans les
  tickets, fusionner une lecture, enregistrer les fiches).

## 4. Créer les places de lecture (automatique, ou toi en 1 clic)

Le robot « Desk » crée les tickets des études à lire toutes les 3 heures. Pour ne pas attendre :
onglet Actions → Desk → Run workflow. Les tickets du thème fictif portent l'étiquette « sample theme ».

## 5. Premier essai (toi et Claude)

1. Dans un ticket « reading A », écris le commentaire `/book` : le robot répond et t'attribue la place.
2. Écris `/release` : la place se libère.
3. Les envois de lectures se testent avec l'outil des contributeurs (étape C6).

## 6. Publier l'outil `ose` sur npm (toi, 10 minutes, une seule fois)

C'est ce qui permet à n'importe qui de taper `npx open-sports-evidence install`, quel que soit son agent.

1. Crée un compte gratuit sur https://www.npmjs.com/signup (active la double authentification).
2. Sur npmjs.com : ton avatar → **Access Tokens** → **Generate New Token** → **Granular Access Token**.
   Nom : `open-sports-evidence`, droits **Read and write** sur les paquets, durée 90 jours au plus, et
   la case **Bypass two-factor authentication (2FA)** cochée (sinon npm refuse la publication).
   Copie le jeton, **sans jamais le coller dans la conversation**.
3. Sur GitHub : **Settings** → **Secrets and variables** → **Actions** → **New repository secret**.
   Nom : `NPM_TOKEN`, valeur : le jeton.
4. **Actions** → **Publish ose** → **Run workflow**. Le paquet `open-sports-evidence` est publié.

Fait le 11/12/2026 : `open-sports-evidence` 0.1.0 est publié. Le jeton expire au bout de 90 jours : il
faudra alors en créer un nouveau et remplacer le secret. Tant que le dépôt est privé, la publication se fait
sans « provenance » (la preuve d'origine), qui demande un dépôt public ; elle s'ajoutera toute seule.

Ensuite, Claude publie une nouvelle version en changeant le numéro dans `ose/package.json` et en relançant
ce workflow. Tant que le dépôt est privé, l'outil ne marche que pour les comptes qui y ont accès.

## Plus tard : quand le dépôt devient public

- Les bénévoles pourront voir les tickets et proposer leurs lectures (copie du dépôt, puis pull request).
- Settings → Actions → General → « Fork pull request workflows » : laisser le réglage par défaut. Le robot
  des lectures vient lui-même regarder les pull requests ouvertes (après leurs contrôles, et toutes les heures) et
  n'exécute jamais le code proposé. Aucun réglage « Actions → Policies » n'est nécessaire.
- **Protéger la branche principale** (impossible sur un dépôt privé avec l'offre gratuite) : Settings →
  Rules → New ruleset, cible `main`, exiger le contrôle « Records, rules and site » et interdire les
  suppressions et réécritures, en autorisant le robot GitHub Actions à enregistrer ses changements.
- Le robot d'expiration peut repasser à toutes les heures (`.github/workflows/guichet.yml`) : les minutes
  d'Actions sont illimitées pour un dépôt public.

## Coût

Dépôt privé, offre gratuite : 2 000 minutes d'Actions par mois. Estimation : robot toutes les 3 heures
(environ 240 passages par mois, 1 à 2 minutes chacun), plus un traitement par jour et un passage par
commande ou lecture : de l'ordre de 500 à 800 minutes par mois. Dépôt public : gratuit et illimité.

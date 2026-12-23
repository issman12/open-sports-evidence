/**
 * Point d'entrée du robot dans les GitHub Actions.
 *
 *   node --experimental-strip-types outils/robot.ts places      crée les places de lecture manquantes
 *   node --experimental-strip-types outils/robot.ts commentaire répond à /book, /release, /extend, /decide
 *   node --experimental-strip-types outils/robot.ts expirer     libère les réservations expirées
 *   node --experimental-strip-types outils/robot.ts recevoir    contrôle et fusionne les pull requests de lecture ouvertes
 *   node --experimental-strip-types outils/robot.ts traiter     traitement de confiance (clé secrète requise)
 *
 * Variables : GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_EVENT_PATH (fournies par GitHub),
 * OSE_AGE_SECRET_KEY (secret du dépôt, pour « traiter » seulement).
 * Écrit « traitement=oui » dans GITHUB_OUTPUT quand le traitement de confiance doit suivre.
 */
import { appendFileSync, readFileSync } from "node:fs";
import { DepotGitHub } from "./guichet/depot.ts";
import { commande, expirerReservations, recevoirTout, synchroniserPlaces } from "./guichet/robot.ts";
import { traiter } from "./guichet/traitement.ts";
import { clesAssorties, lireClePublique, SECRET_CLE } from "./scelle/scelle.ts";

const racine = process.cwd();
const maintenant = new Date();
// « aide » ne parle pas à GitHub : elle sert aux contrôles à vérifier que le robot démarre.
const depot = process.argv[2] === "aide" ? (undefined as unknown as DepotGitHub) : new DepotGitHub();
const evenement = () => JSON.parse(readFileSync(process.env.GITHUB_EVENT_PATH ?? "", "utf8"));
const sortie = (cle: string, valeur: string) => { if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `${cle}=${valeur}\n`); };

switch (process.argv[2]) {
  case "aide":
    // Utilisé par les contrôles : prouve que le robot démarre avec Node, sans GitHub.
    console.log("Usage: robot.ts places | commentaire | expirer | recevoir | traiter");
    break;
  case "places":
    console.log((await synchroniserPlaces(depot, racine, 1000)).join("\n") || "No slot to create.");
    break;
  case "commentaire": {
    const e = evenement();
    const r = await commande(depot, racine, {
      numero: e.issue.number,
      auteur: e.comment.user.login,
      association: e.comment.author_association,
      texte: e.comment.body ?? "",
      surPullRequest: Boolean(e.issue.pull_request),
      estRobot: e.comment.user.type === "Bot",
    }, maintenant);
    if (r.reponse) await depot.commenter(e.issue.number, r.reponse);
    sortie("traitement", r.traitementNecessaire ? "oui" : "non");
    console.log(r.reponse ?? "Not a command.");
    break;
  }
  case "expirer":
    console.log((await expirerReservations(depot, racine, maintenant)).join("\n") || "No booking expired.");
    break;
  case "recevoir": {
    const r = await recevoirTout(depot, racine, maintenant);
    sortie("traitement", r.fusionnees ? "oui" : "non");
    console.log(r.journal.join("\n") || "No open pull request.");
    break;
  }
  case "traiter": {
    const cleSecrete = process.env[SECRET_CLE];
    if (!cleSecrete) throw new Error(`The ${SECRET_CLE} secret is missing: see docs/plateforme/mise-en-service.md`);
    if (!(await clesAssorties(cleSecrete, lireClePublique(racine)))) throw new Error(`The ${SECRET_CLE} secret does not match cles/lectures.age.pub: no reading could be opened`);
    console.log("Secret key matches the public key.");
    console.log((await traiter({ racine, depot, cleSecrete, maintenant })).join("\n") || "Nothing to do.");
    break;
  }
  default:
    console.error("Usage: robot.ts places | commentaire | expirer | recevoir | traiter");
    process.exit(1);
}

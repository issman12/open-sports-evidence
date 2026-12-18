/**
 * Exporte l'état des places de lecture (tickets GitHub) pour le site : site/src/donnees/places.json.
 * Usage : npm run places-site (avec GITHUB_TOKEN et GITHUB_REPOSITORY), avant npm run build.
 * Sans ce fichier, la page Contribute se contente de l'état écrit dans etudes.yaml.
 */
import { writeFileSync } from "node:fs";
import { DepotGitHub } from "./guichet/depot.ts";
import { ETIQUETTES } from "./guichet/places.ts";
import { placesDesTickets } from "./guichet/regles.ts";

const places = placesDesTickets(await new DepotGitHub().tickets(ETIQUETTES.place.nom)).map(({ ticket, place }) => ({ numero: ticket.numero, ...place }));
writeFileSync("site/src/donnees/places.json", JSON.stringify(places, null, 2) + "\n");
console.log(`${places.length} reading slots exported`);

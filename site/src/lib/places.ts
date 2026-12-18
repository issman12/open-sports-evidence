/**
 * État des places de lecture pour la page Contribute : site/src/donnees/places.json s'il a été exporté
 * depuis les tickets GitHub (npm run places-site), sinon rien (la page utilise alors etudes.yaml).
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import type { PlaceT } from "../../../schemas/index.ts";

export type PlaceSite = PlaceT & { numero: number };

export function placesDuGuichet(): PlaceSite[] | null {
  const f = join(process.cwd(), "site", "src", "donnees", "places.json");
  return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as PlaceSite[]) : null;
}

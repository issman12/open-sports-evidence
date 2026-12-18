import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
export type AVenir = { titre: string; sous_titre: string; texte: string; jalons: { texte: string; etat: string }[] };
export const aVenir = (): AVenir[] => parse(readFileSync(join(process.cwd(), "site/src/donnees/a-venir.yaml"), "utf8"));

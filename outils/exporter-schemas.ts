/**
 * Exporte les modèles Zod en JSON Schema (schemas/json/), pour les agents des contributeurs et les contrôles.
 * Usage : npm run schemas. Les fichiers produits sont versionnés ; un contrôle vérifie qu'ils sont à jour.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { z } from "zod";
import { Decisions, Etudes, Fiche, Lecture, LectureC, Qualite, Questions, Recherche, Recu, Theme } from "../schemas/index.ts";

const SORTIE = new URL("../schemas/json/", import.meta.url);
mkdirSync(SORTIE, { recursive: true });

const MODELES: Record<string, z.ZodType> = {
  lecture: Lecture,
  "lecture-c": LectureC,
  decisions: Decisions,
  recu: Recu,
  fiche: Fiche,
  theme: Theme,
  questions: Questions,
  qualite: Qualite,
  recherche: Recherche,
  etudes: Etudes,
};

for (const [nom, modele] of Object.entries(MODELES)) {
  const schema = z.toJSONSchema(modele, { io: "input", unrepresentable: "any" });
  const contenu = { $id: `urn:open-sports-evidence:schema:${nom}`, title: nom, ...schema };
  writeFileSync(new URL(`${nom}.schema.json`, SORTIE), JSON.stringify(contenu, null, 2) + "\n");
  console.log(`schemas/json/${nom}.schema.json`);
}

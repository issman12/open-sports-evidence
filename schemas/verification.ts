/**
 * Ce qui sert à régler les désaccords entre deux lectures (docs/plateforme/conception.md, points 4.3 et 4.4).
 * - Lecture C : une troisième personne répond seulement aux points en désaccord, sans voir A ni B.
 * - Décision : un humain tranche un point que la 3e lecture n'a pas réglé.
 */
import { z } from "zod";
import { Citation, DateIso, Identifiant } from "./commun.ts";
import { Tracabilite } from "./fiche.ts";

export const ReponseC = z.object({
  point: z.string().min(3).describe("Clé du point, telle que donnée par la comparaison (ex. « qualite.donnees-manquantes »)"),
  valeur: z.string().min(1).describe("La réponse, recopiée de l'article, dans le même format que la fiche"),
  citation: Citation.nullable(),
});

export const LectureC = z.object({
  etude: Identifiant,
  theme: Identifiant,
  reponses: z.array(ReponseC).min(1),
  tracabilite: Tracabilite.refine((t) => t.place === "C", "une lecture C a la place « C »"),
});

export const Decision = z.object({
  point: z.string().min(3),
  choix: z.enum(["A", "B", "C"]).describe("La lecture dont la réponse est retenue"),
  raison: z.string().min(10).describe("Une phrase, en anglais, publiée sur la fiche"),
  par: z.string().min(2),
  date: DateIso,
});
export const Decisions = z.array(Decision);

export type LectureCT = z.infer<typeof LectureC>;
export type DecisionT = z.infer<typeof Decision>;

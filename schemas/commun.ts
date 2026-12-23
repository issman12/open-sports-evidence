/**
 * Briques communes aux modèles de données d'Open Sports Evidence.
 * Règle : l'agent recopie. Une information absente de l'article s'écrit "non-rapporte".
 */
import { z } from "zod";

export const NON_RAPPORTE = "non-rapporte" as const;
export const NonRapporte = z.literal(NON_RAPPORTE);

/** Identifiant en minuscules, chiffres et tirets (ex. "okafor-2021"). */
export const Identifiant = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "minuscules, chiffres et tirets uniquement");

/** Date au format AAAA-MM-JJ. */
export const DateIso = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "date au format AAAA-MM-JJ");

/** Une valeur recopiée telle qu'écrite dans l'article (jamais recalculée). */
export const ValeurRecopiee = z.union([z.string().min(1), NonRapporte]);

/** Une citation mot pour mot, dans la langue de l'article, avec l'endroit où elle se trouve. */
export const Citation = z.object({
  texte: z.string().min(3).describe("Texte copié mot pour mot, dans la langue de l'article"),
  ou: z.string().min(2).describe("Section, page ou tableau (ex. « Results, p. 7 »)"),
  traduction: z
    .string()
    .min(3)
    .optional()
    .describe("Traduction de l'agent (anglais), quand l'article n'est pas en anglais ; jamais contrôlée mot pour mot"),
});

export const Note = z.enum(["bon", "moyen", "faible"]);
/** Note globale d'une fiche ; « non-evaluee » : étude lue sur son résumé seulement. */
export const NoteGlobale = z.enum(["bon", "moyen", "faible", "non-evaluee"]);
export const OuiNon = z.enum(["oui", "non"]);
export const OuiNonNR = z.enum(["oui", "non", NON_RAPPORTE]);

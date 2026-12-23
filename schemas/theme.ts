/** Fichiers écrits par des humains dans le dossier d'un thème (YAML). */
import { z } from "zod";
import { DateIso, Identifiant } from "./commun.ts";

export const StatutTheme = z.enum(["propose", "preparation", "protocole-publie", "lecture", "publie"]);

export const Theme = z.object({
  id: Identifiant,
  titre: z.string().min(3),
  question: z.string().min(10).describe("La grande question du thème, en anglais simple"),
  introduction: z.string().min(10),
  statut: StatutTheme,
  fictif: z.boolean().describe("true pour un thème d'essai : le site affiche partout « made up »"),
  version_protocole: z.string().regex(/^\d+\.\d+$/),
  date_maj: DateIso,
  protocole_relu_par: z.string().nullable().describe("Nom du chercheur relecteur, ou null"),
  versions: z.array(z.object({ version: z.string(), date: DateIso, changements: z.string() })).min(1),
  trous: z.array(z.string()).default([]).describe("Ce que personne n'a étudié, constaté lors de la recherche"),
  limites: z.array(z.string().min(5)).default([]).describe("Limites connues du protocole, en anglais, affichées sur la page du protocole"),
  /** Règles propres au thème ; sans elles, la règle commune s'applique. */
  regles: z
    .object({
      non_relues: z
        .enum(["comptent", "comptent-moins"])
        .default("comptent")
        .describe("comptent-moins : une étude non relue par des pairs ne peut pas faire monter un verdict"),
      regroupement: z
        .enum(["aucun", "competitions-saisons"])
        .default("aucun")
        .describe("competitions-saisons : les études qui partagent plus de la moitié de leurs couples compétition + saison comptent pour une"),
    })
    .default({ non_relues: "comptent", regroupement: "aucun" }),
  /** Codes des raisons d'exclusion (ex. E1 : « not a study of matches »), utilisables dans etudes.yaml. */
  exclusions: z.record(z.string().regex(/^E\d+$/), z.string().min(3)).optional(),
});

/** Les mots pour dire chaque sens d'un résultat, propres à la question. */
export const MotsDuSens = z.object({
  baisse: z.string().min(2),
  hausse: z.string().min(2),
  "pas-d-effet": z.string().min(2),
  mitige: z.string().min(2),
});

export const Question = z.object({
  id: Identifiant,
  titre: z.string().min(10),
  court: z.string().min(2).describe("Étiquette courte (ex. « Sprint speed »)"),
  mesure: z.string().min(2),
  sens: MotsDuSens,
  contexte: z
    .string()
    .min(2)
    .describe("Ce qui compte comme contexte différent pour le verdict (ex. « sport ») ; « pays » : lu dans specifique.competitions[].pays"),
  favorable: z.string().min(3).optional().describe("Ce que veut dire « favorable » pour une mesure (ex. « favours the home team ») ; voir valeur_haute_favorable"),
  groupes: z.object({ a: z.string().min(3), b: z.string().min(3) }).optional().describe("Ce que sont toujours les groupes A et B"),
  mesures: z
    .object({ principale: z.string().min(3), repli: z.array(z.string().min(3)).default([]), secondaires: z.array(z.string().min(3)).default([]) })
    .optional()
    .describe("Seule la mesure principale (ou le premier repli disponible) fait le verdict"),
  voir_aussi: z
    .array(z.object({ question: Identifiant, raison: z.string().min(5) }))
    .default([])
    .describe("Autres questions à lire avec celle-ci (affiché, ne change pas le verdict)"),
});
export const Questions = z.array(Question).min(1);

export const Critere = z.object({
  id: Identifiant,
  titre: z.string(),
  aide: z.string(),
  /** Ce que veut dire chaque note pour ce critère (pour les agents et le site). */
  niveaux: z.object({ bon: z.string().min(3), moyen: z.string().min(3), faible: z.string().min(3) }).optional(),
});
export const Qualite = z.object({
  socle: z.array(Critere).min(1),
  modules: z.record(
    z.string(),
    z.object({ outil: z.string(), criteres: z.array(Critere).min(1) }),
  ),
  /** Sans cette règle, la note globale est donnée par la lecture. */
  globale: z
    .object({ regle: z.literal("plus-basse"), exclus: z.array(Identifiant).default([]) })
    .optional()
    .describe("plus-basse : la note globale est la plus basse des critères, sauf ceux exclus"),
});

export const Recherche = z.object({
  date: DateIso,
  bases: z.array(z.string()).min(1),
  requetes: z.array(z.string()).min(1),
  inclusion: z.array(z.string()).min(1),
  exclusion: z.array(z.string()).min(1),
  revues_de_reference: z.array(z.string()),
  comptes: z.object({ trouvees: z.number().int(), lues_en_detail: z.number().int(), sans_texte: z.number().int().optional().describe("Études retenues au premier tri mais jamais lues, faute de texte intégral") }),
});

export const EtatLecture = z.enum(["a-lire", "en-lecture", "verifiee"]);
export const Etude = z
  .object({
    id: Identifiant,
    court: z.string().describe("Ex. « Okafor 2021 »"),
    citation_courte: z.string().describe("Ex. « Okafor and Reyes 2021 »"),
    titre: z.string(),
    doi: z.string().nullable(),
    statut: z.enum(["retenue", "ecartee", "a-trier"]),
    raison_exclusion: z.string().optional(),
    acces: z.enum(["libre", "payant", "inconnu"]),
    titre_original: z.string().min(5).optional().describe("Titre dans la langue de l'article, si « titre » est une traduction : sert à vérifier que le texte obtenu est le bon"),
    texte_url: z.url({ protocol: /^https?$/ }).optional().describe("Adresse légale où le texte intégral se télécharge (PDF, page web, XML d'Europe PMC, Word) ; essayée en premier"),
    resume_url: z
      .string()
      .regex(/^https:\/\/(openalex\.org\/W\d+|europepmc\.org\/article\/[A-Z]+\/[A-Z0-9]+|ideas\.repec\.org\/[\w./:-]+\.html)$/, "https://openalex.org/W…, https://europepmc.org/article/… ou https://ideas.repec.org/….html")
      .optional()
      .describe("Étude dont aucun texte intégral libre n'est connu, mais dont le résumé suffit : où le lire. Elle passe après toutes les autres"),
    etat_lecture: EtatLecture.optional(),
    questions: z.array(Identifiant).default([]),
    article_essai: z
      .string()
      .regex(/^articles\/[a-z0-9-]+\.txt$/)
      .optional()
      .describe("Thème fictif seulement : article inventé, dans le dossier du thème, qui remplace le vrai article pour tester la plateforme"),
  })
  .refine((e) => e.statut !== "ecartee" || !!e.raison_exclusion, {
    message: "une étude écartée doit avoir sa raison",
  });
export const Etudes = z.array(Etude);

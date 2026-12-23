/**
 * La fiche d'une étude : 10 parties, identiques pour tous les thèmes (docs/plateforme/conception.md, point 2).
 * - Lecture : ce qu'un contributeur et son agent envoient (une par étude et par lecture).
 * - Fiche finale : produite par la plateforme en comparant les lectures, avec sa vérification.
 */
import { z } from "zod";
import { Citation, DateIso, Identifiant, Note, NoteGlobale, NonRapporte, OuiNon, OuiNonNR, ValeurRecopiee } from "./commun.ts";

export const VERSION_SCHEMA = "1.0";

/* 1. Identité */
export const Identite = z.object({
  auteurs: z.array(z.string().min(2)).min(1),
  annee: z.number().int().min(1900).max(2100),
  titre: z.string().min(5),
  revue: z.string().min(2),
  doi: z.string().nullable(),
  url: z.url().nullable(),
  relue_par_pairs: z
    .enum(["oui", "non", NonRapporte.value])
    .optional()
    .describe("Publiée dans une revue à comité de lecture (oui), ou prépublication, document de travail (non)"),
});

/* 2. Accès */
export const Acces = z.object({
  texte: z.enum(["integral", "resume-seulement"]),
  source: z.enum([
    "acces-libre",
    "version-auteur",
    "preprint",
    "copie-des-auteurs",
    "acces-universitaire",
    "resume-seulement",
  ]),
  detail: z.string().optional(),
  url: z
    .url()
    .nullable()
    .default(null)
    .describe("Adresse légale du texte lu (PDF, page web). Obligatoire pour un texte intégral en accès libre : le contrôle le télécharge pour retrouver les citations."),
});

/** Sources d'un texte intégral que le projet peut télécharger lui-même pour vérifier les citations. */
export const SOURCES_LIBRES = ["acces-libre", "version-auteur", "preprint"] as const;

/* 3. Ce qui a été étudié */
export const Effectifs = z.object({
  inclus: ValeurRecopiee,
  analyses: ValeurRecopiee,
  perdus: ValeurRecopiee,
});
export const CeQuiAEteEtudie = z.object({
  type: z.enum(["essai-randomise", "essai-croise", "observationnelle", "quasi-experience", "autre"]),
  type_detail: z.string().optional(),
  population: z.object({
    sexe: z.enum(["hommes", "femmes", "les-deux", NonRapporte.value]),
    age: ValeurRecopiee,
    niveau: ValeurRecopiee,
    description: z.string().min(3),
  }),
  sport: z.string().min(2),
  lieu: ValeurRecopiee,
  periode: ValeurRecopiee,
  effectifs: Effectifs,
});

/* 4. Résultats : on recopie, on ne juge pas. Le sens est calculé ensuite par la règle publique. */
export const Groupe = z.object({
  valeur: ValeurRecopiee,
  unite: z.string(),
  effectif: ValeurRecopiee.optional().describe("Taille du groupe telle que publiée (matchs, joueurs…), quand l'article la donne"),
});
export const Effet = z.object({
  type: z.string().min(2).describe("Ex. « risk ratio », « mean difference »"),
  nature: z.enum(["rapport", "difference"]).describe("Rapport : pas de différence = 1 ; différence : = 0"),
  valeur: ValeurRecopiee,
  marge_basse: ValeurRecopiee,
  marge_haute: ValeurRecopiee,
  niveau_marge: ValeurRecopiee,
});
export const Resultat = z.object({
  question: Identifiant,
  comparaison: z.string().min(5).describe("Ex. « teams that stretched versus teams that did not »"),
  mesure: z.string().min(3),
  groupe_a: Groupe.describe("Le groupe exposé (ex. avec étirements)"),
  groupe_b: Groupe.describe("Le groupe de comparaison"),
  effet: z.union([Effet, NonRapporte]),
  significatif_selon_auteurs: z.enum(["oui", "non", "non-teste", NonRapporte.value]),
  portee: z.string().min(2),
  niveau: z
    .enum(["global", "sous-groupe"])
    .optional()
    .describe("global : toute l'étude ; sous-groupe : une partie (une compétition, un groupe d'âge…)"),
  role_mesure: z
    .enum(["principale", "repli", "test-auteurs", "secondaire"])
    .optional()
    .describe("Quand le thème déclare ses mesures (questions.yaml, mesures) : laquelle est recopiée"),
  lecture_effet: z
    .enum(["a-moins-b", "b-moins-a", "a-sur-b", "b-sur-a", "baisse-sans-signe"])
    .optional()
    .describe("Comment l'effet publié se lit ; par défaut A moins B (différence) ou A sur B (rapport). L'effet est recopié tel quel"),
  comparaison_principale: z
    .enum(["oui", "non", NonRapporte.value])
    .optional()
    .describe("Quand l'étude compare plusieurs groupes B : est-ce la comparaison principale selon les auteurs ?"),
  autres_citations: z.array(Citation).optional().describe("Citations en plus, quand les chiffres sont dans plusieurs phrases"),
  valeur_haute_favorable: OuiNon.optional().describe(
    "Une valeur plus grande va-t-elle dans le sens « favorable » défini par la question (questions.yaml, favorable) ?",
  ),
  dit_en_mots: z
    .enum(["baisse", "hausse", "pas-d-effet", "mitige"])
    .optional()
    .describe("Résumé seulement, quand il ne donne aucun chiffre : ce que disent les auteurs, avec les mots « sens » de la question (questions.yaml)"),
  citation: Citation,
});

/* 5. Qualité : socle commun + module du type d'étude, défini par le thème */
export const NoteCritere = z.object({
  critere: Identifiant,
  note: Note,
  justification: z.string().min(5),
  citation: Citation.nullable(),
});
export const QualiteFiche = z.object({
  module: z.string().describe("Clé du module dans qualite.yaml (ex. « essai-randomise ») ; vide pour une étude lue sur son résumé"),
  criteres: z.array(NoteCritere).describe("Tous les critères du socle et du module ; aucun pour une étude lue sur son résumé"),
  globale: NoteGlobale,
});
/** Dans une lecture, la note globale est absente quand le thème la calcule par une règle (qualite.yaml, globale). */
export const QualiteLecture = QualiteFiche.extend({ globale: Note.optional() });

/* 6. Anomalies */
export const Anomalie = z.object({
  description: z.string().min(5),
  endroits: z.array(z.string()).min(1),
  citations: z.array(Citation).default([]),
});

/* 7. Données et code ; 8. Financement ; 9. Réplication */
export const DonneesCode = z.object({
  donnees: OuiNon.describe("« oui » seulement si le lien s'ouvre et les fichiers sont visibles ; « sur demande » = non"),
  lien_donnees: z.string().nullable(),
  code: OuiNon,
  lien_code: z.string().nullable(),
  preenregistrement: OuiNonNR,
  detail: z.string().optional().describe("Précision libre (ex. « données sur demande », lien qui ne s'ouvre pas)"),
});
export const Financement = z.object({ financement: ValeurRecopiee, conflits: ValeurRecopiee });
export const Replication = z.object({ statut: z.enum(["oui", "non", "inconnu"]), detail: z.string().nullable() });

/* 10. Traçabilité */
export const Tracabilite = z.object({
  compte: z.string().regex(/^[A-Za-z0-9-]+$/, "compte GitHub"),
  place: z.enum(["A", "B", "C"]),
  agent: z.string().min(2),
  modele: z.string().min(2),
  date: DateIso,
  version_consignes: z.string(),
  version_protocole: z.string(),
  version_schema: z.literal(VERSION_SCHEMA),
});

const Corps = {
  etude: Identifiant,
  theme: Identifiant,
  identite: Identite,
  acces: Acces,
  ce_qui_a_ete_etudie: CeQuiAEteEtudie,
  resultats: z.array(Resultat),
  qualite: QualiteFiche,
  anomalies: z.array(Anomalie),
  donnees_code: DonneesCode,
  financement: Financement,
  replication: Replication,
  specifique: z.record(z.string(), z.unknown()).optional(),
};

/** Ce qu'envoie un contributeur. */
export const Lecture = z.object({ ...Corps, qualite: QualiteLecture, tracabilite: Tracabilite });

/** La fiche publiée, issue de la comparaison des lectures. */
export const SuiviAnomalie = z.object({
  repere_le: DateIso,
  auteurs_contactes_le: DateIso.nullable(),
  publication_prevue_le: DateIso.nullable(),
  reponse_des_auteurs: z.string().nullable().describe("Mot pour mot, ou null"),
  publiee: z.boolean().describe("false tant que les 15 jours ne sont pas écoulés"),
});
export const Verification = z.object({
  statut: z.enum(["verifiee-2-lectures", "verifiee-3e-lecture", "tranchee-humain"]),
  lectures: z.array(Tracabilite).min(2),
  points_compares: z.number().int().min(1),
  desaccords: z.array(z.object({ point: z.string(), reglement: z.string() })),
  controles: z.object({ format: z.boolean(), citations_trouvees: z.number().int(), citations_total: z.number().int() }),
  relue_au_hasard: z.boolean(),
  signalement_en_cours: z.boolean(),
  historique: z.array(z.object({ date: DateIso, texte: z.string() })).min(1),
});
export const Fiche = z.object({
  ...Corps,
  version_fiche: z.number().int().min(1),
  verification: Verification,
  suivi_anomalies: z.array(SuiviAnomalie).default([]),
});

export type LectureT = z.infer<typeof Lecture>;
export type FicheT = z.infer<typeof Fiche>;

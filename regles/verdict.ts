/**
 * Règle publique des verdicts, inspirée de GRADE (docs/plateforme/conception.md, points 3.2 à 3.5).
 * Seuil validé le 08/12/2026 : « Solide » = au moins 3 études qui comptent pleinement, même sens,
 * au moins 2 contextes différents. Identique pour tous les thèmes.
 */
import type { z } from "zod";
import type { Fiche } from "../schemas/fiche.ts";
import type { Question } from "../schemas/theme.ts";
import { noteGlobale, type NoteFicheT, type RegleGlobale } from "./qualite.ts";
import { resultatsRetenus, sensDeLEtude, type Sens } from "./sens.ts";

export const VERSION_REGLE_VERDICT = "1.1";
export const SEUIL_ETUDES = 3;
export const SEUIL_CONTEXTES = 2;

export type Verdict = "solide" | "fragile" | "contradictoire" | "pas-etudie";
type FicheT = z.infer<typeof Fiche>;
type QuestionT = z.infer<typeof Question>;

export type EtudeDansLeVerdict = {
  etude: string;
  sens: Sens;
  raisonSens: string;
  comptePleinement: boolean;
  /** Pourquoi elle compte moins (vide si elle compte pleinement). */
  raisonsMoins: string[];
  /** Le ou les contextes de l'étude (plusieurs pour une étude qui couvre plusieurs pays). */
  contexte: string;
  contextes: string[];
  /** Note globale de qualité (donnée par la lecture, ou calculée par la règle du thème). */
  qualite: NoteFicheT | undefined;
  /** Les études qui utilisent en grande partie les mêmes matchs (regroupement), elle comprise. */
  groupe?: string[];
  anomalie?: string;
};

/** Ce que le thème règle lui-même (theme.yaml, regles ; qualite.yaml, globale). */
export type OptionsVerdict = {
  qualite?: RegleGlobale;
  regles?: { non_relues?: "comptent" | "comptent-moins"; regroupement?: "aucun" | "competitions-saisons" };
};

export type VerdictCalcule = {
  question: string;
  verdict: Verdict;
  /** Le sens commun quand les études s'accordent (null sinon). */
  sens: Sens | null;
  etudes: EtudeDansLeVerdict[];
  pleinement: number;
  moins: number;
  contextes: string[];
  /** Le « pourquoi » en une phrase, en anglais (langue du site). */
  pourquoi: string;
  /** Le calcul pas à pas, pour la page de la question. */
  etapes: string[];
  /** Correction humaine éventuelle (jamais silencieuse). */
  correction?: { verdict: Verdict; raison: string; verdictCalcule: Verdict };
};

/** La valeur du contexte d'une étude (ex. le sport), lue dans la partie 3 de la fiche ou dans « specifique ». */
export function contexteDe(f: FicheT, cle: string): string {
  return contextesDe(f, cle).join(", ");
}

/** Les contextes d'une étude. « pays » : tous les pays de specifique.competitions (une étude peut en couvrir plusieurs). */
export function contextesDe(f: FicheT, cle: string): string[] {
  if (cle === "pays") {
    const comp = f.specifique?.competitions;
    const pays = Array.isArray(comp) ? comp.map((c) => (c as { pays?: unknown })?.pays).filter((p): p is string => typeof p === "string" && p !== "non-rapporte") : [];
    return pays.length ? [...new Set(pays)].sort() : ["non-rapporte"];
  }
  const etudie = f.ce_qui_a_ete_etudie as Record<string, unknown>;
  const v = etudie[cle] ?? f.specifique?.[cle];
  return [typeof v === "string" ? v : "non-rapporte"];
}

/** Le nom d'un contexte, au singulier ou au pluriel, pour les phrases du site. */
export function motContexte(cle: string, n: number): string {
  const mots: Record<string, [string, string]> = { pays: ["country", "countries"] };
  const [un, plusieurs] = mots[cle] ?? [cle, `${cle}s`];
  return n === 1 ? un : plusieurs;
}

/** Les couples « compétition + saison » d'une étude (specifique.saisons), pour repérer les mêmes matchs. */
export function couplesDe(f: FicheT): Set<string> {
  const s = f.specifique?.saisons;
  const n = (x: unknown) => String(x ?? "").trim().toLowerCase().replace(/\s+/g, " ");
  return new Set(Array.isArray(s) ? s.map((c) => (c && typeof c === "object" ? `${n((c as Record<string, unknown>).competition)}|${n((c as Record<string, unknown>).saison)}` : "")).filter((c) => c !== "|" && c !== "") : []);
}

/** Nombre de matchs d'une étude (specifique.matchs : un nombre, ou la somme des nombres donnés). */
export function matchsDe(f: FicheT): number {
  const m = f.specifique?.matchs;
  const nombre = (v: unknown) => (typeof v === "number" ? v : typeof v === "string" && /^\d+$/.test(v.replace(/[\s,]/g, "")) ? Number(v.replace(/[\s,]/g, "")) : 0);
  if (m && typeof m === "object") return Object.values(m).reduce<number>((a, v) => a + nombre(v), 0);
  return nombre(m);
}

/** Deux études partagent leurs matchs si plus de la moitié des couples de la plus petite sont dans l'autre. */
export function memesMatchs(a: Set<string>, b: Set<string>): boolean {
  if (!a.size || !b.size) return false;
  const [petite, grande] = a.size <= b.size ? [a, b] : [b, a];
  let communs = 0;
  for (const c of petite) if (grande.has(c)) communs++;
  return communs > petite.size / 2;
}

/** Une étude compte pleinement si sa fiche est vérifiée (elle est publiée), de qualité bonne ou moyenne, lue en texte intégral. */
function raisonsDeCompterMoins(f: FicheT, sens: Sens, qualite: NoteFicheT | undefined, o: OptionsVerdict): string[] {
  const r: string[] = [];
  if (qualite === "faible") r.push("low quality");
  if (f.acces.texte !== "integral") r.push("abstract only");
  if (o.regles?.non_relues === "comptent-moins" && f.identite.relue_par_pairs !== "oui") r.push("not peer reviewed");
  if (sens === "indetermine") r.push("direction cannot be determined");
  return r;
}

const RANG_QUALITE: Record<string, number> = { bon: 2, moyen: 1, faible: 0 };

const MOT_VERDICT: Record<Verdict, string> = { solide: "Solid", fragile: "Weak", contradictoire: "Conflicting", "pas-etudie": "Not studied" };
const pluriel = (n: number, un: string, plusieurs = `${un}s`) => `${n} ${n === 1 ? un : plusieurs}`;

/** Calcule le verdict d'une question à partir des fiches publiées du thème. */
export function calculerVerdict(
  question: QuestionT,
  fiches: FicheT[],
  correction?: { verdict: Verdict; raison: string },
  o: OptionsVerdict = {},
): VerdictCalcule {
  const mot = (s: Sens) => (s === "indetermine" ? "undetermined" : question.sens[s]);
  const ctx = (n: number) => motContexte(question.contexte, n);
  const retenues = fiches
    .map((f) => ({ f, res: resultatsRetenus(f.resultats.filter((r) => r.question === question.id), question) }))
    .filter(({ res }) => res.length > 0);
  const etudes: EtudeDansLeVerdict[] = retenues.map(({ f, res }) => {
    const s = sensDeLEtude(res);
    const qualite = noteGlobale(f.qualite.criteres, o.qualite, f.qualite.globale);
    const raisons = raisonsDeCompterMoins(f, s.sens, qualite, o);
    const contextes = contextesDe(f, question.contexte);
    return { etude: f.etude, sens: s.sens, raisonSens: s.raison, comptePleinement: raisons.length === 0, raisonsMoins: raisons, contexte: contextes.join(", "), contextes, qualite, anomalie: s.anomalie };
  });

  // Les études sur les mêmes matchs forment un groupe, qui compte pour une : sa meilleure étude.
  if (o.regles?.regroupement === "competitions-saisons") {
    const couples = retenues.map(({ f }) => couplesDe(f));
    const parent = etudes.map((_, i) => i);
    const racine = (i: number): number => (parent[i] === i ? i : (parent[i] = racine(parent[i])));
    for (let i = 0; i < etudes.length; i++) for (let j = i + 1; j < etudes.length; j++) if (memesMatchs(couples[i], couples[j])) parent[racine(i)] = racine(j);
    const groupes = new Map<number, number[]>();
    etudes.forEach((_, i) => groupes.set(racine(i), [...(groupes.get(racine(i)) ?? []), i]));
    for (const membres of groupes.values()) {
      if (membres.length < 2) continue;
      const noms = membres.map((i) => etudes[i].etude);
      for (const i of membres) etudes[i].groupe = noms;
      const candidats = membres.filter((i) => etudes[i].comptePleinement)
        .sort((x, y) => (RANG_QUALITE[etudes[y].qualite ?? ""] ?? -1) - (RANG_QUALITE[etudes[x].qualite ?? ""] ?? -1) || matchsDe(retenues[y].f) - matchsDe(retenues[x].f) || etudes[x].etude.localeCompare(etudes[y].etude));
      const meilleure = candidats[0];
      for (const i of membres) if (i !== meilleure) {
        const rep = meilleure !== undefined ? etudes[meilleure].etude : null;
        if (etudes[i].comptePleinement) { etudes[i].comptePleinement = false; etudes[i].raisonsMoins.push(`uses mostly the same matches as ${rep}, which represents them`); }
      }
      const sensDuGroupe = new Set(membres.map((i) => etudes[i].sens).filter((x) => x !== "indetermine"));
      if (sensDuGroupe.size > 1) {
        const texte = `Same matches, different results: ${noms.join(", ")} use mostly the same matches but do not find the same direction.`;
        for (const i of membres) etudes[i].anomalie ??= texte;
      }
    }
  }

  const pleines = etudes.filter((e) => e.comptePleinement);
  const moins = etudes.length - pleines.length;
  const contextes = [...new Set(pleines.flatMap((e) => e.contextes))].sort();
  const sensFranc = [...new Set(pleines.map((e) => e.sens).filter((s) => s !== "mitige"))];
  const mitigees = pleines.filter((e) => e.sens === "mitige").length;

  let verdict: Verdict;
  let sens: Sens | null = null;
  let pourquoi: string;
  if (pleines.length === 0) {
    verdict = "pas-etudie";
    pourquoi = etudes.length === 0
      ? "Not studied: no study answers this question yet."
      : `Not studied: no study that counts fully answers this question yet (${pluriel(moins, "study", "studies")} counting less ${moins === 1 ? "is" : "are"} shown).`;
  } else if (sensFranc.length > 1) {
    verdict = "contradictoire";
    const parSens = sensFranc.map((s) => `${pleines.filter((e) => e.sens === s).length} ${mot(s)}`).join(", ");
    pourquoi = `Conflicting: the ${pluriel(pleines.length, "study", "studies")} that count fully point in different directions (${parSens}).`;
  } else {
    sens = sensFranc[0] ?? "mitige";
    const solide = pleines.length >= SEUIL_ETUDES && contextes.length >= SEUIL_CONTEXTES && mitigees === 0;
    verdict = solide ? "solide" : "fragile";
    if (solide) pourquoi = `Solid: ${pleines.length} studies that count fully agree (${mot(sens)}), across ${contextes.length} different ${ctx(contextes.length)}.`;
    else if (mitigees > 0) pourquoi = `Weak: ${pluriel(mitigees, "study", "studies")} that count fully ${mitigees === 1 ? "finds" : "find"} different directions depending on the group or measure.`;
    else if (pleines.length < SEUIL_ETUDES) pourquoi = `Weak: only ${pluriel(pleines.length, "study", "studies")} that ${pleines.length === 1 ? "counts" : "count"} fully (${mot(sens)}), in ${contextes.length} ${ctx(contextes.length)}.`;
    else pourquoi = `Weak: ${pleines.length} studies agree (${mot(sens)}), but all in a single ${ctx(1)}.`;
  }

  const etapes = [
    `${pluriel(etudes.length, "verified study", "verified studies")} ${etudes.length === 1 ? "answers" : "answer"} this question.`,
    `${pleines.length} ${pleines.length === 1 ? "counts" : "count"} fully (good or moderate quality, full text read${o.regles?.non_relues === "comptent-moins" ? ", peer reviewed" : ""}${o.regles?.regroupement === "competitions-saisons" ? ", one study per set of matches" : ""}).`,
    ...(moins ? [`${moins} ${moins === 1 ? "counts" : "count"} less: ${etudes.filter((e) => !e.comptePleinement).map((e) => `${e.etude} (${e.raisonsMoins.join(", ")})`).join("; ")}.`] : []),
    ...(pleines.length ? [`Of those that count fully: ${[...new Set(pleines.map((e) => e.sens))].map((s) => `${pleines.filter((e) => e.sens === s).length} ${mot(s)}`).join(", ")}, in ${contextes.length} ${ctx(contextes.length)}.`] : []),
    `Result: ${MOT_VERDICT[verdict]}.`,
  ];

  const resultat: VerdictCalcule = { question: question.id, verdict, sens, etudes, pleinement: pleines.length, moins, contextes, pourquoi, etapes };
  if (correction && correction.verdict !== verdict) resultat.correction = { ...correction, verdictCalcule: verdict };
  return resultat;
}

export const motDuVerdict = (v: Verdict) => MOT_VERDICT[v];

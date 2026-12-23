/** Mots du site (en anglais) et petites fonctions de mise en forme. */
import type { Verdict } from "../../../regles/index.ts";

export const MOTS_VERDICT: Record<Verdict, string> = { solide: "Solid", fragile: "Weak", contradictoire: "Conflicting", "pas-etudie": "Not studied" };
export const CLASSE_VERDICT: Record<Verdict, string> = { solide: "solide", fragile: "fragile", contradictoire: "contra", "pas-etudie": "vide" };
export const MOTS_QUALITE = { bon: "good", moyen: "moderate", faible: "low", "non-evaluee": "abstract only" } as const;
export const MOTS_QUALITE_TITRE = { bon: "Good", moyen: "Moderate", faible: "Low", "non-evaluee": "Not rated" } as const;
export const ICONE_SENS = { baisse: "s-bas", hausse: "s-haut", "pas-d-effet": "s-egal", mitige: "s-mixte", indetermine: "s-egal" } as const;

export const MOTS_TYPE: Record<string, string> = {
  "essai-randomise": "Randomised trial",
  "essai-croise": "Crossover trial (each athlete tests both conditions)",
  observationnelle: "Observational study",
  "quasi-experience": "Natural experiment (before / after)",
  autre: "Other design",
};
export const MOTS_ACCES: Record<string, string> = {
  "acces-libre": "Full text, open access",
  "version-auteur": "Full text, from the authors' accepted version",
  preprint: "Full text, from a preprint",
  "copie-des-auteurs": "Full text, sent by the authors",
  "acces-universitaire": "Full text, read by a contributor with university access",
  "resume-seulement": "Abstract only",
};
export const MOTS_STATUT_FICHE: Record<string, string> = {
  "verifiee-2-lectures": "Verified by 2 independent readings",
  "verifiee-3e-lecture": "Verified after a 3rd reading",
  "tranchee-humain": "Disagreement settled by a human",
};
export const MOTS_SEXE: Record<string, string> = { hommes: "men", femmes: "women", "les-deux": "women and men", "non-rapporte": "not reported" };

const MOIS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
/** « 2026-12-07 » → « 7 Dec 2026 ». */
export const dateCourte = (iso: string) => {
  const [a, m, j] = iso.split("-").map(Number);
  return `${j} ${MOIS[m - 1]} ${a}`;
};
export const nr = (v: string) => (v === "non-rapporte" ? "not reported" : v);
export const pluriel = (n: number, un: string, plusieurs = `${un}s`) => `${n} ${n === 1 ? un : plusieurs}`;
/** Valeur avec unité, sans doubler les pourcentages (« 21 » + « % » → « 21% »). */
export const avecUnite = (valeur: string, unite: string) => (valeur === "non-rapporte" ? "not reported" : unite === "%" ? `${valeur}%` : valeur);

export const lien = {
  theme: (t: string) => `/themes/${t}/`,
  protocole: (t: string) => `/themes/${t}/protocol/`,
  question: (t: string, q: string) => `/themes/${t}/${q}/`,
  etude: (t: string, e: string) => `/themes/${t}/studies/${e}/`,
};
export const DEPOT = "https://github.com/issman12/open-sports-evidence";
/** Ce qu'un résultat est, quand le thème le précise : sous-groupe, mesure de repli ou secondaire. */
export function precisionsResultat(r: { niveau?: string; role_mesure?: string; comparaison_principale?: string }): string[] {
  const p: string[] = [];
  if (r.niveau === "sous-groupe") p.push("subgroup (shown; the whole-study result makes the direction)");
  if (r.role_mesure === "repli") p.push("fallback measure (the main measure is not published)");
  if (r.role_mesure === "test-auteurs") p.push("the authors' own test (used when no measure gives a direction)");
  if (r.role_mesure === "secondaire") p.push("secondary measure (shown, not counted in the verdict)");
  if (r.comparaison_principale === "non") p.push("not the authors' main comparison");
  return p;
}

/** Raison d'exclusion en clair : un code du thème (« E3 », « E3: detail ») est remplacé par son libellé. */
export function raisonExclusion(raison: string | undefined, codes: Record<string, string> | undefined): string {
  const m = /^(E\d+)\b[\s:—–-]*(.*)$/.exec(raison ?? "");
  if (!m || !codes?.[m[1]]) return raison ?? "";
  return `${codes[m[1]]}${m[2] ? ` (${m[2]})` : ""}`;
}

/** Adresse de contact du projet (adresse dédiée, à venir) : null tant qu'elle n'existe pas. */
export const CONTACT: string | null = null;

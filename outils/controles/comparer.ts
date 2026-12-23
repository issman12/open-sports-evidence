/**
 * Comparaison de deux lectures, point par point (docs/plateforme/conception.md, point 4.2).
 *
 * - Les valeurs recopiées (chiffres, notes, choix) doivent être identiques après normalisation de
 *   l'écriture : « 0,92 » = « 0.92 », « 21 % » = « 21% », « −0.3 » = « -0.3 ».
 * - Les textes libres (comparaison, mesure, justifications) et les citations ne sont pas comparés :
 *   deux citations différentes sont acceptées, puisque chacune a été retrouvée dans l'article.
 * - Les résultats sont appariés question par question : d'abord par les chiffres qu'ils partagent,
 *   puis dans l'ordre. Un résultat présent dans une seule lecture est un point « présent / absent ».
 */
import type { LectureT } from "../../schemas/index.ts";
import type { ThemeCharge } from "../themes.ts";
import { normaliser } from "./citations.ts";

export const VERSION_COMPARAISON = "1.0";

export type Chemin = (string | number)[];
export type Point = {
  cle: string;
  libelle: string;
  a: string;
  b: string;
  accord: boolean;
  /** Où se trouve la valeur, pour construire la fiche. */
  cible:
    | { type: "valeur"; chemin: Chemin }
    | { type: "resultat"; question: string; ia: number; ib: number; chemin: Chemin }
    | { type: "critere"; critere: string }
    | { type: "presence"; question: string; qui: "A" | "B"; index: number }
    | { type: "anomalies" };
};

/** Forme d'une valeur pour la comparer : écriture uniformisée, virgule décimale = point, sans espaces. */
export function normaliserValeur(v: unknown): string {
  return normaliser(String(v ?? ""))
    .replace(/(\d),(\d)/g, "$1.$2")
    .replace(/\s+/g, "");
}

function lire(objet: unknown, chemin: Chemin): unknown {
  return chemin.reduce<unknown>((o, k) => (o == null || typeof o !== "object" ? undefined : (o as Record<string | number, unknown>)[k]), objet);
}

const NR = "non-rapporte";
const CHAMPS_RESULTAT: { cle: string; libelle: string; chemin: Chemin }[] = [
  { cle: "groupe-a", libelle: "value in the exposed group", chemin: ["groupe_a", "valeur"] },
  { cle: "groupe-b", libelle: "value in the comparison group", chemin: ["groupe_b", "valeur"] },
  { cle: "effet-nature", libelle: "kind of effect (ratio or difference)", chemin: ["effet", "nature"] },
  { cle: "effet", libelle: "effect value", chemin: ["effet", "valeur"] },
  { cle: "marge-basse", libelle: "lower bound of the margin", chemin: ["effet", "marge_basse"] },
  { cle: "marge-haute", libelle: "upper bound of the margin", chemin: ["effet", "marge_haute"] },
  { cle: "significatif", libelle: "significant according to the authors", chemin: ["significatif_selon_auteurs"] },
];
/** Champs d'un résultat comparés seulement quand une des deux lectures les remplit (thèmes qui les utilisent). */
const CHAMPS_FACULTATIFS: { cle: string; libelle: string; chemin: Chemin }[] = [
  { cle: "niveau", libelle: "whole study or a subgroup", chemin: ["niveau"] },
  { cle: "role-mesure", libelle: "main, fallback or secondary measure", chemin: ["role_mesure"] },
  { cle: "valeur-haute-favorable", libelle: "is a larger value the favourable side", chemin: ["valeur_haute_favorable"] },
  { cle: "lecture-effet", libelle: "how the published effect reads (A minus B, B minus A…)", chemin: ["lecture_effet"] },
  { cle: "comparaison-principale", libelle: "main comparison according to the authors", chemin: ["comparaison_principale"] },
  { cle: "dit-en-mots", libelle: "what the authors say in words (abstract without figures)", chemin: ["dit_en_mots"] },
  { cle: "effectif-b", libelle: "size of the comparison group", chemin: ["groupe_b", "effectif"] },
];
const CHIFFRES_APPARIEMENT = CHAMPS_RESULTAT.filter((c) => ["groupe-a", "groupe-b", "effet", "marge-basse", "marge-haute"].includes(c.cle));

/** Valeur d'un champ de résultat ; un effet non rapporté donne « non-rapporte » pour chacun de ses champs. */
function champResultat(r: LectureT["resultats"][number], chemin: Chemin): string {
  if (chemin[0] === "effet" && r.effet === NR) return NR;
  return String(lire(r, chemin) ?? "");
}

/** Apparie les résultats de A et de B pour une question. */
export function apparier(la: LectureT["resultats"], lb: LectureT["resultats"]): { paires: [number, number][]; seulsA: number[]; seulsB: number[] } {
  const score = (i: number, j: number) => CHIFFRES_APPARIEMENT.filter((c) => {
    const x = normaliserValeur(champResultat(la[i], c.chemin));
    return x !== NR && x === normaliserValeur(champResultat(lb[j], c.chemin));
  }).length;
  const candidats: [number, number, number][] = [];
  la.forEach((_, i) => lb.forEach((_, j) => candidats.push([score(i, j), i, j])));
  candidats.sort((x, y) => y[0] - x[0] || x[1] - y[1] || x[2] - y[2]);
  const pris = { a: new Set<number>(), b: new Set<number>() };
  const paires: [number, number][] = [];
  for (const [s, i, j] of candidats) if (s > 0 && !pris.a.has(i) && !pris.b.has(j)) { paires.push([i, j]); pris.a.add(i); pris.b.add(j); }
  // Ce qui reste est apparié dans l'ordre : deux résultats aux chiffres tous différents restent comparés.
  const restesA = la.map((_, i) => i).filter((i) => !pris.a.has(i));
  const restesB = lb.map((_, j) => j).filter((j) => !pris.b.has(j));
  while (restesA.length && restesB.length) paires.push([restesA.shift()!, restesB.shift()!]);
  paires.sort((x, y) => x[0] - y[0]);
  return { paires, seulsA: restesA, seulsB: restesB };
}

export type Comparaison = { points: Point[]; desaccords: Point[] };

/** Compare deux lectures de la même étude. */
export function comparer(A: LectureT, B: LectureT, t: ThemeCharge): Comparaison {
  if (A.etude !== B.etude || A.theme !== B.theme) throw new Error(`readings of different studies: ${A.theme}/${A.etude} and ${B.theme}/${B.etude}`);
  const points: Point[] = [];
  const ajouter = (cle: string, libelle: string, a: unknown, b: unknown, cible: Point["cible"]) => {
    const [sa, sb] = [String(a ?? ""), String(b ?? "")];
    points.push({ cle, libelle, a: sa, b: sb, accord: normaliserValeur(sa) === normaliserValeur(sb), cible });
  };
  const valeur = (cle: string, libelle: string, chemin: Chemin) => ajouter(cle, libelle, lire(A, chemin), lire(B, chemin), { type: "valeur", chemin });

  valeur("acces.texte", "Was the full text read, or only the abstract?", ["acces", "texte"]);
  valeur("type", "Type of study", ["ce_qui_a_ete_etudie", "type"]);
  valeur("population.sexe", "Sex of the participants", ["ce_qui_a_ete_etudie", "population", "sexe"]);
  for (const [k, mot] of [["inclus", "included"], ["analyses", "analysed"], ["perdus", "lost"]] as const)
    valeur(`effectifs.${k}`, `Number of people ${mot}`, ["ce_qui_a_ete_etudie", "effectifs", k]);

  const questions = [...new Set([...A.resultats, ...B.resultats].map((r) => r.question))];
  for (const q of questions) {
    const court = t.questions.find((x) => x.id === q)?.court ?? q;
    const ia = A.resultats.map((r, i) => (r.question === q ? i : -1)).filter((i) => i >= 0);
    const ib = B.resultats.map((r, i) => (r.question === q ? i : -1)).filter((i) => i >= 0);
    const { paires, seulsA, seulsB } = apparier(ia.map((i) => A.resultats[i]), ib.map((i) => B.resultats[i]));
    paires.forEach(([x, y], k) => {
      const ra = A.resultats[ia[x]], rb = B.resultats[ib[y]];
      const champs = [...CHAMPS_RESULTAT, ...CHAMPS_FACULTATIFS.filter((c) => lire(ra, c.chemin) !== undefined || lire(rb, c.chemin) !== undefined)];
      for (const c of champs)
        ajouter(`resultats.${q}.${k + 1}.${c.cle}`, `${court}, result ${k + 1}: ${c.libelle}`, champResultat(A.resultats[ia[x]], c.chemin), champResultat(B.resultats[ib[y]], c.chemin), { type: "resultat", question: q, ia: ia[x], ib: ib[y], chemin: c.chemin });
    });
    seulsA.forEach((x, n) => {
      const r = A.resultats[ia[x]];
      ajouter(`resultats.${q}.seulement-a-${n + 1}`, `${court}: is there a result "${r.mesure}" (${r.comparaison})?`, "present", "absent", { type: "presence", question: q, qui: "A", index: ia[x] });
    });
    seulsB.forEach((y, n) => {
      const r = B.resultats[ib[y]];
      ajouter(`resultats.${q}.seulement-b-${n + 1}`, `${court}: is there a result "${r.mesure}" (${r.comparaison})?`, "absent", "present", { type: "presence", question: q, qui: "B", index: ib[y] });
    });
  }

  // Une étude lue sur son résumé n'est pas notée.
  if (A.acces.texte === "integral" || B.acces.texte === "integral") valeur("qualite.module", "Which quality checklist applies", ["qualite", "module"]);
  const titres = new Map([...t.qualite.socle, ...Object.values(t.qualite.modules).flatMap((m) => m.criteres)].map((c) => [c.id, c.titre]));
  const criteres = [...new Set([...A.qualite.criteres, ...B.qualite.criteres].map((c) => c.critere))];
  for (const c of criteres)
    ajouter(`qualite.${c}`, `Quality: ${titres.get(c) ?? c}`, A.qualite.criteres.find((x) => x.critere === c)?.note ?? "absent", B.qualite.criteres.find((x) => x.critere === c)?.note ?? "absent", { type: "critere", critere: c });
  // Quand le thème calcule la note globale par une règle, elle n'est pas comparée : elle découle des critères.
  if (!t.qualite.globale && (A.qualite.globale || B.qualite.globale)) valeur("qualite.globale", "Overall quality", ["qualite", "globale"]);
  if (A.identite.relue_par_pairs !== undefined || B.identite.relue_par_pairs !== undefined)
    valeur("identite.relue-par-pairs", "Peer reviewed (journal), or preprint / working paper", ["identite", "relue_par_pairs"]);
  // Ce qui fait le contexte et le regroupement des études : comparé quand le thème s'en sert.
  const ensemble = (l: LectureT, cle: string, f: (x: Record<string, unknown>) => string) => {
    const v = l.specifique?.[cle];
    return Array.isArray(v) ? [...new Set(v.map((x) => (x && typeof x === "object" ? normaliser(f(x as Record<string, unknown>)) : "")))].sort().join("; ") : "";
  };
  if (t.questions.some((q) => q.contexte === "pays")) {
    const pays = (l: LectureT) => ensemble(l, "competitions", (x) => String(x.pays ?? ""));
    ajouter("specifique.pays", "Countries of the competitions studied", pays(A), pays(B), { type: "valeur", chemin: ["specifique", "competitions"] });
  }
  if (t.theme.regles.regroupement === "competitions-saisons") {
    const couples = (l: LectureT) => ensemble(l, "saisons", (x) => `${x.competition ?? ""} ${x.saison ?? ""}`);
    ajouter("specifique.saisons", "Competitions and seasons studied", couples(A), couples(B), { type: "valeur", chemin: ["specifique", "saisons"] });
  }

  ajouter("anomalies.nombre", "Number of anomalies found in the paper", A.anomalies.length, B.anomalies.length, { type: "anomalies" });
  valeur("donnees-code.donnees", "Data shared", ["donnees_code", "donnees"]);
  valeur("donnees-code.code", "Code shared", ["donnees_code", "code"]);
  valeur("donnees-code.preenregistrement", "Pre-registration", ["donnees_code", "preenregistrement"]);
  valeur("replication.statut", "Replicated or recalculated", ["replication", "statut"]);

  return { points, desaccords: points.filter((p) => !p.accord) };
}

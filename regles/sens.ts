/**
 * Règle publique du sens d'un résultat (docs/plateforme/conception.md, point 3.1).
 * Entrée : les champs recopiés par l'agent. Sortie : baisse, hausse, pas-d-effet, mitige ou indetermine,
 * avec la raison en clair et, le cas échéant, une anomalie possible à envoyer à un humain.
 */
import type { z } from "zod";
import type { Resultat } from "../schemas/fiche.ts";

export const VERSION_REGLE_SENS = "1.4";

export type Sens = "baisse" | "hausse" | "pas-d-effet" | "mitige" | "indetermine";
export type SensCalcule = { sens: Sens; raison: string; anomalie?: string };
type ResultatT = z.infer<typeof Resultat>;

/** Lit un nombre recopié (« 0.92 », « 0,92 », « −0.03 », « 1,240 »). Renvoie null si ce n'est pas un nombre. */
export function lireNombre(v: string | undefined): number | null {
  if (!v || v === "non-rapporte") return null;
  let t = v.trim().replace(/[−–]/g, "-").replace(/\s/g, "").replace(/^\+/, "");
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(t)) t = t.replace(/,/g, ""); // séparateur de milliers
  else if (/^-?\d+,\d+$/.test(t)) t = t.replace(",", "."); // virgule décimale
  return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null;
}

const INVERSE: Record<Sens, Sens> = { baisse: "hausse", hausse: "baisse", "pas-d-effet": "pas-d-effet", mitige: "mitige", indetermine: "indetermine" };

/**
 * Sens d'un seul résultat. Les chiffres sont lus tels que publiés ; si une valeur plus grande n'est PAS
 * favorable (valeur_haute_favorable : « non »), le sens est retourné, pour qu'il se lise toujours du côté
 * « favorable » défini par la question.
 */
export function sensDuResultat(r: ResultatT): SensCalcule {
  // Résumé sans chiffre : le sens dit par les auteurs, déjà exprimé avec les mots de la question.
  if (r.dit_en_mots) return { sens: r.dit_en_mots, raison: "said in words by the authors, without a figure in the abstract" };
  const s = sensBrut(effetOriente(r));
  if (r.valeur_haute_favorable !== "non" || (s.sens !== "baisse" && s.sens !== "hausse")) return s;
  return { ...s, sens: INVERSE[s.sens], raison: `${s.raison}; a lower value is the favourable side, so the direction is read the other way` };
}

/**
 * L'effet remis dans le sens « A comparé à B » (A moins B, ou A sur B), sans toucher à la fiche :
 * l'agent recopie l'effet tel que publié et dit comment il se lit (lecture_effet).
 */
export function effetOriente(r: ResultatT): ResultatT {
  if (r.effet === "non-rapporte" || !r.lecture_effet || r.lecture_effet === "a-moins-b" || r.lecture_effet === "a-sur-b") return r;
  const e = r.effet;
  const [v, bas, haut] = [lireNombre(e.valeur), lireNombre(e.marge_basse), lireNombre(e.marge_haute)];
  const ecrire = (x: number | null, brut: string) => (x === null ? brut : String(Number(x.toPrecision(12))));
  if (r.lecture_effet === "b-sur-a") {
    const inv = (x: number | null) => (x === null || x === 0 ? null : 1 / x);
    return { ...r, effet: { ...e, nature: "rapport", valeur: ecrire(inv(v), e.valeur), marge_basse: ecrire(inv(haut), e.marge_haute), marge_haute: ecrire(inv(bas), e.marge_basse) } };
  }
  // b-moins-a, ou une baisse écrite sans signe : A moins B est l'opposé du chiffre publié.
  const neg = (x: number | null) => (x === null ? null : -x);
  return { ...r, effet: { ...e, nature: "difference", valeur: ecrire(neg(v), e.valeur), marge_basse: ecrire(neg(haut), e.marge_haute), marge_haute: ecrire(neg(bas), e.marge_basse) } };
}

function sensBrut(r: ResultatT): SensCalcule {
  const effet = r.effet === "non-rapporte" ? null : r.effet;
  const point = effet?.nature === "difference" ? 0 : 1;
  const valeur = lireNombre(effet?.valeur);
  const bas = lireNombre(effet?.marge_basse);
  const haut = lireNombre(effet?.marge_haute);
  const margeConnue = bas !== null && haut !== null;
  const contientPoint = margeConnue && bas! <= point && point <= haut!;
  const cote = (): "baisse" | "hausse" => (haut! < point ? "baisse" : "hausse");
  const sig = r.significatif_selon_auteurs;

  if (sig === "oui") {
    if (margeConnue) {
      if (!contientPoint) return { sens: cote(), raison: "significant, and the whole margin is on one side" };
      return {
        sens: "indetermine",
        raison: "said to be significant, but the margin includes no difference",
        anomalie: "The authors call the result significant, but its margin of uncertainty includes no difference.",
      };
    }
    if (valeur !== null && valeur !== point) return { sens: valeur < point ? "baisse" : "hausse", raison: "significant; no margin published, so the published effect is used" };
    const a = lireNombre(r.groupe_a.valeur);
    const b = lireNombre(r.groupe_b.valeur);
    if (a !== null && b !== null && a !== b) return { sens: a < b ? "baisse" : "hausse", raison: "significant; no margin published, so the two published values are compared" };
    if (a !== null && b !== null) return { sens: "indetermine", raison: "said to be significant, but both groups have the same value", anomalie: "The authors call the result significant, but both groups have the same published value." };
    return { sens: "indetermine", raison: "significant, but neither an effect nor the two values are published" };
  }
  if (sig === "non") {
    if (margeConnue && !contientPoint)
      return { sens: "pas-d-effet", raison: "the authors say not significant", anomalie: "The authors call the result not significant, but its margin of uncertainty excludes no difference." };
    return { sens: "pas-d-effet", raison: margeConnue ? "not significant, and the margin includes no difference" : "the authors say not significant" };
  }
  // non testé ou non rapporté : on ne peut s'appuyer que sur la marge publiée
  if (margeConnue) return contientPoint ? { sens: "pas-d-effet", raison: "not tested, and the margin includes no difference" } : { sens: cote(), raison: "not tested, but the whole margin is on one side" };
  return { sens: "indetermine", raison: "not tested and no margin published" };
}

export type ReglesQuestion = { mesures?: { principale: string; repli?: string[] } };

/**
 * Une ligne par comparaison : quand une étude compare A à plusieurs groupes B (même mesure, même portée),
 * seule compte celle que les auteurs donnent comme principale, sinon celle dont le groupe B est le plus grand.
 */
function uneComparaison(r: ResultatT[]): ResultatT[] {
  const parPortee = new Map<string, ResultatT[]>();
  for (const x of r) parPortee.set(x.portee, [...(parPortee.get(x.portee) ?? []), x]);
  return [...parPortee.values()].flatMap((g) => {
    if (g.length < 2 || !g.some((x) => x.comparaison_principale !== undefined)) return g;
    const principales = g.filter((x) => x.comparaison_principale === "oui");
    if (principales.length) return principales.slice(0, 1);
    const taille = (x: ResultatT) => lireNombre(x.groupe_b.effectif) ?? -1;
    const max = Math.max(...g.map(taille));
    return max < 0 ? g : g.filter((x) => taille(x) === max).slice(0, 1);
  });
}

/** Résultats globaux s'il y en a (les sous-groupes sont affichés, mais ne rendent pas l'étude « mitigée »). */
function globauxDabord(r: ResultatT[]): ResultatT[] {
  const globaux = r.filter((x) => x.niveau === "global");
  return uneComparaison(globaux.length ? globaux : r);
}

/**
 * Les mesures de repli, une par une : dans l'ordre déclaré par la question, puis (pour une mesure dont le
 * nom ne correspond à aucun repli déclaré) dans l'ordre de la fiche. Deux replis ne sont jamais mélangés.
 */
function replisDansLOrdre(r: ResultatT[], declares: string[]): ResultatT[][] {
  const nom = (x: string) => x.trim().toLowerCase().replace(/\s+/g, " ");
  const parMesure = new Map<string, ResultatT[]>();
  for (const x of r) parMesure.set(nom(x.mesure), [...(parMesure.get(nom(x.mesure)) ?? []), x]);
  const ordre = declares.map(nom);
  const rang = (m: string) => { const i = ordre.indexOf(m); return i < 0 ? ordre.length : i; };
  return [...parMesure].sort(([a], [b]) => rang(a) - rang(b)).map(([, g]) => g);
}

/**
 * Les résultats d'une étude qui font son sens pour une question.
 * Si la question déclare ses mesures : la mesure principale si elle donne un sens (un test ou une marge),
 * sinon la première mesure de repli qui en donne un (dans l'ordre déclaré par la question), sinon le test des auteurs (role_mesure « test-auteurs ») ;
 * à défaut, la principale (le sens reste indéterminé). Les mesures secondaires ne comptent jamais.
 * Sans rôle indiqué, un résultat compte comme mesure principale.
 */
export function resultatsRetenus(resultats: ResultatT[], q: ReglesQuestion = {}): ResultatT[] {
  if (!q.mesures) return globauxDabord(resultats);
  const ordre = [
    resultats.filter((x) => (x.role_mesure ?? "principale") === "principale"),
    ...replisDansLOrdre(resultats.filter((x) => x.role_mesure === "repli"), q.mesures.repli ?? []),
    resultats.filter((x) => x.role_mesure === "test-auteurs"),
  ].map(globauxDabord).filter((g) => g.length);
  return ordre.find((g) => sensDeLEtude(g).sens !== "indetermine") ?? ordre[0] ?? [];
}

/**
 * Sens d'une étude pour une question : si l'étude publie plusieurs résultats pour la même question
 * (groupes, championnats, mesures) et qu'ils vont dans des sens différents, l'étude est « mitigée ».
 */
export function sensDeLEtude(resultats: ResultatT[]): SensCalcule & { details: SensCalcule[] } {
  const details = resultats.map(sensDuResultat);
  const connus = [...new Set(details.map((d) => d.sens).filter((s) => s !== "indetermine"))];
  const anomalie = details.find((d) => d.anomalie)?.anomalie;
  if (connus.length === 0) return { sens: "indetermine", raison: details[0]?.raison ?? "no result", anomalie, details };
  if (connus.length > 1) return { sens: "mitige", raison: "different directions depending on the group or measure", anomalie, details };
  const d = details.find((x) => x.sens === connus[0])!;
  return { sens: connus[0], raison: d.raison, anomalie, details };
}

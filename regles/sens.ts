/**
 * Règle publique du sens d'un résultat (docs/plateforme/conception.md, point 3.1).
 * Entrée : les champs recopiés par l'agent. Sortie : baisse, hausse, pas-d-effet, mitige ou indetermine,
 * avec la raison en clair et, le cas échéant, une anomalie possible à envoyer à un humain.
 */
import type { z } from "zod";
import type { Resultat } from "../schemas/fiche.ts";

export const VERSION_REGLE_SENS = "1.1";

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
  const s = sensBrut(r);
  if (r.valeur_haute_favorable !== "non" || (s.sens !== "baisse" && s.sens !== "hausse")) return s;
  return { ...s, sens: INVERSE[s.sens], raison: `${s.raison}; a lower value is the favourable side, so the direction is read the other way` };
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

export type ReglesQuestion = { mesures?: { principale: string } };

/**
 * Les résultats d'une étude qui font son sens pour une question :
 * 1. si la question déclare ses mesures : ceux de la mesure principale, sinon ceux d'une mesure de repli
 *    (les mesures secondaires sont affichées, jamais comptées) ; sans rôle indiqué, un résultat compte
 *    comme mesure principale ;
 * 2. puis, si l'étude publie un résultat global, seuls les résultats globaux (les sous-groupes sont
 *    affichés, mais ne rendent pas l'étude « mitigée »).
 */
export function resultatsRetenus(resultats: ResultatT[], q: ReglesQuestion = {}): ResultatT[] {
  let r = resultats;
  if (q.mesures) {
    const principale = r.filter((x) => (x.role_mesure ?? "principale") === "principale");
    r = principale.length ? principale : r.filter((x) => x.role_mesure === "repli");
  }
  const globaux = r.filter((x) => x.niveau === "global");
  return globaux.length ? globaux : r;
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

/**
 * Règlement des désaccords et fabrication de la fiche finale (docs/plateforme/conception.md, points 4.2 à 4.4).
 *
 * 1. Sans désaccord, la fiche est fabriquée à partir des deux lectures.
 * 2. Sinon, une 3e lecture répond aux seuls points en désaccord : si elle rejoint A ou B, le point est réglé.
 * 3. Si elle diffère des deux, un humain tranche ; sa décision et sa raison sont publiées sur la fiche.
 */
import { noteGlobale } from "../../regles/qualite.ts";
import { Fiche, type DecisionT, type FicheT, type LectureCT, type LectureT } from "../../schemas/index.ts";
import type { ThemeCharge } from "../themes.ts";
import { comparer, normaliserValeur, type Chemin, type Point } from "./comparer.ts";

type Gagnant = "A" | "B" | "C";
export type Reglement = { point: Point; gagnant: Gagnant; valeur: string; texte: string };

export type Issue =
  | { statut: "fiche"; fiche: FicheT; reglements: Reglement[]; pointsCompares: number }
  | { statut: "attente-3e-lecture"; points: Point[] }
  | { statut: "attente-arbitrage"; points: { point: Point; c: string }[] };

const MOTS: Record<string, string> = { bon: "Good", moyen: "Moderate", faible: "Low", oui: "Yes", non: "No", "non-rapporte": "not reported", "non-teste": "not tested", present: "present", absent: "absent", integral: "full text", "resume-seulement": "abstract only" };
const EN_MOTS: Record<string, string> = { baisse: "lower", hausse: "higher", "pas-d-effet": "no clear difference", mitige: "it depends" };
const aff = (v: string) => MOTS[v] ?? EN_MOTS[v] ?? v;

/** Règle chaque désaccord avec la 3e lecture, puis avec les décisions humaines. */
export function regler(desaccords: Point[], C?: LectureCT, decisions: DecisionT[] = []): { reglements: Reglement[]; sansC: Point[]; arbitrage: { point: Point; c: string }[] } {
  const reglements: Reglement[] = [];
  const sansC: Point[] = [];
  const arbitrage: { point: Point; c: string }[] = [];
  for (const p of desaccords) {
    const rep = C?.reponses.find((r) => r.point === p.cle);
    if (!rep) { sansC.push(p); continue; }
    const c = rep.valeur;
    const avis = `A: ${aff(p.a)}, B: ${aff(p.b)}`;
    if (normaliserValeur(c) === normaliserValeur(p.a)) reglements.push({ point: p, gagnant: "A", valeur: p.a, texte: `Reading C: ${aff(c)} (${avis})` });
    else if (normaliserValeur(c) === normaliserValeur(p.b)) reglements.push({ point: p, gagnant: "B", valeur: p.b, texte: `Reading C: ${aff(c)} (${avis})` });
    else {
      const d = decisions.find((x) => x.point === p.cle);
      if (!d) { arbitrage.push({ point: p, c }); continue; }
      const valeur = d.choix === "A" ? p.a : d.choix === "B" ? p.b : c;
      reglements.push({ point: p, gagnant: d.choix, valeur, texte: `Human decision: ${aff(valeur)}, because ${d.raison.replace(/\.$/, "")} (${avis}, C: ${aff(c)})` });
    }
  }
  return { reglements, sansC, arbitrage };
}

function ecrire(objet: Record<string | number, unknown>, chemin: Chemin, valeur: unknown) {
  let o = objet;
  for (const k of chemin.slice(0, -1)) o = o[k] as Record<string | number, unknown>;
  // Un champ facultatif que la lecture retenue n'a pas rempli reste absent.
  if (valeur === "") delete o[chemin.at(-1)!];
  else o[chemin.at(-1)!] = valeur;
}

export type Entree = {
  theme: ThemeCharge;
  A: LectureT;
  B: LectureT;
  C?: LectureCT;
  decisions?: DecisionT[];
  /** Bilan des contrôles de citations des lectures (toutes doivent avoir été retrouvées). */
  citations: { trouvees: number; total: number };
  date: string;
  /** La fiche déjà publiée, si on la refabrique : on garde son numéro de version, son suivi et son historique. */
  precedente?: FicheT;
};

/** Compare, règle et fabrique la fiche finale ; ou dit ce qu'il manque (3e lecture, décision humaine). */
export function fabriquerFiche(e: Entree): Issue {
  const { A, B, C } = e;
  if (A.tracabilite.compte === B.tracabilite.compte || (C && [A.tracabilite.compte, B.tracabilite.compte].includes(C.tracabilite.compte)))
    throw new Error("the same person did two readings of this study");
  const { points, desaccords } = comparer(A, B, e.theme);
  const { reglements, sansC, arbitrage } = regler(desaccords, C, e.decisions);
  if (sansC.length) return { statut: "attente-3e-lecture", points: sansC };
  if (arbitrage.length) return { statut: "attente-arbitrage", points: arbitrage };
  for (const r of reglements) if (r.gagnant === "C" && (r.point.cible.type === "anomalies" || r.point.cible.type === "presence" || (r.point.cible.type === "valeur" && r.point.cible.chemin[0] === "specifique")))
    throw new Error(`${r.point.cle}: the human decision must choose reading A or B for this point`);

  const { tracabilite: _a, ...corpsA } = structuredClone(A);
  const corps = corpsA as Record<string, unknown> & typeof corpsA;
  const gagnant = (cle: string) => reglements.find((r) => r.point.cle === cle);

  // Valeurs simples
  for (const r of reglements)
    if (r.point.cible.type === "valeur") ecrire(corps, r.point.cible.chemin, r.gagnant === "C" ? r.valeur : lireValeur(r.gagnant === "B" ? B : A, r.point.cible.chemin, r.valeur));

  // Résultats : on part de la lecture qui l'emporte sur au moins un point (avec sa citation), puis on applique chaque point.
  const resultats: LectureT["resultats"] = [];
  const presence = (qui: "A" | "B", index: number) => reglements.find((r) => r.point.cible.type === "presence" && r.point.cible.qui === qui && r.point.cible.index === index);
  A.resultats.forEach((ra, i) => {
    const pts = points.filter((p) => p.cible.type === "resultat" && p.cible.ia === i);
    if (pts.length === 0) {
      const pr = presence("A", i);
      if (pr && pr.valeur === "present") resultats.push(structuredClone(ra));
      return;
    }
    const ib = (pts[0].cible as { ib: number }).ib;
    const regles = pts.map((p) => gagnant(p.cle)).filter((r): r is Reglement => !!r);
    const base = structuredClone(regles.some((r) => r.gagnant === "B") ? B.resultats[ib] : ra);
    // Un effet « non rapporté » l'emporte en bloc ; sinon on part d'un effet complet avant d'appliquer un point.
    if (regles.some((r) => (r.point.cible as { chemin: Chemin }).chemin[0] === "effet" && normaliserValeur(r.valeur) === "non-rapporte")) base.effet = "non-rapporte";
    else if (typeof base.effet === "string" && regles.some((r) => (r.point.cible as { chemin: Chemin }).chemin[0] === "effet"))
      base.effet = structuredClone([ra, B.resultats[ib]].find((x) => typeof x.effet !== "string")!.effet);
    for (const r of regles) {
      const ch = (r.point.cible as { chemin: Chemin }).chemin;
      if (ch[0] === "effet" && typeof base.effet === "string") continue;
      ecrire(base as unknown as Record<string, unknown>, ch, r.valeur);
    }
    resultats.push(base);
  });
  B.resultats.forEach((rb, j) => {
    const pr = presence("B", j);
    if (pr && pr.valeur === "present") resultats.push(structuredClone(rb));
  });
  corps.resultats = resultats;

  // Critères de qualité : la lecture gagnante donne la note, la justification et la citation.
  for (const r of reglements) {
    if (r.point.cible.type !== "critere") continue;
    const id = r.point.cible.critere;
    const i = corps.qualite.criteres.findIndex((c) => c.critere === id);
    let nouveau;
    if (r.gagnant === "C") {
      const rep = C!.reponses.find((x) => x.point === r.point.cle)!;
      nouveau = { critere: id, note: r.valeur as "bon", justification: `Rating from the third reading: ${r.texte}.`, citation: rep.citation };
    } else nouveau = structuredClone((r.gagnant === "B" ? B : A).qualite.criteres.find((c) => c.critere === id)!);
    if (i >= 0) corps.qualite.criteres[i] = nouveau;
    else corps.qualite.criteres.push(nouveau);
  }
  // Note globale : calculée par la règle du thème quand il en déclare une (qualite.yaml, globale).
  // Une étude lue sur son résumé n'est pas évaluée.
  const globale = corps.acces.texte === "resume-seulement" ? "non-evaluee" : noteGlobale(corps.qualite.criteres, e.theme.qualite.globale, corps.qualite.globale ?? B.qualite.globale);
  if (globale) (corps.qualite as { globale?: FicheT["qualite"]["globale"] }).globale = globale;
  const anomalies = gagnant("anomalies.nombre");
  if (anomalies?.gagnant === "B") corps.anomalies = structuredClone(B.anomalies);

  const statut = reglements.some((r) => r.texte.startsWith("Human decision")) ? "tranchee-humain" : reglements.length ? "verifiee-3e-lecture" : "verifiee-2-lectures";
  const lectures = [A.tracabilite, B.tracabilite, ...(C ? [C.tracabilite] : [])];
  const historique = e.precedente?.verification.historique ?? [
    { date: e.date, texte: `Record created by comparing readings A and B (${points.length} points, ${desaccords.length} in disagreement).` },
    ...(C ? [{ date: e.date, texte: `Reading C answered the ${desaccords.length} disputed ${desaccords.length === 1 ? "point" : "points"}.` }] : []),
  ];
  const fiche = Fiche.parse({
    ...corps,
    version_fiche: e.precedente?.version_fiche ?? 1,
    verification: {
      statut,
      lectures,
      points_compares: points.length,
      desaccords: reglements.map((r) => ({ point: r.point.cle, reglement: r.texte })),
      controles: { format: true, citations_trouvees: e.citations.trouvees, citations_total: e.citations.total },
      relue_au_hasard: e.precedente?.verification.relue_au_hasard ?? false,
      signalement_en_cours: e.precedente?.verification.signalement_en_cours ?? false,
      historique,
    },
    suivi_anomalies: e.precedente?.suivi_anomalies ?? corps.anomalies.map(() => ({ repere_le: e.date, auteurs_contactes_le: null, publication_prevue_le: null, reponse_des_auteurs: null, publiee: false })),
  });
  return { statut: "fiche", fiche, reglements, pointsCompares: points.length };
}

/** La valeur d'origine (avec son type) dans la lecture gagnante ; à défaut, la valeur texte. */
function lireValeur(l: LectureT, chemin: Chemin, repli: string): unknown {
  const v = chemin.reduce<unknown>((o, k) => (o as Record<string | number, unknown>)?.[k], l);
  return v === undefined ? repli : v;
}

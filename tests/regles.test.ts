import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { chargerTheme } from "../outils/themes.ts";
import { calculerVerdict, lireNombre, sensDeLEtude, sensDuResultat } from "../regles/index.ts";

const ESSAI = "themes/essai-etirements";
const base = JSON.parse(readFileSync(`${ESSAI}/fiches/okafor-2021.json`, "utf8"));
const { donnees } = chargerTheme(ESSAI);
const question = donnees!.questions.find((q) => q.id === "blessures-musculaires")!;

type R = (typeof base.resultats)[number];
const resultat = (o: Partial<R> & { effet?: unknown } = {}): R => ({ ...structuredClone(base.resultats[0]), ...o });
const effet = (valeur: string, bas: string, haut: string, nature = "rapport") => ({ type: "risk ratio", nature, valeur, marge_basse: bas, marge_haute: haut, niveau_marge: "95%" });
let n = 0;
const fiche = (o: { sens: "baisse" | "hausse" | "pas-d-effet"; qualite?: string; texte?: string; sport?: string; resultats?: R[] }) => {
  const f = structuredClone(base);
  f.etude = `etude-${++n}`;
  f.qualite.globale = o.qualite ?? "bon";
  f.acces.texte = o.texte ?? "integral";
  f.ce_qui_a_ete_etudie.sport = o.sport ?? "football";
  const e = { baisse: effet("0.7", "0.5", "0.9"), hausse: effet("1.4", "1.1", "1.8"), "pas-d-effet": effet("0.95", "0.7", "1.2") }[o.sens];
  f.resultats = o.resultats ?? [resultat({ question: "blessures-musculaires", effet: e, significatif_selon_auteurs: o.sens === "pas-d-effet" ? "non" : "oui" })];
  return f;
};

describe("lecture des nombres recopiés", () => {
  it("comprend les écritures courantes", () => {
    expect(lireNombre("0.92")).toBe(0.92);
    expect(lireNombre("0,92")).toBe(0.92);
    expect(lireNombre("−0.03")).toBe(-0.03);
    expect(lireNombre("+0.04")).toBe(0.04);
    expect(lireNombre("1,240")).toBe(1240);
    expect(lireNombre("non-rapporte")).toBeNull();
    expect(lireNombre("about 3")).toBeNull();
  });
});

describe("règle du sens", () => {
  it("significatif et marge entièrement sous 1 : baisse", () => {
    expect(sensDuResultat(resultat({ effet: effet("0.77", "0.61", "0.97"), significatif_selon_auteurs: "oui" })).sens).toBe("baisse");
  });
  it("une différence a son point de non-différence à 0, pas à 1", () => {
    expect(sensDuResultat(resultat({ effet: effet("0.04", "0.02", "0.06", "difference"), significatif_selon_auteurs: "oui" })).sens).toBe("hausse");
  });
  it("non significatif : pas d'effet net", () => {
    expect(sensDuResultat(resultat({ effet: effet("0.92", "0.70", "1.21"), significatif_selon_auteurs: "non" })).sens).toBe("pas-d-effet");
  });
  it("dit significatif alors que la marge contient 1 : indéterminé et anomalie possible", () => {
    const s = sensDuResultat(resultat({ effet: effet("0.9", "0.7", "1.1"), significatif_selon_auteurs: "oui" }));
    expect(s.sens).toBe("indetermine");
    expect(s.anomalie).toBeTruthy();
  });
  it("dit non significatif alors que la marge exclut 1 : pas d'effet, mais anomalie possible", () => {
    const s = sensDuResultat(resultat({ effet: effet("0.7", "0.5", "0.9"), significatif_selon_auteurs: "non" }));
    expect(s.sens).toBe("pas-d-effet");
    expect(s.anomalie).toBeTruthy();
  });
  it("significatif sans marge : compare les deux valeurs publiées (cas Duarte 2017)", () => {
    const s = sensDuResultat(resultat({ effet: "non-rapporte", significatif_selon_auteurs: "oui", groupe_a: { valeur: "0.12", unite: "" }, groupe_b: { valeur: "0.21", unite: "" } }));
    expect(s.sens).toBe("baisse");
  });
  it("pas testé et pas de marge : indéterminé", () => {
    expect(sensDuResultat(resultat({ effet: "non-rapporte", significatif_selon_auteurs: "non-teste" })).sens).toBe("indetermine");
  });
  it("pas testé mais marge entièrement d'un côté : on suit la marge (cas du public partiel)", () => {
    expect(sensDuResultat(resultat({ effet: effet("1.3", "1.1", "1.6"), significatif_selon_auteurs: "non-teste" })).sens).toBe("hausse");
  });
  it("une étude dont l'effet varie selon le championnat est mitigée (cas de l'essai du 07/12)", () => {
    const s = sensDeLEtude([
      resultat({ portee: "Bundesliga", effet: effet("0.7", "0.5", "0.9"), significatif_selon_auteurs: "oui" }),
      resultat({ portee: "Serie A", effet: effet("0.98", "0.8", "1.2"), significatif_selon_auteurs: "non" }),
    ]);
    expect(s.sens).toBe("mitige");
  });
});

describe("règle des verdicts", () => {
  it("aucune étude : pas étudié", () => {
    expect(calculerVerdict(question, []).verdict).toBe("pas-etudie");
  });
  it("seulement des études qui comptent moins : pas étudié, et elles sont signalées", () => {
    const v = calculerVerdict(question, [fiche({ sens: "baisse", qualite: "faible" }), fiche({ sens: "baisse", texte: "resume-seulement" })]);
    expect(v.verdict).toBe("pas-etudie");
    expect(v.moins).toBe(2);
    expect(v.pourquoi).toContain("counting less");
  });
  it("3 études d'accord dans 2 sports : solide", () => {
    const v = calculerVerdict(question, [fiche({ sens: "baisse" }), fiche({ sens: "baisse" }), fiche({ sens: "baisse", sport: "rugby" })]);
    expect(v.verdict).toBe("solide");
    expect(v.pourquoi).toBe("Solid: 3 studies that count fully agree (fewer injuries), across 2 different sports.");
  });
  it("3 études d'accord dans un seul sport : fragile", () => {
    expect(calculerVerdict(question, [fiche({ sens: "baisse" }), fiche({ sens: "baisse" }), fiche({ sens: "baisse" })]).verdict).toBe("fragile");
  });
  it("2 études d'accord dans 2 sports : fragile (moins de 3)", () => {
    expect(calculerVerdict(question, [fiche({ sens: "baisse" }), fiche({ sens: "baisse", sport: "rugby" })]).verdict).toBe("fragile");
  });
  it("3 bonnes études sans effet net, 2 sports : solide « pas d'effet »", () => {
    const v = calculerVerdict(question, [fiche({ sens: "pas-d-effet" }), fiche({ sens: "pas-d-effet" }), fiche({ sens: "pas-d-effet", sport: "rugby" })]);
    expect(v.verdict).toBe("solide");
    expect(v.sens).toBe("pas-d-effet");
  });
  it("une baisse et un « pas d'effet net » : contradictoire", () => {
    expect(calculerVerdict(question, [fiche({ sens: "baisse" }), fiche({ sens: "pas-d-effet" })]).verdict).toBe("contradictoire");
  });
  it("une étude faible ne fait jamais monter ni basculer un verdict", () => {
    const v = calculerVerdict(question, [fiche({ sens: "baisse" }), fiche({ sens: "baisse", sport: "rugby" }), fiche({ sens: "hausse", qualite: "faible" })]);
    expect(v.verdict).toBe("fragile");
  });
  it("une étude mitigée empêche « solide »", () => {
    const mitigee = fiche({ sens: "baisse", resultats: [resultat({ effet: effet("0.7", "0.5", "0.9"), significatif_selon_auteurs: "oui" }), resultat({ effet: effet("0.98", "0.8", "1.2"), significatif_selon_auteurs: "non" })] });
    const v = calculerVerdict(question, [fiche({ sens: "baisse" }), fiche({ sens: "baisse", sport: "rugby" }), fiche({ sens: "baisse" }), mitigee]);
    expect(v.verdict).toBe("fragile");
  });
  it("une correction humaine est affichée à côté du verdict calculé, jamais à sa place en silence", () => {
    const v = calculerVerdict(question, [fiche({ sens: "baisse" })], { verdict: "pas-etudie", raison: "The only study was later retracted." });
    expect(v.verdict).toBe("fragile");
    expect(v.correction).toEqual({ verdict: "pas-etudie", raison: "The only study was later retracted.", verdictCalcule: "fragile" });
  });
});

describe("thème d'essai : les verdicts affichés par la maquette", () => {
  const attendus: Record<string, string> = { sprint: "solide", entorses: "fragile", "blessures-musculaires": "contradictoire", femmes: "pas-etudie" };
  for (const q of donnees!.questions) {
    it(`${q.id} : ${attendus[q.id]}`, () => {
      expect(calculerVerdict(q, donnees!.fiches).verdict).toBe(attendus[q.id]);
    });
  }
});

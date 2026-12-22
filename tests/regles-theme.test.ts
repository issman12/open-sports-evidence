/**
 * Les règles qu'un thème peut activer (étape C8, demandées par le protocole « huis clos ») :
 * note globale calculée, sens favorable, mesure principale, résultat global, contexte = pays,
 * études sur les mêmes matchs, prépublications, codes d'exclusion, traductions.
 * Les autres thèmes gardent la règle commune : ces tests vérifient aussi qu'elle ne change pas.
 */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import { comparer } from "../outils/controles/comparer.ts";
import { controlerLecture } from "../outils/controles/format.ts";
import { chargerTheme } from "../outils/themes.ts";
import { calculerVerdict, memesMatchs, noteGlobale, resultatsRetenus, sensDeLEtude, sensDuResultat } from "../regles/index.ts";
import type { LectureT } from "../schemas/index.ts";
import { raisonExclusion } from "../site/src/lib/textes.ts";

const ESSAI = "themes/essai-etirements";
const base = JSON.parse(readFileSync(`${ESSAI}/fiches/okafor-2021.json`, "utf8"));
const { donnees } = chargerTheme(ESSAI);
const q0 = donnees!.questions.find((q) => q.id === "blessures-musculaires")!;
type R = (typeof base.resultats)[number];
const effet = (valeur: string, bas: string, haut: string) => ({ type: "rate ratio", nature: "rapport", valeur, marge_basse: bas, marge_haute: haut, niveau_marge: "95%" });
const BAISSE = effet("0.7", "0.5", "0.9"), HAUSSE = effet("1.4", "1.1", "1.8"), NUL = effet("0.95", "0.7", "1.2");
const res = (o: Partial<R> & { effet?: unknown } = {}): R => ({ ...structuredClone(base.resultats[0]), question: q0.id, effet: BAISSE, significatif_selon_auteurs: "oui", ...o });
let n = 0;
const fiche = (o: { resultats?: R[]; pays?: string[]; saisons?: [string, string][]; matchs?: number; relue?: "oui" | "non"; criteres?: Record<string, string>; globale?: string } = {}) => {
  const f = structuredClone(base);
  f.etude = `etude-${++n}`;
  f.resultats = o.resultats ?? [res()];
  f.specifique = { competitions: (o.pays ?? ["Germany"]).map((p, i) => ({ nom: `League ${p} ${i}`, pays: p })), saisons: (o.saisons ?? []).map(([competition, saison]) => ({ competition, saison })), matchs: { sans_public: o.matchs ?? 100 } };
  if (o.relue) f.identite.relue_par_pairs = o.relue;
  if (o.globale) f.qualite.globale = o.globale;
  if (o.criteres) f.qualite.criteres = Object.entries(o.criteres).map(([critere, note]) => ({ critere, note, justification: "for the test", citation: null }));
  return f;
};
const qPays = { ...q0, contexte: "pays", mesures: { principale: "points per game", repli: ["goal difference"], secondaires: [] } };

describe("note globale calculée (qualite.yaml, globale)", () => {
  const regle = { regle: "plus-basse" as const, exclus: ["transparence"] };
  it("le maillon le plus faible, sans les critères exclus", () => {
    expect(noteGlobale([{ critere: "taille", note: "bon" }, { critere: "h1", note: "moyen" }, { critere: "transparence", note: "faible" }], regle)).toBe("moyen");
    expect(noteGlobale([{ critere: "taille", note: "bon" }, { critere: "h3", note: "faible" }], regle)).toBe("faible");
    expect(noteGlobale([{ critere: "taille", note: "bon" }, { critere: "transparence", note: "faible" }], regle)).toBe("bon");
  });
  it("sans règle, la note de la lecture est gardée", () => {
    expect(noteGlobale([{ critere: "h3", note: "faible" }], undefined, "bon")).toBe("bon");
  });
  it("une étude « faible » par la règle compte moins, même si la lecture disait « bon »", () => {
    const v = calculerVerdict(q0, [fiche({ globale: "bon", criteres: { taille: "bon", h3: "faible" } })], undefined, { qualite: regle });
    expect(v.etudes[0]).toMatchObject({ qualite: "faible", comptePleinement: false, raisonsMoins: ["low quality"] });
  });
});

describe("sens d'une mesure (valeur_haute_favorable)", () => {
  it("une valeur plus grande non favorable retourne le sens, sans toucher aux chiffres", () => {
    expect(sensDuResultat(res({ effet: BAISSE })).sens).toBe("baisse");
    const s = sensDuResultat(res({ effet: BAISSE, valeur_haute_favorable: "non" }));
    expect(s.sens).toBe("hausse");
    expect(s.raison).toContain("read the other way");
    expect(sensDuResultat(res({ effet: NUL, significatif_selon_auteurs: "non", valeur_haute_favorable: "non" })).sens).toBe("pas-d-effet");
  });
});

describe("mesure principale et résultat global", () => {
  it("la mesure principale fait le sens ; une mesure secondaire jamais", () => {
    const r = resultatsRetenus([res({ role_mesure: "principale", effet: BAISSE }), res({ role_mesure: "secondaire", effet: HAUSSE })], qPays);
    expect(sensDeLEtude(r).sens).toBe("baisse");
  });
  it("sans mesure principale publiée, la mesure de repli", () => {
    const r = resultatsRetenus([res({ role_mesure: "repli", effet: HAUSSE }), res({ role_mesure: "secondaire", effet: BAISSE })], qPays);
    expect(sensDeLEtude(r).sens).toBe("hausse");
  });
  it("un résultat global fait le sens : des sous-groupes différents ne rendent pas l'étude mitigée", () => {
    const tous = [res({ niveau: "global", effet: BAISSE }), res({ niveau: "sous-groupe", effet: NUL, significatif_selon_auteurs: "non" })];
    expect(sensDeLEtude(resultatsRetenus(tous)).sens).toBe("baisse");
    expect(sensDeLEtude(tous).sens).toBe("mitige"); // règle commune, sans résultat global
    expect(sensDeLEtude(resultatsRetenus(tous.slice(1).concat(res({ niveau: "sous-groupe" })))).sens).toBe("mitige");
  });
});

describe("contexte = pays", () => {
  it("une étude sur plusieurs pays apporte tous ses pays", () => {
    const v = calculerVerdict(qPays, [fiche({ pays: ["Germany", "Italy"] }), fiche({ pays: ["Germany"] }), fiche({ pays: ["Germany"] })]);
    expect(v.contextes).toEqual(["Germany", "Italy"]);
    expect(v.verdict).toBe("solide");
    expect(v.pourquoi).toContain("2 different countries");
  });
  it("deux divisions du même pays : un seul contexte", () => {
    const v = calculerVerdict(qPays, [fiche({ pays: ["Germany", "Germany"] }), fiche({ pays: ["Germany"] }), fiche({ pays: ["Germany"] })]);
    expect(v.verdict).toBe("fragile");
    expect(v.pourquoi).toContain("single country");
  });
});

describe("études sur les mêmes matchs (regroupement)", () => {
  const o = { regles: { regroupement: "competitions-saisons" as const } };
  const s = (...x: string[]) => x.map((saison) => ["Bundesliga", saison] as [string, string]);
  it("plus de la moitié des couples de la plus petite en commun", () => {
    expect(memesMatchs(new Set(["a", "b"]), new Set(["a", "b", "c", "d"]))).toBe(true);
    expect(memesMatchs(new Set(["a", "b"]), new Set(["a", "c", "d"]))).toBe(false); // la moitié tout juste : non
  });
  it("comptent pour une, représentées par la meilleure (qualité, puis nombre de matchs)", () => {
    const a = fiche({ saisons: s("2019-20", "2020-21"), matchs: 300, pays: ["Germany"] });
    const b = fiche({ saisons: s("2019-20", "2020-21", "2021-22"), matchs: 500, pays: ["Germany"] });
    const c = fiche({ saisons: [["Serie A", "2019-20"]], pays: ["Italy"] });
    const v = calculerVerdict(qPays, [a, b, c], undefined, o);
    expect(v.pleinement).toBe(2);
    const enMoins = v.etudes.find((e) => e.etude === a.etude)!;
    expect(enMoins.comptePleinement).toBe(false);
    expect(enMoins.raisonsMoins[0]).toContain(`same matches as ${b.etude}`);
    expect(enMoins.groupe).toEqual([a.etude, b.etude]);
    // Sans la règle du thème, les trois comptent.
    expect(calculerVerdict(qPays, [a, b, c]).pleinement).toBe(3);
  });
  it("mêmes matchs, résultats différents : signalé", () => {
    const v = calculerVerdict(qPays, [fiche({ saisons: s("2019-20") }), fiche({ saisons: s("2019-20"), resultats: [res({ effet: NUL, significatif_selon_auteurs: "non" })] })], undefined, o);
    expect(v.etudes[0].anomalie).toContain("Same matches, different results");
  });
});

describe("prépublications (theme.yaml, regles.non_relues)", () => {
  it("comptent moins quand le thème le demande, et seulement alors", () => {
    const f = fiche({ relue: "non" });
    expect(calculerVerdict(q0, [f], undefined, { regles: { non_relues: "comptent-moins" } }).etudes[0].raisonsMoins).toEqual(["not peer reviewed"]);
    expect(calculerVerdict(q0, [f]).etudes[0].comptePleinement).toBe(true);
  });
});

describe("contrôles et comparaison avec les règles du thème", () => {
  const lecture = (): LectureT => JSON.parse(readFileSync(`${ESSAI}/lectures/okafor-2021/marie-d.json`, "utf8"));
  const themeAvec = () => {
    const t = structuredClone(donnees!);
    t.qualite.globale = { regle: "plus-basse", exclus: ["transparence"] };
    t.questions = t.questions.map((q) => (q.id === q0.id ? { ...q, mesures: { principale: "injuries", repli: [], secondaires: [] }, favorable: "means more injuries" } : q));
    return t;
  };
  it("la note globale n'est plus demandée ; le rôle de la mesure et le sens favorable le sont", () => {
    const l = lecture();
    delete (l.qualite as { globale?: string }).globale;
    const sans = controlerLecture(l, donnees!);
    expect(sans.problemes).toContain("qualite.globale: give the overall quality rating (bon, moyen or faible)");
    const r = controlerLecture(l, themeAvec());
    expect(r.problemes.some((p) => p.includes("globale"))).toBe(false);
    expect(r.problemes.some((p) => p.includes("role_mesure"))).toBe(true);
    expect(r.problemes.some((p) => p.includes("valeur_haute_favorable"))).toBe(true);
  });
  it("la note globale calculée n'est pas comparée ; les nouveaux champs le sont quand ils sont remplis", () => {
    const a = lecture(), b = lecture();
    b.qualite.globale = a.qualite.globale === "bon" ? "faible" : "bon";
    b.resultats[0].niveau = "sous-groupe";
    expect(comparer(a, b, donnees!).desaccords.map((d) => d.cle)).toContain("qualite.globale");
    const c = comparer(a, b, themeAvec());
    expect(c.desaccords.map((d) => d.cle)).toEqual([`resultats.${q0.id}.1.niveau`]);
  });
});

describe("codes d'exclusion et traductions", () => {
  it("un code doit être déclaré par le thème, et s'affiche en clair", () => {
    const dossier = mkdtempSync(join(tmpdir(), "ose-theme-"));
    const t = join(dossier, "essai-etirements");
    cpSync(ESSAI, t, { recursive: true });
    const etudes = parse(readFileSync(join(t, "etudes.yaml"), "utf8"));
    etudes.find((e: { statut: string }) => e.statut === "ecartee").raison_exclusion = "E2: a narrative review";
    writeFileSync(join(t, "etudes.yaml"), stringify(etudes));
    expect(chargerTheme(t).problemes.map((p) => p.message).join()).toContain("code d'exclusion inconnu « E2 »");
    const theme = parse(readFileSync(join(t, "theme.yaml"), "utf8"));
    theme.exclusions = { E2: "Review or opinion article" };
    writeFileSync(join(t, "theme.yaml"), stringify(theme));
    expect(chargerTheme(t).problemes).toEqual([]);
    rmSync(dossier, { recursive: true, force: true });
    expect(raisonExclusion("E2: a narrative review", { E2: "Review or opinion article" })).toBe("Review or opinion article (a narrative review)");
    expect(raisonExclusion("Review or opinion article", undefined)).toBe("Review or opinion article");
  });
  it("la traduction d'une citation n'est jamais cherchée dans l'article", async () => {
    const { listerCitations } = await import("../outils/controles/citations.ts");
    const l = JSON.parse(readFileSync(`${ESSAI}/lectures/okafor-2021/marie-d.json`, "utf8"));
    l.resultats[0].citation.traduction = "An English translation that is not in the paper.";
    expect(listerCitations(l).map((c) => c.texte)).not.toContain("An English translation that is not in the paper.");
  });
});

describe("C9 : choix de la mesure, sens publié, comparaison principale (retours du test huis clos)", () => {
  const sansTest = { effet: "non-rapporte" as const, significatif_selon_auteurs: "non-teste" as const };
  it("mesure principale sans test ni marge : la mesure de repli, puis le test des auteurs", () => {
    const principale = res({ role_mesure: "principale", ...sansTest });
    const repli = res({ role_mesure: "repli", effet: HAUSSE });
    const test = res({ role_mesure: "test-auteurs", effet: BAISSE });
    expect(sensDeLEtude(resultatsRetenus([principale, repli, test], qPays)).sens).toBe("hausse");
    expect(sensDeLEtude(resultatsRetenus([principale, test], qPays)).sens).toBe("baisse");
    expect(sensDeLEtude(resultatsRetenus([principale], qPays)).sens).toBe("indetermine");
    // La principale garde la priorité quand elle donne un sens.
    expect(sensDeLEtude(resultatsRetenus([res({ role_mesure: "principale", effet: NUL, significatif_selon_auteurs: "non" }), test], qPays)).sens).toBe("pas-d-effet");
  });
  it("deux mesures de repli : la première déclarée qui donne un sens, jamais un mélange", () => {
    const q = { mesures: { principale: "yellow cards", repli: ["fouls", "all cards"] } };
    const principale = res({ role_mesure: "principale", mesure: "yellow cards", ...sansTest });
    const fautes = res({ role_mesure: "repli", mesure: "Fouls", effet: BAISSE });
    const cartons = res({ role_mesure: "repli", mesure: "all cards", effet: NUL, significatif_selon_auteurs: "non" });
    expect(sensDeLEtude(resultatsRetenus([principale, cartons, fautes], q)).sens).toBe("baisse");
    expect(sensDeLEtude(resultatsRetenus([principale, cartons, { ...fautes, ...sansTest }], q)).sens).toBe("pas-d-effet");
  });
  it("lecture_effet : l'effet recopié tel quel est remis dans le sens A comparé à B", () => {
    const diff = (valeur: string, bas: string, haut: string) => ({ type: "difference", nature: "difference", valeur, marge_basse: bas, marge_haute: haut, niveau_marge: "95%" });
    // « avant moins après » = 0.3 [0.1 ; 0.5] : après (A) est plus bas que avant (B).
    expect(sensDuResultat(res({ effet: diff("0.3", "0.1", "0.5"), lecture_effet: "b-moins-a" })).sens).toBe("baisse");
    expect(sensDuResultat(res({ effet: diff("0.3", "0.1", "0.5") })).sens).toBe("hausse");
    // « une réduction de 1,47 tir » : une baisse écrite sans signe.
    expect(sensDuResultat(res({ effet: diff("1,47", "0.9", "2.0"), lecture_effet: "baisse-sans-signe" })).sens).toBe("baisse");
    // B sur A = 1.4 [1.1 ; 1.8] : A sur B est sous 1.
    expect(sensDuResultat(res({ effet: HAUSSE, lecture_effet: "b-sur-a" })).sens).toBe("baisse");
    // Avec le sens favorable, les deux règles se combinent.
    expect(sensDuResultat(res({ effet: diff("0.3", "0.1", "0.5"), lecture_effet: "b-moins-a", valeur_haute_favorable: "non" })).sens).toBe("hausse");
  });
  it("plusieurs groupes B : la comparaison principale, sinon le plus grand groupe B", () => {
    const vsPlein = res({ comparaison: "no fans vs full stadiums", effet: BAISSE, groupe_b: { valeur: "1.5", unite: "", effectif: "900" } });
    const vsPartiel = res({ comparaison: "no fans vs partial crowds", effet: NUL, significatif_selon_auteurs: "non", groupe_b: { valeur: "1.4", unite: "", effectif: "300" } });
    expect(sensDeLEtude(resultatsRetenus([{ ...vsPlein, comparaison_principale: "non-rapporte" }, { ...vsPartiel, comparaison_principale: "non-rapporte" }])).sens).toBe("baisse");
    expect(sensDeLEtude(resultatsRetenus([{ ...vsPlein, comparaison_principale: "non" }, { ...vsPartiel, comparaison_principale: "oui" }])).sens).toBe("pas-d-effet");
    expect(sensDeLEtude(resultatsRetenus([vsPlein, vsPartiel])).sens).toBe("mitige"); // sans le champ : règle commune
  });
});

describe("C9 : contrôles", () => {
  const themePays = () => {
    const t = structuredClone(donnees!);
    t.questions = t.questions.map((q) => ({ ...q, contexte: "pays" }));
    t.theme.regles.regroupement = "competitions-saisons";
    return t;
  };
  it("les champs « specifique » dont se servent les règles sont vérifiés", async () => {
    const { controlerSpecifique } = await import("../outils/controles/format.ts");
    expect(controlerSpecifique(undefined, donnees!)).toEqual([]); // thème sans ces règles : rien à vérifier
    expect(controlerSpecifique(undefined, themePays())[0]).toContain("specifique.competitions");
    const p = controlerSpecifique({ competitions: [{ nom: "Bundesliga", pays: "Germany" }], saisons: [{ competition: "1. Bundesliga", saison: "2019-20" }], matchs: { sans_public: "beaucoup" } }, themePays());
    expect(p.join("\n")).toContain('"1. Bundesliga" must be written exactly like a name in specifique.competitions');
    expect(p.join("\n")).toContain("specifique.matchs");
    expect(controlerSpecifique({ competitions: [{ nom: "Bundesliga", pays: "Germany" }], saisons: [{ competition: "Bundesliga", saison: "2019-20" }], matchs: { sans_public: 306, public_plein: "non-rapporte" } }, themePays())).toEqual([]);
  });
  it("les citations en plus sont cherchées dans l'article, comme les autres", async () => {
    const { listerCitations } = await import("../outils/controles/citations.ts");
    const l = JSON.parse(readFileSync(`${ESSAI}/lectures/okafor-2021/marie-d.json`, "utf8"));
    l.resultats[0].autres_citations = [{ texte: "A second sentence with the figures.", ou: "Table 2" }];
    expect(listerCitations(l).map((c) => c.champ)).toContain("resultats[0].autres_citations[0]");
  });
  it("lecture_effet doit aller avec la nature de l'effet", () => {
    const l = JSON.parse(readFileSync(`${ESSAI}/lectures/okafor-2021/marie-d.json`, "utf8"));
    l.resultats[0].lecture_effet = "b-moins-a"; // l'effet d'Okafor est un rapport
    expect(controlerLecture(l, donnees!).problemes.join()).toContain("does not match an effect of nature");
  });
});

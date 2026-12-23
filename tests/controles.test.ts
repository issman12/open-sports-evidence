/**
 * Tests des contrôles automatiques (étape C4) : citations, lecture des articles, format, comparaison,
 * règlement des désaccords, fabrication des fiches et tirage de la relecture.
 * Les lectures et les « articles » utilisés sont ceux du thème fictif.
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { LectureT } from "../schemas/index.ts";
import { texteDuHtml, texteDuPdf } from "../outils/controles/article.ts";
import { citationTrouvee, normaliser, preparerArticle, verifierCitations } from "../outils/controles/citations.ts";
import { apparier, comparer, normaliserValeur } from "../outils/controles/comparer.ts";
import { fabriquerFiche } from "../outils/controles/fiche.ts";
import { controlerLecture, controlerLectureC } from "../outils/controles/format.ts";
import { chargerLectures } from "../outils/controles/lectures.ts";
import { nombreARelire, tirerFiches } from "../outils/controles/tirage.ts";
import { chargerTheme } from "../outils/themes.ts";

const DOSSIER = join(process.cwd(), "themes", "essai-etirements");
const theme = chargerTheme(DOSSIER).donnees!;
const lectures = (etude: string) => chargerLectures(DOSSIER, theme, etude);
const article = (etude: string) => readFileSync(join(process.cwd(), "tests", "fixtures", "articles", `${etude}.txt`), "utf8");
const okafor = lectures("okafor-2021");
const A = okafor.A!;
const copie = (l: LectureT): LectureT => structuredClone(l);

describe("citations", () => {
  it("uniformise l'écriture d'un PDF sans toucher aux mots", () => {
    expect(normaliser("Static stretch-\ning “reduced” the risk ﬁve-fold: 0·92 (−0.3)")).toBe('static stretching "reduced" the risk five-fold: 0.92 (-0.3)');
  });
  it("retrouve une citation malgré les défauts d'extraction, mais pas une citation modifiée", () => {
    const a = preparerArticle("Injuries were self-\nreported via a weekly online questionnaire.");
    expect(citationTrouvee("Injuries were self-reported via a weekly online questionnaire.", a)).toBe(true);
    expect(citationTrouvee("Injuries were self-reported via a monthly online questionnaire.", a)).toBe(false);
    expect(citationTrouvee("Injuries were reported", a)).toBe(false);
  });
  it("trouve toutes les citations des lectures du thème fictif dans leur article", () => {
    for (const etude of ["brennan-2020", "duarte-2017", "ferreira-2018", "hamid-2022", "lindqvist-2019", "okafor-2021", "sato-2023"]) {
      const l = lectures(etude);
      for (const x of [l.A!, l.B!, ...(l.C ? [l.C] : [])]) expect(verifierCitations(x, article(etude)).manquantes, `${etude}/${x.tracabilite.compte}`).toEqual([]);
    }
  });
  it("signale une citation inventée, avec l'endroit de la lecture", () => {
    const l = copie(A);
    l.resultats[0].citation.texte = "Stretching halved the injury rate.";
    const b = verifierCitations(l, article("okafor-2021"));
    expect(b.trouvees).toBe(b.total - 1);
    expect(b.manquantes[0].champ).toBe("resultats[0].citation");
  });
});

/** Un PDF minimal écrit à la main : une page, une ligne de texte. */
function petitPdf(texte: string): Uint8Array {
  const flux = `BT /F1 12 Tf 72 720 Td (${texte}) Tj ET`;
  const objets = [
    "<< /Type /Catalog /Pages 2 0 R >>",
    "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>",
    `<< /Length ${flux.length} >>\nstream\n${flux}\nendstream`,
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
  ];
  let pdf = "%PDF-1.4\n";
  const positions: number[] = [];
  objets.forEach((o, i) => { positions.push(pdf.length); pdf += `${i + 1} 0 obj\n${o}\nendobj\n`; });
  const xref = pdf.length;
  pdf += `xref\n0 ${objets.length + 1}\n0000000000 65535 f \n${positions.map((p) => `${String(p).padStart(10, "0")} 00000 n \n`).join("")}`;
  pdf += `trailer\n<< /Size ${objets.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`;
  return new TextEncoder().encode(pdf);
}

describe("lecture des articles", () => {
  it("extrait le texte d'un PDF", async () => {
    const t = await texteDuPdf(petitPdf("No significant difference was observed."));
    expect(citationTrouvee("No significant difference was observed.", preparerArticle(t))).toBe(true);
  });
  it("garde le texte visible d'une page web", () => {
    const t = texteDuHtml("<html><script>var x='hidden'</script><p>Risk ratio 0&#183;92 &ndash; <b>95%</b> CI</p></html>");
    expect(t).not.toContain("hidden");
    expect(normaliser(t)).toContain("risk ratio 0.92 - 95% ci");
  });
});

describe("format d'une lecture", () => {
  it("accepte une lecture correcte", () => {
    expect(controlerLecture(A, theme).problemes).toEqual([]);
  });
  it("accepte une question du thème que le tri n'avait pas notée pour cette étude", () => {
    const l = copie(A) as Record<string, any>;
    l.resultats[0].question = "sprint";
    expect(controlerLecture(l, theme).problemes).toEqual([]);
  });
  it("dit quoi corriger, en anglais simple", () => {
    const l = copie(A) as Record<string, any>;
    l.resultats[0].question = "nage"; // pas une question du thème
    l.qualite.criteres = l.qualite.criteres.filter((c: { critere: string }) => c.critere !== "taille");
    l.tracabilite.version_protocole = "1.0";
    l.acces.url = null;
    const p = controlerLecture(l, theme).problemes.join("\n");
    expect(p).toContain('"nage" is not a question of this theme');
    expect(p).toContain('the criterion "taille" is missing');
    expect(p).toContain("the current one is 2.0");
    expect(p).toContain("acces.url");
  });
  it("garde valable une lecture déjà reçue quand le protocole change, si sa version a été publiée", () => {
    const l = copie(A) as Record<string, any>;
    const apres = { ...theme, theme: { ...theme.theme, version_protocole: "9.1", versions: [...theme.theme.versions, { version: "9.1", date: "2026-12-23", changements: "test" }] } };
    expect(controlerLecture(l, apres).problemes.join()).toContain("the current one is 9.1");
    expect(controlerLecture(l, apres, { recue: true }).problemes).toEqual([]);
    l.tracabilite.version_protocole = "7.7";
    expect(controlerLecture(l, apres, { recue: true }).problemes.join()).toContain("the current one is 9.1");
  });
  it("refuse un fichier qui ne suit pas le modèle", () => {
    const r = controlerLecture({ etude: "okafor-2021" }, theme);
    expect(r.ok).toBe(false);
    expect(r.problemes.length).toBeGreaterThan(3);
  });
  it("une 3e lecture ne répond qu'aux points demandés", () => {
    const p = controlerLectureC(okafor.C, theme, ["effectifs.analyses"]).problemes.join("\n");
    expect(p).toContain('"qualite.donnees-manquantes" was not a disputed point');
  });
});

describe("comparaison de deux lectures", () => {
  it("ne trouve aucun désaccord entre une lecture et elle-même", () => {
    expect(comparer(A, copie(A), theme).desaccords).toEqual([]);
  });
  it("ignore l'écriture des nombres et les textes libres, pas les chiffres", () => {
    expect(normaliserValeur("0,92")).toBe(normaliserValeur("0.92"));
    expect(normaliserValeur("21 %")).toBe(normaliserValeur("21%"));
    expect(normaliserValeur("−0.3")).toBe(normaliserValeur("-0.3"));
    const b = copie(A);
    b.resultats[0].comparaison = "Completely different wording of the comparison";
    b.qualite.criteres[0].justification = "Another justification.";
    expect(comparer(A, b, theme).desaccords).toEqual([]);
    b.resultats[0].effet = { ...(b.resultats[0].effet as object), valeur: "0.93" } as LectureT["resultats"][number]["effet"];
    expect(comparer(A, b, theme).desaccords.map((p) => p.cle)).toEqual(["resultats.blessures-musculaires.1.effet"]);
  });
  it("trouve les deux désaccords de l'exemple Okafor", () => {
    expect(comparer(A, okafor.B!, theme).desaccords.map((p) => p.cle)).toEqual(["effectifs.analyses", "qualite.donnees-manquantes"]);
  });
  it("apparie les résultats par leurs chiffres, même dans un autre ordre", () => {
    const r1 = A.resultats[0];
    const r2 = { ...structuredClone(r1), groupe_a: { valeur: "5", unite: "%" }, groupe_b: { valeur: "9", unite: "%" }, effet: "non-rapporte" as const };
    expect(apparier([r1, r2], [r2, r1]).paires).toEqual([[0, 1], [1, 0]]);
  });
  it("un résultat présent dans une seule lecture devient un point « présent / absent »", () => {
    const b = copie(A);
    b.resultats.push({ ...structuredClone(A.resultats[0]), mesure: "hamstring injuries", groupe_a: { valeur: "4", unite: "%" }, groupe_b: { valeur: "7", unite: "%" }, effet: "non-rapporte" });
    const d = comparer(A, b, theme).desaccords;
    expect(d.map((p) => [p.cle, p.a, p.b])).toEqual([["resultats.blessures-musculaires.seulement-b-1", "absent", "present"]]);
  });
});

describe("règlement des désaccords et fiche finale", () => {
  const citations = { trouvees: 1, total: 1 };
  it("sans 3e lecture, dit quels points lui envoyer", () => {
    const r = fabriquerFiche({ theme, A, B: okafor.B!, citations, date: "2026-12-09" });
    expect(r.statut).toBe("attente-3e-lecture");
  });
  it("avec la 3e lecture, règle les points et fabrique la fiche", () => {
    const r = fabriquerFiche({ theme, A, B: okafor.B!, C: okafor.C, citations, date: "2026-12-09" });
    if (r.statut !== "fiche") throw new Error(r.statut);
    expect(r.fiche.verification.statut).toBe("verifiee-3e-lecture");
    expect(r.fiche.ce_qui_a_ete_etudie.effectifs.analyses).toBe("384");
    expect(r.fiche.qualite.criteres.find((c) => c.critere === "donnees-manquantes")?.note).toBe("moyen");
    expect(r.fiche.verification.desaccords.map((d) => d.reglement)).toEqual(["Reading C: 384 (A: 410, B: 384)", "Reading C: Moderate (A: Low, B: Moderate)"]);
  });
  it("si la 3e lecture diffère des deux, attend un humain, puis applique sa décision", () => {
    const h = lectures("hamid-2022");
    const sans = fabriquerFiche({ theme, A: h.A!, B: h.B!, C: h.C, citations, date: "2026-12-09" });
    expect(sans.statut).toBe("attente-arbitrage");
    const avec = fabriquerFiche({ theme, A: h.A!, B: h.B!, C: h.C, decisions: h.decisions, citations, date: "2026-12-09" });
    if (avec.statut !== "fiche") throw new Error(avec.statut);
    expect(avec.fiche.verification.statut).toBe("tranchee-humain");
    expect(avec.fiche.verification.desaccords[0].reglement).toMatch(/^Human decision: Good, because/);
  });
  it("refuse deux lectures faites par la même personne", () => {
    const b = copie(okafor.B!);
    b.tracabilite.compte = A.tracabilite.compte;
    expect(() => fabriquerFiche({ theme, A, B: b, citations, date: "2026-12-09" })).toThrow(/same person/);
  });
  it("les fiches publiées du thème fictif correspondent exactement à leurs lectures", () => {
    for (const f of theme.fiches) {
      const l = lectures(f.etude);
      expect(l.problemes).toEqual([]);
      const r = fabriquerFiche({ theme, A: l.A!, B: l.B!, C: l.C, decisions: l.decisions, citations: f.verification.controles.citations_trouvees ? { trouvees: f.verification.controles.citations_trouvees, total: f.verification.controles.citations_total } : citations, date: "2026-12-09", precedente: f });
      if (r.statut !== "fiche") throw new Error(`${f.etude}: ${r.statut}`);
      expect(r.fiche).toEqual(f);
    }
  });
});

describe("tirage de la relecture au hasard", () => {
  it("une fiche sur 10, au moins 5 par thème", () => {
    expect([nombreARelire(3), nombreARelire(7), nombreARelire(50), nombreARelire(101)]).toEqual([3, 5, 5, 11]);
  });
  it("donne toujours le même résultat pour la même graine, et un autre pour une autre graine", () => {
    const fiches = Array.from({ length: 60 }, (_, i) => `etude-${i}`);
    expect(tirerFiches(fiches, "2026-12-09:abc")).toEqual(tirerFiches([...fiches].reverse(), "2026-12-09:abc"));
    expect(tirerFiches(fiches, "2026-12-09:abc")).not.toEqual(tirerFiches(fiches, "2026-12-09:abd"));
    expect(tirerFiches(fiches, "x")).toHaveLength(6);
  });
  it("compte les fiches déjà relues", () => {
    const fiches = ["a", "b", "c", "d", "e", "f", "g"];
    expect(tirerFiches(fiches, "x", ["a", "b"])).toHaveLength(3);
    expect(tirerFiches(fiches, "x", ["a", "b"])).not.toContain("a");
  });
});

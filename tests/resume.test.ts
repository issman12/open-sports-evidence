/**
 * Études lues sur leur résumé (plan validé par Guillaume le 23/12/2026) : obtenir le résumé, le contrôler, et
 * suivre une étude de bout en bout, de `ose book` à la fiche publiée. Études et résumés inventés.
 */
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { obtenirResume, resumeRepec, surResume } from "../outils/controles/resume.ts";
import { controlerLecture } from "../outils/controles/format.ts";
import { DepotSimule } from "../outils/guichet/depot.ts";
import { ETIQUETTES, lirePlace, type Ticket } from "../outils/guichet/places.ts";
import { commande, recevoir, synchroniserPlaces } from "../outils/guichet/robot.ts";
import { traiter } from "../outils/guichet/traitement.ts";
import { nouvellesCles } from "../outils/scelle/scelle.ts";
import { chargerTheme } from "../outils/themes.ts";
import { article, CODES, demarrer, envoyer, reserver, verifier, type Contexte } from "../ose/src/commandes.ts";
import { lireEtat } from "../ose/src/etat.ts";
import type { Plateforme } from "../ose/src/plateforme.ts";
import { calculerVerdict, sensDuResultat } from "../regles/index.ts";
import type { LectureT } from "../schemas/index.ts";

const T = "essai-etirements", ETUDE = "ahmed-2022";
const TITRE = "Pre-training stretching and muscle strains in amateur rugby league";
const PHRASE = "Stretching before training was followed by fewer muscle strains.";
const RESUME = `${TITRE}\n\nABSTRACT\nWe followed the amateur players of several made-up clubs over one full season. ${PHRASE} More research is needed.\n`;
const URL_RESUME = "https://openalex.org/W1";

describe("obtenir un résumé", () => {
  const etude = { titre: TITRE, resume_url: URL_RESUME };
  const mots = RESUME.split("ABSTRACT\n")[1].trim().split(" ");
  const repond = (corps: unknown, status = 200) => (async () => new Response(typeof corps === "string" ? corps : JSON.stringify(corps), { status })) as unknown as typeof fetch;
  const index = Object.fromEntries([...new Set(mots)].map((m) => [m, mots.flatMap((x, i) => (x === m ? [i] : []))]));
  it("OpenAlex : remet les mots dans l'ordre", async () => {
    const r = await obtenirResume(etude, repond({ title: TITRE, abstract_inverted_index: index }));
    expect(r).toMatchObject({ statut: "ok", texte: RESUME });
  });
  it("IDEAS (RePEc) : titre et résumé de la page", () => {
    expect(resumeRepec(`<TITLE>${TITRE}</TITLE><h2>Abstract</h2><div id="abstract-body">A &quot;test&quot; abstract.</div><div>Other</div>`)).toEqual({ titre: TITRE, resume: 'A "test" abstract.' });
  });
  it("Europe PMC : la notice demandée, sans balises", async () => {
    const r = await obtenirResume({ titre: TITRE, resume_url: "https://europepmc.org/article/PPR/PPR12" }, repond({ resultList: { result: [{ id: "PPR9", title: "Other" }, { id: "PPR12", title: TITRE, abstractText: `<h4>Aim</h4>${mots.join(" ")}` }] } }));
    expect(r).toMatchObject({ statut: "ok", texte: expect.stringContaining(PHRASE) });
  });
  it("refuse un autre article, un résumé absent, un site en panne", async () => {
    expect(await obtenirResume(etude, repond({ title: "Something else entirely about cycling", abstract_inverted_index: index }))).toMatchObject({ statut: "echec", raison: expect.stringContaining("title") });
    expect(await obtenirResume(etude, repond({ title: TITRE, abstract_inverted_index: null }))).toMatchObject({ statut: "echec", raison: "no abstract at this address" });
    expect(await obtenirResume(etude, repond("", 503))).toMatchObject({ statut: "echec", raison: "the site answered 503" });
  });
  it("une adresse de texte complet l'emporte sur le résumé", () => {
    expect(surResume(etude)).toBe(true);
    expect(surResume({ ...etude, texte_url: "https://example.org/a.pdf" })).toBe(false);
  });
});

let racine: string, maison: string, depot: DepotSimule, cles: { secrete: string; publique: string }, sortie: string[], texteComplet: boolean;
const heure = new Date("2026-12-23T10:00:00Z");
const fEtudes = () => join(racine, "themes", T, "etudes.yaml");
const place = (etude: string, lettre: string) => depot.tousLesTickets.map((t) => lirePlace(t)!).find((p) => p?.etude === etude && p.place === lettre);

class Simulee implements Plateforme {
  readonly compte: string;
  constructor(compte: string) { this.compte = compte; }
  async moi() { return this.compte; }
  places() { return depot.tickets(ETIQUETTES.place.nom); }
  async ticket(n: number): Promise<Ticket> { return structuredClone(depot.tousLesTickets.find((t) => t.numero === n)!); }
  async commenter(numero: number, texte: string) { await commande(depot, racine, { numero, auteur: this.compte, association: "NONE", texte, surPullRequest: false, estRobot: false }, heure); }
  async fichier(chemin: string) { return readFileSync(join(racine, chemin), "utf8"); }
  async envoyer(fichiers: Record<string, string>, titre: string) { return String(depot.ouvrirPR(this.compte, titre, fichiers)); }
}
const complet = `${TITRE}\n${"Filler sentence of the made-up paper. ".repeat(200)}\n${PHRASE}`;
const telecharger = async () => (texteComplet ? { statut: "ok" as const, texte: complet, format: "texte" as const } : { statut: "echec" as const, raison: "the site answered 403" });
const outils = { telecharger, catalogues: async () => ["https://example.org/a.pdf"], resumer: async () => ({ statut: "ok" as const, url: URL_RESUME, texte: RESUME }) };

/** Une personne : réserve, obtient le texte, remplit la fiche, contrôle, envoie ; puis le robot fait sa part. */
async function lire(compte: string, modifier: (l: LectureT) => void = () => {}): Promise<string[]> {
  process.env.OSE_HOME = join(maison, compte);
  const c: Contexte = { plateforme: new Simulee(compte), maintenant: () => heure, dire: (t) => sortie.push(t), attendre: async () => {}, ...outils };
  await demarrer(c, { programme: false });
  expect(await reserver(c, { payant: false })).toBe(CODES.ok);
  const e = lireEtat().en_cours!;
  expect(e.etude).toBe(ETUDE);
  expect(await article(c, {})).toBe(CODES.ok);
  const f = join(e.dossier, "lecture.json");
  const brut = JSON.parse(readFileSync(f, "utf8")) as LectureT;
  const modele = JSON.parse(readFileSync(join(process.cwd(), "tests", "fixtures", "lectures", `${ETUDE}.json`), "utf8")) as LectureT;
  const l: LectureT = { ...modele, acces: brut.acces };
  const { valeur_haute_favorable: _v, lecture_effet: _l, autres_citations: _a, ...r } = l.resultats[0];
  const citation = { texte: PHRASE, ou: "Abstract" };
  l.anomalies = [];
  if (brut.acces.texte === "resume-seulement") {
    l.qualite = brut.qualite;
    l.resultats = [{ ...r, groupe_a: { valeur: "non-rapporte", unite: "" }, groupe_b: { valeur: "non-rapporte", unite: "" }, effet: "non-rapporte", significatif_selon_auteurs: "non-rapporte", dit_en_mots: "baisse", citation }];
  } else { l.resultats = [{ ...r, citation }]; for (const x of l.qualite.criteres) x.citation = null; }
  modifier(l);
  writeFileSync(f, JSON.stringify(l));
  const code = await verifier(c, { agent: "Claude Code", modele: "test-model" });
  expect(code, sortie.join("\n")).toBe(CODES.ok);
  expect(await envoyer(c, { oui: true })).toBe(CODES.ok);
  const pr = depot.prs.at(-1)!;
  expect(await recevoir(depot, racine, pr.numero, heure)).toBe("fusionnee");
  for (const [chemin, contenu] of Object.entries(pr.fichiers)) { mkdirSync(join(racine, chemin, ".."), { recursive: true }); writeFileSync(join(racine, chemin), contenu); }
  return traiter({ racine, depot, cleSecrete: cles.secrete, maintenant: heure, ...outils });
}

beforeEach(async () => {
  racine = mkdtempSync(join(tmpdir(), "ose-resume-")); maison = mkdtempSync(join(tmpdir(), "ose-maison-"));
  cpSync(join(process.cwd(), "themes", T), join(racine, "themes", T), { recursive: true });
  cpSync(join(process.cwd(), "schemas"), join(racine, "schemas"), { recursive: true });
  rmSync(join(racine, "themes", T, "lectures", ETUDE), { recursive: true, force: true });
  // Le thème d'essai devient un thème « réel » : Ahmed 2022 n'a qu'un résumé.
  const f = join(racine, "themes", T, "theme.yaml");
  writeFileSync(f, readFileSync(f, "utf8").replace("fictif: true", "fictif: false"));
  writeFileSync(fEtudes(), readFileSync(fEtudes(), "utf8").replace(/^ {2}article_essai: .*\n/gm, "").replace(`- id: ${ETUDE}\n`, `- id: ${ETUDE}\n  resume_url: ${URL_RESUME}\n`));
  cles = await nouvellesCles();
  mkdirSync(join(racine, "cles")); writeFileSync(join(racine, "cles", "lectures.age.pub"), cles.publique + "\n");
  depot = new DepotSimule(); sortie = []; texteComplet = false;
});
afterEach(() => { for (const d of [racine, maison]) rmSync(d, { recursive: true, force: true }); delete process.env.OSE_HOME; });

/** Les autres études du thème sont terminées : c'est le tour des résumés. */
const autresTerminees = () => writeFileSync(fEtudes(), readFileSync(fEtudes(), "utf8").split(/^(?=- id: )/m).map((b) => (b.startsWith(`- id: ${ETUDE}\n`) ? b : b.replace("statut: retenue", "statut: ecartee\n  raison_exclusion: E3 for the test"))).join(""));

describe("une étude lue sur son résumé, de bout en bout", () => {
  it("ses places n'arrivent qu'après toutes les autres études", async () => {
    await synchroniserPlaces(depot, racine);
    expect(place("nakamura-2024", "A")).toBeDefined();
    expect(place(ETUDE, "A")).toBeUndefined();
    autresTerminees();
    await synchroniserPlaces(depot, racine);
    expect(place(ETUDE, "A")).toMatchObject({ resume: true, acces: "libre" });
  });
  it("deux lectures d'accord donnent une fiche « résumé seulement », non évaluée, qui ne fait pas de verdict", async () => {
    autresTerminees(); await synchroniserPlaces(depot, racine);
    expect(await lire("marie-d")).toEqual([`✓ ${T}/${ETUDE}: reading A by marie-d accepted`]);
    expect(sortie.join("\n")).toContain("ABSTRACT ONLY");
    texteComplet = true; // la seconde lecture suit la première, même si un texte apparaît entre-temps
    expect((await lire("samir-b")).at(-1)).toContain("record published");
    const fiche = JSON.parse(readFileSync(join(racine, "themes", T, "fiches", `${ETUDE}.json`), "utf8"));
    expect(fiche.qualite).toEqual({ module: "", criteres: [], globale: "non-evaluee" });
    expect(fiche.resultats[0].dit_en_mots).toBe("baisse");
    expect(sensDuResultat(fiche.resultats[0]).sens).toBe("baisse");
    const { donnees } = chargerTheme(join(racine, "themes", T));
    const q = donnees!.questions.find((x) => x.id === fiche.resultats[0].question)!;
    expect(calculerVerdict(q, [fiche])).toMatchObject({ verdict: "pas-etudie", pleinement: 0, moins: 1, etudes: [{ sens: "baisse", raisonsMoins: ["abstract only"] }] });
  });
  it("un texte complet trouvé d'abord est lu normalement, et noté", async () => {
    autresTerminees(); await synchroniserPlaces(depot, racine);
    texteComplet = true;
    expect(await lire("marie-d", (l) => { expect(l.acces.texte).toBe("integral"); })).toEqual([`✓ ${T}/${ETUDE}: reading A by marie-d accepted`]);
    expect(JSON.parse(readFileSync(join(racine, "themes", T, "lectures", ETUDE, "marie-d.recu.json"), "utf8")).texte).toBe("integral");
  });
  it("si une lecture porte sur le texte complet et l'autre sur le résumé, la place du résumé rouvre", async () => {
    autresTerminees(); await synchroniserPlaces(depot, racine);
    await lire("marie-d");
    // Le reçu de marie-d est illisible pour l'outil de samir-b : comme si les deux lisaient en même temps.
    const recu = join(racine, "themes", T, "lectures", ETUDE, "marie-d.recu.json");
    const contenu = readFileSync(recu, "utf8");
    texteComplet = true;
    const lireFichier = Simulee.prototype.fichier;
    Simulee.prototype.fichier = async function (chemin: string) { if (chemin.endsWith("marie-d.recu.json")) throw new Error("404"); return lireFichier.call(this, chemin); };
    try { expect((await lire("samir-b")).at(-1)).toContain("slot A open again"); } finally { Simulee.prototype.fichier = lireFichier; }
    expect(contenu).toContain("resume-seulement");
    expect(place(ETUDE, "A")).toMatchObject({ etat: "libre", anciens: ["marie-d"] });
    expect(existsSync(join(racine, "themes", T, "lectures", ETUDE, "marie-d.json.age"))).toBe(false);
  });
});

describe("contrôles d'une lecture sur résumé", () => {
  const theme = chargerTheme(join(process.cwd(), "themes", T)).donnees!;
  const base = () => JSON.parse(readFileSync(join(process.cwd(), "themes", T, "lectures", "duarte-2017", "marie-d.json"), "utf8"));
  const problemes = (l: unknown, t = theme) => controlerLecture(l, t).problemes.join("\n");
  it("chiffres ou mots, jamais les deux ni aucun", () => {
    const l = base();
    expect(problemes(l)).toBe("");
    l.resultats[0].dit_en_mots = "baisse";
    expect(problemes(l)).toContain("leave it out when the abstract gives figures");
    l.resultats[0].groupe_a.valeur = l.resultats[0].groupe_b.valeur = "non-rapporte";
    expect(problemes(l)).toBe("");
    delete l.resultats[0].dit_en_mots;
    expect(problemes(l)).toContain("say what the authors say in words");
  });
  it("pas de note de qualité, et seulement pour une étude prévue ainsi", () => {
    const l = base();
    l.qualite.criteres = [{ critere: "taille", note: "bon", justification: "Large study.", citation: null }];
    expect(problemes(l)).toContain("an abstract is not enough to rate a study");
    expect(problemes(base(), { ...theme, theme: { ...theme.theme, fictif: false } })).toContain("must be read from its full text");
  });
});

/**
 * Tests du guichet et du scellé (étape C5), sur un GitHub simulé (DepotSimule) et une copie du dépôt
 * dans un dossier temporaire. Le parcours suit une vraie étude du thème fictif (Ahmed et Clarke 2022) :
 * places → réservations → lectures scellées → pull requests → traitement de confiance → 3e lecture → fiche.
 */
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import type { LectureCT, LectureT, RecuT } from "../schemas/index.ts";
import { DepotSimule } from "../outils/guichet/depot.ts";
import { ETIQUETTES, lirePlace } from "../outils/guichet/places.ts";
import { expirer, prochainePlace, reserver } from "../outils/guichet/regles.ts";
import { commande, expirerReservations, recevoir, recevoirTout, synchroniserPlaces } from "../outils/guichet/robot.ts";
import { traiter } from "../outils/guichet/traitement.ts";
import { clesAssorties, empreinte, nouvellesCles, ouvrir, sceller } from "../outils/scelle/scelle.ts";
import { listerCitations } from "../outils/controles/citations.ts";

const T = "essai-etirements";
const ETUDE = "ahmed-2022";
const URL_ARTICLE = "https://example.org/sample-papers/ahmed-2022.pdf";
const modele = JSON.parse(readFileSync(join(process.cwd(), "themes", T, "lectures", "okafor-2021", "marie-d.json"), "utf8")) as LectureT;

let racine: string;
let depot: DepotSimule;
let cles: { secrete: string; publique: string };
let article: string;
let heure: Date;

/** Une lecture d'Ahmed 2022 par un compte, à partir d'un modèle du thème fictif. */
function lecture(compte: string, place: "A" | "B", analyses = "384"): LectureT {
  const l = structuredClone(modele);
  l.etude = ETUDE;
  l.identite = { ...l.identite, auteurs: ["Ahmed, S.", "Clarke, J."], annee: 2022, titre: "Pre-training stretching and muscle strains in amateur rugby league", doi: "10.0000/example.ahmed-2022" };
  l.acces = { texte: "integral", source: "acces-libre", url: URL_ARTICLE };
  l.ce_qui_a_ete_etudie.effectifs.analyses = analyses;
  l.anomalies = [];
  l.tracabilite = { ...l.tracabilite, compte, place, date: "2026-12-09" };
  return l;
}

/** Ce que fera l'outil du contributeur : sceller, écrire le reçu, ouvrir la pull request. */
async function envoyer(l: LectureT | LectureCT, ticket: number): Promise<number> {
  const texte = JSON.stringify(l, null, 2) + "\n";
  const n = listerCitations(l).length;
  const recu: RecuT = { version: "1", theme: T, etude: ETUDE, place: l.tracabilite.place, ticket, compte: l.tracabilite.compte, agent: l.tracabilite.agent, modele: l.tracabilite.modele, date: "2026-12-09", version_consignes: "2.0", version_protocole: "2.0", version_schema: "1.0", controles_locaux: { format: true, citations_trouvees: n, citations_total: n, article: "telecharge" }, empreinte: empreinte(texte) };
  const dossier = `themes/${T}/lectures/${ETUDE}`;
  return depot.ouvrirPR(l.tracabilite.compte, `Reading ${l.tracabilite.place}`, {
    [`${dossier}/${l.tracabilite.compte}.json.age`]: await sceller(texte, cles.publique),
    [`${dossier}/${l.tracabilite.compte}.recu.json`]: JSON.stringify(recu, null, 2) + "\n",
  });
}

/** Ce que fait GitHub en fusionnant : les fichiers de la pull request arrivent dans le dépôt. */
function fusionnerDansLeDepot(pr: number) {
  for (const [chemin, contenu] of Object.entries(depot.prs.find((p) => p.numero === pr)!.fichiers)) { mkdirSync(join(racine, chemin, ".."), { recursive: true }); writeFileSync(join(racine, chemin), contenu); }
}

const placeDe = (lettre: string) => depot.tousLesTickets.find((t) => lirePlace(t)?.etude === ETUDE && lirePlace(t)?.place === lettre)!;
const dit = async (compte: string, numero: number, texte: string, association = "NONE") => (await commande(depot, racine, { numero, auteur: compte, association, texte, surPullRequest: false, estRobot: false }, heure)).reponse ?? "";
const traiterMaintenant = () => traiter({ racine, depot, cleSecrete: cles.secrete, maintenant: heure, catalogues: async () => [], telecharger: async (u) => (u === URL_ARTICLE ? { statut: "ok", texte: article, format: "texte" } : { statut: "echec", raison: "the site answered 503" }) });
const fichiers = () => readdirSync(join(racine, "themes", T, "lectures", ETUDE)).sort();

beforeEach(async () => {
  racine = mkdtempSync(join(tmpdir(), "ose-guichet-"));
  // Seulement le thème fictif : les vrais thèmes changent, ces tests non.
  cpSync(join(process.cwd(), "themes", T), join(racine, "themes", T), { recursive: true });
  cpSync(join(process.cwd(), "tests", "fixtures"), join(racine, "fixtures"), { recursive: true });
  rmSync(join(racine, "themes", T, "lectures", ETUDE), { recursive: true, force: true });
  // Ces tests suivent le cas réel (article téléchargé) : on retire les articles inventés du thème fictif.
  const fEtudes = join(racine, "themes", T, "etudes.yaml");
  writeFileSync(fEtudes, readFileSync(fEtudes, "utf8").replace(/^ {2}article_essai: .*\n/gm, ""));
  depot = new DepotSimule();
  cles = await nouvellesCles();
  article = "Pre-training stretching and muscle strains in amateur rugby league\n" + "Filler sentence of the made-up paper. ".repeat(100) + [...new Set([...listerCitations(lecture("x", "A"))].map((c) => c.texte))].join("\n") + "\n384 players were analysed.\n";
  heure = new Date("2026-12-09T10:00:00Z");
  await synchroniserPlaces(depot, racine);
});
afterEach(() => rmSync(racine, { recursive: true, force: true }));

describe("le scellé", () => {
  it("seule la clé secrète du projet ouvre une lecture scellée", async () => {
    const s = await sceller("lecture secrète", cles.publique);
    expect(s.startsWith("-----BEGIN AGE ENCRYPTED FILE-----")).toBe(true);
    expect(s).not.toContain("secrète");
    expect(await ouvrir(s, cles.secrete)).toBe("lecture secrète");
    await expect(ouvrir(s, (await nouvellesCles()).secrete)).rejects.toThrow();
  });

  it("le robot repère une clé secrète qui ne va pas avec la clé publique", async () => {
    expect(await clesAssorties(cles.secrete + "\n", cles.publique)).toBe(true);
    expect(await clesAssorties((await nouvellesCles()).secrete, cles.publique)).toBe(false);
  });
});

describe("les places et les règles du guichet", () => {
  it("crée les places A et B des études retenues pas encore vérifiées, une seule fois", async () => {
    const etudes = depot.tousLesTickets.map((t) => `${lirePlace(t)!.etude}/${lirePlace(t)!.place}`).sort();
    expect(etudes).toEqual(["ahmed-2022/A", "ahmed-2022/B", "nakamura-2024/A", "nakamura-2024/B", "petrov-2020/A", "petrov-2020/B"]);
    expect(placeDe("A").etiquettes).toEqual(expect.arrayContaining(["reading slot", "slot A", "status: open", "sample theme"]));
    expect(depot.tousLesTickets.find((t) => lirePlace(t)!.etude === "petrov-2020")!.etiquettes).toContain("needs access");
    await synchroniserPlaces(depot, racine);
    expect(depot.tousLesTickets).toHaveLength(6);
  });
  it("applique les règles : jamais deux lectures, une réservation à la fois, expiration à 48 h", async () => {
    const a = placeDe("A").numero, b = placeDe("B").numero;
    const autre = depot.tousLesTickets.find((t) => lirePlace(t)!.etude === "nakamura-2024")!.numero;
    expect(await dit("marie-d", a, "/book")).toMatch(/^✅ @marie-d Booked for you until 2026-12-11 10:00 UTC/);
    expect(placeDe("A").assignes).toEqual(["marie-d"]);
    expect(await dit("samir-b", a, "/book")).toContain("Someone else has booked this slot");
    expect(await dit("marie-d", b, "/book")).toContain("You already have reading A of this study");
    expect(await dit("marie-d", autre, "/book")).toContain("one booking at a time");
    expect(await dit("marie-d", a, "/extend")).toContain("Extended until 2026-12-13 10:00 UTC");
    expect(await dit("marie-d", a, "/extend")).toContain("already extended once");
    expect(await dit("samir-b", a, "/release")).toContain("no booking to release");
    expect(await dit("samir-b", a, "Just a comment, /book in the middle")).toBe("");
    heure = new Date("2026-12-13T10:00:01Z");
    expect(await expirerReservations(depot, racine, heure)).toEqual([`- #${a} released`]);
    expect(lirePlace(placeDe("A"))!.etat).toBe("libre");
    expect(depot.commentaires.at(-1)!.texte).toContain("expired without a reading");
  });
  it("sert d'abord les études commencées, et ne propose jamais une étude déjà lue", async () => {
    const tickets = structuredClone(depot.tousLesTickets);
    const r = reserver(tickets, placeDe("A").numero, "marie-d", heure);
    const apres = tickets.map((t) => { const c = r.changements.find((x) => x.numero === t.numero); return c ? { ...t, corps: t.corps.replace(/<!-- ose-place .* -->/, `<!-- ose-place ${JSON.stringify(c.place)} -->`) } : t; });
    expect(lirePlace(prochainePlace(apres, "samir-b", { accesPayant: false })!.ticket)).toMatchObject({ etude: ETUDE, place: "B" });
    expect(lirePlace(prochainePlace(apres, "marie-d", { accesPayant: false })!.ticket)).toMatchObject({ etude: "nakamura-2024" });
    expect(expirer(apres, heure)).toEqual([]);
  });
});

describe("le parcours complet d'une étude", () => {
  it("de la réservation à la fiche publiée, en passant par la 3e lecture", async () => {
    const a = placeDe("A").numero, b = placeDe("B").numero;
    await dit("marie-d", a, "/book");
    await dit("samir-b", b, "/book");

    // Lecture A : contrôlée sans clé à l'arrivée, fusionnée, puis ouverte et acceptée par le traitement de confiance.
    const prA = await envoyer(lecture("marie-d", "A", "410"), a);
    expect(await recevoir(depot, racine, prA, heure)).toBe("fusionnee");
    expect(lirePlace(placeDe("A"))!.etat).toBe("envoyee");
    fusionnerDansLeDepot(prA);
    expect(await traiterMaintenant()).toEqual([`✓ ${T}/${ETUDE}: reading A by marie-d accepted`]);
    expect(placeDe("A").ouvert).toBe(false);
    expect(fichiers()).toEqual(["marie-d.controle.json", "marie-d.json.age", "marie-d.recu.json"]);

    // Lecture B, en désaccord sur un point : la place C s'ouvre avec la seule liste des points.
    const prB = await envoyer(lecture("samir-b", "B", "384"), b);
    expect(await recevoir(depot, racine, prB, heure)).toBe("fusionnee");
    fusionnerDansLeDepot(prB);
    const j = await traiterMaintenant();
    expect(j[1]).toMatch(/readings A and B disagree on 1 points; slot C opened/);
    const c = placeDe("C");
    expect(lirePlace(c)!.points).toEqual([{ cle: "effectifs.analyses", libelle: "Number of people analysed" }]);
    expect(c.corps).not.toContain("410");
    expect(fichiers().filter((f) => f.endsWith(".json") && !f.includes("."))).toEqual([]); // toujours sous scellé

    // 3e lecture : ni A ni B ; elle rejoint B, la fiche est publiée et les lectures passent en clair.
    expect(await dit("marie-d", c.numero, "/book")).toContain("You already have reading A");
    expect(await dit("lea-k", c.numero, "/book")).toContain("Booked");
    const C: LectureCT = { etude: ETUDE, theme: T, reponses: [{ point: "effectifs.analyses", valeur: "384", citation: { texte: "384 players were analysed.", ou: "Results" } }], tracabilite: { ...modele.tracabilite, compte: "lea-k", place: "C" } };
    const prC = await envoyer(C, c.numero);
    expect(await recevoir(depot, racine, prC, heure)).toBe("fusionnee");
    fusionnerDansLeDepot(prC);
    const fin = await traiterMaintenant();
    expect(fin.at(-1)).toMatch(/record published \(26 points compared, 1 settled\)/);
    expect(fichiers()).toEqual(["lea-k.controle.json", "lea-k.json", "lea-k.recu.json", "marie-d.controle.json", "marie-d.json", "marie-d.recu.json", "samir-b.controle.json", "samir-b.json", "samir-b.recu.json"]);
    const fiche = JSON.parse(readFileSync(join(racine, "themes", T, "fiches", `${ETUDE}.json`), "utf8"));
    expect(fiche.verification.statut).toBe("verifiee-3e-lecture");
    expect(fiche.ce_qui_a_ete_etudie.effectifs.analyses).toBe("384");
    expect(readFileSync(join(racine, "themes", T, "etudes.yaml"), "utf8")).toMatch(/id: ahmed-2022[\s\S]*?etat_lecture: verifiee/);
  });

  it("si la 3e lecture diffère des deux, un responsable tranche avec /decide", async () => {
    const [a, b] = [placeDe("A").numero, placeDe("B").numero];
    await dit("marie-d", a, "/book"); await dit("samir-b", b, "/book");
    for (const [l, n] of [[lecture("marie-d", "A", "410"), a], [lecture("samir-b", "B", "384"), b]] as const) { const pr = await envoyer(l, n); await recevoir(depot, racine, pr, heure); fusionnerDansLeDepot(pr); }
    await traiterMaintenant();
    const c = placeDe("C");
    await dit("lea-k", c.numero, "/book");
    const C: LectureCT = { etude: ETUDE, theme: T, reponses: [{ point: "effectifs.analyses", valeur: "400", citation: null }], tracabilite: { ...modele.tracabilite, compte: "lea-k", place: "C" } };
    const pr = await envoyer(C, c.numero); await recevoir(depot, racine, pr, heure); fusionnerDansLeDepot(pr);
    expect((await traiterMaintenant()).at(-1)).toMatch(/a human decision is needed/);
    const decision = depot.tousLesTickets.find((t) => t.etiquettes.includes(ETIQUETTES.decision.nom))!;
    expect(decision.corps).toContain("A says **410**, B says **384**, C says **400**");
    expect(await dit("visiteur", decision.numero, "/decide effectifs.analyses B the flow chart shows 384")).toContain("only the project's maintainers");
    expect(await dit("guillaume", decision.numero, "/decide effectifs.analyses B the flow chart in figure 1 shows 384 analysed", "OWNER")).toContain("Recorded");
    expect((await traiterMaintenant()).at(-1)).toMatch(/record published/);
    const fiche = JSON.parse(readFileSync(join(racine, "themes", T, "fiches", `${ETUDE}.json`), "utf8"));
    expect(fiche.verification.statut).toBe("tranchee-humain");
    expect(fiche.verification.desaccords[0].reglement).toBe("Human decision: 384, because the flow chart in figure 1 shows 384 analysed (A: 410, B: 384, C: 400)");
    expect(depot.tousLesTickets.find((t) => t.numero === decision.numero)!.ouvert).toBe(false);
  });
});

describe("ce qui est refusé, et ce qui attend", () => {
  it("refuse à l'arrivée une pull request mal formée, sans rien fusionner", async () => {
    const a = placeDe("A").numero;
    const prSansReservation = await envoyer(lecture("marie-d", "A"), a);
    expect(await recevoir(depot, racine, prSansReservation, heure)).toBe("refusee");
    expect(depot.commentaires.at(-1)!.texte).toContain("You have not booked ticket");
    await dit("marie-d", a, "/book");
    const pr = depot.ouvrirPR("marie-d", "Reading A", { [`themes/${T}/lectures/${ETUDE}/marie-d.json.age`]: JSON.stringify(lecture("marie-d", "A")), [`themes/${T}/lectures/${ETUDE}/marie-d.recu.json`]: "{}", "outils/robot.ts": "// changed" });
    expect(await recevoir(depot, racine, pr, heure)).toBe("refusee");
    expect(depot.commentaires.at(-1)!.texte).toContain("exactly 2 new files");
    expect(depot.prs.every((p) => !p.fusionnee)).toBe(true);
  });
  it("passe sur toutes les pull requests ouvertes, sans répéter un refus ni se laisser bloquer par une erreur", async () => {
    const a = placeDe("A").numero;
    const cassee = depot.ouvrirPR("samir-b", "Broken", {});
    const fichiersPR = depot.fichiersPR.bind(depot);
    depot.fichiersPR = async (n) => { if (n === cassee) throw new Error("500"); return fichiersPR(n); };
    const code = depot.ouvrirPR("samir-b", "Some code", { "outils/robot.ts": "// changed" });
    const pr = await envoyer(lecture("marie-d", "A"), a);
    const refus = () => depot.commentaires.filter((c) => c.numero === pr).length;
    expect((await recevoirTout(depot, racine, heure)).fusionnees).toBe(0);
    expect(refus()).toBe(1);
    await recevoirTout(depot, racine, heure);
    expect(refus()).toBe(1);
    await dit("marie-d", a, "/book");
    const r = await recevoirTout(depot, racine, heure);
    expect(r.fusionnees).toBe(1);
    expect(r.journal).toEqual([`::error::#${cassee}: 500`, `#${code}: pas-une-lecture`, `#${pr}: fusionnee`]);
  });
  it("ne fusionne pas une version différente de celle qui a été contrôlée", async () => {
    const a = placeDe("A").numero;
    await dit("marie-d", a, "/book");
    const pr = await envoyer(lecture("marie-d", "A"), a);
    const p = depot.prs.find((x) => x.numero === pr)!;
    const pullRequest = depot.pullRequest.bind(depot);
    let appels = 0;
    depot.pullRequest = async (n) => { const v = await pullRequest(n); if (++appels === 1) return { ...v, sha: "version-precedente" }; return v; };
    await expect(recevoir(depot, racine, pr, heure)).rejects.toThrow("409");
    expect(p.fusionnee).toBe(false);
    // Le passage suivant la reprend.
    expect((await recevoirTout(depot, racine, heure)).fusionnees).toBe(1);
  });
  it("refuse après ouverture une lecture dont une citation est inventée, et rouvre la place", async () => {
    const a = placeDe("A").numero;
    await dit("marie-d", a, "/book");
    const l = lecture("marie-d", "A");
    l.resultats[0].citation.texte = "Stretching halved the number of muscle strains.";
    const pr = await envoyer(l, a); await recevoir(depot, racine, pr, heure); fusionnerDansLeDepot(pr);
    expect(await traiterMaintenant()).toEqual([`✗ ${T}/${ETUDE}: reading A by marie-d refused`]);
    expect(lirePlace(placeDe("A"))).toMatchObject({ etat: "libre", anciens: ["marie-d"] });
    expect(depot.commentaires.at(-1)!.texte).toContain("1 of 5 quotes not found word for word in the paper: resultats[0].citation");
    expect(depot.commentaires.at(-1)!.texte).not.toContain("halved");
    expect(fichiers()).toEqual(["marie-d.controle.json", "marie-d.recu.json"]);
    expect(await dit("marie-d", placeDe("B").numero, "/book")).toContain("You already have reading A");
  });
  it("dans le thème fictif, contrôle les citations sur l'article inventé de l'étude", async () => {
    const fEtudes = join(racine, "themes", T, "etudes.yaml");
    writeFileSync(fEtudes, readFileSync(fEtudes, "utf8").replace(`  doi: 10.0000/example.${ETUDE}\n`, `  doi: 10.0000/example.${ETUDE}\n  article_essai: articles/${ETUDE}.txt\n`));
    const a = placeDe("A").numero;
    await dit("marie-d", a, "/book");
    const pr = await envoyer(lecture("marie-d", "A"), a); await recevoir(depot, racine, pr, heure); fusionnerDansLeDepot(pr);
    // Les citations du modèle viennent d'un autre article : l'article inventé d'Ahmed 2022 ne les contient pas.
    expect(await traiterMaintenant()).toEqual([`✗ ${T}/${ETUDE}: reading A by marie-d refused`]);
    expect(depot.commentaires.at(-1)!.texte).toContain("quotes not found word for word");
  });
  it("les citations sont cherchées à l'adresse connue du projet, pas dans un faux article donné par le contributeur", async () => {
    const f = join(racine, "themes", T, "etudes.yaml");
    writeFileSync(f, readFileSync(f, "utf8").replace(`  doi: 10.0000/example.${ETUDE}\n`, `  doi: 10.0000/example.${ETUDE}\n  texte_url: https://journal.example/vrai.pdf\n`));
    const a = placeDe("A").numero;
    await dit("marie-d", a, "/book");
    const l = lecture("marie-d", "A");
    l.resultats[0].citation.texte = "Stretching halved the number of muscle strains.";
    const pr = await envoyer(l, a); await recevoir(depot, racine, pr, heure); fusionnerDansLeDepot(pr);
    const faux = article + "\nStretching halved the number of muscle strains.";
    expect(await traiter({ racine, depot, cleSecrete: cles.secrete, maintenant: heure, catalogues: async () => [], telecharger: async (u) => ({ statut: "ok", texte: u.includes("vrai") ? article : faux, format: "texte" }) })).toEqual([`✗ ${T}/${ETUDE}: reading A by marie-d refused`]);
  });
  it("refuse une lecture modifiée après son reçu", async () => {
    const a = placeDe("A").numero;
    await dit("marie-d", a, "/book");
    const pr = await envoyer(lecture("marie-d", "A"), a);
    const p = depot.prs.find((x) => x.numero === pr)!;
    p.fichiers[`themes/${T}/lectures/${ETUDE}/marie-d.json.age`] = await sceller(JSON.stringify(lecture("marie-d", "A", "999")), cles.publique);
    await recevoir(depot, racine, pr, heure); fusionnerDansLeDepot(pr);
    await traiterMaintenant();
    expect(JSON.parse(readFileSync(join(racine, "themes", T, "lectures", ETUDE, "marie-d.controle.json"), "utf8")).raisons).toEqual(["The sealed reading does not match the fingerprint in its receipt."]);
  });
  it("met en attente quand l'article ne se télécharge pas, puis appelle un humain après 7 jours", async () => {
    const a = placeDe("A").numero;
    await dit("marie-d", a, "/book");
    const l = lecture("marie-d", "A");
    l.acces.url = "https://example.org/down.pdf";
    const pr = await envoyer(l, a); await recevoir(depot, racine, pr, heure); fusionnerDansLeDepot(pr);
    expect(await traiterMaintenant()).toEqual([`… ${T}/${ETUDE}: reading A by marie-d waiting`]);
    expect(depot.tousLesTickets.some((t) => t.etiquettes.includes(ETIQUETTES.verification.nom))).toBe(false);
    heure = new Date("2026-12-16T10:00:00Z");
    await traiterMaintenant();
    const v = depot.tousLesTickets.filter((t) => t.etiquettes.includes(ETIQUETTES.verification.nom));
    expect(v).toHaveLength(1);
    expect(v[0].titre).toContain("cannot be downloaded");
    expect(existsSync(join(racine, "themes", T, "lectures", ETUDE, "marie-d.json.age"))).toBe(true);
  });
});

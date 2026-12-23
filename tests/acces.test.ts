/** Tests de l'étape C10 : obtenir le bon texte, les vagues d'études, et la liste des textes à trouver. */
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { parse, stringify } from "yaml";
import { lienVersPdf, lireArticle, pourquoiPasLeBonArticle, texteDuXml, type TexteArticle } from "../outils/controles/article.ts";
import { obtenirTexte } from "../outils/controles/acces.ts";
import { citationTrouvee, preparerArticle } from "../outils/controles/citations.ts";
import { DepotSimule } from "../outils/guichet/depot.ts";
import { ETIQUETTES, lirePlace } from "../outils/guichet/places.ts";
import { ETUDES_OUVERTES, prochainePlace } from "../outils/guichet/regles.ts";
import { commande, synchroniserPlaces } from "../outils/guichet/robot.ts";

const TITRE = "Home advantage in football matches played without spectators";
const long = (t: string, n = 200) => `${t}\n${"A sentence of the paper about matches and points. ".repeat(n)}`;
type Bon = Extract<TexteArticle, { statut: "ok" }>;
const doc = (texte: string, format: Bon["format"] = "pdf", pdf?: string): Bon => ({ statut: "ok", texte, format, ...(pdf && { pdf }) });

/** Une archive ZIP minimale, sans compression : de quoi faire un .docx. */
function zip(fichiers: Record<string, string>): Buffer {
  const corps: Buffer[] = [], index: Buffer[] = [];
  let debut = 0;
  for (const [nom, contenu] of Object.entries(fichiers)) {
    const n = Buffer.from(nom), d = Buffer.from(contenu);
    const l = Buffer.alloc(30); l.writeUInt32LE(0x04034b50, 0); l.writeUInt32LE(d.length, 18); l.writeUInt32LE(d.length, 22); l.writeUInt16LE(n.length, 26);
    const c = Buffer.alloc(46); c.writeUInt32LE(0x02014b50, 0); c.writeUInt32LE(d.length, 20); c.writeUInt32LE(d.length, 24); c.writeUInt16LE(n.length, 28); c.writeUInt32LE(debut, 42);
    corps.push(l, n, d); index.push(c, n); debut += 30 + n.length + d.length;
  }
  const i = Buffer.concat(index), f = Buffer.alloc(22);
  f.writeUInt32LE(0x06054b50, 0); f.writeUInt16LE(index.length / 2, 8); f.writeUInt16LE(index.length / 2, 10); f.writeUInt32LE(i.length, 12); f.writeUInt32LE(debut, 16);
  return Buffer.concat([...corps, i, f]);
}

describe("lire les formats des articles", () => {
  it("le XML d'Europe PMC : les citations se retrouvent malgré la mise en forme", () => {
    const xml = `<?xml version="1.0"?><article><front><journal-meta><journal-title>Some Journal</journal-title></journal-meta><article-meta><article-title>${TITRE}</article-title></article-meta></front><body><sec><title>Results</title><p>Home teams won fewer points (<italic>p</italic> &lt; 0.05), from 1.61 to 1.41<xref ref-type="bibr">12</xref>.</p><table><tr><td>Bundesliga</td><td>0.38</td></tr></table></sec></body></article>`;
    const t = texteDuXml(xml);
    expect(t).not.toMatch(/<\/?[a-z]|Some Journal/);
    expect(citationTrouvee("Home teams won fewer points (p < 0.05), from 1.61 to 1.41", preparerArticle(t))).toBe(true);
    expect(t).toMatch(/Bundesliga\s+0\.38/);
  });
  it("un fichier Word, et refuse une autre archive", async () => {
    const d = mkdtempSync(join(tmpdir(), "ose-mot-"));
    writeFileSync(join(d, "a.docx"), zip({ "word/document.xml": `<w:document><w:body><w:p><w:r><w:t>Home teams won </w:t></w:r><w:r><w:t>fewer points &amp; matches.</w:t></w:r></w:p><w:p><w:r><w:t>Second paragraph.</w:t></w:r></w:p></w:body></w:document>` }));
    writeFileSync(join(d, "b.zip"), zip({ "data.csv": "a,b" }));
    const a = await lireArticle(join(d, "a.docx"));
    expect(a).toMatchObject({ statut: "ok", format: "word" });
    expect((a as Bon).texte).toContain("Home teams won fewer points & matches.\nSecond paragraph.");
    expect(await lireArticle(join(d, "b.zip"))).toMatchObject({ statut: "echec" });
    rmSync(d, { recursive: true });
  });
  it("trouve le PDF annoncé par la page d'un article, jamais une adresse étrange", () => {
    expect(lienVersPdf(`<meta name="citation_pdf_url" content="/a/1.pdf?x=1&amp;y=2">`, "https://j.example/a/1")).toBe("https://j.example/a/1.pdf?x=1&y=2");
    expect(lienVersPdf(`<a href="files/paper.pdf">PDF</a>`, "https://j.example/a/")).toBe("https://j.example/a/files/paper.pdf");
    expect(lienVersPdf(`<a href="https://autre.example/pub.pdf">Ad</a>`, "https://j.example/a/")).toBeNull();
    expect(lienVersPdf(`<meta name="citation_pdf_url" content="javascript:alert(1)">`, "https://j.example/")).toBeNull();
  });
});

describe("vérifier que c'est le bon article", () => {
  it("accepte le titre exact, ou presque ; refuse une page d'accueil, un robot, un autre article", () => {
    expect(pourquoiPasLeBonArticle(doc(long(TITRE)), TITRE)).toBeNull();
    expect(pourquoiPasLeBonArticle(doc(long("Football matches played without spectators and home advantage: evidence")), TITRE)).toBeNull();
    expect(pourquoiPasLeBonArticle(doc(`${TITRE}. Are you a robot?`, "html"), TITRE)).toContain("not a full paper");
    expect(pourquoiPasLeBonArticle(doc(long(TITRE, 100), "html"), TITRE)).toContain("not a full paper"); // titre et résumé seulement
    expect(pourquoiPasLeBonArticle(doc(long("Copyright transfer form for authors")), TITRE)).toContain("title of the study is not in this document");
  });
  it("essaie l'adresse du thème, puis son PDF, puis les catalogues, et garde la raison de chaque échec", async () => {
    const vues: string[] = [];
    const r = await obtenirTexte({ titre: TITRE, doi: "10.1/x", texte_url: "https://a.example/page" }, {
      catalogues: async () => ["https://a.example/page", "https://c.example/bon.pdf", "https://d.example/jamais"],
      telecharger: async (u) => { vues.push(u); return u.endsWith("page") ? doc(TITRE, "html", "https://a.example/p.pdf") : u.endsWith("p.pdf") ? { statut: "echec", raison: "the site answered 403" } : doc(long(TITRE)); },
    });
    expect(vues).toEqual(["https://a.example/page", "https://a.example/p.pdf", "https://c.example/bon.pdf"]);
    expect(r).toMatchObject({ statut: "ok", url: "https://c.example/bon.pdf" });
    expect(r.tentatives.map((t) => t.raison)).toEqual([expect.stringContaining("not a full paper"), "the site answered 403"]);
  });
  it("un titre traduit dans le catalogue : le titre original suffit", async () => {
    const outils = { catalogues: async () => [], telecharger: async () => doc(long("Vantagem de jogar em casa: análise com estádios vazios")) };
    const e = { titre: "Il vantaggio in casa con gli stadi vuoti", doi: null, texte_url: "https://a.example/1" };
    expect((await obtenirTexte(e, outils)).statut).toBe("echec");
    expect((await obtenirTexte({ ...e, titre_original: "Vantagem de jogar em casa: análise com estádios vazios" }, outils)).statut).toBe("ok");
  });
});

describe("les vagues et les textes à trouver", () => {
  const T = "essai-etirements";
  let racine: string, depot: DepotSimule, fichier: string;
  const heure = new Date("2026-12-23T10:00:00Z");
  const etudes = () => parse(readFileSync(fichier, "utf8")) as Record<string, unknown>[];
  const ecrire = (l: unknown[]) => writeFileSync(fichier, stringify(l));
  const ouvertes = () => new Set(depot.tousLesTickets.map((t) => lirePlace(t)?.etude).filter(Boolean));
  const dit = async (auteur: string, numero: number, texte: string, association = "NONE", acces = {}) => (await commande(depot, racine, { numero, auteur, association, texte, surPullRequest: false, estRobot: false }, heure, acces)).reponse;
  beforeEach(() => {
    racine = mkdtempSync(join(tmpdir(), "ose-vagues-"));
    cpSync(join(process.cwd(), "themes", T), join(racine, "themes", T), { recursive: true });
    fichier = join(racine, "themes", T, "etudes.yaml");
    const plus = Array.from({ length: 30 }, (_, i) => ({ id: `vraie-${i + 1}`, court: `Vraie ${i + 1}`, citation_courte: `Vraie ${i + 1}`, titre: TITRE, doi: null, statut: "retenue", acces: "libre", questions: ["entorses"], etat_lecture: "a-lire" }));
    ecrire([...etudes().filter((e) => e.statut !== "retenue" || e.etat_lecture === "verifiee"), ...plus]);
    depot = new DepotSimule();
  });
  afterEach(() => rmSync(racine, { recursive: true, force: true }));

  it("20 études ouvertes au plus ; une étude terminée laisse sa place à la suivante", async () => {
    await synchroniserPlaces(depot, racine);
    expect(ouvertes().size).toBe(ETUDES_OUVERTES);
    expect(depot.tousLesTickets).toHaveLength(ETUDES_OUVERTES * 2);
    expect(await synchroniserPlaces(depot, racine)).toEqual([]);
    // vraie-1 est écartée après coup : son ancienne place ne compte plus parmi les études ouvertes.
    ecrire(etudes().map((e) => (e.id === "vraie-1" ? { ...e, statut: "ecartee", raison_exclusion: "duplicate" } : e)));
    expect(await synchroniserPlaces(depot, racine)).toHaveLength(2);
    expect(ouvertes().has("vraie-21")).toBe(true);
    expect(ouvertes().has("vraie-22")).toBe(false);
  });

  it("les études inventées du thème d'essai ne sont jamais proposées quand il y a un vrai thème", async () => {
    await synchroniserPlaces(depot, racine);
    const vraie = structuredClone(depot.tousLesTickets.at(-1)!);
    vraie.numero = 999;
    vraie.corps = vraie.corps.replace('"theme":"essai-etirements"', '"theme":"huis-clos"').replace('"fictif":true', '"fictif":false');
    const tickets = [...depot.tousLesTickets, vraie];
    expect(prochainePlace(tickets, "zoe", { accesPayant: false })!.ticket.numero).toBe(999);
    expect(lirePlace(prochainePlace(tickets, "zoe", { accesPayant: false, themes: [T] })!.ticket)!.fictif).toBe(true);
    vraie.ouvert = false; // plus rien à lire dans le vrai thème : on ne se rabat pas sur l'essai
    expect(prochainePlace(tickets, "zoe", { accesPayant: false })).toBeNull();
  });

  it("texte introuvable par 2 agents : l'étude est mise de côté, puis /text la rouvre", async () => {
    await synchroniserPlaces(depot, racine);
    const place = (l: string) => depot.tousLesTickets.find((t) => lirePlace(t)?.etude === "vraie-1" && lirePlace(t)?.place === l)!;
    expect(await dit("ana", place("A").numero, "/release no-text")).toContain("no booking to release"); // il faut l'avoir réservée
    expect(depot.tousLesTickets.some((t) => t.etiquettes.includes(ETIQUETTES.texte.nom))).toBe(false);
    for (const [qui, l] of [["ana", "A"], ["ben", "B"]] as const) {
      expect(await dit(qui, place(l).numero, "/book")).toContain("Booked");
      expect(await dit(qui, place(l).numero, "/release no-text\n- https://x.example (the site answered 403) @quelquun")).toContain("maintainers are told");
      expect(lirePlace(prochainePlace(depot.tousLesTickets, qui, { accesPayant: false })!.ticket)!.etude).not.toBe("vraie-1");
      if (qui === "ana") expect(lirePlace(prochainePlace(depot.tousLesTickets, "zoe", { accesPayant: false })!.ticket)!.etude).toBe("vraie-1");
    }
    expect(lirePlace(prochainePlace(depot.tousLesTickets, "zoe", { accesPayant: false })!.ticket)!.etude).not.toBe("vraie-1");
    const demandes = depot.tousLesTickets.filter((t) => t.etiquettes.includes(ETIQUETTES.texte.nom));
    expect(demandes).toHaveLength(1); // un seul ticket par étude
    expect(demandes[0].corps).not.toContain("@quelquun");
    // Mise de côté : une autre étude s'ouvre à la place.
    await synchroniserPlaces(depot, racine);
    expect(ouvertes().has("vraie-21")).toBe(true);

    const n = demandes[0].numero;
    const bon = { catalogues: async () => [], telecharger: async (u: string) => (u.includes("bonne") ? doc(long(TITRE)) : doc("Not here", "html")) };
    expect(await dit("ana", n, "/text https://bonne.example/a.pdf", "NONE", bon)).toContain("A maintainer will look");
    expect(await dit("guillaume", n, "/text n'importe quoi", "OWNER", bon)).toContain("Write it as");
    expect(await dit("guillaume", n, "/text https://mauvaise.example/a", "OWNER", bon)).toContain("does not give the paper");
    expect(etudes().find((e) => e.id === "vraie-1")!.texte_url).toBeUndefined();
    await dit("guillaume", n, "/text https://bonne.example/a.pdf", "OWNER", bon);
    expect(etudes().find((e) => e.id === "vraie-1")!.texte_url).toBe("https://bonne.example/a.pdf");
    expect(depot.tousLesTickets.find((t) => t.numero === n)!.ouvert).toBe(false);
    expect(lirePlace(prochainePlace(depot.tousLesTickets, "ana", { accesPayant: false })!.ticket)!.etude).toBe("vraie-1");
  });
});

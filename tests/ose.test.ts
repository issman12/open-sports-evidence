/**
 * Tests de l'outil du contributeur (ose, étape C6). Le GitHub est simulé (DepotSimule), mais c'est le vrai
 * robot du guichet qui répond aux commentaires, et le vrai traitement de confiance qui ouvre le scellé :
 * le trajet d'une lecture est suivi de bout en bout, de `ose start` à la lecture acceptée.
 */
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { DepotSimule } from "../outils/guichet/depot.ts";
import { ETIQUETTES, lirePlace, type Ticket } from "../outils/guichet/places.ts";
import { commande, recevoir, synchroniserPlaces } from "../outils/guichet/robot.ts";
import { traiter } from "../outils/guichet/traitement.ts";
import { nouvellesCles } from "../outils/scelle/scelle.ts";
import { article, CODES, demarrer, envoyer, rendre, reserver, verifier, type Contexte } from "../ose/src/commandes.ts";
import { ecrireEtat, lireEtat } from "../ose/src/etat.ts";
import { installer, ligneCron } from "../ose/src/installer.ts";
import type { Plateforme } from "../ose/src/plateforme.ts";

const T = "essai-etirements";
const MOI = "guillaume-test";

/** GitHub simulé, vu par le contributeur : ses commentaires passent par le vrai robot du guichet. */
class PlateformeSimulee implements Plateforme {
  private readonly depot: DepotSimule;
  private readonly racine: string;
  private readonly heure: () => Date;
  constructor(depot: DepotSimule, racine: string, heure: () => Date) { this.depot = depot; this.racine = racine; this.heure = heure; }
  async moi() { return MOI; }
  places() { return this.depot.tickets(ETIQUETTES.place.nom); }
  async ticket(n: number): Promise<Ticket> { return structuredClone(this.depot.tousLesTickets.find((t) => t.numero === n)!); }
  async commenter(numero: number, texte: string) {
    const r = await commande(this.depot, this.racine, { numero, auteur: MOI, association: "NONE", texte, surPullRequest: false, estRobot: false }, this.heure());
    if (r.reponse) await this.depot.commenter(numero, r.reponse);
  }
  async fichier(chemin: string) { return readFileSync(join(this.racine, chemin), "utf8"); }
  async envoyer(fichiers: Record<string, string>, titre: string) { return `https://github.com/example/pull/${this.depot.ouvrirPR(MOI, titre, fichiers)}`; }
}

let racine: string, maison: string, depot: DepotSimule, heure: Date, sortie: string[], c: Contexte, cles: { secrete: string; publique: string };
const dit = () => sortie.splice(0).join("\n");

beforeEach(async () => {
  racine = mkdtempSync(join(tmpdir(), "ose-depot-"));
  maison = mkdtempSync(join(tmpdir(), "ose-maison-"));
  process.env.OSE_HOME = join(maison, ".ose");
  for (const d of [join("themes", T), "schemas"]) cpSync(join(process.cwd(), d), join(racine, d), { recursive: true });
  cles = await nouvellesCles();
  mkdirSync(join(racine, "cles"));
  writeFileSync(join(racine, "cles", "lectures.age.pub"), cles.publique + "\n");
  depot = new DepotSimule();
  heure = new Date("2026-12-11T10:00:00Z");
  await synchroniserPlaces(depot, racine);
  sortie = [];
  c = { plateforme: new PlateformeSimulee(depot, racine, () => heure), maintenant: () => heure, dire: (t) => sortie.push(t), attendre: async () => {} };
});
afterEach(() => { rmSync(racine, { recursive: true, force: true }); rmSync(maison, { recursive: true, force: true }); delete process.env.OSE_HOME; });

/** Ce que fait l'agent : remplir lecture.json à partir de l'article (ici, la lecture préparée pour les tests). */
function lireEtRemplir() {
  const e = lireEtat().en_cours!;
  const f = join(e.dossier, "lecture.json");
  const prepare = JSON.parse(readFileSync(join(process.cwd(), "tests", "fixtures", "lectures", "ahmed-2022.json"), "utf8"));
  prepare.acces = JSON.parse(readFileSync(f, "utf8")).acces;
  writeFileSync(f, JSON.stringify(prepare, null, 2));
}

describe("ose, de bout en bout", () => {
  it("une lecture du thème fictif : réservation, article, contrôle, envoi scellé, acceptation par le robot", async () => {
    expect(await demarrer(c, { programme: false })).toBe(CODES.ok);
    expect(dit()).toContain("You stay responsible for following your AI provider's terms of use");
    await demarrer(c, { programme: false });
    expect(dit()).not.toContain("terms of use"); // le rappel n'est montré qu'une fois

    expect(await reserver(c, { payant: false })).toBe(CODES.ok);
    const e = lireEtat().en_cours!;
    expect(e).toMatchObject({ theme: T, etude: "ahmed-2022", place: "A" });
    expect(lirePlace(depot.tousLesTickets.find((t) => t.numero === e.ticket)!)).toMatchObject({ etat: "reservee", reservation: { compte: MOI } });
    expect(dit()).toContain("made-up SAMPLE theme");

    expect(await article(c, {})).toBe(CODES.ok);
    expect(readFileSync(join(e.dossier, "article.txt"), "utf8")).toContain("MADE-UP SAMPLE PAPER");
    expect(JSON.parse(readFileSync(join(e.dossier, "lecture.json"), "utf8")).acces).toMatchObject({ source: "acces-libre", url: expect.stringContaining("articles/ahmed-2022.txt") });
    dit();

    lireEtRemplir();
    // Sans le nom de l'agent et du modèle, le contrôle refuse ; avec, il passe.
    const f = join(e.dossier, "lecture.json");
    const l = JSON.parse(readFileSync(f, "utf8")); l.tracabilite.agent = ""; writeFileSync(f, JSON.stringify(l));
    expect(await verifier(c, {})).toBe(CODES.aCorriger);
    expect(await verifier(c, { agent: "Claude Code", modele: "test-model" })).toBe(CODES.ok);
    expect(dit()).toContain("Quotes found word for word in the paper: 6 of 6");
    expect(JSON.parse(readFileSync(f, "utf8")).tracabilite).toMatchObject({ compte: MOI, place: "A", date: "2026-12-11" });

    expect(await envoyer(c, { oui: false })).toBe(CODES.contributeur);
    expect(depot.prs).toHaveLength(0);
    expect(await envoyer(c, { oui: true })).toBe(CODES.ok);
    expect(dit()).toContain("Sent: https://github.com/example/pull/");
    const pr = depot.prs[0];
    expect(Object.keys(pr.fichiers).sort()).toEqual([`themes/${T}/lectures/ahmed-2022/${MOI}.json.age`, `themes/${T}/lectures/ahmed-2022/${MOI}.recu.json`]);
    expect(Object.values(pr.fichiers).join("")).not.toContain("muscle strains"); // rien en clair
    expect(lireEtat().en_cours).toBeNull();

    // Le robot reçoit la pull request, la fusionne, puis le traitement de confiance ouvre et contrôle la lecture.
    expect(await recevoir(depot, racine, pr.numero, heure)).toBe("fusionnee");
    for (const [chemin, contenu] of Object.entries(pr.fichiers)) { mkdirSync(join(racine, chemin, ".."), { recursive: true }); writeFileSync(join(racine, chemin), contenu); }
    expect(await traiter({ racine, depot, cleSecrete: cles.secrete, maintenant: heure })).toEqual([`✓ ${T}/ahmed-2022: reading A by ${MOI} accepted`]);
    expect(JSON.parse(readFileSync(join(racine, "themes", T, "lectures", "ahmed-2022", `${MOI}.controle.json`), "utf8"))).toMatchObject({ statut: "acceptee", citations: "verifiees-en-ligne" });
  });

  it("une citation qui n'est pas mot pour mot dans l'article est refusée, et 3 échecs font rendre la place", async () => {
    await demarrer(c, { programme: false }); await reserver(c, { payant: false }); await article(c, {}); lireEtRemplir(); dit();
    const f = join(lireEtat().en_cours!.dossier, "lecture.json");
    const l = JSON.parse(readFileSync(f, "utf8")); l.resultats[0].citation.texte = "Stretching halved muscle strains."; writeFileSync(f, JSON.stringify(l));
    for (let i = 0; i < 3; i++) expect(await verifier(c, { agent: "Claude Code", modele: "test-model" })).toBe(CODES.aCorriger);
    const s = dit();
    expect(s).toContain("resultats[0].citation: quote not found word for word");
    expect(s).toContain("Stop trying: run `ose release`");
    expect(await envoyer(c, { oui: true })).toBe(CODES.aCorriger);
    expect(await rendre(c)).toBe(CODES.ok);
    expect(lirePlace(depot.tousLesTickets.find((t) => t.etiquettes.includes("slot A") && lirePlace(t)?.etude === "ahmed-2022")!)?.etat).toBe("libre");
  });
});

describe("ose, quand le texte est introuvable (étape C10)", () => {
  it("rend la place sans rien demander au contributeur, prévient les responsables, et passe à une autre étude", async () => {
    // Une étude du thème sans article inventé, comme dans un vrai thème.
    const f = join(racine, "themes", T, "etudes.yaml");
    writeFileSync(f, readFileSync(f, "utf8").replace("  article_essai: articles/ahmed-2022.txt\n", "  texte_url: https://journal.example/ahmed\n"));
    const robots = "Checking your browser before accessing the site. Pre-training stretching and muscle strains in amateur rugby league";
    c.catalogues = async () => ["https://repository.example/ahmed.pdf"];
    c.telecharger = async (u) => (u.includes("journal") ? { statut: "ok", texte: robots, format: "html" } : { statut: "echec", raison: "the site answered 403 Forbidden" });
    await demarrer(c, { programme: false }); await reserver(c, { payant: false }); dit();
    const ticket = lireEtat().en_cours!.ticket;
    expect(await rendre(c, { sansTexte: true })).toBe(CODES.arret); // pas avant d'avoir essayé
    expect(await article(c, {})).toBe(CODES.sansTexte);
    const s = dit();
    expect(s).toContain("(2 addresses tried)");
    expect(s).toContain("Do NOT ask the contributor");
    expect(await rendre(c, { sansTexte: true })).toBe(CODES.ok);
    const demande = depot.tousLesTickets.find((t) => t.etiquettes.includes("text needed"))!;
    expect(demande.corps).toContain("https://journal.example/ahmed (only ");
    expect(demande.corps).toContain("https://repository.example/ahmed.pdf (the site answered 403 Forbidden)");
    expect(lirePlace(depot.tousLesTickets.find((t) => t.numero === ticket)!)).toMatchObject({ etat: "libre", sans_texte: [MOI], texte_essaye: "https://journal.example/ahmed" });
    // L'étude suivante, et cet échec ne compte pas dans la limite de 3 études.
    expect(await reserver(c, { payant: false })).toBe(CODES.ok);
    expect(lireEtat().en_cours!.etude).toBe("nakamura-2024");
    expect(lireEtat().lancements.at(-1)).toMatchObject({ sans_texte: 1, reservations: [lireEtat().en_cours!.ticket] });
  });
});

describe("ose, usage raisonnable (conception, point 6.6)", () => {
  it("au plus 3 études par lancement", async () => {
    await demarrer(c, { programme: false });
    const e = lireEtat(); e.lancements.at(-1)!.reservations = [1, 2, 3]; ecrireEtat(e);
    expect(await reserver(c, { payant: false })).toBe(CODES.arret);
    expect(dit()).toContain("Limit reached: 3 studies per run");
  });
  it("au plus un lancement programmé par jour, et pas de lecture payante sans personne devant l'écran", async () => {
    expect(await demarrer(c, { programme: true })).toBe(CODES.ok);
    heure = new Date("2026-12-11T18:00:00Z");
    expect(await demarrer(c, { programme: true })).toBe(CODES.arret);
    expect(dit()).toContain("A scheduled run already happened today");
    heure = new Date("2026-12-12T02:41:00Z");
    expect(await demarrer(c, { programme: true })).toBe(CODES.ok);
  });
  it("une seule lecture en cours à la fois", async () => {
    await demarrer(c, { programme: false }); await reserver(c, { payant: false }); dit();
    expect(await reserver(c, { payant: false })).toBe(CODES.arret);
    expect(dit()).toContain("You already have a reading in progress");
  });
});

describe("ose install et lectures programmées", () => {
  it("installe /evidence pour les agents présents, avec la bonne commande", () => {
    mkdirSync(join(maison, ".claude")); mkdirSync(join(maison, ".gemini"));
    process.env.OSE_COMMANDE = "npx -y open-sports-evidence@latest";
    expect(installer((t) => sortie.push(t), maison)).toBe(0);
    const skill = readFileSync(join(maison, ".claude", "skills", "evidence", "SKILL.md"), "utf8");
    expect(skill).toMatch(/^---\nname: evidence\n/);
    expect(skill).toContain("`npx -y open-sports-evidence@latest`");
    expect(skill).not.toContain("{{OSE}}");
    expect(readFileSync(join(maison, ".gemini", "commands", "evidence.toml"), "utf8")).toContain('prompt = """');
    expect(existsSync(join(maison, ".codex"))).toBe(false);
    delete process.env.OSE_COMMANDE;
  });
  it("une ligne programmée par nuit au plus, limitée à l'outil", () => {
    expect(ligneCron("daily", "claude")).toMatch(/^41 2 \* \* \* .*claude -p "\/evidence scheduled" --allowedTools "Bash\(npx -y open-sports-evidence@latest:\*\)" Read Write Edit/);
    expect(ligneCron("weekly", "claude")).toMatch(/^41 2 \* \* 1 /);
    expect(ligneCron("daily", "autre")).toBeNull();
  });
});

/**
 * Ce que le guichet demande à GitHub, derrière une interface unique :
 * - DepotGitHub parle à l'API REST de GitHub (dans les GitHub Actions, avec GITHUB_TOKEN) ;
 * - DepotSimule garde tout en mémoire, pour les tests de bout en bout.
 */
import { ETIQUETTES, type Ticket } from "./places.ts";

export type PullRequest = { numero: number; auteur: string; titre: string; corps: string; ouverte: boolean; sha: string };
export type FichierPR = { nom: string; statut: string };

export interface Depot {
  tickets(etiquette: string): Promise<Ticket[]>;
  creerTicket(titre: string, corps: string, etiquettes: string[]): Promise<number>;
  modifierTicket(numero: number, m: { corps?: string; titre?: string; etiquettes?: string[]; assignes?: string[]; ouvert?: boolean }): Promise<void>;
  commenter(numero: number, texte: string): Promise<void>;
  pullRequest(numero: number): Promise<PullRequest>;
  pullRequestsOuvertes(): Promise<PullRequest[]>;
  fichiersPR(numero: number): Promise<FichierPR[]>;
  contenu(chemin: string, ref: string): Promise<string>;
  /** Les textes des commentaires d'un ticket ou d'une pull request. */
  commentairesDe(numero: number): Promise<string[]>;
  /** Fusionne exactement la version « sha » : GitHub refuse si la pull request a changé depuis. */
  fusionner(numero: number, titre: string, sha: string): Promise<void>;
  assurerEtiquettes(): Promise<void>;
}

export class DepotGitHub implements Depot {
  private readonly api = process.env.GITHUB_API_URL ?? "https://api.github.com";
  private readonly depot: string;
  private readonly jeton: string;
  constructor(depot = process.env.GITHUB_REPOSITORY ?? "", jeton = process.env.GITHUB_TOKEN ?? "") {
    if (!depot || !jeton) throw new Error("GITHUB_REPOSITORY and GITHUB_TOKEN are needed");
    this.depot = depot;
    this.jeton = jeton;
  }
  private async appel<T>(methode: string, chemin: string, corps?: unknown, accept = "application/vnd.github+json"): Promise<T> {
    const r = await fetch(`${this.api}${chemin}`, {
      method: methode,
      headers: { authorization: `Bearer ${this.jeton}`, accept, "x-github-api-version": "2022-11-28", "user-agent": "open-sports-evidence-robot", ...(corps ? { "content-type": "application/json" } : {}) },
      body: corps ? JSON.stringify(corps) : undefined,
    });
    if (!r.ok) throw new Error(`GitHub ${methode} ${chemin}: ${r.status} ${await r.text()}`);
    if (r.status === 204) return undefined as T;
    return (accept.includes("raw") ? await r.text() : await r.json()) as T;
  }
  private async pages<T>(chemin: string): Promise<T[]> {
    const tout: T[] = [];
    for (let page = 1; ; page++) {
      const lot = await this.appel<T[]>("GET", `${chemin}${chemin.includes("?") ? "&" : "?"}per_page=100&page=${page}`);
      tout.push(...lot);
      if (lot.length < 100) return tout;
    }
  }
  async tickets(etiquette: string): Promise<Ticket[]> {
    type I = { number: number; title: string; body: string | null; state: string; labels: { name: string }[]; assignees: { login: string }[]; pull_request?: unknown };
    const l = await this.pages<I>(`/repos/${this.depot}/issues?state=all&labels=${encodeURIComponent(etiquette)}`);
    return l.filter((i) => !i.pull_request).map((i) => ({ numero: i.number, titre: i.title, corps: i.body ?? "", ouvert: i.state === "open", etiquettes: i.labels.map((x) => x.name), assignes: i.assignees.map((x) => x.login) }));
  }
  async creerTicket(titre: string, corps: string, etiquettes: string[]): Promise<number> {
    return (await this.appel<{ number: number }>("POST", `/repos/${this.depot}/issues`, { title: titre, body: corps, labels: etiquettes })).number;
  }
  async modifierTicket(numero: number, m: { corps?: string; titre?: string; etiquettes?: string[]; assignes?: string[]; ouvert?: boolean }): Promise<void> {
    await this.appel("PATCH", `/repos/${this.depot}/issues/${numero}`, {
      ...(m.corps !== undefined && { body: m.corps }),
      ...(m.titre !== undefined && { title: m.titre }),
      ...(m.etiquettes && { labels: m.etiquettes }),
      ...(m.assignes && { assignees: m.assignes }),
      ...(m.ouvert !== undefined && { state: m.ouvert ? "open" : "closed" }),
    });
  }
  async commenter(numero: number, texte: string): Promise<void> {
    await this.appel("POST", `/repos/${this.depot}/issues/${numero}/comments`, { body: texte });
  }
  private pr(p: { number: number; user: { login: string }; title: string; body: string | null; state: string; head: { sha: string } }): PullRequest {
    return { numero: p.number, auteur: p.user.login, titre: p.title, corps: p.body ?? "", ouverte: p.state === "open", sha: p.head.sha };
  }
  async pullRequest(numero: number): Promise<PullRequest> {
    return this.pr(await this.appel("GET", `/repos/${this.depot}/pulls/${numero}`));
  }
  async pullRequestsOuvertes(): Promise<PullRequest[]> {
    return (await this.pages<Parameters<DepotGitHub["pr"]>[0]>(`/repos/${this.depot}/pulls?state=open`)).map((p) => this.pr(p));
  }
  async fichiersPR(numero: number): Promise<FichierPR[]> {
    return (await this.pages<{ filename: string; status: string }>(`/repos/${this.depot}/pulls/${numero}/files`)).map((f) => ({ nom: f.filename, statut: f.status }));
  }
  async contenu(chemin: string, ref: string): Promise<string> {
    return await this.appel<string>("GET", `/repos/${this.depot}/contents/${chemin.split("/").map(encodeURIComponent).join("/")}?ref=${ref}`, undefined, "application/vnd.github.raw+json");
  }
  async commentairesDe(numero: number): Promise<string[]> {
    return (await this.pages<{ body: string | null }>(`/repos/${this.depot}/issues/${numero}/comments`)).map((c) => c.body ?? "");
  }
  async fusionner(numero: number, titre: string, sha: string): Promise<void> {
    await this.appel("PUT", `/repos/${this.depot}/pulls/${numero}/merge`, { merge_method: "squash", commit_title: titre, sha });
  }
  async assurerEtiquettes(): Promise<void> {
    const existantes = new Set((await this.pages<{ name: string }>(`/repos/${this.depot}/labels`)).map((l) => l.name));
    const voulues = [...Object.values(ETIQUETTES), ...["A", "B", "C"].map((p) => ({ nom: `slot ${p}`, couleur: "c5d9ce", description: `Slot for reading ${p}` }))];
    for (const e of voulues) if (!existantes.has(e.nom)) await this.appel("POST", `/repos/${this.depot}/labels`, { name: e.nom, color: e.couleur, description: e.description });
  }
}

/** Un GitHub en mémoire, pour les tests. */
export class DepotSimule implements Depot {
  tousLesTickets: Ticket[] = [];
  commentaires: { numero: number; texte: string }[] = [];
  prs: (PullRequest & { fichiers: Record<string, string>; fusionnee: boolean })[] = [];
  async tickets(etiquette: string) { return structuredClone(this.tousLesTickets.filter((t) => t.etiquettes.includes(etiquette))); }
  async creerTicket(titre: string, corps: string, etiquettes: string[]) {
    const numero = this.tousLesTickets.length + this.prs.length + 1;
    this.tousLesTickets.push({ numero, titre, corps, ouvert: true, etiquettes, assignes: [] });
    return numero;
  }
  async modifierTicket(numero: number, m: { corps?: string; titre?: string; etiquettes?: string[]; assignes?: string[]; ouvert?: boolean }) {
    const t = this.tousLesTickets.find((x) => x.numero === numero)!;
    if (m.corps !== undefined) t.corps = m.corps;
    if (m.titre !== undefined) t.titre = m.titre;
    if (m.etiquettes) t.etiquettes = m.etiquettes;
    if (m.assignes) t.assignes = m.assignes;
    if (m.ouvert !== undefined) t.ouvert = m.ouvert;
  }
  async commenter(numero: number, texte: string) { this.commentaires.push({ numero, texte }); }
  ouvrirPR(auteur: string, titre: string, fichiers: Record<string, string>): number {
    const numero = this.tousLesTickets.length + this.prs.length + 1;
    this.prs.push({ numero, auteur, titre, corps: "", ouverte: true, sha: `sha${numero}`, fichiers, fusionnee: false });
    return numero;
  }
  private trouverPR(n: number) { return this.prs.find((p) => p.numero === n)!; }
  async pullRequest(n: number) { const { fichiers: _f, fusionnee: _m, ...p } = this.trouverPR(n); return p; }
  async pullRequestsOuvertes() { return this.prs.filter((p) => p.ouverte).map(({ fichiers: _f, fusionnee: _m, ...p }) => p); }
  async fichiersPR(n: number) { return Object.keys(this.trouverPR(n).fichiers).map((nom) => ({ nom, statut: "added" })); }
  async contenu(chemin: string, ref: string) { const p = this.prs.find((x) => x.sha === ref)!; return p.fichiers[chemin]; }
  async commentairesDe(numero: number) { return this.commentaires.filter((c) => c.numero === numero).map((c) => c.texte); }
  async fusionner(n: number, _titre: string, sha: string) { const p = this.trouverPR(n); if (p.sha !== sha) throw new Error("409 Head branch was modified"); p.ouverte = false; p.fusionnee = true; }
  async assurerEtiquettes() {}
}

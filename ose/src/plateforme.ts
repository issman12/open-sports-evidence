/**
 * Ce que l'outil du contributeur demande à GitHub, avec le compte GitHub du contributeur
 * (jeton de l'outil `gh`, ou variable GH_TOKEN / GITHUB_TOKEN). Rien d'autre n'est envoyé nulle part.
 *
 * Une interface unique : PlateformeGitHub pour de vrai, et une version simulée dans les tests.
 */
import { execFileSync } from "node:child_process";
import { DepotGitHub } from "../../outils/guichet/depot.ts";
import { ETIQUETTES, type Ticket } from "../../outils/guichet/places.ts";

/** Le dépôt du projet (modifiable pour les essais avec OSE_REPO). */
export const DEPOT_PROJET = process.env.OSE_REPO ?? "issman12/open-sports-evidence";

export interface Plateforme {
  /** Le compte GitHub du contributeur. */
  moi(): Promise<string>;
  /** Les places de lecture (tickets du guichet). */
  places(): Promise<Ticket[]>;
  /** Un ticket, relu tel qu'il est maintenant. */
  ticket(numero: number): Promise<Ticket>;
  commenter(numero: number, texte: string): Promise<void>;
  /** Un fichier du dépôt, sur la branche principale. */
  fichier(chemin: string): Promise<string>;
  /** Ouvre une pull request qui ajoute ces fichiers ; renvoie son adresse. */
  envoyer(fichiers: Record<string, string>, titre: string, corps: string): Promise<string>;
}

/** Le jeton GitHub du contributeur : d'abord les variables, sinon l'outil `gh`. */
export function jetonGitHub(): string | null {
  const v = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;
  if (v) return v;
  try {
    return execFileSync("gh", ["auth", "token"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }).trim() || null;
  } catch {
    return null;
  }
}

export class PlateformeGitHub implements Plateforme {
  private readonly api = "https://api.github.com";
  private readonly depot: string;
  private readonly jeton: string;
  private readonly guichet: DepotGitHub;
  private login: string | null = null;
  constructor(jeton: string, depot = DEPOT_PROJET) {
    this.depot = depot;
    this.jeton = jeton;
    this.guichet = new DepotGitHub(depot, jeton);
  }
  private async appel<T>(methode: string, chemin: string, corps?: unknown): Promise<T> {
    const r = await fetch(`${this.api}${chemin}`, {
      method: methode,
      headers: { authorization: `Bearer ${this.jeton}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "user-agent": "open-sports-evidence-cli", ...(corps ? { "content-type": "application/json" } : {}) },
      body: corps ? JSON.stringify(corps) : undefined,
    });
    if (!r.ok) throw new Error(`GitHub ${methode} ${chemin}: ${r.status} ${(await r.text()).slice(0, 300)}`);
    return (r.status === 204 ? undefined : await r.json()) as T;
  }
  async moi(): Promise<string> {
    this.login ??= (await this.appel<{ login: string }>("GET", "/user")).login;
    return this.login;
  }
  places(): Promise<Ticket[]> {
    return this.guichet.tickets(ETIQUETTES.place.nom);
  }
  async ticket(numero: number): Promise<Ticket> {
    const i = await this.appel<{ number: number; title: string; body: string | null; state: string; labels: { name: string }[]; assignees: { login: string }[] }>("GET", `/repos/${this.depot}/issues/${numero}`);
    return { numero: i.number, titre: i.title, corps: i.body ?? "", ouvert: i.state === "open", etiquettes: i.labels.map((x) => x.name), assignes: i.assignees.map((x) => x.login) };
  }
  commenter(numero: number, texte: string): Promise<void> {
    return this.guichet.commenter(numero, texte);
  }
  fichier(chemin: string): Promise<string> {
    return this.guichet.contenu(chemin, "main");
  }
  /**
   * Avec le droit d'écrire dans le dépôt : une branche du dépôt. Sinon (cas général des bénévoles) :
   * une copie du dépôt (« fork ») sur le compte du contributeur, comme pour toute contribution sur GitHub.
   */
  async envoyer(fichiers: Record<string, string>, titre: string, corps: string): Promise<string> {
    const moi = await this.moi();
    const projet = await this.appel<{ permissions?: { push?: boolean }; default_branch: string }>("GET", `/repos/${this.depot}`);
    const base = (await this.appel<{ object: { sha: string } }>("GET", `/repos/${this.depot}/git/ref/heads/${projet.default_branch}`)).object.sha;
    let cible = this.depot;
    if (!projet.permissions?.push) {
      const copie = await this.appel<{ full_name: string }>("POST", `/repos/${this.depot}/forks`, { default_branch_only: true });
      cible = copie.full_name;
      for (let i = 0; i < 20; i++) {
        try { await this.appel("GET", `/repos/${cible}/git/ref/heads/${projet.default_branch}`); break; } catch { await new Promise((r) => setTimeout(r, 3000)); }
      }
    }
    const branche = `reading/${Object.keys(fichiers)[0].split("/").slice(1, 4).join("-")}-${Date.now().toString(36)}`.replace(/[^A-Za-z0-9/._-]/g, "-");
    await this.appel("POST", `/repos/${cible}/git/refs`, { ref: `refs/heads/${branche}`, sha: base });
    for (const [chemin, contenu] of Object.entries(fichiers)) {
      await this.appel("PUT", `/repos/${cible}/contents/${chemin.split("/").map(encodeURIComponent).join("/")}`, { message: titre, content: Buffer.from(contenu, "utf8").toString("base64"), branch: branche });
    }
    const pr = await this.appel<{ html_url: string }>("POST", `/repos/${this.depot}/pulls`, { title: titre, body: corps, head: cible === this.depot ? branche : `${moi}:${branche}`, base: projet.default_branch, maintainer_can_modify: false });
    return pr.html_url;
  }
}

/**
 * Obtenir le texte d'un article pour y chercher les citations : depuis un fichier (PDF, HTML, texte)
 * ou en le téléchargeant à son adresse légale (partie « Accès » de la lecture).
 *
 * Le texte n'est jamais enregistré dans le dépôt : il sert au contrôle, puis il est oublié.
 */
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";

/** Délai de réessai quand un article libre ne se télécharge pas (décision de Guillaume, 09/12/2026). */
export const REESSAI = { intervalleHeures: 24, joursMaximum: 7 } as const;

/** Nom envoyé aux sites des éditeurs : générique, sans donnée personnelle. */
const AGENT_HTTP = "OpenSportsEvidence-checker/1.0 (+https://github.com/issman12/open-sports-evidence)";

export type TexteArticle = { statut: "ok"; texte: string; format: "pdf" | "html" | "texte" } | { statut: "echec"; raison: string };

/** Extrait le texte d'un PDF, page par page, avec pdf.js (Mozilla). */
export async function texteDuPdf(donnees: Uint8Array): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const polices = join(dirname(createRequire(import.meta.url).resolve("pdfjs-dist/package.json")), "standard_fonts") + "/";
  const tache = pdfjs.getDocument({ data: donnees, standardFontDataUrl: polices, useSystemFonts: false, verbosity: 0 });
  const doc = await tache.promise;
  const pages: string[] = [];
  for (let n = 1; n <= doc.numPages; n++) {
    const page = await doc.getPage(n);
    const contenu = await page.getTextContent();
    let ligne = "";
    for (const morceau of contenu.items) {
      if (!("str" in morceau)) continue;
      ligne += morceau.str + (morceau.hasEOL ? "\n" : "");
    }
    pages.push(ligne);
  }
  await tache.destroy();
  return pages.join("\n");
}

const ENTITES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", minus: "−", middot: "·", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”" };

/** Texte visible d'une page HTML : sans scripts, styles ni balises. */
export function texteDuHtml(html: string): string {
  return html
    .replace(/<(script|style|noscript|svg)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<br\s*\/?>|<\/(p|div|li|tr|h\d|td|th|section|figcaption)>/gi, "\n")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, e) => ENTITES[e.toLowerCase()] ?? m);
}

function estPdf(octets: Uint8Array): boolean {
  return octets[0] === 0x25 && octets[1] === 0x50 && octets[2] === 0x44 && octets[3] === 0x46; // %PDF
}

async function versTexte(octets: Uint8Array, indice: string): Promise<TexteArticle> {
  if (estPdf(octets)) return { statut: "ok", texte: await texteDuPdf(octets), format: "pdf" };
  const brut = new TextDecoder("utf-8").decode(octets);
  if (/html/i.test(indice) || /^\s*<(!doctype|html)/i.test(brut)) return { statut: "ok", texte: texteDuHtml(brut), format: "html" };
  return { statut: "ok", texte: brut, format: "texte" };
}

/** Lit un article enregistré sur l'ordinateur (contrôle local d'un contributeur). */
export async function lireArticle(chemin: string): Promise<TexteArticle> {
  try {
    return await versTexte(new Uint8Array(await readFile(chemin)), chemin);
  } catch (e) {
    return { statut: "echec", raison: `cannot read ${chemin}: ${(e as Error).message}` };
  }
}

/** Télécharge un article libre. Un échec ne refuse pas la lecture : elle est mise en attente (voir REESSAI). */
export async function telechargerArticle(url: string, delaiMs = 60_000): Promise<TexteArticle> {
  try {
    const r = await fetch(url, { headers: { "user-agent": AGENT_HTTP, accept: "application/pdf,text/html;q=0.9,*/*;q=0.5" }, redirect: "follow", signal: AbortSignal.timeout(delaiMs) });
    if (!r.ok) return { statut: "echec", raison: `the site answered ${r.status} ${r.statusText}` };
    return await versTexte(new Uint8Array(await r.arrayBuffer()), r.headers.get("content-type") ?? "");
  } catch (e) {
    return { statut: "echec", raison: `download failed: ${(e as Error).message}` };
  }
}

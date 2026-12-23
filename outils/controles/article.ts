/**
 * Obtenir le texte d'un article pour y chercher les citations : depuis un fichier (PDF, HTML, texte)
 * ou en le téléchargeant à son adresse légale (partie « Accès » de la lecture).
 *
 * Le texte n'est jamais enregistré dans le dépôt : il sert au contrôle, puis il est oublié.
 */
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { inflateRawSync } from "node:zlib";
import { normaliser, squelette } from "./citations.ts";

/** Délai de réessai quand un article libre ne se télécharge pas (décision de Guillaume, 09/12/2026). */
export const REESSAI = { intervalleHeures: 24, joursMaximum: 7 } as const;

/** Nom envoyé aux sites des éditeurs : générique, sans donnée personnelle. */
const AGENT_HTTP = "OpenSportsEvidence-checker/1.0 (+https://github.com/issman12/open-sports-evidence)";

/** pdf : adresse du PDF annoncée par une page web (page d'accueil d'un article). */
export type TexteArticle = { statut: "ok"; texte: string; format: "pdf" | "html" | "xml" | "word" | "texte"; pdf?: string } | { statut: "echec"; raison: string };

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

/** Texte d'un article au format XML des revues (JATS), tel que le donne Europe PMC. */
export function texteDuXml(xml: string): string {
  const corps = xml
    .replace(/<\?[\s\S]*?\?>|<!--[\s\S]*?-->|<!DOCTYPE[^>[]*(\[[\s\S]*?\])?>/g, "")
    .replace(/<(journal-meta|tex-math|mml:annotation)\b[\s\S]*?<\/\1>/g, " ")
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    // Mise en forme à l'intérieur d'une phrase : retirée sans ajouter d'espace.
    .replace(/<\/?(italic|bold|sup|sub|sc|monospace|underline|styled-content|named-content|xref|ext-link|email|roman)\b[^>]*>/g, "");
  return texteDuHtml(corps.replace(/<\/(article-title|title|p|label|caption|sec|td|th|tr|list-item|abstract|ref|surname|kwd|mml:math)>|<break\s*\/>/g, "$&\n").replace(/<\/[a-z:-]+>\n/g, "\n")).replace(/[ \t]+/g, " ").replace(/\n\s*\n+/g, "\n");
}

/** Lit un fichier d'une archive ZIP (un .docx en est une). Renvoie null s'il n'y est pas. */
function fichierDuZip(o: Uint8Array, nom: string): Uint8Array | null {
  const b = Buffer.from(o.buffer, o.byteOffset, o.byteLength);
  const fin = b.lastIndexOf(Buffer.from([0x50, 0x4b, 0x05, 0x06]));
  if (fin < 0) return null;
  let p = b.readUInt32LE(fin + 16);
  for (let n = b.readUInt16LE(fin + 10); n > 0; n--) {
    if (b.readUInt32LE(p) !== 0x02014b50) return null;
    const [methode, taille, ln, lx, lc, debut] = [b.readUInt16LE(p + 10), b.readUInt32LE(p + 20), b.readUInt16LE(p + 28), b.readUInt16LE(p + 30), b.readUInt16LE(p + 32), b.readUInt32LE(p + 42)];
    if (b.toString("utf8", p + 46, p + 46 + ln) === nom) {
      const d = debut + 30 + b.readUInt16LE(debut + 26) + b.readUInt16LE(debut + 28);
      const brut = b.subarray(d, d + taille);
      return methode === 0 ? brut : inflateRawSync(brut, { maxOutputLength: 100_000_000 });
    }
    p += 46 + ln + lx + lc;
  }
  return null;
}

/** Texte d'un fichier Word (.docx), notes de bas de page comprises. Renvoie null si ce n'en est pas un. */
export function texteDuWord(octets: Uint8Array): string | null {
  const parties = ["word/document.xml", "word/footnotes.xml"].map((n) => fichierDuZip(octets, n));
  if (!parties[0]) return null;
  return parties.filter((x) => x !== null).map((x) => texteDuHtml(
    new TextDecoder("utf-8").decode(x).replace(/<w:(instrText|delText)\b[\s\S]*?<\/w:\1>/g, "").replace(/<w:tab\/>|<\/w:tc>/g, "\t").replace(/<w:br[^>]*>|<\/w:p>/g, "\n").replace(/<[^>]+>/g, ""),
  )).join("\n");
}

/** En dessous, ce n'est pas un article entier : page d'accueil, page anti-robot, formulaire, scan sans texte. */
const TAILLE_MINIMALE = { html: 12_000, autre: 3_000 } as const;

/**
 * Est-ce bien l'article attendu ? Le titre doit s'y trouver, ou au moins 7 de ses mots importants sur 10
 * (le titre change parfois un peu entre un document de travail et la revue). Renvoie la raison sinon.
 */
export function pourquoiPasLeBonArticle(a: Extract<TexteArticle, { statut: "ok" }>, titre: string): string | null {
  const minimum = a.format === "html" ? TAILLE_MINIMALE.html : TAILLE_MINIMALE.autre;
  if (a.texte.trim().length < minimum) return `only ${a.texte.trim().length} characters of text: not a full paper`;
  return titrePresent(a.texte, titre) ? null : "the title of the study is not in this document: probably another page or paper";
}

/** Le titre est dans le texte, à l'identique ou pour au moins 70 % de ses mots. */
export function titrePresent(texte: string, titre: string): boolean {
  if (squelette(texte).includes(squelette(titre))) return true;
  const sansAccents = (x: string) => normaliser(x).normalize("NFD").replace(/\p{M}/gu, "");
  const mots = (x: string) => sansAccents(x).split(/[^\p{L}\p{N}]+/u).filter((m) => m.length >= 4);
  const dans = new Set(mots(texte));
  const voulus = [...new Set(mots(titre))];
  return voulus.length > 0 && voulus.filter((m) => dans.has(m)).length / voulus.length >= 0.7;
}

function estPdf(octets: Uint8Array): boolean {
  return octets[0] === 0x25 && octets[1] === 0x50 && octets[2] === 0x44 && octets[3] === 0x46; // %PDF
}

async function versTexte(octets: Uint8Array, indice: string): Promise<TexteArticle> {
  if (estPdf(octets)) return { statut: "ok", texte: await texteDuPdf(octets), format: "pdf" };
  if (octets[0] === 0x50 && octets[1] === 0x4b) {
    const word = texteDuWord(octets);
    return word === null ? { statut: "echec", raison: "the file is an archive, not a paper" } : { statut: "ok", texte: word, format: "word" };
  }
  if (octets.subarray(0, 4000).includes(0)) return { statut: "echec", raison: "the file format is not supported" };
  const brut = new TextDecoder("utf-8").decode(octets);
  if (/^\s*(<\?xml[^>]*>\s*)?(<!--[\s\S]*?-->\s*)?(<!DOCTYPE article[^>]*>\s*)?<article[\s>]/i.test(brut) && /<article-meta[\s>]/.test(brut)) return { statut: "ok", texte: texteDuXml(brut), format: "xml" };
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

/** Le PDF annoncé par la page d'un article : balise « citation_pdf_url » des revues, sinon premier lien .pdf du même site. */
export function lienVersPdf(html: string, page: string): string | null {
  const meta = [...html.matchAll(/<meta\b[^>]*>/gi)].map((m) => m[0]).find((m) => /name=["']citation_pdf_url["']/i.test(m));
  const brut = /content=["']([^"']+)["']/i.exec(meta ?? "")?.[1] ?? /<a\b[^>]*href=["']([^"']+\.pdf(?:[?#][^"']*)?)["']/i.exec(html)?.[1];
  if (!brut) return null;
  try {
    const u = new URL(brut.replace(/&amp;/g, "&"), page);
    return /^https?:$/.test(u.protocol) && (meta || u.host === new URL(page).host) ? u.href : null;
  } catch { return null; }
}

/** Télécharge un article libre. Un échec ne refuse pas la lecture : elle est mise en attente (voir REESSAI). */
export async function telechargerArticle(url: string, delaiMs = 60_000): Promise<TexteArticle> {
  try {
    const demander = () => fetch(url, { headers: { "user-agent": AGENT_HTTP, accept: "application/pdf,application/xml;q=0.9,text/html;q=0.8,*/*;q=0.5" }, redirect: "follow", signal: AbortSignal.timeout(delaiMs) });
    let r = await demander();
    if ([429, 500, 502, 503, 504].includes(r.status)) {
      // Panne passagère, ou le site demande de ralentir : un seul nouvel essai, après le délai qu'il indique (20 s au plus).
      const attente = Number(r.headers.get("retry-after")) || 4;
      if (attente <= 20) { await new Promise((f) => setTimeout(f, attente * 1000)); r = await demander(); }
    }
    if (!r.ok) return { statut: "echec", raison: `the site answered ${r.status} ${r.statusText}` };
    const octets = new Uint8Array(await r.arrayBuffer());
    const a = await versTexte(octets, r.headers.get("content-type") ?? "");
    if (a.statut === "ok" && a.format === "html") {
      const pdf = lienVersPdf(new TextDecoder("utf-8").decode(octets), r.url || url);
      if (pdf) a.pdf = pdf;
    }
    return a;
  } catch (e) {
    return { statut: "echec", raison: `download failed: ${(e as Error).message}` };
  }
}

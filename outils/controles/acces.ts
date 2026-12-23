/**
 * Trouver le texte intégral d'une étude aux adresses légales connues, sans rien demander au contributeur
 * (principe de Guillaume, 22/12/2026 : « un contributeur connecte son agent, et c'est tout »).
 *
 * Ordre : l'adresse notée par le thème (etudes.yaml, texte_url), le service officiel d'Europe PMC, puis
 * toutes les versions libres connues d'OpenAlex. Un refus d'un site n'est jamais contourné : on passe à la
 * suivante. Chaque document reçu est vérifié (titre, longueur) avant d'être accepté.
 */
import { pourquoiPasLeBonArticle, telechargerArticle, type TexteArticle } from "./article.ts";

export type EtudeAChercher = { titre: string; titre_original?: string; doi: string | null; texte_url?: string };
export type Tentative = { url: string; raison: string };
export type TexteTrouve =
  | { statut: "ok"; url: string; article: Extract<TexteArticle, { statut: "ok" }>; tentatives: Tentative[] }
  | { statut: "echec"; tentatives: Tentative[] };

const ENTETES = { "user-agent": "OpenSportsEvidence-checker/1.0 (+https://github.com/issman12/open-sports-evidence)" };
const ADRESSES_MAX = 10;

async function json<T>(url: string): Promise<T | null> {
  try {
    const r = await fetch(url, { headers: ENTETES, signal: AbortSignal.timeout(20_000) });
    return r.ok ? ((await r.json()) as T) : null;
  } catch { return null; }
}

async function europePmc(doi: string): Promise<string[]> {
  type R = { resultList?: { result?: { pmcid?: string; isOpenAccess?: string; doi?: string }[] } };
  const r = await json<R>(`https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&pageSize=5&query=${encodeURIComponent(`DOI:"${doi}"`)}`);
  return (r?.resultList?.result ?? []).filter((x) => x.pmcid && x.isOpenAccess === "Y" && x.doi?.toLowerCase() === doi.toLowerCase())
    .map((x) => `https://www.ebi.ac.uk/europepmc/webservices/rest/${x.pmcid}/fullTextXML`);
}

async function openAlex(doi: string): Promise<string[]> {
  type L = { is_oa?: boolean; pdf_url?: string | null; landing_page_url?: string | null };
  const w = await json<{ best_oa_location?: L | null; locations?: L[] }>(`https://api.openalex.org/works/https://doi.org/${encodeURIComponent(doi)}`);
  const libres = [w?.best_oa_location, ...(w?.locations ?? [])].filter((l): l is L => !!l && l.is_oa !== false);
  return [...libres.map((l) => l.pdf_url), ...libres.map((l) => l.landing_page_url)].filter((u): u is string => !!u);
}

/** Les adresses des catalogues ouverts pour un DOI. */
export async function adressesDesCatalogues(doi: string): Promise<string[]> {
  return (await Promise.all([europePmc(doi), openAlex(doi)])).flat();
}

export type OutilsAcces = { telecharger?: (url: string) => Promise<TexteArticle>; catalogues?: (doi: string) => Promise<string[]> };

const verifier = (a: Extract<TexteArticle, { statut: "ok" }>, e: EtudeAChercher) =>
  pourquoiPasLeBonArticle(a, e.titre) && (e.titre_original ? pourquoiPasLeBonArticle(a, e.titre_original) : pourquoiPasLeBonArticle(a, e.titre));

/** Essaie chaque adresse, une par une, et rend chaque bon document trouvé. */
export async function* documents(e: EtudeAChercher, o: OutilsAcces, tentatives: Tentative[], enPlus: string[] = []): AsyncGenerator<{ url: string; article: Extract<TexteArticle, { statut: "ok" }> }> {
  const vues = new Set<string>();
  const suivantes: string[] = [];
  async function* adresses() {
    if (e.texte_url) yield e.texte_url;
    if (e.doi) yield* await (o.catalogues ?? adressesDesCatalogues)(e.doi);
    yield* enPlus;
  }
  // Une page d'article qui annonce son PDF : le PDF est essayé juste après elle.
  async function* avecPdf() { for await (const u of adresses()) { yield u; while (suivantes.length) yield suivantes.shift()!; } }
  for await (const url of avecPdf()) {
    if (vues.has(url) || !/^https?:\/\//.test(url)) continue;
    if (vues.size >= ADRESSES_MAX) return;
    vues.add(url);
    const article = await (o.telecharger ?? telechargerArticle)(url);
    const raison = article.statut === "echec" ? article.raison : verifier(article, e);
    if (article.statut === "ok" && !raison) yield { url, article };
    else {
      tentatives.push({ url, raison: raison! });
      if (article.statut === "ok" && article.pdf) suivantes.push(article.pdf);
    }
  }
}

/** Le premier bon document, ou la liste de ce qui a été essayé. */
export async function obtenirTexte(e: EtudeAChercher, o: OutilsAcces = {}): Promise<TexteTrouve> {
  const tentatives: Tentative[] = [];
  for await (const d of documents(e, o, tentatives)) return { statut: "ok", ...d, tentatives };
  return { statut: "echec", tentatives };
}

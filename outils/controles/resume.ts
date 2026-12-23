/**
 * Le résumé d'une étude dont aucun texte intégral libre n'est connu (protocole : « lue sur son résumé »).
 * Il est pris à sa source à chaque fois (etudes.yaml, resume_url) et jamais copié dans le dépôt : seules les
 * phrases citées sont publiées.
 */
import { titrePresent, texteDuHtml } from "./article.ts";

export type Resume = { statut: "ok"; url: string; texte: string } | { statut: "echec"; url: string; raison: string };
export type EtudeAResumer = { titre: string; titre_original?: string; resume_url?: string; texte_url?: string };

const ENTETES = { "user-agent": "OpenSportsEvidence-checker/1.0 (+https://github.com/issman12/open-sports-evidence)" };
const LONGUEUR_MINIMALE = 150;

/** Une étude à lire sur son résumé : elle en a un, et aucune adresse de texte intégral n'est connue. */
export const surResume = (e: { resume_url?: string; texte_url?: string }) => !!e.resume_url && !e.texte_url;

/** OpenAlex donne le résumé sous forme d'index : mot → positions. */
export function resumeOpenAlex(j: { title?: string | null; abstract_inverted_index?: Record<string, number[]> | null }): { titre: string; resume: string } {
  const mots: string[] = [];
  for (const [mot, positions] of Object.entries(j.abstract_inverted_index ?? {})) for (const p of positions) mots[p] = mot;
  return { titre: j.title ?? "", resume: mots.filter((m) => m !== undefined).join(" ") };
}

/** Europe PMC : la première réponse, si c'est bien l'identifiant demandé. */
export function resumeEuropePmc(j: { resultList?: { result?: { id?: string; title?: string; abstractText?: string }[] } }, id: string): { titre: string; resume: string } {
  const a = j.resultList?.result?.find((x) => x.id === id);
  return { titre: texteDuHtml(a?.title ?? ""), resume: texteDuHtml(a?.abstractText ?? "") };
}

/** Une page IDEAS (RePEc) : le titre et le bloc « abstract-body ». */
export function resumeRepec(html: string): { titre: string; resume: string } {
  const bloc = /<div[^>]*id="abstract-body"[^>]*>([\s\S]*?)<\/div>/i.exec(html)?.[1] ?? "";
  return { titre: texteDuHtml(/<title>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? ""), resume: texteDuHtml(bloc) };
}

export async function obtenirResume(e: EtudeAResumer, lire: typeof fetch = fetch): Promise<Resume> {
  const url = e.resume_url;
  if (!url) return { statut: "echec", url: "", raison: "no address for the abstract" };
  const echec = (raison: string): Resume => ({ statut: "echec", url, raison });
  const id = /^https:\/\/openalex\.org\/(W\d+)$/.exec(url)?.[1];
  const epmc = /^https:\/\/europepmc\.org\/article\/([A-Z]+)\/([A-Z0-9]+)$/.exec(url);
  const adresse = id ? `https://api.openalex.org/works/${id}?select=title,abstract_inverted_index`
    : epmc ? `https://www.ebi.ac.uk/europepmc/webservices/rest/search?format=json&resultType=core&query=${encodeURIComponent(`EXT_ID:${epmc[2]} AND SRC:${epmc[1]}`)}` : url;
  try {
    const r = await lire(adresse, { headers: ENTETES, signal: AbortSignal.timeout(30_000) });
    if (!r.ok) return echec(`the site answered ${r.status}`);
    const { titre, resume } = id ? resumeOpenAlex((await r.json()) as Parameters<typeof resumeOpenAlex>[0])
      : epmc ? resumeEuropePmc((await r.json()) as Parameters<typeof resumeEuropePmc>[0], epmc[2]) : resumeRepec(await r.text());
    if (resume.trim().length < LONGUEUR_MINIMALE) return echec("no abstract at this address");
    if (![e.titre, e.titre_original].some((t) => t && titrePresent(titre, t))) return echec("the title at this address is not the title of the study");
    return { statut: "ok", url, texte: `${titre.trim()}\n\nABSTRACT\n${resume.trim()}\n` };
  } catch (x) { return echec(`could not be reached (${(x as Error).name})`); }
}

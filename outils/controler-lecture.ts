/**
 * Contrôle d'une lecture avant qu'elle compte : format, puis citations retrouvées dans l'article.
 *
 * Usage : npm run controler -- <lecture.json> [--article <fichier PDF, HTML ou texte>]
 * Sans --article, l'article est téléchargé à l'adresse donnée dans « acces.url » (texte intégral libre).
 *
 * Sortie : 0 = acceptée ; 1 = refusée (le message dit quoi corriger) ;
 *          2 = en attente (article libre pas téléchargeable ; nouvel essai chaque jour pendant 7 jours).
 */
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { SOURCES_LIBRES } from "../schemas/index.ts";
import { lireArticle, REESSAI, telechargerArticle } from "./controles/article.ts";
import { verifierCitations } from "./controles/citations.ts";
import { controlerLecture } from "./controles/format.ts";
import { chargerTheme } from "./themes.ts";

const { values, positionals } = parseArgs({ allowPositionals: true, options: { article: { type: "string" } } });
const fichier = positionals[0];
if (!fichier) { console.error("Usage: npm run controler -- <reading.json> [--article <file>]"); process.exit(1); }

function fin(code: 0 | 1 | 2, titre: string, lignes: string[] = []): never {
  console.log(`${["✓", "✗", "…"][code]} ${titre}`);
  for (const l of lignes) console.log(`  - ${l}`);
  process.exit(code);
}

let brut: { theme?: string };
try { brut = JSON.parse(readFileSync(fichier, "utf8")); } catch (e) { fin(1, `${fichier} is not valid JSON`, [(e as Error).message]); }
const { donnees: theme, problemes } = chargerTheme(join(process.cwd(), "themes", String(brut.theme ?? "")));
if (!theme) fin(1, `Unknown theme "${brut.theme}"`, problemes.map((p) => p.message));

const format = controlerLecture(brut, theme);
if (!format.ok) fin(1, `Format: ${format.problemes.length} ${format.problemes.length === 1 ? "problem" : "problems"} to fix`, format.problemes);
const l = format.lecture;
console.log("✓ Format: the reading follows the record template and the theme's protocol");

const libre = l.acces.texte === "integral" && (SOURCES_LIBRES as readonly string[]).includes(l.acces.source);
let article;
if (values.article) article = await lireArticle(values.article);
else if (libre && l.acces.url) article = await telechargerArticle(l.acces.url);
else fin(0, "Quotes: this paper is not freely available, so its quotes must be checked on the contributor's computer, with --article <file>. The reading is marked \"quotes checked locally\".");

if (article.statut === "echec")
  fin(2, `Quotes: the paper could not be downloaded (${article.raison}). The reading waits; the check is tried again every ${REESSAI.intervalleHeures} hours for ${REESSAI.joursMaximum} days, then a human looks at it.`);
const bilan = verifierCitations(l, article.texte);
if (bilan.manquantes.length)
  fin(1, `Quotes: ${bilan.manquantes.length} of ${bilan.total} not found word for word in the paper`, bilan.manquantes.map((m) => `${m.champ} ("${m.ou}"): "${m.texte.length > 90 ? m.texte.slice(0, 90) + "…" : m.texte}"`));
fin(0, `Quotes: all ${bilan.total} found word for word in the paper (${article.format})`);

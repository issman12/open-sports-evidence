/**
 * Vérifie que chaque lien interne du site construit (dist/) mène à une page ou un fichier qui existe,
 * y compris les ancres (#section). Usage : npm run liens (après npm run build).
 * Les liens externes ne sont pas suivis ici : ils dépendent de sites que le projet ne contrôle pas.
 */
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";

const DIST = join(process.cwd(), "dist");
/** Base du site en ligne (ex. /open-sports-evidence/) : retirée des liens avant de chercher les fichiers. */
const BASE = (process.env.OSE_BASE ?? "/").replace(/\/?$/, "/");
const pages = (function lister(d: string): string[] {
  return readdirSync(d).flatMap((f) => { const c = join(d, f); return statSync(c).isDirectory() ? lister(c) : f.endsWith(".html") ? [c] : []; });
})(DIST);

const ids = new Map<string, Set<string>>();
const idsDe = (fichier: string) => {
  if (!ids.has(fichier)) ids.set(fichier, new Set([...readFileSync(fichier, "utf8").matchAll(/\sid="([^"]+)"/g)].map((m) => m[1])));
  return ids.get(fichier)!;
};
const cible = (brut: string) => {
  const chemin = BASE !== "/" && brut.startsWith(BASE) ? brut.slice(BASE.length - 1) : brut;
  if (BASE !== "/" && chemin === brut) return null; // un lien interne qui oublie la base mène nulle part en ligne
  const c = join(DIST, decodeURIComponent(chemin));
  if (chemin.endsWith("/")) return existsSync(join(c, "index.html")) ? join(c, "index.html") : null;
  return existsSync(c) && statSync(c).isFile() ? c : existsSync(join(c, "index.html")) ? join(c, "index.html") : null;
};

let morts = 0;
for (const page of pages) {
  const html = readFileSync(page, "utf8");
  const ici = "/" + relative(DIST, page).replace(/index\.html$/, "");
  for (const [, attr] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    if (/^(https?:|mailto:|data:|javascript:|\/\/)/.test(attr)) continue;
    const [chemin, ancre] = attr.split("#");
    const fichier = chemin === "" ? page : chemin.startsWith("/") ? cible(chemin.split("?")[0]) : cible(new URL(chemin, `http://x${ici}`).pathname);
    if (!fichier) { morts++; console.log(`✗ ${ici} → ${attr} (page not found)`); continue; }
    if (ancre && fichier.endsWith(".html") && !idsDe(fichier).has(ancre)) { morts++; console.log(`✗ ${ici} → ${attr} (no #${ancre} on that page)`); }
  }
}
console.log(morts ? `${morts} broken internal links in ${pages.length} pages` : `✓ ${pages.length} pages, no broken internal link`);
process.exit(morts ? 1 : 0);

// Configuration du site Open Sports Evidence (Astro). Le site est construit à partir des dossiers themes/.
//
// En ligne, le site est servi sous une adresse de dépôt (GitHub Pages : /open-sports-evidence/).
// OSE_BASE et OSE_SITE le disent au moment de la construction ; sans elles (sur un ordinateur), le site
// est à la racine. Les liens écrits « /page/ » dans le code sont alors complétés après la construction.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "astro/config";

const base = (process.env.OSE_BASE ?? "/").replace(/\/?$/, "/");

/** Ajoute la base aux liens internes des pages construites (href, src, action), une seule fois. */
function prefixerLiens() {
  return {
    name: "ose-prefixer-liens",
    hooks: {
      "astro:build:done": ({ dir }) => {
        if (base === "/") return;
        const racine = base.slice(0, -1);
        const lister = (d) => readdirSync(d).flatMap((f) => { const c = join(d, f); return statSync(c).isDirectory() ? lister(c) : f.endsWith(".html") ? [c] : []; });
        for (const f of lister(fileURLToPath(dir))) {
          const html = readFileSync(f, "utf8");
          const neuf = html.replace(/(\s(?:href|src|action)=")(\/(?!\/)[^"]*)"/g, (m, debut, chemin) => (chemin === racine || chemin.startsWith(base) ? m : `${debut}${racine}${chemin}"`));
          if (neuf !== html) writeFileSync(f, neuf);
        }
      },
    },
  };
}

export default defineConfig({
  srcDir: "./site/src",
  publicDir: "./site/public",
  outDir: "./dist",
  output: "static",
  trailingSlash: "always",
  site: process.env.OSE_SITE,
  base,
  integrations: [prefixerLiens()],
});

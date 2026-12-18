// Configuration du site Open Sports Evidence (Astro). Le site est construit à partir des dossiers themes/.
import { defineConfig } from "astro/config";

export default defineConfig({
  srcDir: "./site/src",
  publicDir: "./site/public",
  outDir: "./dist",
  output: "static",
  trailingSlash: "always",
});

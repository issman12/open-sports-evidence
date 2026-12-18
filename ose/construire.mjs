// Construit l'outil du contributeur en un seul fichier (ose/dist/ose.mjs), prêt pour npm.
// pdf.js reste une dépendance à part : il a besoin de ses propres fichiers (polices).
import { build } from "esbuild";
import { chmodSync } from "node:fs";
await build({
  entryPoints: ["ose/src/ose.ts"],
  outfile: "ose/dist/ose.mjs",
  bundle: true,
  platform: "node",
  target: "node22",
  format: "esm",
  external: ["pdfjs-dist", "pdfjs-dist/*"],
  banner: { js: "#!/usr/bin/env node\nimport { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
  logLevel: "warning",
});
chmodSync("ose/dist/ose.mjs", 0o755);
console.log("✓ ose/dist/ose.mjs");

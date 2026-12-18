/**
 * Tire au sort les fiches à relire par un humain. Usage : npm run tirage -- <graine publiée>
 * La graine est publiée avant le tirage (par exemple la date et l'identifiant du dernier commit),
 * pour que n'importe qui puisse refaire le tirage.
 */
import { tirerFiches } from "./controles/tirage.ts";
import { chargerTheme, listerThemes } from "./themes.ts";

const graine = process.argv[2];
if (!graine) { console.error("Usage: npm run tirage -- <published seed>"); process.exit(1); }
for (const dossier of listerThemes()) {
  const { donnees: t } = chargerTheme(dossier);
  if (!t) continue;
  const fiches = t.fiches.map((f) => f.etude);
  const relues = t.fiches.filter((f) => f.verification.relue_au_hasard).map((f) => f.etude);
  const tirees = tirerFiches(fiches, graine, relues);
  console.log(`${t.theme.id}: ${fiches.length} records, ${relues.length} already re-read, ${tirees.length} drawn${tirees.length ? `: ${tirees.join(", ")}` : ""}`);
}

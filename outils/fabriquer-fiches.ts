/**
 * Fabrique les fiches finales à partir des lectures publiées (themes/<thème>/lectures/<étude>/).
 *
 * Usage : npm run fiches                (écrit ou met à jour themes/<thème>/fiches/<étude>.json)
 *         npm run fiches -- --verifier  (n'écrit rien ; échoue si une fiche publiée ne correspond pas à ses lectures)
 *
 * Une fiche déjà publiée garde son numéro de version, son suivi des anomalies et son historique.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { Fiche } from "../schemas/index.ts";
import { listerCitations } from "./controles/citations.ts";
import { fabriquerFiche } from "./controles/fiche.ts";
import { chargerLectures, etudesAvecLectures } from "./controles/lectures.ts";
import { chargerTheme, listerThemes } from "./themes.ts";

const { values } = parseArgs({ options: { verifier: { type: "boolean", default: false }, date: { type: "string" } } });
const aujourdhui = values.date ?? new Date().toISOString().slice(0, 10);
let erreurs = 0;

for (const dossier of listerThemes()) {
  const { donnees: t } = chargerTheme(dossier);
  if (!t) continue;
  for (const etude of etudesAvecLectures(dossier)) {
    const nom = `${t.theme.id}/${etude}`;
    const l = chargerLectures(dossier, t, etude);
    if (l.problemes.length) { erreurs++; console.log(`✗ ${nom}`); for (const p of l.problemes) console.log(`  - ${p}`); continue; }
    if (!l.A || !l.B) { console.log(`… ${nom}: waiting for reading ${l.A ? "B" : "A"}`); continue; }
    const chemin = join(dossier, "fiches", `${etude}.json`);
    const precedente = existsSync(chemin) ? Fiche.parse(JSON.parse(readFileSync(chemin, "utf8"))) : undefined;
    const total = [l.A, l.B, ...(l.C ? [l.C] : [])].reduce((s, x) => s + listerCitations(x).length, 0);
    const issue = fabriquerFiche({ theme: t, A: l.A, B: l.B, C: l.C, decisions: l.decisions, citations: { trouvees: total, total }, date: aujourdhui, precedente });
    if (issue.statut === "attente-3e-lecture") { console.log(`… ${nom}: needs a third reading on ${issue.points.map((p) => p.cle).join(", ")}`); continue; }
    if (issue.statut === "attente-arbitrage") { console.log(`… ${nom}: needs a human decision on ${issue.points.map((p) => p.point.cle).join(", ")}`); continue; }
    const texte = JSON.stringify(issue.fiche, null, 2) + "\n";
    const actuel = existsSync(chemin) ? readFileSync(chemin, "utf8") : null;
    if (actuel === texte) { console.log(`✓ ${nom}: record matches its readings (${issue.pointsCompares} points, ${issue.reglements.length} settled)`); continue; }
    if (values.verifier) { erreurs++; console.log(`✗ ${nom}: the published record does not match its readings. Run npm run fiches.`); continue; }
    writeFileSync(chemin, texte);
    console.log(`✓ ${nom}: record ${actuel ? "updated" : "created"} (${issue.pointsCompares} points, ${issue.reglements.length} settled)`);
  }
}
process.exit(erreurs ? 1 : 0);

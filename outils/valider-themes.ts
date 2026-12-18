/** Contrôle tous les thèmes. Usage : npm run valider. Sort en erreur s'il y a un problème. */
import { chargerLectures, etudesAvecLectures } from "./controles/lectures.ts";
import { chargerTheme, listerThemes } from "./themes.ts";

let total = 0;
for (const dossier of listerThemes()) {
  const { donnees, problemes } = chargerTheme(dossier);
  // Lectures publiées et décisions humaines : même contrôle de format que pour une lecture qui arrive.
  const etudesLues = donnees ? etudesAvecLectures(dossier) : [];
  if (donnees) for (const etude of etudesLues) for (const m of chargerLectures(dossier, donnees, etude).problemes) problemes.push({ fichier: `${dossier}/lectures/${etude}`, message: m });
  const nom = dossier.split("/").pop();
  if (problemes.length === 0 && donnees) {
    console.log(`✓ ${nom} : ${donnees.questions.length} questions, ${donnees.etudes.length} études, ${donnees.fiches.length} fiches, lectures de ${etudesLues.length} études${donnees.theme.fictif ? " (thème fictif)" : ""}`);
  } else {
    console.log(`✗ ${nom} : ${problemes.length} problème(s)`);
    for (const p of problemes) console.log(`  - ${p.fichier.replace(/^.*themes\//, "themes/")} : ${p.message}`);
  }
  total += problemes.length;
}
process.exit(total ? 1 : 0);

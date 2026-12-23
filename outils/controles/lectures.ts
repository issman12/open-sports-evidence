/**
 * Lectures publiées d'une étude : themes/<thème>/lectures/<étude>/<compte>.json (A, B, et C s'il y en a une),
 * et décisions humaines : themes/<thème>/decisions/<étude>.yaml.
 * Une lecture n'est rangée ici, en clair, qu'après la fusion (lectures sous scellé, étape C5).
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import { Decisions, type DecisionT, type LectureCT, type LectureT } from "../../schemas/index.ts";
import type { ThemeCharge } from "../themes.ts";
import { controlerLecture, controlerLectureC } from "./format.ts";
import { comparer } from "./comparer.ts";

export type LecturesEtude = { A?: LectureT; B?: LectureT; C?: LectureCT; decisions: DecisionT[]; problemes: string[] };

export function etudesAvecLectures(dossierTheme: string): string[] {
  const d = join(dossierTheme, "lectures");
  return existsSync(d) ? readdirSync(d, { withFileTypes: true }).filter((x) => x.isDirectory()).map((x) => x.name).sort() : [];
}

export function chargerLectures(dossierTheme: string, t: ThemeCharge, etude: string): LecturesEtude {
  const r: LecturesEtude = { decisions: [], problemes: [] };
  const d = join(dossierTheme, "lectures", etude);
  // Lectures en clair seulement : pas les reçus (.recu.json), contrôles (.controle.json) ni scellés (.json.age).
  const fichiers = existsSync(d) ? readdirSync(d).filter((f) => /^[A-Za-z0-9-]+\.json$/.test(f)).sort() : [];
  const brutes = fichiers.map((f) => ({ f, brut: JSON.parse(readFileSync(join(d, f), "utf8")) as { tracabilite?: { place?: string; compte?: string } } }));
  for (const { f, brut } of brutes.filter((x) => x.brut.tracabilite?.place !== "C")) {
    const c = controlerLecture(brut, t, { recue: true });
    if (!c.ok || !c.lecture) { r.problemes.push(...c.problemes.map((p) => `${f}: ${p}`)); continue; }
    const place = c.lecture.tracabilite.place as "A" | "B";
    if (r[place]) r.problemes.push(`${f}: there are two readings in place ${place}`);
    r[place] = c.lecture;
    if (`${c.lecture.tracabilite.compte}.json` !== f) r.problemes.push(`${f}: the file must be named after the account (${c.lecture.tracabilite.compte}.json)`);
    if (c.lecture.etude !== etude) r.problemes.push(`${f}: reading of "${c.lecture.etude}" in the folder of "${etude}"`);
  }
  const fc = join(dossierTheme, "decisions", `${etude}.yaml`);
  if (existsSync(fc)) {
    const dec = Decisions.safeParse(parse(readFileSync(fc, "utf8")));
    if (dec.success) r.decisions = dec.data;
    else r.problemes.push(...dec.error.issues.map((i) => `decisions/${etude}.yaml: ${i.path.join(".")}: ${i.message}`));
  }
  const brutC = brutes.find((x) => x.brut.tracabilite?.place === "C");
  if (brutC) {
    const demandes = r.A && r.B ? comparer(r.A, r.B, t).desaccords.map((p) => p.cle) : [];
    const c = controlerLectureC(brutC.brut, t, demandes, { recue: true });
    if (!c.ok || !c.lecture) r.problemes.push(...c.problemes.map((p) => `${brutC.f}: ${p}`));
    else r.C = c.lecture;
  }
  return r;
}

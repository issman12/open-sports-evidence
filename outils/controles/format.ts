/**
 * Contrôle du format d'une lecture (docs/plateforme/conception.md, point 4.1, contrôles 1 et 4) :
 * elle respecte le modèle de fiche, elle est cohérente avec son thème, et elle utilise les versions en cours.
 *
 * Les messages sont en anglais simple : ils sont lus par les contributeurs, dans leur pull request.
 */
import type { z } from "zod";
import { Lecture, LectureC, SOURCES_LIBRES, type LectureCT, type LectureT } from "../../schemas/index.ts";
import type { ThemeCharge } from "../themes.ts";

/** Version en cours des consignes générales des agents (fixée avec /evidence, étape C6). */
export const VERSION_CONSIGNES = "2.1";
/** Versions des consignes encore acceptées : 2.1 n'ajoute que des champs facultatifs, utilisés par les thèmes qui les déclarent. */
export const VERSIONS_CONSIGNES_ACCEPTEES = ["2.0", "2.1"];

export type ResultatFormat<T> = { ok: true; lecture: T; problemes: [] } | { ok: false; lecture?: T; problemes: string[] };

function erreursZod(e: z.ZodError): string[] {
  return e.issues.map((i) => `${i.path.length ? i.path.join(".") : "(whole file)"}: ${i.message}`);
}

function communs(l: LectureT | LectureCT, t: ThemeCharge, p: string[]) {
  if (l.theme !== t.theme.id) p.push(`theme: "${l.theme}" does not match this theme ("${t.theme.id}")`);
  const e = t.etudes.find((x) => x.id === l.etude);
  if (!e) p.push(`etude: "${l.etude}" is not in this theme's list of studies (etudes.yaml)`);
  else if (e.statut !== "retenue") p.push(`etude: "${l.etude}" was excluded from the theme, it should not be read`);
  if (l.tracabilite.version_protocole !== t.theme.version_protocole)
    p.push(`tracabilite.version_protocole: this reading uses protocol ${l.tracabilite.version_protocole}, the current one is ${t.theme.version_protocole}. Update the project instructions and read again.`);
  if (!VERSIONS_CONSIGNES_ACCEPTEES.includes(l.tracabilite.version_consignes))
    p.push(`tracabilite.version_consignes: this reading uses instructions ${l.tracabilite.version_consignes}, the current ones are ${VERSION_CONSIGNES}. Update the project instructions and read again.`);
  return e;
}

/** Contrôle une lecture A ou B (contenu JSON déjà lu). */
export function controlerLecture(brut: unknown, t: ThemeCharge): ResultatFormat<LectureT> {
  const r = Lecture.safeParse(brut);
  if (!r.success) return { ok: false, problemes: erreursZod(r.error) };
  const l = r.data;
  const p: string[] = [];
  const etude = communs(l, t, p);
  if (l.tracabilite.place === "C") p.push("tracabilite.place: a third reading only answers the disputed points (lecture C format)");

  const questions = new Set(t.questions.map((q) => q.id));
  l.resultats.forEach((res, i) => {
    if (!questions.has(res.question)) p.push(`resultats[${i}].question: "${res.question}" is not a question of this theme`);
    else if (etude && !etude.questions.includes(res.question)) p.push(`resultats[${i}].question: "${res.question}" is not listed for this study in etudes.yaml`);
  });
  if (l.acces.texte === "integral" && l.resultats.length === 0) p.push("resultats: a full-text reading must copy at least one result, or explain in acces.detail why there is none");

  const module = t.qualite.modules[l.qualite.module];
  if (!module) p.push(`qualite.module: "${l.qualite.module}" is not one of ${Object.keys(t.qualite.modules).map((m) => `"${m}"`).join(", ")}`);
  else {
    const attendus = [...t.qualite.socle, ...module.criteres].map((c) => c.id);
    for (const a of attendus) if (!l.qualite.criteres.some((c) => c.critere === a)) p.push(`qualite.criteres: the criterion "${a}" is missing`);
    for (const c of l.qualite.criteres) if (!attendus.includes(c.critere)) p.push(`qualite.criteres: "${c.critere}" is not a criterion of the "${l.qualite.module}" checklist`);
    const vus = l.qualite.criteres.map((c) => c.critere);
    for (const c of new Set(vus.filter((v, i) => vus.indexOf(v) !== i))) p.push(`qualite.criteres: "${c}" is rated twice`);
  }
  if (!t.qualite.globale && !l.qualite.globale) p.push("qualite.globale: give the overall quality rating (bon, moyen or faible)");

  l.resultats.forEach((res, i) => {
    const q = t.questions.find((x) => x.id === res.question);
    if (!q) return;
    if (q.mesures && !res.role_mesure) p.push(`resultats[${i}].role_mesure: this theme declares its measures for "${q.id}": say whether this is the main measure ("principale"), a fallback ("repli") or a secondary one ("secondaire")`);
    if (q.favorable && !res.valeur_haute_favorable) p.push(`resultats[${i}].valeur_haute_favorable: say whether a larger value ${q.favorable} ("oui") or not ("non")`);
  });

  if (l.acces.texte === "resume-seulement" && l.acces.source !== "resume-seulement") p.push('acces: an abstract-only reading must have source "resume-seulement"');
  if (l.acces.source === "resume-seulement" && l.acces.texte !== "resume-seulement") p.push('acces: source "resume-seulement" means texte "resume-seulement"');
  if (l.acces.texte === "integral" && (SOURCES_LIBRES as readonly string[]).includes(l.acces.source) && !l.acces.url)
    p.push("acces.url: give the address of the free full text you read, so the checks can find your quotes in it");
  if (l.donnees_code.donnees === "oui" && !l.donnees_code.lien_donnees) p.push('donnees_code.lien_donnees: data marked "oui" needs a link');
  if (l.donnees_code.code === "oui" && !l.donnees_code.lien_code) p.push('donnees_code.lien_code: code marked "oui" needs a link');

  return p.length ? { ok: false, lecture: l, problemes: p } : { ok: true, lecture: l, problemes: [] };
}

/** Contrôle une 3e lecture : elle répond seulement aux points demandés, une fois chacun. */
export function controlerLectureC(brut: unknown, t: ThemeCharge, pointsDemandes: string[]): ResultatFormat<LectureCT> {
  const r = LectureC.safeParse(brut);
  if (!r.success) return { ok: false, problemes: erreursZod(r.error) };
  const l = r.data;
  const p: string[] = [];
  communs(l, t, p);
  const vus = new Set<string>();
  for (const rep of l.reponses) {
    if (!pointsDemandes.includes(rep.point)) p.push(`reponses: "${rep.point}" was not a disputed point; answer only ${pointsDemandes.map((x) => `"${x}"`).join(", ")}`);
    if (vus.has(rep.point)) p.push(`reponses: "${rep.point}" is answered twice`);
    vus.add(rep.point);
  }
  for (const d of pointsDemandes) if (!vus.has(d)) p.push(`reponses: the disputed point "${d}" is not answered`);
  return p.length ? { ok: false, lecture: l, problemes: p } : { ok: true, lecture: l, problemes: [] };
}

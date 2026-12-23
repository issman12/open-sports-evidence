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
export const VERSION_CONSIGNES = "2.5";
/** Versions des consignes encore acceptées : 2.1 n'ajoute que des champs facultatifs, utilisés par les thèmes qui les déclarent. */
export const VERSIONS_CONSIGNES_ACCEPTEES = ["2.0", "2.1", "2.2", "2.3", "2.4", "2.5"];

export type ResultatFormat<T> = { ok: true; lecture: T; problemes: [] } | { ok: false; lecture?: T; problemes: string[] };

function erreursZod(e: z.ZodError): string[] {
  return e.issues.map((i) => `${i.path.length ? i.path.join(".") : "(whole file)"}: ${i.message}`);
}

/**
 * « recue » : la lecture est déjà arrivée. La version en cours du protocole est exigée à l'envoi seulement ;
 * ensuite, toute version publiée du protocole (theme.yaml, versions) reste valable.
 */
export type OptionsControle = { recue?: boolean };

function communs(l: LectureT | LectureCT, t: ThemeCharge, p: string[], o: OptionsControle) {
  if (l.theme !== t.theme.id) p.push(`theme: "${l.theme}" does not match this theme ("${t.theme.id}")`);
  const e = t.etudes.find((x) => x.id === l.etude);
  if (!e) p.push(`etude: "${l.etude}" is not in this theme's list of studies (etudes.yaml)`);
  else if (e.statut !== "retenue") p.push(`etude: "${l.etude}" was excluded from the theme, it should not be read`);
  const connue = o.recue && t.theme.versions.some((v) => v.version === l.tracabilite.version_protocole);
  if (l.tracabilite.version_protocole !== t.theme.version_protocole && !connue)
    p.push(`tracabilite.version_protocole: this reading uses protocol ${l.tracabilite.version_protocole}, the current one is ${t.theme.version_protocole}. Update the project instructions and read again.`);
  if (!VERSIONS_CONSIGNES_ACCEPTEES.includes(l.tracabilite.version_consignes))
    p.push(`tracabilite.version_consignes: this reading uses instructions ${l.tracabilite.version_consignes}, the current ones are ${VERSION_CONSIGNES}. Update the project instructions and read again.`);
  return e;
}

/**
 * Les champs « specifique » dont la plateforme se sert (contexte = pays, regroupement des études sur les
 * mêmes matchs) : leur forme est vérifiée, pour qu'une faute ne casse pas une règle sans bruit.
 */
export function controlerSpecifique(s: Record<string, unknown> | undefined, t: ThemeCharge, resume = false): string[] {
  const p: string[] = [];
  const pays = t.questions.some((q) => q.contexte === "pays");
  const groupes = t.theme.regles.regroupement === "competitions-saisons";
  if (!pays && !groupes) return p;
  const objets = (v: unknown) => Array.isArray(v) && v.every((x) => x && typeof x === "object" && !Array.isArray(x));
  const comp = s?.competitions;
  // Un résumé ne nomme pas toujours les compétitions ni les saisons : une liste absente ou vide est acceptée.
  const vide = (v: unknown) => resume && (v === undefined || (Array.isArray(v) && !v.length));
  if (vide(comp) && vide(s?.saisons)) return p;
  if (!objets(comp) || !(comp as unknown[]).length) {
    p.push("specifique.competitions: a list of the competitions studied, each with at least { nom, pays }");
    return p;
  }
  const noms = new Set<string>();
  (comp as Record<string, unknown>[]).forEach((c, i) => {
    if (typeof c.nom !== "string" || c.nom.length < 2) p.push(`specifique.competitions[${i}].nom: the name of the competition`);
    else noms.add(c.nom);
    if (pays && (typeof c.pays !== "string" || c.pays.length < 2)) p.push(`specifique.competitions[${i}].pays: the country, in English (or "non-rapporte")`);
  });
  if (groupes) {
    const sa = s?.saisons;
    if (vide(sa)) return p;
    if (!objets(sa) || !(sa as unknown[]).length) p.push('specifique.saisons: a list of { competition, saison } couples (for example { "competition": "Bundesliga", "saison": "2019-20" })');
    else (sa as Record<string, unknown>[]).forEach((x, i) => {
      if (typeof x.competition !== "string" || !noms.has(x.competition)) p.push(`specifique.saisons[${i}].competition: "${String(x.competition ?? "")}" must be written exactly like a name in specifique.competitions`);
      if (typeof x.saison !== "string" || x.saison.length < 4) p.push(`specifique.saisons[${i}].saison: the season or period, for example "2019-20"`);
    });
    const m = s?.matchs;
    const nombre = (v: unknown) => typeof v === "number" || v === "non-rapporte" || (typeof v === "string" && /^[\d\s,]+$/.test(v));
    if (m !== undefined && !(typeof m === "number" || (m && typeof m === "object" && Object.values(m).every(nombre))))
      p.push('specifique.matchs: numbers of matches, for example { "sans_public": 306, "public_plein": 612 } ("non-rapporte" if unknown)');
  }
  return p;
}

/** Contrôle une lecture A ou B (contenu JSON déjà lu). */
export function controlerLecture(brut: unknown, t: ThemeCharge, o: OptionsControle = {}): ResultatFormat<LectureT> {
  const r = Lecture.safeParse(brut);
  if (!r.success) return { ok: false, problemes: erreursZod(r.error) };
  const l = r.data;
  const p: string[] = [];
  const etude = communs(l, t, p, o);
  if (l.tracabilite.place === "C") p.push("tracabilite.place: a third reading only answers the disputed points (lecture C format)");

  const questions = new Set(t.questions.map((q) => q.id));
  l.resultats.forEach((res, i) => {
    if (!questions.has(res.question)) p.push(`resultats[${i}].question: "${res.question}" is not a question of this theme`);
  });
  if (l.acces.texte === "integral" && l.resultats.length === 0) p.push("resultats: a full-text reading must copy at least one result, or explain in acces.detail why there is none");

  const resume = l.acces.texte === "resume-seulement";
  if (resume) {
    if (!t.theme.fictif && !etude?.resume_url) p.push("acces.texte: this study must be read from its full text, not from its abstract");
    if (l.qualite.criteres.length || l.qualite.globale) p.push('qualite: an abstract is not enough to rate a study: leave "criteres" empty and give no "globale"');
  }
  l.resultats.forEach((res, i) => {
    const chiffres = [res.groupe_a.valeur, res.groupe_b.valeur, res.effet === "non-rapporte" ? res.effet : res.effet.valeur].some((v) => v !== "non-rapporte");
    if (!resume) { if (res.dit_en_mots) p.push(`resultats[${i}].dit_en_mots: only for a study read from its abstract`); }
    else if (chiffres && res.dit_en_mots) p.push(`resultats[${i}].dit_en_mots: leave it out when the abstract gives figures for this result`);
    else if (!chiffres && !res.dit_en_mots) p.push(`resultats[${i}].dit_en_mots: the abstract gives no figure for this result: say what the authors say in words ("baisse", "hausse", "pas-d-effet" or "mitige", see "sens" in questions.yaml)`);
    if (res.dit_en_mots && (res.lecture_effet || res.valeur_haute_favorable)) p.push(`resultats[${i}]: with dit_en_mots, leave out lecture_effet and valeur_haute_favorable (there is no figure to read)`);
  });

  const module = t.qualite.modules[l.qualite.module];
  if (resume) { if (l.qualite.module) p.push('qualite.module: leave it empty ("") for a study read from its abstract'); }
  else if (!module) p.push(`qualite.module: "${l.qualite.module}" is not one of ${Object.keys(t.qualite.modules).map((m) => `"${m}"`).join(", ")}`);
  else {
    const attendus = [...t.qualite.socle, ...module.criteres].map((c) => c.id);
    for (const a of attendus) if (!l.qualite.criteres.some((c) => c.critere === a)) p.push(`qualite.criteres: the criterion "${a}" is missing`);
    for (const c of l.qualite.criteres) if (!attendus.includes(c.critere)) p.push(`qualite.criteres: "${c.critere}" is not a criterion of the "${l.qualite.module}" checklist`);
    const vus = l.qualite.criteres.map((c) => c.critere);
    for (const c of new Set(vus.filter((v, i) => vus.indexOf(v) !== i))) p.push(`qualite.criteres: "${c}" is rated twice`);
  }
  p.push(...controlerSpecifique(l.specifique, t, resume));
  if (l.donnees_code.donnees === "oui" && l.donnees_code.lien_donnees && !/^https?:\/\//.test(l.donnees_code.lien_donnees)) p.push("donnees_code.lien_donnees: give the full address (https://…) of the shared data");
  if (!resume && !t.qualite.globale && !l.qualite.globale) p.push("qualite.globale: give the overall quality rating (bon, moyen or faible)");

  l.resultats.forEach((res, i) => {
    const q = t.questions.find((x) => x.id === res.question);
    if (!q) return;
    if (q.mesures && !res.role_mesure) p.push(`resultats[${i}].role_mesure: this theme declares its measures for "${q.id}": say whether this is the main measure ("principale"), a fallback ("repli") or a secondary one ("secondaire")`);
    if (res.lecture_effet && res.effet !== "non-rapporte") {
      const rapport = res.lecture_effet === "a-sur-b" || res.lecture_effet === "b-sur-a";
      if (rapport !== (res.effet.nature === "rapport")) p.push(`resultats[${i}].lecture_effet: "${res.lecture_effet}" does not match an effect of nature "${res.effet.nature}"`);
    }
    if (q.favorable && !res.valeur_haute_favorable && !res.dit_en_mots) p.push(`resultats[${i}].valeur_haute_favorable: say whether a larger value ${q.favorable} ("oui") or not ("non")`);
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
export function controlerLectureC(brut: unknown, t: ThemeCharge, pointsDemandes: string[], o: OptionsControle = {}): ResultatFormat<LectureCT> {
  const r = LectureC.safeParse(brut);
  if (!r.success) return { ok: false, problemes: erreursZod(r.error) };
  const l = r.data;
  const p: string[] = [];
  communs(l, t, p, o);
  const vus = new Set<string>();
  for (const rep of l.reponses) {
    if (!pointsDemandes.includes(rep.point)) p.push(`reponses: "${rep.point}" was not a disputed point; answer only ${pointsDemandes.map((x) => `"${x}"`).join(", ")}`);
    if (vus.has(rep.point)) p.push(`reponses: "${rep.point}" is answered twice`);
    vus.add(rep.point);
  }
  for (const d of pointsDemandes) if (!vus.has(d)) p.push(`reponses: the disputed point "${d}" is not answered`);
  return p.length ? { ok: false, lecture: l, problemes: p } : { ok: true, lecture: l, problemes: [] };
}

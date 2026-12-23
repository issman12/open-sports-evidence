/**
 * Lecture et contrôle des dossiers de thèmes (themes/<id>/).
 * Utilisé par le site (construction), par les contrôles automatiques et par les tests.
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import type { z } from "zod";
import { Etudes, Fiche, Qualite, Questions, Recherche, Theme } from "../schemas/index.ts";

export type Probleme = { fichier: string; message: string };

export type ThemeCharge = {
  theme: z.infer<typeof Theme>;
  questions: z.infer<typeof Questions>;
  qualite: z.infer<typeof Qualite>;
  recherche: z.infer<typeof Recherche>;
  etudes: z.infer<typeof Etudes>;
  fiches: z.infer<typeof Fiche>[];
};

function lire(chemin: string): unknown {
  const texte = readFileSync(chemin, "utf8");
  return chemin.endsWith(".json") ? JSON.parse(texte) : parse(texte);
}

function valider<T>(modele: z.ZodType<T>, chemin: string, problemes: Probleme[]): T | undefined {
  if (!existsSync(chemin)) {
    problemes.push({ fichier: chemin, message: "fichier manquant" });
    return undefined;
  }
  const r = modele.safeParse(lire(chemin));
  if (!r.success) {
    for (const i of r.error.issues) problemes.push({ fichier: chemin, message: `${i.path.join(".") || "(racine)"} : ${i.message}` });
    return undefined;
  }
  return r.data;
}

/** Charge un thème et vérifie sa cohérence. Renvoie le thème (si lisible) et la liste des problèmes. */
export function chargerTheme(dossier: string): { donnees?: ThemeCharge; problemes: Probleme[] } {
  const p: Probleme[] = [];
  const theme = valider(Theme, join(dossier, "theme.yaml"), p);
  const questions = valider(Questions, join(dossier, "questions.yaml"), p);
  const qualite = valider(Qualite, join(dossier, "qualite.yaml"), p);
  const recherche = valider(Recherche, join(dossier, "recherche.yaml"), p);
  const etudes = valider(Etudes, join(dossier, "etudes.yaml"), p);
  const dossierFiches = join(dossier, "fiches");
  const fiches = (existsSync(dossierFiches) ? readdirSync(dossierFiches) : [])
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => valider(Fiche, join(dossierFiches, f), p))
    .filter((f): f is z.infer<typeof Fiche> => !!f);
  if (!theme || !questions || !qualite || !recherche || !etudes) return { problemes: p };

  const idsQuestions = new Set(questions.map((q) => q.id));
  const parId = new Map(etudes.map((e) => [e.id, e]));
  const ids = new Set<string>();
  for (const q of questions) for (const v of q.voir_aussi) if (!idsQuestions.has(v.question)) p.push({ fichier: join(dossier, "questions.yaml"), message: `${q.id} : voir_aussi renvoie à une question inconnue « ${v.question} »` });
  for (const e of etudes) {
    if (ids.has(e.id)) p.push({ fichier: join(dossier, "etudes.yaml"), message: `étude en double : ${e.id}` });
    ids.add(e.id);
    const code = /^(E\d+)\b/.exec(e.raison_exclusion ?? "")?.[1];
    if (code && !theme.exclusions?.[code]) p.push({ fichier: join(dossier, "etudes.yaml"), message: `${e.id} : code d'exclusion inconnu « ${code} » (à déclarer dans theme.yaml, exclusions)` });
    if (e.article_essai && !theme.fictif) p.push({ fichier: join(dossier, "etudes.yaml"), message: `${e.id} : un article inventé (article_essai) n'est permis que dans un thème fictif` });
    if (e.article_essai && !existsSync(join(dossier, e.article_essai))) p.push({ fichier: join(dossier, "etudes.yaml"), message: `${e.id} : article inventé introuvable (${e.article_essai})` });
    for (const q of e.questions) if (!idsQuestions.has(q)) p.push({ fichier: join(dossier, "etudes.yaml"), message: `${e.id} : question inconnue « ${q} »` });
  }
  if (theme.id !== dossier.split(/[\\/]/).pop()) p.push({ fichier: join(dossier, "theme.yaml"), message: "l'identifiant ne correspond pas au nom du dossier" });

  for (const f of fiches) {
    const ou = join(dossierFiches, `${f.etude}.json`);
    const e = parId.get(f.etude);
    if (f.theme !== theme.id) p.push({ fichier: ou, message: `thème « ${f.theme} » au lieu de « ${theme.id} »` });
    if (!e) p.push({ fichier: ou, message: "étude absente de etudes.yaml" });
    else if (e.statut !== "retenue" || e.etat_lecture !== "verifiee") p.push({ fichier: ou, message: "une fiche publiée doit correspondre à une étude retenue et vérifiée" });
    for (const r of f.resultats) if (!idsQuestions.has(r.question)) p.push({ fichier: ou, message: `question inconnue « ${r.question} »` });
    const module = qualite.modules[f.qualite.module];
    if (f.acces.texte === "resume-seulement") {
      if (f.qualite.globale !== "non-evaluee" || f.qualite.criteres.length) p.push({ fichier: ou, message: "une étude lue sur son résumé n'est pas notée (qualite.globale : « non-evaluee », aucun critère)" });
    } else if (f.qualite.globale === "non-evaluee") p.push({ fichier: ou, message: "une étude lue en entier doit être notée" });
    else if (!module) p.push({ fichier: ou, message: `module de qualité inconnu « ${f.qualite.module} »` });
    else {
      const attendus = new Set([...qualite.socle, ...module.criteres].map((c) => c.id));
      for (const c of f.qualite.criteres) if (!attendus.has(c.critere)) p.push({ fichier: ou, message: `critère de qualité inconnu « ${c.critere} »` });
      for (const a of attendus) if (!f.qualite.criteres.some((c) => c.critere === a)) p.push({ fichier: ou, message: `critère de qualité manquant « ${a} »` });
    }
    const comptes = f.verification.lectures.map((l) => l.compte);
    if (new Set(comptes).size !== comptes.length) p.push({ fichier: ou, message: "une même personne a fait deux lectures de cette étude" });
    if (f.verification.controles.citations_trouvees !== f.verification.controles.citations_total) p.push({ fichier: ou, message: "toutes les citations doivent avoir été retrouvées dans l'article" });
  }
  for (const e of etudes) {
    if (e.etat_lecture === "verifiee" && !fiches.some((f) => f.etude === e.id)) p.push({ fichier: join(dossier, "etudes.yaml"), message: `${e.id} est « verifiee » mais n'a pas de fiche` });
  }
  return { donnees: { theme, questions, qualite, recherche, etudes, fiches }, problemes: p };
}

/** Liste les dossiers de thèmes (lancé depuis la racine du dépôt). */
export function listerThemes(racine = join(process.cwd(), "themes")): string[] {
  return readdirSync(racine, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => join(racine, d.name))
    .sort();
}

/**
 * Données du site, calculées une seule fois à la construction à partir de themes/ et des règles publiques.
 * Rien n'est écrit à la main : verdicts, phrases, chiffres et listes viennent d'ici.
 */
import { chargerTheme, listerThemes, type ThemeCharge } from "../../../outils/themes.ts";
import { surResume } from "../../../outils/controles/resume.ts";
import { calculerVerdict, sensDeLEtude, type VerdictCalcule } from "../../../regles/index.ts";

export type ThemeSite = ThemeCharge & {
  verdicts: Map<string, VerdictCalcule>;
  /** Nombre d'études retenues par état de lecture. */
  etats: { verifiee: number; "en-lecture": number; "a-lire": number };
  retenues: ThemeCharge["etudes"];
  /** Parmi les retenues : celles qui sont lues sur leur résumé, faute de texte complet (affichées et comptées à part). */
  resumes: ThemeCharge["etudes"];
  ecartees: ThemeCharge["etudes"];
  /** Protocole publié, mais recherche des études pas encore faite : aucun verdict ne peut être affiché. */
  enAttente: boolean;
  /**
   * Questions sans verdict à montrer : le thème est en attente, ou des études gardées restent à lire et aucune ne
   * compte encore. « Not studied » veut dire « nous avons cherché, et il n'y a rien » : ce serait faux ici.
   */
  sansVerdict: Set<string>;
};

let cache: ThemeSite[] | undefined;

/** Un thème n'est montré sur le site qu'une fois son protocole publié (statut protocole-publie, lecture ou publie). */
export const STATUTS_PUBLIES = ["protocole-publie", "lecture", "publie"];

export function themes(): ThemeSite[] {
  if (cache) return cache;
  cache = listerThemes().flatMap((dossier) => {
    const { donnees, problemes } = chargerTheme(dossier);
    if (!donnees || problemes.length) {
      throw new Error(`Thème invalide (${dossier}) :\n${problemes.map((p) => `${p.fichier} : ${p.message}`).join("\n")}`);
    }
    const verdicts = new Map(donnees.questions.map((q) => [q.id, calculerVerdict(q, donnees.fiches, undefined, { qualite: donnees.qualite.globale, regles: donnees.theme.regles })]));
    const retenues = donnees.etudes.filter((e) => e.statut === "retenue");
    const luesEnResume = new Set(donnees.fiches.filter((f) => f.acces.texte !== "integral").map((f) => f.etude));
    const resumes = retenues.filter((e) => (e.etat_lecture === "verifiee" ? luesEnResume.has(e.id) : surResume(e)));
    const etats = { verifiee: 0, "en-lecture": 0, "a-lire": 0 };
    for (const e of retenues) etats[e.etat_lecture ?? "a-lire"]++;
    if (!STATUTS_PUBLIES.includes(donnees.theme.statut)) return [];
    const enAttente = donnees.theme.statut === "protocole-publie";
    const sansVerdict = new Set(donnees.questions.filter((q) => enAttente || (verdicts.get(q.id)!.verdict === "pas-etudie" && retenues.some((e) => e.questions.includes(q.id) && e.etat_lecture !== "verifiee" && !surResume(e)))).map((q) => q.id));
    return [{ ...donnees, verdicts, retenues, resumes, ecartees: donnees.etudes.filter((e) => e.statut === "ecartee"), etats, enAttente, sansVerdict }];
  });
  return cache;
}

export const theme = (id: string) => themes().find((t) => t.theme.id === id)!;

/** Statistiques publiques calculées sur toutes les fiches (page Method). */
export function statistiques() {
  const fiches = themes().flatMap((t) => t.fiches);
  const points = fiches.reduce((s, f) => s + f.verification.points_compares, 0);
  const desaccords = fiches.reduce((s, f) => s + f.verification.desaccords.length, 0);
  const relues = fiches.filter((f) => f.verification.relue_au_hasard).length;
  return {
    fiches: fiches.length,
    points,
    desaccords,
    tauxDesaccord: points ? Math.round((desaccords / points) * 1000) / 10 : 0,
    relues,
    troisiemesLectures: fiches.filter((f) => f.verification.statut === "verifiee-3e-lecture").length,
    arbitrages: fiches.filter((f) => f.verification.statut === "tranchee-humain").length,
  };
}

/** Contributeurs, calculés à partir des lectures des fiches publiées. */
export function contributeurs() {
  const n = new Map<string, number>();
  for (const f of themes().flatMap((t) => t.fiches)) for (const l of f.verification.lectures) n.set(l.compte, (n.get(l.compte) ?? 0) + 1);
  return [...n.entries()].map(([compte, lectures]) => ({ compte, lectures })).sort((a, b) => b.lectures - a.lectures || a.compte.localeCompare(b.compte));
}

export { sensDeLEtude };

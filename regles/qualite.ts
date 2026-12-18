/**
 * Note globale de qualité d'une étude.
 * - Par défaut : la note donnée par la lecture.
 * - Règle « plus-basse » (déclarée par le thème dans qualite.yaml) : le maillon le plus faible des
 *   critères notés, sauf les critères exclus (ex. la transparence). Un seul « faible » → « faible » ;
 *   sinon un « moyen » → « moyen » ; sinon « bon ».
 */
export type NoteT = "bon" | "moyen" | "faible";
export type RegleGlobale = { regle: "plus-basse"; exclus: string[] };

const RANG: Record<NoteT, number> = { bon: 2, moyen: 1, faible: 0 };

export function noteGlobale(criteres: { critere: string; note: NoteT }[], regle: RegleGlobale | undefined, donnee?: NoteT): NoteT | undefined {
  if (!regle) return donnee;
  const notes = criteres.filter((c) => !regle.exclus.includes(c.critere)).map((c) => c.note);
  if (!notes.length) return donnee;
  return notes.reduce((a, b) => (RANG[b] < RANG[a] ? b : a));
}

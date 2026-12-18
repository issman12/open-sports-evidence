/**
 * Contrôle des citations : chaque citation d'une lecture doit être retrouvée mot pour mot dans l'article
 * (docs/plateforme/conception.md, point 4.1).
 *
 * « Mot pour mot » après normalisation de ce qui change entre un PDF et une copie à la main :
 * ligatures (ﬁ → fi), guillemets et apostrophes, tirets et signe moins, point médian des décimales
 * (0·92 → 0.92), espaces insécables, mots coupés en fin de ligne, majuscules et retours à la ligne.
 * Les lettres, les chiffres et leur ordre doivent être identiques.
 */
import type { LectureT } from "../../schemas/index.ts";
import type { LectureCT } from "../../schemas/verification.ts";

export const VERSION_CONTROLE_CITATIONS = "1.0";

/** Forme normalisée d'un texte : on garde les mots et la ponctuation, on uniformise l'écriture. */
export function normaliser(texte: string): string {
  return texte
    .normalize("NFKC") // ligatures, espaces et chiffres de compatibilité
    .replace(/­/g, "") // trait d'union conditionnel
    .replace(/(\p{L})[-‐‑]\s*\n\s*(\p{Ll})/gu, "$1$2") // mot coupé en fin de ligne : « inju-\nries »
    .replace(/[‘’‚‛′`´]/g, "'")
    .replace(/[“”„‟″«»]/g, '"')
    .replace(/[‐-―−﹘﹣－]/g, "-")
    .replace(/(\d)[·∙⋅](\d)/g, "$1.$2")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

/**
 * Forme de secours : seulement les lettres et les chiffres, dans l'ordre. Elle rattrape les PDF dont
 * l'extraction ajoute ou retire des espaces et des tirets (« self-\nreported » lu « selfreported »).
 */
export function squelette(texte: string): string {
  return normaliser(texte).replace(/[^\p{L}\p{N}]/gu, "");
}

/** Un texte d'article préparé une fois, pour y chercher toutes les citations. */
export type ArticlePrepare = { normal: string; squelette: string };
export function preparerArticle(texte: string): ArticlePrepare {
  return { normal: normaliser(texte), squelette: squelette(texte) };
}

export function citationTrouvee(citation: string, article: ArticlePrepare): boolean {
  const n = normaliser(citation);
  if (n.length === 0) return false;
  if (article.normal.includes(n)) return true;
  const s = squelette(citation);
  return s.length >= 8 && article.squelette.includes(s);
}

/** Toutes les citations d'une lecture, avec l'endroit de la lecture d'où elles viennent. */
export type CitationLocalisee = { champ: string; texte: string; ou: string };
export function listerCitations(lecture: LectureT | LectureCT): CitationLocalisee[] {
  const l: CitationLocalisee[] = [];
  if ("reponses" in lecture) {
    for (const r of lecture.reponses) if (r.citation) l.push({ champ: `reponses.${r.point}`, ...r.citation });
    return l;
  }
  lecture.resultats.forEach((r, i) => {
    l.push({ champ: `resultats[${i}].citation`, ...r.citation });
    (r.autres_citations ?? []).forEach((c, j) => l.push({ champ: `resultats[${i}].autres_citations[${j}]`, ...c }));
  });
  for (const c of lecture.qualite.criteres) if (c.citation) l.push({ champ: `qualite.${c.critere}.citation`, ...c.citation });
  lecture.anomalies.forEach((a, i) => a.citations.forEach((c, j) => l.push({ champ: `anomalies[${i}].citations[${j}]`, ...c })));
  return l;
}

export type BilanCitations = { total: number; trouvees: number; manquantes: CitationLocalisee[] };
export function verifierCitations(lecture: LectureT | LectureCT, texteArticle: string): BilanCitations {
  const article = preparerArticle(texteArticle);
  const toutes = listerCitations(lecture);
  const manquantes = toutes.filter((c) => !citationTrouvee(c.texte, article));
  return { total: toutes.length, trouvees: toutes.length - manquantes.length, manquantes };
}

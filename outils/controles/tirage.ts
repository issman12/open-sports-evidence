/**
 * Tirage au sort des fiches relues par un humain (docs/plateforme/conception.md, point 4.5) :
 * une fiche vérifiée sur 10, et au moins 5 par thème (toutes s'il y en a moins de 5).
 *
 * Le tirage dépend seulement de la graine publiée et de la liste des fiches : n'importe qui peut le
 * refaire et obtenir le même résultat, et personne ne peut choisir les fiches relues.
 */
import { createHash } from "node:crypto";

export const PART_RELUE = 0.1;
export const MINIMUM_PAR_THEME = 5;

export function nombreARelire(total: number): number {
  return Math.min(total, Math.max(MINIMUM_PAR_THEME, Math.ceil(total * PART_RELUE)));
}

/**
 * Classe les fiches par l'empreinte SHA-256 de « graine:fiche » et garde les premières.
 * Les fiches déjà relues comptent dans le total à relire.
 */
export function tirerFiches(fiches: string[], graine: string, dejaRelues: string[] = []): string[] {
  const manque = nombreARelire(fiches.length) - dejaRelues.filter((f) => fiches.includes(f)).length;
  if (manque <= 0) return [];
  const empreinte = (f: string) => createHash("sha256").update(`${graine}:${f}`).digest("hex");
  return fiches
    .filter((f) => !dejaRelues.includes(f))
    .map((f) => ({ f, e: empreinte(f) }))
    .sort((x, y) => (x.e < y.e ? -1 : x.e > y.e ? 1 : 0))
    .slice(0, manque)
    .map((x) => x.f)
    .sort();
}

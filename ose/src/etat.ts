/**
 * Ce que l'outil garde sur l'ordinateur du contributeur, dans ~/.ose (ou OSE_HOME) :
 * - etat.json : rappel déjà vu, lancements récents (pour les limites), lecture en cours ;
 * - themes/<thème>/ : les fichiers du thème, téléchargés à chaque réservation ;
 * - travail/<thème>/<étude>/ : la lecture en cours, l'article (texte) et les consignes du thème.
 *
 * Rien de tout cela n'est envoyé, sauf la lecture scellée et son reçu, au moment de l'envoi.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

/** Limites d'usage raisonnable (décision de Guillaume, 10/12/2026 ; conception, point 6.6). */
export const LIMITES = { etudesParLancement: 3, lancementsProgrammesParJour: 1, dureeLancementHeures: 12, refusAvantPause: 2, essaisDeControle: 3, textesIntrouvables: 5 } as const;

export type Lancement = { debut: string; programme: boolean; reservations: number[]; envois: number; sans_texte?: number };
export type EnCours = {
  ticket: number;
  theme: string;
  etude: string;
  place: "A" | "B" | "C";
  dossier: string;
  /** Pour une place C : les points à revoir. */
  points: { cle: string; libelle: string }[];
  article: null | { origine: "telecharge" | "fichier-local"; url: string | null; source: string };
  essais: number;
  /** Ce que `ose article` a donné à lire. */
  texte?: "integral" | "resume-seulement";
  /** Adresses essayées sans succès par `ose article`, avec la raison. */
  sans_texte?: string[];
};
export type Etat = {
  version: 1;
  rappel_vu: boolean;
  lancements: Lancement[];
  en_cours: EnCours | null;
  programme: null | { cadence: "daily" | "weekly"; agent: string };
};

export function dossierOse(): string {
  return process.env.OSE_HOME ?? join(homedir(), ".ose");
}

const vide = (): Etat => ({ version: 1, rappel_vu: false, lancements: [], en_cours: null, programme: null });

export function lireEtat(): Etat {
  const f = join(dossierOse(), "etat.json");
  if (!existsSync(f)) return vide();
  try {
    return { ...vide(), ...(JSON.parse(readFileSync(f, "utf8")) as Partial<Etat>) };
  } catch {
    return vide();
  }
}

export function ecrireEtat(e: Etat): void {
  mkdirSync(dossierOse(), { recursive: true });
  // On ne garde que les 30 derniers lancements : assez pour les limites, rien de plus.
  e.lancements = e.lancements.slice(-30);
  writeFileSync(join(dossierOse(), "etat.json"), JSON.stringify(e, null, 2) + "\n");
}

/** Le lancement en cours, s'il a commencé il y a moins de 12 heures. */
export function lancementCourant(e: Etat, maintenant: Date): Lancement | null {
  const l = e.lancements.at(-1);
  if (!l) return null;
  return maintenant.getTime() - new Date(l.debut).getTime() < LIMITES.dureeLancementHeures * 3600_000 ? l : null;
}

/** Un lancement programmé a-t-il déjà eu lieu ce jour-là (UTC) ? */
export function dejaProgrammeAujourdhui(e: Etat, maintenant: Date): boolean {
  const jour = maintenant.toISOString().slice(0, 10);
  return e.lancements.some((l) => l.programme && l.debut.slice(0, 10) === jour);
}

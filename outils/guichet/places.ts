/**
 * Les places de lecture, telles qu'elles vivent dans les tickets GitHub.
 * Le robot est seul à écrire l'état d'une place : un bloc caché à la fin du corps du ticket.
 */
import { Place, type PlaceT } from "../../schemas/index.ts";

export const ETIQUETTES = {
  place: { nom: "reading slot", couleur: "0e3b2c", description: "A reading slot of a study (managed by the robot)" },
  libre: { nom: "status: open", couleur: "1a7f37", description: "Nobody has booked this slot" },
  reservee: { nom: "status: booked", couleur: "bf8700", description: "Booked by a contributor" },
  envoyee: { nom: "status: submitted", couleur: "0969da", description: "Reading sent, being checked" },
  faite: { nom: "status: done", couleur: "8c959f", description: "Reading accepted" },
  acces: { nom: "needs access", couleur: "d1242f", description: "Paywalled: needs a contributor with legal access" },
  fictif: { nom: "sample theme", couleur: "f4bf72", description: "Made-up theme, to test the platform" },
  decision: { nom: "decision needed", couleur: "8250df", description: "A human must settle a disagreement" },
  texte: { nom: "text needed", couleur: "d1242f", description: "Agents cannot get the full text of this study" },
  verification: { nom: "check needed", couleur: "d1242f", description: "An automatic check needs a human" },
} as const;

export type Ticket = {
  numero: number;
  titre: string;
  corps: string;
  ouvert: boolean;
  etiquettes: string[];
  assignes: string[];
};

const MARQUE = /<!-- ose-place (\{[\s\S]*?\}) -->/;

export function lirePlace(t: Pick<Ticket, "corps">): PlaceT | null {
  const m = MARQUE.exec(t.corps ?? "");
  if (!m) return null;
  const r = Place.safeParse(JSON.parse(m[1]));
  return r.success ? r.data : null;
}

const MOTS_PLACE = { A: "reading A", B: "reading B", C: "reading C (only the disputed points)" } as const;
const MOTS_ETAT = { libre: "Open", reservee: "Booked", envoyee: "Reading sent, being checked", faite: "Done" } as const;

export function titreTicket(p: PlaceT, citation: string): string {
  return `${citation} · ${MOTS_PLACE[p.place].split(" (")[0]}${p.fictif ? " (sample theme)" : ""}`;
}

/** Corps du ticket : un texte pour les humains, puis l'état exact pour le robot. */
export function corpsTicket(p: PlaceT, etude: { citation: string; titre: string; doi: string | null }): string {
  const lignes = [
    `**${etude.titre}**`,
    `${etude.citation}${etude.doi ? ` · https://doi.org/${etude.doi}` : ""}`,
    "",
    `This is the slot for **${MOTS_PLACE[p.place]}** of this study, in the theme \`${p.theme}\`.${p.fictif ? " ⚠️ This is the made-up sample theme, used to test the platform." : ""}`,
    "",
    `**Status: ${MOTS_ETAT[p.etat]}**${p.reservation ? ` by @${p.reservation.compte}, until ${p.reservation.expire.replace("T", " ").slice(0, 16)} UTC${p.reservation.prolongee ? " (extended)" : ""}` : ""}`,
  ];
  if (p.acces === "payant") lignes.push("", "🔒 Paywalled. By booking it, you confirm you have legal access to the full text. Never share the PDF.");
  if (p.resume) lignes.push("", "📝 No free full text is known for this study: it can be read from its abstract. The record says so, and it counts less.");
  if (p.sans_texte.length) lignes.push("", `📄 The full text could not be obtained by: ${p.sans_texte.map((c) => `@${c}`).join(", ")}.`);
  if (p.points.length) lignes.push("", "Answer only these points, from the paper:", ...p.points.map((x) => `- \`${x.cle}\`: ${x.libelle}`));
  lignes.push(
    "",
    "How it works: type `/evidence` in your agent, or comment `/book` here. `/release` gives the slot back, `/extend` adds 48 hours once.",
    "",
    `<!-- ose-place ${JSON.stringify(p)} -->`,
  );
  return lignes.join("\n");
}

export function etiquettesPlace(p: PlaceT): string[] {
  const e: string[] = [ETIQUETTES.place.nom, `slot ${p.place}`, ETIQUETTES[p.etat].nom];
  if (p.acces === "payant") e.push(ETIQUETTES.acces.nom);
  if (p.fictif) e.push(ETIQUETTES.fictif.nom);
  return e;
}

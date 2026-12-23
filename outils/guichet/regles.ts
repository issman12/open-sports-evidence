/**
 * Les règles du guichet (docs/plateforme/conception.md, point 5.2), en fonctions pures : elles reçoivent
 * l'état des places et une demande, et rendent une réponse et les changements à faire. Le robot GitHub
 * (robot.ts) applique ces changements ; les tests les vérifient sans GitHub.
 *
 * 1. Jamais deux lectures de la même étude par la même personne.
 * 2. Une seule réservation active à la fois par personne.
 * 3. Une réservation expire après 48 heures sans lecture envoyée ; on peut la prolonger une fois.
 * 4. Une place « needs access » se réserve en déclarant un accès légal.
 * 5. Ordre de service : 3e lectures, puis secondes lectures, puis premières.
 */
import type { PlaceT } from "../../schemas/index.ts";
import type { Ticket } from "./places.ts";
import { lirePlace } from "./places.ts";

export const DUREE_HEURES = 48;
/** Au plus 20 études ouvertes à la lecture par thème (décision de Guillaume, 23/12/2026) : elles se terminent une par une. */
export const ETUDES_OUVERTES = 20;
/** Après 2 agents différents qui n'ont pas pu obtenir le texte, l'étude n'est plus proposée jusqu'à une nouvelle adresse. */
export const ECHECS_TEXTE = 2;
export const VERSION_GUICHET = "1.0";

export type PlaceTicket = { ticket: Ticket; place: PlaceT };
export type Changement = { numero: number; place: PlaceT; assigne: string | null; fermer: boolean };
export type Reponse = { ok: boolean; message: string; changements: Changement[] };

export function placesDesTickets(tickets: Ticket[]): PlaceTicket[] {
  return tickets.flatMap((ticket) => {
    const place = lirePlace(ticket);
    return place ? [{ ticket, place }] : [];
  });
}

const plus = (d: Date, heures: number) => new Date(d.getTime() + heures * 3600_000).toISOString().replace(/\.\d{3}Z$/, "Z");

/** Les comptes qui ont, ou ont eu, une place de cette étude. */
export function comptesDeLEtude(places: PlaceTicket[], theme: string, etude: string): Map<string, string> {
  const r = new Map<string, string>();
  for (const { place: p } of places) {
    if (p.theme !== theme || p.etude !== etude) continue;
    for (const c of [p.reservation?.compte, p.faite_par, ...p.anciens]) if (c && !r.has(c)) r.set(c, p.place);
  }
  return r;
}

/** Les comptes dont l'agent n'a pas pu obtenir le texte de l'étude (quelle que soit la place). */
export function sansTexte(places: PlaceTicket[], theme: string, etude: string): string[] {
  return [...new Set(places.filter(({ place: p }) => p.theme === theme && p.etude === etude).flatMap(({ place: p }) => p.sans_texte))];
}

function reservationActive(places: PlaceTicket[], compte: string): PlaceTicket | undefined {
  return places.find(({ place: p }) => p.reservation?.compte === compte && (p.etat === "reservee" || p.etat === "envoyee"));
}

export function reserver(tickets: Ticket[], numero: number, compte: string, maintenant: Date): Reponse {
  const places = placesDesTickets(tickets);
  const cible = places.find((x) => x.ticket.numero === numero);
  if (!cible) return { ok: false, message: "This ticket is not a reading slot.", changements: [] };
  const p = cible.place;
  if (p.etat === "faite") return { ok: false, message: "This slot is already done. Type `/evidence` to get another one.", changements: [] };
  if (p.reservation) {
    if (p.reservation.compte === compte) return { ok: false, message: `You already booked this slot, until ${p.reservation.expire.slice(0, 16).replace("T", " ")} UTC.`, changements: [] };
    return { ok: false, message: "Someone else has booked this slot. Type `/evidence` to get another one.", changements: [] };
  }
  const deja = comptesDeLEtude(places, p.theme, p.etude);
  if (deja.has(compte))
    return { ok: false, message: `You already have reading ${deja.get(compte)} of this study. The two readings of a study must be done by two different people, so this one is for someone else.`, changements: [] };
  const active = reservationActive(places, compte);
  if (active) return { ok: false, message: `You already have a slot booked (#${active.ticket.numero}). Finish it or type \`/release\` there first: one booking at a time.`, changements: [] };
  const place: PlaceT = { ...p, etat: "reservee", reservation: { compte, depuis: plus(maintenant, 0), expire: plus(maintenant, DUREE_HEURES), prolongee: false } };
  const acces = p.acces === "payant" ? " This paper is paywalled: by booking it, you confirm you have legal access to it. Never share the PDF." : "";
  return {
    ok: true,
    message: `Booked for you until ${place.reservation!.expire.slice(0, 16).replace("T", " ")} UTC (${DUREE_HEURES} hours).${acces} Type \`/evidence\` in your agent to read it.`,
    changements: [{ numero, place, assigne: compte, fermer: false }],
  };
}

/** texteIntrouvable : « /release no-text », l'agent n'a pas pu obtenir l'article (adresse : celle qu'il a essayée en premier). */
export function rendre(tickets: Ticket[], numero: number, compte: string, texteIntrouvable?: { adresse: string | null }): Reponse {
  const cible = placesDesTickets(tickets).find((x) => x.ticket.numero === numero);
  if (!cible?.place.reservation || cible.place.reservation.compte !== compte || cible.place.etat !== "reservee")
    return { ok: false, message: "You have no booking to release on this slot.", changements: [] };
  const place: PlaceT = { ...cible.place, etat: "libre", reservation: null };
  if (texteIntrouvable) {
    place.sans_texte = [...new Set([...place.sans_texte, compte])];
    place.texte_essaye = texteIntrouvable.adresse;
    return { ok: true, message: "Released. The paper's text could not be obtained: this study will not be offered to you again, and the maintainers are told.", changements: [{ numero, place, assigne: null, fermer: false }] };
  }
  return { ok: true, message: "Released. Thank you for letting us know; the slot is open again.", changements: [{ numero, place, assigne: null, fermer: false }] };
}

export function prolonger(tickets: Ticket[], numero: number, compte: string, maintenant: Date): Reponse {
  const cible = placesDesTickets(tickets).find((x) => x.ticket.numero === numero);
  const r = cible?.place.reservation;
  if (!cible || !r || r.compte !== compte || cible.place.etat !== "reservee") return { ok: false, message: "You have no booking to extend on this slot.", changements: [] };
  if (r.prolongee) return { ok: false, message: "This booking was already extended once. If you need more time, type `/release` and book it again later.", changements: [] };
  const base = new Date(Math.max(new Date(r.expire).getTime(), maintenant.getTime()));
  const place: PlaceT = { ...cible.place, reservation: { ...r, expire: plus(base, DUREE_HEURES), prolongee: true } };
  return { ok: true, message: `Extended until ${place.reservation!.expire.slice(0, 16).replace("T", " ")} UTC.`, changements: [{ numero, place, assigne: compte, fermer: false }] };
}

/** Libère les réservations expirées sans lecture envoyée (robot planifié, toutes les heures). */
export function expirer(tickets: Ticket[], maintenant: Date): Changement[] {
  return placesDesTickets(tickets)
    .filter(({ place: p }) => p.etat === "reservee" && p.reservation && new Date(p.reservation.expire) <= maintenant)
    .map(({ ticket, place }) => ({ numero: ticket.numero, place: { ...place, etat: "libre" as const, reservation: null }, assigne: null, fermer: false }));
}

/** La lecture d'une place est arrivée (pull request acceptée par les contrôles) : elle n'expire plus. */
export function marquerEnvoyee(place: PlaceT): PlaceT {
  return { ...place, etat: "envoyee" };
}

/** Ordre de service pour /evidence : 3e lectures, puis secondes lectures, puis premières. */
export function prochainePlace(tickets: Ticket[], compte: string, options: { accesPayant: boolean; themes?: string[] }): PlaceTicket | null {
  const places = placesDesTickets(tickets);
  const rang = (x: PlaceTicket) => {
    if (x.place.place === "C") return 0;
    const commencee = places.some((y) => y.place.theme === x.place.theme && y.place.etude === x.place.etude && y !== x && y.place.etat !== "libre");
    return commencee ? 1 : 2;
  };
  const lisible = (x: PlaceTicket) => {
    const s = sansTexte(places, x.place.theme, x.place.etude);
    return !s.includes(compte) && s.length < ECHECS_TEXTE;
  };
  // Le thème d'essai (études inventées) n'est jamais proposé dès qu'un vrai thème existe, sauf si on le demande.
  const vraisThemes = places.some((x) => !x.place.fictif);
  const possibles = places.filter((x) => lisible(x) && (!x.place.fictif || !vraisThemes || !!options.themes?.includes(x.place.theme)) &&
    x.ticket.ouvert && x.place.etat === "libre" && (options.accesPayant || x.place.acces !== "payant") &&
    (!options.themes || options.themes.includes(x.place.theme)) && !comptesDeLEtude(places, x.place.theme, x.place.etude).has(compte));
  possibles.sort((a, b) => rang(a) - rang(b) || a.ticket.numero - b.ticket.numero);
  return possibles[0] ?? null;
}

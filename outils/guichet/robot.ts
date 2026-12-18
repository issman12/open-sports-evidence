/**
 * Le robot du guichet : ce que font les GitHub Actions (.github/workflows/guichet.yml et lectures.yml).
 * Chaque fonction reçoit un Depot (GitHub réel ou simulé) et la racine du dépôt cloné.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse, stringify } from "yaml";
import { Decisions, type PlaceT } from "../../schemas/index.ts";
import { chargerTheme, listerThemes, type ThemeCharge } from "../themes.ts";
import type { Depot } from "./depot.ts";
import { verifierEnvoi } from "./envoi.ts";
import { corpsTicket, ETIQUETTES, etiquettesPlace, lirePlace, titreTicket } from "./places.ts";
import { expirer, marquerEnvoyee, placesDesTickets, prolonger, rendre, reserver, type Changement } from "./regles.ts";

export function chargerThemes(racine: string): Map<string, ThemeCharge & { dossier: string }> {
  const m = new Map<string, ThemeCharge & { dossier: string }>();
  for (const dossier of listerThemes(join(racine, "themes"))) {
    const { donnees } = chargerTheme(dossier);
    if (donnees) m.set(donnees.theme.id, { ...donnees, dossier });
  }
  return m;
}

function citationDe(themes: Map<string, ThemeCharge>, p: PlaceT) {
  const e = themes.get(p.theme)?.etudes.find((x) => x.id === p.etude);
  return { citation: e?.citation_courte ?? p.etude, titre: e?.titre ?? p.etude, doi: e?.doi ?? null };
}

async function appliquer(depot: Depot, themes: Map<string, ThemeCharge>, changements: Changement[]) {
  for (const c of changements)
    await depot.modifierTicket(c.numero, { corps: corpsTicket(c.place, citationDe(themes, c.place)), etiquettes: etiquettesPlace(c.place), assignes: c.assigne ? [c.assigne] : [], ouvert: !c.fermer });
}

/** Crée les places A et B manquantes des études retenues qui ne sont pas encore vérifiées. */
export async function synchroniserPlaces(depot: Depot, racine: string): Promise<string[]> {
  await depot.assurerEtiquettes();
  const themes = chargerThemes(racine);
  const existantes = placesDesTickets(await depot.tickets(ETIQUETTES.place.nom));
  const journal: string[] = [];
  for (const t of themes.values()) {
    for (const e of t.etudes) {
      if (e.statut !== "retenue" || e.etat_lecture === "verifiee") continue;
      for (const lettre of ["A", "B"] as const) {
        if (existantes.some((x) => x.place.theme === t.theme.id && x.place.etude === e.id && x.place.place === lettre)) continue;
        const place: PlaceT = { theme: t.theme.id, etude: e.id, place: lettre, acces: e.acces, fictif: t.theme.fictif, etat: "libre", reservation: null, faite_par: null, anciens: [], points: [] };
        const n = await depot.creerTicket(titreTicket(place, e.citation_courte), corpsTicket(place, citationDe(themes, place)), etiquettesPlace(place));
        journal.push(`+ #${n} ${t.theme.id}/${e.id} reading ${lettre}`);
      }
    }
  }
  return journal;
}

export async function expirerReservations(depot: Depot, racine: string, maintenant: Date): Promise<string[]> {
  const themes = chargerThemes(racine);
  const tickets = await depot.tickets(ETIQUETTES.place.nom);
  const ch = expirer(tickets, maintenant);
  await appliquer(depot, themes, ch);
  for (const c of ch) {
    const avant = lirePlace(tickets.find((t) => t.numero === c.numero)!);
    await depot.commenter(c.numero, `⏱️ The booking by @${avant?.reservation?.compte} expired without a reading. The slot is open again.`);
  }
  return ch.map((c) => `- #${c.numero} released`);
}

export type Commentaire = { numero: number; auteur: string; association: string; texte: string; surPullRequest: boolean; estRobot: boolean };
export type Resultat = { reponse: string | null; traitementNecessaire: boolean };

const RESPONSABLES = ["OWNER", "MEMBER", "COLLABORATOR"];

/** Répond à une commande écrite en commentaire d'un ticket (/book, /release, /extend, /decide). */
export async function commande(depot: Depot, racine: string, c: Commentaire, maintenant: Date): Promise<Resultat> {
  const rien = { reponse: null, traitementNecessaire: false };
  if (c.estRobot || c.surPullRequest) return rien;
  const ligne = c.texte.trim().split("\n")[0].trim();
  const m = /^\/(book|release|extend|decide)\b\s*(.*)$/i.exec(ligne);
  if (!m) return rien;
  const verbe = m[1].toLowerCase();
  const themes = chargerThemes(racine);

  if (verbe === "decide") {
    const ticket = (await depot.tickets(ETIQUETTES.decision.nom)).find((t) => t.numero === c.numero);
    if (!ticket) return { reponse: "`/decide` only works in a \"decision needed\" ticket.", traitementNecessaire: false };
    if (!RESPONSABLES.includes(c.association)) return { reponse: `@${c.auteur}, only the project's maintainers can settle a disagreement. You can give your view in a comment: it will be read.`, traitementNecessaire: false };
    const d = /^(\S+)\s+(A|B|C)\s+(.{10,})$/i.exec(m[2].trim());
    const etude = /<!-- ose-decision ([a-z0-9-]+)\/([a-z0-9-]+) -->/.exec(ticket.corps);
    if (!d || !etude) return { reponse: "Write it as: `/decide <point> <A|B|C> <reason, in one sentence>`.", traitementNecessaire: false };
    if (!ticket.corps.includes(`\`${d[1]}\``)) return { reponse: `\`${d[1]}\` is not one of the points to settle in this ticket.`, traitementNecessaire: false };
    const t = themes.get(etude[1]);
    if (!t) return { reponse: `Unknown theme ${etude[1]}.`, traitementNecessaire: false };
    const dossier = join(t.dossier, "decisions");
    const fichier = join(dossier, `${etude[2]}.yaml`);
    const actuelles = existsSync(fichier) ? Decisions.parse(parse(readFileSync(fichier, "utf8"))) : [];
    const nouvelle = { point: d[1], choix: d[2].toUpperCase() as "A" | "B" | "C", raison: d[3].trim(), par: c.auteur, date: maintenant.toISOString().slice(0, 10) };
    mkdirSync(dossier, { recursive: true });
    writeFileSync(fichier, `# Décisions humaines (docs/plateforme/conception.md, point 4.4). Écrit par le robot à partir des commandes /decide.\n${stringify(Decisions.parse([...actuelles.filter((x) => x.point !== nouvelle.point), nouvelle]))}`);
    return { reponse: `Recorded: \`${nouvelle.point}\` → reading ${nouvelle.choix}, because ${nouvelle.raison}`, traitementNecessaire: true };
  }

  const tickets = await depot.tickets(ETIQUETTES.place.nom);
  const r = verbe === "book" ? reserver(tickets, c.numero, c.auteur, maintenant) : verbe === "release" ? rendre(tickets, c.numero, c.auteur) : prolonger(tickets, c.numero, c.auteur, maintenant);
  await appliquer(depot, themes, r.changements);
  return { reponse: `${r.ok ? "✅" : "⚠️"} @${c.auteur} ${r.message}`, traitementNecessaire: false };
}

/**
 * Une pull request vient d'être ouverte ou mise à jour. Si c'est une lecture : contrôle avec le code de la
 * branche principale, puis fusion automatique si tout est en ordre (décision de Guillaume, 08/12/2026).
 */
export async function recevoir(depot: Depot, racine: string, numero: number, maintenant: Date): Promise<"pas-une-lecture" | "refusee" | "fusionnee"> {
  const noms = (await depot.fichiersPR(numero)).map((f) => f.nom);
  if (!noms.some((n) => /^themes\/[^/]+\/lectures\//.test(n))) return "pas-une-lecture";
  const themes = chargerThemes(racine);
  const bilan = await verifierEnvoi(depot, numero, themes, maintenant);
  if (!bilan.ok) {
    await depot.commenter(numero, `This reading cannot be accepted yet:\n${bilan.problemes.map((p) => `- ${p}`).join("\n")}\n\nFix it and push again: the checks run again by themselves.`);
    return "refusee";
  }
  const { envoi } = bilan;
  const place = marquerEnvoyee(envoi.place.place);
  await appliquer(depot, themes, [{ numero: envoi.place.ticket.numero, place, assigne: envoi.recu.compte, fermer: false }]);
  await depot.fusionner(numero, `Reading ${envoi.recu.place} of ${envoi.recu.theme}/${envoi.recu.etude} by ${envoi.recu.compte} (sealed)`);
  await depot.commenter(numero, `✅ Thank you @${envoi.recu.compte}! Your sealed reading is in. It is now opened and checked by the trusted process; the result will appear on #${envoi.recu.ticket}.`);
  return "fusionnee";
}

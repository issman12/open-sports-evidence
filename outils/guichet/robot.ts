/**
 * Le robot du guichet : ce que font les GitHub Actions (.github/workflows/guichet.yml et lectures.yml).
 * Chaque fonction reçoit un Depot (GitHub réel ou simulé) et la racine du dépôt cloné.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse, parseDocument, stringify } from "yaml";
import { Decisions, type PlaceT } from "../../schemas/index.ts";
import { surResume } from "../controles/resume.ts";
import { obtenirTexte, type OutilsAcces } from "../controles/acces.ts";
import { chargerTheme, listerThemes, type ThemeCharge } from "../themes.ts";
import type { Depot } from "./depot.ts";
import { verifierEnvoi } from "./envoi.ts";
import { corpsTicket, ETIQUETTES, etiquettesPlace, lirePlace, titreTicket } from "./places.ts";
import { ECHECS_TEXTE, ETUDES_OUVERTES, expirer, marquerEnvoyee, placesDesTickets, prolonger, rendre, reserver, sansTexte, type Changement } from "./regles.ts";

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

const marqueTexte = (theme: string, etude: string) => `<!-- ose-text ${theme}/${etude} -->`;

/**
 * Tient à jour les places de lecture :
 * 1. une étude dont l'adresse du texte a changé redevient disponible ;
 * 2. crée les places A et B des études suivantes, par vagues : au plus ETUDES_OUVERTES études ouvertes par
 *    thème. Une étude terminée, ou dont le texte manque, laisse sa place à la suivante. Les études à lire sur
 *    leur résumé viennent quand toutes les autres sont terminées ou bloquées (décision de Guillaume, 23/12/2026).
 */
export async function synchroniserPlaces(depot: Depot, racine: string, pauseMs = 0): Promise<string[]> {
  await depot.assurerEtiquettes();
  const themes = chargerThemes(racine);
  const existantes = placesDesTickets(await depot.tickets(ETIQUETTES.place.nom));
  const journal: string[] = [];
  const demandes = (await depot.tickets(ETIQUETTES.texte.nom)).filter((x) => x.ouvert);
  for (const t of themes.values()) {
    for (const e of t.etudes) {
      const bloquees = existantes.filter((x) => x.place.theme === t.theme.id && x.place.etude === e.id && x.place.sans_texte.length > 0);
      if (!e.texte_url || !bloquees.some((x) => x.place.texte_essaye !== e.texte_url)) continue;
      for (const x of bloquees) x.place = { ...x.place, sans_texte: [], texte_essaye: null };
      await appliquer(depot, themes, bloquees.map((x) => ({ numero: x.ticket.numero, place: x.place, assigne: x.place.reservation?.compte ?? null, fermer: !x.ticket.ouvert })));
      const demande = demandes.find((d) => d.corps.includes(marqueTexte(t.theme.id, e.id)));
      if (demande) { await depot.commenter(demande.numero, `✅ New address: ${e.texte_url}. The study is open to agents again.`); await depot.modifierTicket(demande.numero, { ouvert: false }); }
      journal.push(`~ ${t.theme.id}/${e.id}: new text address, open again`);
    }
    const aLire = t.etudes.filter((e) => e.statut === "retenue" && e.etat_lecture !== "verifiee");
    const aDesPlaces = (id: string) => existantes.some((x) => x.place.theme === t.theme.id && x.place.etude === id);
    let ouvertes = aLire.filter((e) => aDesPlaces(e.id) && sansTexte(existantes, t.theme.id, e.id).length < ECHECS_TEXTE).length;
    const manque = (id: string) => sansTexte(existantes, t.theme.id, id).length >= ECHECS_TEXTE;
    const resteAvant = aLire.some((e) => !surResume(e) && !manque(e.id));
    for (const e of t.etudes) {
      if (surResume(e) && resteAvant && !aDesPlaces(e.id)) continue;
      if (e.statut !== "retenue" || e.etat_lecture === "verifiee") continue;
      if (!aDesPlaces(e.id) && ouvertes >= ETUDES_OUVERTES) continue;
      if (!aDesPlaces(e.id)) ouvertes++;
      for (const lettre of ["A", "B"] as const) {
        if (existantes.some((x) => x.place.theme === t.theme.id && x.place.etude === e.id && x.place.place === lettre)) continue;
        const place: PlaceT = { theme: t.theme.id, etude: e.id, place: lettre, resume: surResume(e), acces: surResume(e) ? "libre" : e.acces, fictif: t.theme.fictif, etat: "libre", reservation: null, faite_par: null, anciens: [], points: [], sans_texte: [], texte_essaye: null };
        const n = await depot.creerTicket(titreTicket(place, e.citation_courte), corpsTicket(place, citationDe(themes, place)), etiquettesPlace(place));
        // GitHub demande au moins une seconde entre deux créations.
        if (pauseMs) await new Promise((r) => setTimeout(r, pauseMs));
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
export async function commande(depot: Depot, racine: string, c: Commentaire, maintenant: Date, acces: OutilsAcces = {}): Promise<Resultat> {
  const rien = { reponse: null, traitementNecessaire: false };
  if (c.estRobot || c.surPullRequest) return rien;
  const ligne = c.texte.trim().split("\n")[0].trim();
  const m = /^\/(book|release|extend|decide|text)\b\s*(.*)$/i.exec(ligne);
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

  if (verbe === "text") {
    const ticket = (await depot.tickets(ETIQUETTES.texte.nom)).find((t) => t.numero === c.numero);
    if (!ticket) return { reponse: "`/text` only works in a \"text needed\" ticket.", traitementNecessaire: false };
    if (!RESPONSABLES.includes(c.association)) return { reponse: `Thank you @${c.auteur}. A maintainer will look at this address and add it.`, traitementNecessaire: false };
    const cle = /<!-- ose-text ([a-z0-9-]+)\/([a-z0-9-]+) -->/.exec(ticket.corps);
    const t = cle && themes.get(cle[1]);
    const url = m[2].trim();
    if (!t || !/^https?:\/\/\S+$/.test(url) || !URL.canParse(url)) return { reponse: "Write it as: `/text https://…` (the address where the full text downloads).", traitementNecessaire: false };
    const fichier = join(t.dossier, "etudes.yaml");
    const doc = parseDocument(readFileSync(fichier, "utf8"));
    const i = t.etudes.findIndex((e) => e.id === cle[2]);
    if (i < 0) return { reponse: `Unknown study ${cle[2]}.`, traitementNecessaire: false };
    const { titre, titre_original } = t.etudes[i];
    const essai = await obtenirTexte({ titre, titre_original, doi: null, texte_url: url }, acces);
    if (essai.statut === "echec") return { reponse: `⚠️ @${c.auteur} This address does not give the paper: ${essai.tentatives.map((x) => x.raison).join("; ")}. Nothing was changed. Try another one, or fix the title in etudes.yaml (\`titre_original\`) if the paper is in another language.`, traitementNecessaire: false };
    doc.setIn([i, "texte_url"], url);
    writeFileSync(fichier, doc.toString({ lineWidth: 0 }));
    // Rouvre l'étude, ferme ce ticket et le dit dans un commentaire.
    await synchroniserPlaces(depot, racine);
    return { reponse: null, traitementNecessaire: false };
  }

  const tickets = await depot.tickets(ETIQUETTES.place.nom);
  if (verbe === "release" && /^no-text\b/i.test(m[2])) {
    const p = placesDesTickets(tickets).find((x) => x.ticket.numero === c.numero)?.place;
    const e = p && themes.get(p.theme)?.etudes.find((x) => x.id === p.etude);
    const r = rendre(tickets, c.numero, c.auteur, { adresse: e?.texte_url ?? null });
    await appliquer(depot, themes, r.changements);
    if (r.ok && p && e) {
      const ouvert = (await depot.tickets(ETIQUETTES.texte.nom)).find((x) => x.ouvert && x.corps.includes(marqueTexte(p.theme, p.etude)));
      const essayees = c.texte.split("\n").slice(1).filter((x) => /^- https?:\/\/\S+/.test(x)).slice(0, 10).map((x) => x.slice(0, 300).replace(/@/g, "(at)"));
      const detail = `The agent of @${c.auteur} could not get the text.${essayees.length ? `\n\nAddresses tried:\n${essayees.join("\n")}` : ""}`;
      if (ouvert) await depot.commenter(ouvert.numero, detail);
      else await depot.creerTicket(`Text needed: ${e.citation_courte}`, [`**${e.titre}**`, `${e.citation_courte}${e.doi ? ` · https://doi.org/${e.doi}` : ""}`, "", detail, "", `For the maintainers: find a legal address where the full text downloads, then comment \`/text https://…\` here. After ${ECHECS_TEXTE} different agents fail, the study is set aside and another one opens instead; nothing else is blocked. Never attach the paper to this ticket: it is public.`, "", marqueTexte(p.theme, p.etude)].join("\n"), [ETIQUETTES.texte.nom, ...(p.fictif ? [ETIQUETTES.fictif.nom] : [])]);
    }
    return { reponse: `${r.ok ? "✅" : "⚠️"} @${c.auteur} ${r.message}`, traitementNecessaire: false };
  }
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
  // Relevé avant le contrôle : si la proposition change entre-temps, GitHub refusera la fusion.
  const { sha } = await depot.pullRequest(numero);
  const themes = chargerThemes(racine);
  const bilan = await verifierEnvoi(depot, numero, themes, maintenant);
  if (!bilan.ok) {
    const refus = `This reading cannot be accepted yet:\n${bilan.problemes.map((p) => `- ${p}`).join("\n")}\n\nFix it and push again: the checks run again by themselves.\n\n<!-- ose ${sha} -->`;
    // Le robot repasse toutes les heures : il ne répète pas un refus déjà écrit pour la même version.
    if (!(await depot.commentairesDe(numero)).some((c) => c.trim() === refus)) await depot.commenter(numero, refus);
    return "refusee";
  }
  const { envoi } = bilan;
  const place = marquerEnvoyee(envoi.place.place);
  await appliquer(depot, themes, [{ numero: envoi.place.ticket.numero, place, assigne: envoi.recu.compte, fermer: false }]);
  try {
    await depot.fusionner(numero, `Reading ${envoi.recu.place} of ${envoi.recu.theme}/${envoi.recu.etude} by ${envoi.recu.compte} (sealed)`, sha);
  } catch (e) {
    // La fusion a échoué : la place redevient réservée, pour que le prochain passage puisse la reprendre.
    await appliquer(depot, themes, [{ numero: envoi.place.ticket.numero, place: envoi.place.place, assigne: envoi.recu.compte, fermer: false }]);
    throw e;
  }
  await depot.commenter(numero, `✅ Thank you @${envoi.recu.compte}! Your sealed reading is in. It is now opened and checked by the trusted process; the result will appear on #${envoi.recu.ticket}.`);
  return "fusionnee";
}

/**
 * Toutes les pull requests ouvertes, l'une après l'autre. GitHub bloque « pull_request_target » dans les dépôts
 * publics depuis le 02/12/2026 : le robot vient donc chercher les lectures. Une pull request qui échoue
 * n'empêche pas les autres.
 */
export async function recevoirTout(depot: Depot, racine: string, maintenant: Date): Promise<{ fusionnees: number; journal: string[] }> {
  const journal: string[] = [];
  let fusionnees = 0;
  for (const { numero } of await depot.pullRequestsOuvertes()) {
    try {
      const r = await recevoir(depot, racine, numero, maintenant);
      if (r === "fusionnee") fusionnees++;
      journal.push(`#${numero}: ${r}`);
    } catch (e) {
      journal.push(`::error::#${numero}: ${(e as Error).message.replace(/\s+/g, " ")}`);
    }
  }
  return { fusionnees, journal };
}

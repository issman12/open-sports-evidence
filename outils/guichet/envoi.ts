/**
 * Contrôle d'une lecture sous scellé qui arrive par pull request (docs/plateforme/conception.md, point 5.4,
 * étape 3). Il tourne avec le code de la branche principale et lit la pull request comme de simples
 * données : le code proposé par la pull request n'est jamais exécuté. Il n'a pas besoin de la clé secrète.
 *
 * Une pull request de lecture contient exactement deux fichiers nouveaux, dans le dossier de l'étude :
 *   themes/<thème>/lectures/<étude>/<compte>.json.age   la lecture scellée
 *   themes/<thème>/lectures/<étude>/<compte>.recu.json  son reçu public
 */
import { Recu, VERSION_SCHEMA, type PlaceT, type RecuT } from "../../schemas/index.ts";
import { VERSION_CONSIGNES, VERSIONS_CONSIGNES_ACCEPTEES } from "../controles/format.ts";
import type { ThemeCharge } from "../themes.ts";
import type { Depot } from "./depot.ts";
import { placesDesTickets, type PlaceTicket } from "./regles.ts";
import { comptesDeLEtude } from "./regles.ts";
import { ETIQUETTES } from "./places.ts";

const CHEMIN = /^themes\/([a-z0-9-]+)\/lectures\/([a-z0-9-]+)\/([A-Za-z0-9-]+)\.(json\.age|recu\.json)$/;

export type Envoi = { recu: RecuT; scelle: string; cheminScelle: string; cheminRecu: string; place: PlaceTicket };
export type BilanEnvoi = { ok: true; envoi: Envoi } | { ok: false; problemes: string[] };

/** Est-ce une pull request de lecture ? (Tous ses fichiers sont dans un dossier lectures/.) */
export function estEnvoiDeLecture(noms: string[]): boolean {
  return noms.length > 0 && noms.every((n) => /^themes\/[^/]+\/lectures\//.test(n));
}

export async function verifierEnvoi(depot: Depot, numero: number, themes: Map<string, ThemeCharge>, maintenant: Date): Promise<BilanEnvoi> {
  const pr = await depot.pullRequest(numero);
  const fichiers = await depot.fichiersPR(numero);
  const p: string[] = [];
  if (fichiers.length !== 2) p.push(`A reading pull request contains exactly 2 new files (the sealed reading and its receipt); this one changes ${fichiers.length}.`);
  const parsés = fichiers.map((f) => ({ f, m: CHEMIN.exec(f.nom) }));
  for (const { f, m } of parsés) {
    if (!m) p.push(`${f.nom}: only themes/<theme>/lectures/<study>/<account>.json.age and .recu.json may be sent.`);
    else if (f.statut !== "added") p.push(`${f.nom}: a reading is sent once, as a new file (this one is ${f.statut}).`);
    else if (m[3] !== pr.auteur) p.push(`${f.nom}: the file name must be your GitHub account (${pr.auteur}).`);
  }
  const scelleF = parsés.find((x) => x.m?.[4] === "json.age");
  const recuF = parsés.find((x) => x.m?.[4] === "recu.json");
  if (!scelleF || !recuF) p.push("The sealed reading (.json.age) or its receipt (.recu.json) is missing.");
  if (p.length) return { ok: false, problemes: p };
  if (scelleF!.m![1] !== recuF!.m![1] || scelleF!.m![2] !== recuF!.m![2] || scelleF!.m![3] !== recuF!.m![3]) return { ok: false, problemes: ["The sealed reading and its receipt must be in the same folder, under the same name."] };

  const [scelle, texteRecu] = await Promise.all([depot.contenu(scelleF!.f.nom, pr.sha), depot.contenu(recuF!.f.nom, pr.sha)]);
  if (!scelle.startsWith("-----BEGIN AGE ENCRYPTED FILE-----")) p.push(`${scelleF!.f.nom}: this is not a sealed reading (age format). Never send a reading unsealed.`);
  let recu: RecuT | undefined;
  try {
    const r = Recu.safeParse(JSON.parse(texteRecu));
    if (r.success) recu = r.data;
    else p.push(...r.error.issues.map((i) => `${recuF!.f.nom}: ${i.path.join(".") || "(whole file)"}: ${i.message}`));
  } catch { p.push(`${recuF!.f.nom}: not valid JSON.`); }
  if (!recu) return { ok: false, problemes: p };

  const [, theme, etude, compte] = scelleF!.m!;
  if (recu.theme !== theme || recu.etude !== etude || recu.compte !== compte) p.push("The receipt does not match the folder it is in (theme, study or account).");
  const t = themes.get(theme);
  if (!t) return { ok: false, problemes: [...p, `Unknown theme "${theme}".`] };
  if (recu.version_protocole !== t.theme.version_protocole) p.push(`The reading uses protocol ${recu.version_protocole}; the current one is ${t.theme.version_protocole}. Update the project instructions and read again.`);
  if (!VERSIONS_CONSIGNES_ACCEPTEES.includes(recu.version_consignes)) p.push(`The reading uses instructions ${recu.version_consignes}; the current ones are ${VERSION_CONSIGNES}. Update the project instructions and read again.`);
  if (recu.version_schema !== VERSION_SCHEMA) p.push(`The reading uses record template ${recu.version_schema}; the current one is ${VERSION_SCHEMA}.`);
  if (recu.controles_locaux.citations_trouvees !== recu.controles_locaux.citations_total) p.push("The local check did not find every quote in the paper: fix the reading before sending it.");

  // Règles du guichet : la place était réservée par l'auteur, sa réservation court encore, et il n'a pas d'autre place de l'étude.
  const places = placesDesTickets(await depot.tickets(ETIQUETTES.place.nom));
  const place = places.find((x) => x.ticket.numero === recu!.ticket);
  if (!place) p.push(`Ticket #${recu.ticket} is not a reading slot.`);
  else {
    const pl: PlaceT = place.place;
    if (pl.theme !== theme || pl.etude !== etude || pl.place !== recu.place) p.push(`Ticket #${recu.ticket} is the slot for reading ${pl.place} of ${pl.theme}/${pl.etude}, not reading ${recu.place} of ${theme}/${etude}.`);
    if (pl.reservation?.compte !== pr.auteur || !["reservee", "envoyee"].includes(pl.etat)) p.push(`You have not booked ticket #${recu.ticket}. Book it first (comment \`/book\` there, or use \`/evidence\`).`);
    else if (pl.etat === "reservee" && new Date(pl.reservation.expire) < maintenant) p.push(`Your booking of ticket #${recu.ticket} expired on ${pl.reservation.expire.slice(0, 16).replace("T", " ")} UTC. Book it again if it is still open.`);
    const autres = comptesDeLEtude(places.filter((x) => x !== place), theme, etude);
    if (autres.has(pr.auteur)) p.push(`You already have reading ${autres.get(pr.auteur)} of this study: the readings of a study must be done by different people.`);
    if (place && p.length === 0) return { ok: true, envoi: { recu, scelle, cheminScelle: scelleF!.f.nom, cheminRecu: recuF!.f.nom, place } };
  }
  return { ok: false, problemes: p };
}

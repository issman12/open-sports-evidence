/**
 * Le traitement de confiance (docs/plateforme/conception.md, point 5.4, étapes 4 et 5). Il tourne sur la
 * branche principale, seul endroit où la clé secrète existe, après chaque fusion et une fois par jour.
 *
 * Pour chaque lecture scellée pas encore contrôlée (ou en attente) :
 *   ouvrir → vérifier l'empreinte du reçu → format → citations (téléchargées si l'article est libre)
 *   → acceptée (place faite), en attente (réessai chaque jour, 7 jours) ou refusée (place rouverte).
 * Puis, pour chaque étude :
 *   A et B acceptées → comparaison → fiche publiée, ou place C ouverte avec la liste des points ;
 *   C acceptée → fiche publiée, ou ticket « decision needed » pour un humain.
 * Les lectures ne sont publiées en clair qu'une fois toutes les lectures de l'étude arrivées.
 */
import { existsSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseDocument } from "yaml";
import { ControleServeur, Fiche, Recu, SOURCES_LIBRES, type ControleServeurT, type LectureCT, type LectureT, type PlaceT, type RecuT } from "../../schemas/index.ts";
import { documents, type OutilsAcces, type Tentative } from "../controles/acces.ts";
import { REESSAI, telechargerArticle, type TexteArticle } from "../controles/article.ts";
import { listerCitations, verifierCitations } from "../controles/citations.ts";
import { comparer } from "../controles/comparer.ts";
import { fabriquerFiche } from "../controles/fiche.ts";
import { obtenirResume } from "../controles/resume.ts";
import { controlerLecture, controlerLectureC } from "../controles/format.ts";
import { chargerLectures } from "../controles/lectures.ts";
import { empreinte, ouvrir } from "../scelle/scelle.ts";
import { chargerTheme, listerThemes, type ThemeCharge } from "../themes.ts";
import type { Depot } from "./depot.ts";
import { corpsTicket, ETIQUETTES, etiquettesPlace, titreTicket } from "./places.ts";
import { placesDesTickets, type PlaceTicket } from "./regles.ts";

export type Options = {
  racine: string;
  depot: Depot;
  cleSecrete: string;
  maintenant: Date;
  telecharger?: (url: string) => Promise<TexteArticle>;
  catalogues?: OutilsAcces["catalogues"];
  resumer?: typeof obtenirResume;
};

type Entree = { compte: string; recu: RecuT; controle: ControleServeurT | null; scelle: boolean; clair: boolean };

const iso = (d: Date) => d.toISOString().replace(/\.\d{3}Z$/, "Z");
const jour = (d: Date) => d.toISOString().slice(0, 10);
const lireJson = (f: string) => JSON.parse(readFileSync(f, "utf8"));
const ecrireJson = (f: string, v: unknown) => writeFileSync(f, JSON.stringify(v, null, 2) + "\n");

function inventaire(dossier: string): Entree[] {
  if (!existsSync(dossier)) return [];
  const noms = readdirSync(dossier);
  return noms
    .filter((n) => n.endsWith(".recu.json"))
    .map((n) => {
      const compte = n.replace(/\.recu\.json$/, "");
      const fc = join(dossier, `${compte}.controle.json`);
      return {
        compte,
        recu: Recu.parse(lireJson(join(dossier, n))),
        controle: existsSync(fc) ? ControleServeur.parse(lireJson(fc)) : null,
        scelle: noms.includes(`${compte}.json.age`),
        clair: noms.includes(`${compte}.json`),
      };
    });
}

export async function traiter(o: Options): Promise<string[]> {
  const journal: string[] = [];
  const telecharger = o.telecharger ?? telechargerArticle;
  const tickets = await o.depot.tickets(ETIQUETTES.place.nom);
  const places = placesDesTickets(tickets);
  const decisionsOuvertes = (await o.depot.tickets(ETIQUETTES.decision.nom)).filter((t) => t.ouvert);
  const verifsOuvertes = (await o.depot.tickets(ETIQUETTES.verification.nom)).filter((t) => t.ouvert);

  const majPlace = async (pt: PlaceTicket, place: PlaceT, citation: { citation: string; titre: string; doi: string | null }, fermer: boolean, assigne: string | null) => {
    pt.place = place;
    await o.depot.modifierTicket(pt.ticket.numero, { corps: corpsTicket(place, citation), etiquettes: etiquettesPlace(place), assignes: assigne ? [assigne] : [], ouvert: !fermer });
  };

  for (const dossierTheme of listerThemes(join(o.racine, "themes"))) {
    const { donnees: t } = chargerTheme(dossierTheme);
    if (!t) { journal.push(`✗ ${dossierTheme}: theme does not load`); continue; }
    const dossierLectures = join(dossierTheme, "lectures");
    if (!existsSync(dossierLectures)) continue;
    for (const etude of readdirSync(dossierLectures).sort()) {
      const dossier = join(dossierLectures, etude);
      const nom = `${t.theme.id}/${etude}`;
      const infoEtude = t.etudes.find((e) => e.id === etude);
      const citation = { citation: infoEtude?.citation_courte ?? etude, titre: infoEtude?.titre ?? etude, doi: infoEtude?.doi ?? null };
      const placeDe = (p: "A" | "B" | "C") => places.find((x) => x.place.theme === t.theme.id && x.place.etude === etude && x.place.place === p);
      const ouvrirLecture = async (compte: string) => {
        const f = join(dossier, `${compte}.json`);
        return existsSync(f) ? readFileSync(f, "utf8") : await ouvrir(readFileSync(join(dossier, `${compte}.json.age`), "utf8"), o.cleSecrete);
      };

      // 1. Contrôle de chaque lecture scellée nouvelle ou en attente.
      for (const e of inventaire(dossier)) {
        if (!e.scelle || (e.controle && e.controle.statut !== "en-attente")) continue;
        const pt = placeDe(e.recu.place);
        const raisons: string[] = [];
        let lecture: LectureT | LectureCT | undefined;
        const texte = await ouvrir(readFileSync(join(dossier, `${e.compte}.json.age`), "utf8"), o.cleSecrete).catch(() => null);
        if (texte === null) raisons.push("The sealed reading cannot be opened with the project key.");
        else if (empreinte(texte) !== e.recu.empreinte) raisons.push("The sealed reading does not match the fingerprint in its receipt.");
        else {
          let brut: unknown;
          try { brut = JSON.parse(texte); } catch { raisons.push("The sealed reading is not valid JSON."); }
          if (brut !== undefined) {
            const tr = (brut as { tracabilite?: { compte?: string; place?: string } }).tracabilite;
            if (tr?.compte !== e.compte || tr?.place !== e.recu.place) raisons.push("The account or slot written in the reading does not match its receipt.");
            const r = e.recu.place === "C" ? controlerLectureC(brut, t, pt?.place.points.map((x) => x.cle) ?? [], { recue: true }) : controlerLecture(brut, t, { recue: true });
            // Les messages de format citent des champs, jamais le contenu : ils peuvent être publiés.
            if (!r.ok) raisons.push(...r.problemes); else lecture = r.lecture;
            if (r.ok && "acces" in r.lecture && e.recu.texte && r.lecture.acces.texte !== e.recu.texte) raisons.push("The receipt and the reading do not agree on what was read (full text or abstract).");
          }
        }
        let controle: ControleServeurT;
        const essais = [...(e.controle?.essais ?? []), iso(o.maintenant)];
        if (raisons.length) controle = { statut: "refusee", raisons, citations: "en-attente", essais };
        else {
          // Citations : l'article libre est téléchargé ; sinon on s'en tient au contrôle local du contributeur.
          let acces: LectureT["acces"] | undefined = "acces" in lecture! ? lecture.acces : undefined;
          if (!acces) for (const x of inventaire(dossier)) if (x.recu.place !== "C" && x.controle?.statut === "acceptee") { const l = JSON.parse(await ouvrirLecture(x.compte)) as LectureT; acces = l.acces; break; }
          const libre = acces && acces.texte === "integral" && (SOURCES_LIBRES as readonly string[]).includes(acces.source) && acces.url;
          // Thème fictif : l'article inventé du thème remplace le téléchargement.
          const essai = t.theme.fictif && infoEtude?.article_essai && acces?.texte === "integral" ? join(dossierTheme, infoEtude.article_essai) : null;
          if (essai) {
            const b = verifierCitations(lecture!, readFileSync(essai, "utf8"));
            controle = b.manquantes.length
              ? { statut: "refusee", raisons: [`${b.manquantes.length} of ${b.total} quotes not found word for word in the paper: ${b.manquantes.map((m) => m.champ).join(", ")}.`], citations: "en-attente", essais }
              : { statut: "acceptee", raisons: [], citations: "verifiees-en-ligne", essais };
          } else if (!libre && !(acces?.texte === "resume-seulement" && infoEtude?.resume_url)) controle = { statut: "acceptee", raisons: [], citations: "verifiees-localement", essais };
          else {
            // Les adresses connues du projet d'abord ; celle donnée par le contributeur seulement si aucune ne marche.
            const tentatives: Tentative[] = [];
            const cible = { titre: infoEtude?.titre ?? "", titre_original: infoEtude?.titre_original, doi: infoEtude?.doi ?? null, texte_url: infoEtude?.texte_url };
            let meilleur: ReturnType<typeof verifierCitations> | null = null;
            const examiner = async (docs: ReturnType<typeof documents>) => {
              for await (const d of docs) {
                const b = verifierCitations(lecture!, d.article.texte);
                if (!meilleur || b.manquantes.length < meilleur.manquantes.length) meilleur = b;
                if (!b.manquantes.length) return;
              }
            };
            const outils = { telecharger, catalogues: o.catalogues };
            if (!libre) {
              // Lue sur son résumé : les citations sont cherchées dans le résumé, repris à sa source.
              const r = await (o.resumer ?? obtenirResume)(infoEtude!);
              if (r.statut === "ok") meilleur = verifierCitations(lecture!, r.texte);
              else tentatives.push({ url: r.url, raison: r.raison });
            } else await examiner(documents(cible, outils, tentatives));
            if (libre && !meilleur) await examiner(documents({ ...cible, doi: null, texte_url: acces!.url! }, outils, tentatives));
            const b = meilleur as ReturnType<typeof verifierCitations> | null;
            if (!b) {
              const depuis = new Date(essais[0]).getTime();
              const fini = o.maintenant.getTime() - depuis >= REESSAI.joursMaximum * 86400_000;
              controle = { statut: "en-attente", raisons: [`The paper could not be downloaded (${tentatives.at(-1)?.raison ?? "no address"}).${fini ? " Tried for 7 days: a human will look at it." : ` Tried again every ${REESSAI.intervalleHeures} hours for ${REESSAI.joursMaximum} days.`}`], citations: "en-attente", essais };
              if (fini && !verifsOuvertes.some((v) => v.corps.includes(`<!-- ose-check ${nom}/${e.compte} -->`))) {
                await o.depot.creerTicket(`Check needed: the paper of ${citation.citation} cannot be downloaded`, `The reading by @${e.compte} (slot ${e.recu.place}) has been waiting for 7 days: ${acces!.url} cannot be downloaded by the checks.\n\nA maintainer can check the quotes by hand, or ask for another legal source.\n\n<!-- ose-check ${nom}/${e.compte} -->`, [ETIQUETTES.verification.nom]);
              }
            } else controle = b.manquantes.length
              ? { statut: "refusee", raisons: [`${b.manquantes.length} of ${b.total} quotes not found word for word in the paper: ${b.manquantes.map((m) => m.champ).join(", ")}.`], citations: "en-attente", essais }
              : { statut: "acceptee", raisons: [], citations: "verifiees-en-ligne", essais };
          }
        }
        ecrireJson(join(dossier, `${e.compte}.controle.json`), controle);
        journal.push(`${{ acceptee: "✓", "en-attente": "…", refusee: "✗" }[controle.statut]} ${nom}: reading ${e.recu.place} by ${e.compte} ${controle.statut === "acceptee" ? "accepted" : controle.statut === "refusee" ? "refused" : "waiting"}`);
        if (!pt) continue;
        if (controle.statut === "acceptee") {
          await majPlace(pt, { ...pt.place, etat: "faite", faite_par: e.compte, reservation: null }, citation, true, e.compte);
          await o.depot.commenter(pt.ticket.numero, `✅ @${e.compte}, your reading passed all the checks (${controle.citations === "verifiees-en-ligne" ? "quotes found in the paper downloaded by the checks" : "quotes checked on your computer"}). Thank you! It stays sealed until the other reading of this study arrives.`);
          marquerEnLecture(dossierTheme, etude);
        } else if (controle.statut === "refusee") {
          rmSync(join(dossier, `${e.compte}.json.age`));
          await majPlace(pt, { ...pt.place, etat: "libre", reservation: null, faite_par: null, anciens: [...new Set([...pt.place.anciens, e.compte])] }, citation, false, null);
          await o.depot.commenter(pt.ticket.numero, `❌ @${e.compte}, your reading could not be accepted after it was opened:\n${controle.raisons.map((r) => `- ${r}`).join("\n")}\n\nThe slot is open again for someone else. Sorry, and thank you for your time.`);
        }
      }

      // 2. Les lectures acceptées d'une étude : comparer, publier, ou ouvrir la suite.
      const acceptees = inventaire(dossier).filter((x) => x.controle?.statut === "acceptee" || (x.clair && !x.controle));
      const parPlace = (p: string) => acceptees.find((x) => x.recu.place === p);
      const [a, b, c] = [parPlace("A"), parPlace("B"), parPlace("C")];
      const ficheExiste = existsSync(join(dossierTheme, "fiches", `${etude}.json`));
      if (!a || !b || ficheExiste) continue;
      const A = JSON.parse(await ouvrirLecture(a.compte)) as LectureT;
      const B = JSON.parse(await ouvrirLecture(b.compte)) as LectureT;
      const C = c ? (JSON.parse(await ouvrirLecture(c.compte)) as LectureCT) : undefined;
      // L'une a trouvé le texte complet, l'autre seulement le résumé : la première vaut mieux, la seconde place rouvre.
      if (A.acces.texte !== B.acces.texte) {
        const x = A.acces.texte === "resume-seulement" ? a : b;
        const pt = placeDe(x.recu.place);
        if (!x.scelle || !pt) { journal.push(`✗ ${nom}: one reading used the full text and the other the abstract`); continue; }
        ecrireJson(join(dossier, `${x.compte}.controle.json`), { statut: "refusee", raisons: ["The other reader found the full text of this study, so it is no longer read from its abstract."], citations: "en-attente", essais: [...(x.controle?.essais ?? []), iso(o.maintenant)] } satisfies ControleServeurT);
        rmSync(join(dossier, `${x.compte}.json.age`));
        await majPlace(pt, { ...pt.place, etat: "libre", reservation: null, faite_par: null, anciens: [...new Set([...pt.place.anciens, x.compte])] }, citation, false, null);
        await o.depot.commenter(pt.ticket.numero, `📄 @${x.compte}, your reading from the abstract was correct, but the other reader found the full text of this study. It will now be read in full, so the slot is open again for someone else. Thank you, and sorry for the time spent.`);
        journal.push(`~ ${nom}: full text found by the other reader; slot ${x.recu.place} open again`);
        continue;
      }
      const desaccords = comparer(A, B, t).desaccords;
      if (desaccords.length && !C) {
        if (!placeDe("C")) {
          const place: PlaceT = { theme: t.theme.id, etude, place: "C", resume: placeDe("A")?.place.resume ?? false, acces: placeDe("A")?.place.acces ?? "inconnu", fictif: t.theme.fictif, etat: "libre", reservation: null, faite_par: null, anciens: [], sans_texte: [], texte_essaye: null, points: desaccords.map((d) => ({ cle: d.cle, libelle: d.libelle })) };
          const numero = await o.depot.creerTicket(titreTicket(place, citation.citation), corpsTicket(place, citation), etiquettesPlace(place));
          places.push({ ticket: { numero, titre: "", corps: corpsTicket(place, citation), ouvert: true, etiquettes: etiquettesPlace(place), assignes: [] }, place });
          journal.push(`… ${nom}: readings A and B disagree on ${desaccords.length} points; slot C opened (#${numero})`);
        }
        continue;
      }
      const decisions = chargerLectures(dossierTheme, t, etude).decisions;
      const total = [A, B, ...(C ? [C] : [])].reduce((s, x) => s + listerCitations(x).length, 0);
      const issue = fabriquerFiche({ theme: t, A, B, C, decisions, citations: { trouvees: total, total }, date: jour(o.maintenant) });
      if (issue.statut === "attente-3e-lecture") continue; // la place C attend sa lecture
      // Toutes les lectures de l'étude sont arrivées : elles sont publiées en clair.
      for (const x of [a, b, c]) if (x && x.scelle) {
        writeFileSync(join(dossier, `${x.compte}.json`), await ouvrirLecture(x.compte));
        rmSync(join(dossier, `${x.compte}.json.age`));
      }
      if (issue.statut === "attente-arbitrage") {
        if (!decisionsOuvertes.some((d) => d.corps.includes(`<!-- ose-decision ${nom} -->`))) {
          const lignes = issue.points.map(({ point, c: vc }) => `- \`${point.cle}\` (${point.libelle}): A says **${point.a}**, B says **${point.b}**, C says **${vc}**`);
          const n = await o.depot.creerTicket(`Decision needed: ${citation.citation}`, [`The three readings of **${citation.citation}** disagree on ${issue.points.length === 1 ? "one point" : `${issue.points.length} points`}. All readings are now public in \`themes/${t.theme.id}/lectures/${etude}/\`.`, "", ...lignes, "", "A maintainer settles each point with a comment:", "`/decide <point> <A|B|C> <reason, in one sentence>`", "", "The decision and its reason are published on the record.", "", `<!-- ose-decision ${nom} -->`].join("\n"), [ETIQUETTES.decision.nom, ...(t.theme.fictif ? [ETIQUETTES.fictif.nom] : [])]);
          journal.push(`… ${nom}: a human decision is needed (#${n})`);
        }
        continue;
      }
      ecrireJson(join(dossierTheme, "fiches", `${etude}.json`), Fiche.parse(issue.fiche));
      marquerVerifiee(dossierTheme, etude);
      for (const d of decisionsOuvertes.filter((x) => x.corps.includes(`<!-- ose-decision ${nom} -->`))) {
        await o.depot.commenter(d.numero, "The record is published with this decision. Thank you.");
        await o.depot.modifierTicket(d.numero, { ouvert: false });
      }
      journal.push(`✓ ${nom}: record published (${issue.pointsCompares} points compared, ${issue.reglements.length} settled)`);
    }
  }
  return journal;
}


function changerEtat(dossierTheme: string, etude: string, de: string[], vers: string) {
  const f = join(dossierTheme, "etudes.yaml");
  const doc = parseDocument(readFileSync(f, "utf8"));
  const liste = doc.contents as unknown as { items: { get(k: string): unknown; set(k: string, v: unknown): void }[] };
  const e = liste.items.find((x) => x.get("id") === etude);
  if (e && de.includes(String(e.get("etat_lecture") ?? "a-lire"))) {
    e.set("etat_lecture", vers);
    writeFileSync(f, doc.toString());
  }
}
const marquerEnLecture = (d: string, e: string) => changerEtat(d, e, ["a-lire"], "en-lecture");
/** Étude vérifiée : ses questions deviennent celles auxquelles la fiche répond vraiment (le tri n'en donnait qu'un aperçu). */
function marquerVerifiee(d: string, etude: string) {
  changerEtat(d, etude, ["a-lire", "en-lecture"], "verifiee");
  const fiche = Fiche.parse(JSON.parse(readFileSync(join(d, "fiches", `${etude}.json`), "utf8")));
  const f = join(d, "etudes.yaml");
  const doc = parseDocument(readFileSync(f, "utf8"));
  const i = (doc.toJS() as { id: string }[]).findIndex((x) => x.id === etude);
  if (i < 0) return;
  doc.setIn([i, "questions"], doc.createNode([...new Set(fiche.resultats.map((r) => r.question))], { flow: true }));
  writeFileSync(f, doc.toString());
}

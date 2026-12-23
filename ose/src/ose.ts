/**
 * ose : l'outil du contributeur d'Open Sports Evidence (conception, point 6).
 * Il fait les étapes mécaniques d'une lecture, de la même façon quel que soit l'agent.
 */
import { parseArgs } from "node:util";
import { article, CODES, demarrer, envoyer, rendre, reserver, statut, verifier, type Contexte } from "./commandes.ts";
import { ecrireEtat, lireEtat, LIMITES } from "./etat.ts";
import { corpsConsignes, installer, programmer } from "./installer.ts";
import { jetonGitHub, PlateformeGitHub } from "./plateforme.ts";

const AIDE = `ose: the contributor tool of Open Sports Evidence.

Usually you do not type these yourself: type /evidence in your AI agent, and it runs them.

  ose install                       add /evidence to the AI agents on this computer
  ose instructions                  print the /evidence instructions (for any agent)
  ose start [--scheduled]           check everything is ready and show the plan
  ose book [--paywalled-ok]         book the next study at the project desk
  ose article [--file <path>]       get the paper's text (free full text, or your own copy)
  ose check --agent <a> --model <m> check the record: format and quotes
  ose send [--yes]                  seal the record and open the pull request
  ose release [--no-text]           give the booked study back (--no-text: its paper could not be obtained)
  ose status                        what is in progress
  ose schedule daily|weekly --agent claude|gemini|codex
                                    read automatically (${LIMITES.etudesParLancement} studies at most, once a day at most)
  ose pause                         stop scheduled runs

Project: https://github.com/issman12/open-sports-evidence`;

async function principal(argv: string[]): Promise<number> {
  const [commande = "help", ...reste] = argv;
  const { values: v, positionals } = parseArgs({
    args: reste,
    allowPositionals: true,
    options: {
      scheduled: { type: "boolean", default: false },
      "paywalled-ok": { type: "boolean", default: false },
      "no-text": { type: "boolean", default: false },
      theme: { type: "string", multiple: true },
      file: { type: "string" },
      agent: { type: "string" },
      model: { type: "string" },
      yes: { type: "boolean", default: false },
    },
  });
  const dire = (t: string) => console.log(t);
  switch (commande) {
    case "help": case "--help": case "-h": dire(AIDE); return CODES.ok;
    case "instructions": dire(corpsConsignes()); return CODES.ok;
    case "install": return installer(dire);
    case "schedule": case "pause": {
      const cadence = commande === "pause" ? "off" : (positionals[0] as "daily" | "weekly");
      if (!["daily", "weekly", "off"].includes(cadence)) { dire("Use: ose schedule daily|weekly --agent claude|gemini|codex"); return CODES.arret; }
      const r = programmer(cadence, v.agent ?? "claude");
      if (r.ok) { const e = lireEtat(); e.programme = cadence === "off" ? null : { cadence, agent: v.agent ?? "claude" }; ecrireEtat(e); }
      dire(r.message);
      return r.ok ? CODES.ok : CODES.arret;
    }
  }

  const [majeur] = process.versions.node.split(".").map(Number);
  if (majeur < 22) { dire(`Node.js 22 or later is needed (you have ${process.versions.node}). Install it from https://nodejs.org, then try again.`); return CODES.contributeur; }
  const jeton = jetonGitHub();
  if (!jeton) { dire("Your GitHub account is not connected. Install the GitHub tool (https://cli.github.com) and run `gh auth login`, then try again."); return CODES.contributeur; }
  const c: Contexte = { plateforme: new PlateformeGitHub(jeton), maintenant: () => new Date(), dire };
  try {
    switch (commande) {
      case "start": return await demarrer(c, { programme: v.scheduled });
      case "book": return await reserver(c, { payant: v["paywalled-ok"], themes: v.theme });
      case "article": return await article(c, { fichier: v.file });
      case "check": return await verifier(c, { agent: v.agent, modele: v.model });
      case "send": return await envoyer(c, { oui: v.yes });
      case "release": return await rendre(c, { sansTexte: v["no-text"] });
      case "status": return statut(c);
      default: dire(`Unknown command "${commande}".\n\n${AIDE}`); return CODES.arret;
    }
  } catch (e) {
    const m = (e as Error).message;
    dire(/401|Bad credentials/.test(m) ? "GitHub refused your login. Run `gh auth login` again, then try again." : `Something went wrong: ${m}`);
    return CODES.arret;
  }
}

process.exitCode = await principal(process.argv.slice(2));

/**
 * Installation des consignes /evidence dans les agents présents sur l'ordinateur, et lectures programmées.
 *
 * Les consignes sont écrites une seule fois (consignes/evidence/SKILL.md, format « Agent Skills » que
 * lisent Claude Code, Codex et d'autres) ; pour Gemini CLI, elles deviennent une commande /evidence.
 * Un agent qui ne connaît aucun de ces formats peut toujours lancer `ose instructions` et les suivre.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { homedir, platform } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

/** La commande qui lance l'outil, écrite dans les consignes installées. */
export function commandeOse(): string {
  return process.env.OSE_COMMANDE ?? "npx -y open-sports-evidence@latest";
}

/** Les consignes, avec la bonne commande. Cherchées à côté de l'outil (paquet npm) ou dans le dépôt. */
export function consignes(): string {
  const ici = dirname(fileURLToPath(import.meta.url));
  const chemin = [join(ici, "..", "consignes", "evidence", "SKILL.md"), join(ici, "..", "..", "consignes", "evidence", "SKILL.md")].find(existsSync);
  if (!chemin) throw new Error("The /evidence instructions are missing from this installation.");
  return readFileSync(chemin, "utf8").replaceAll("{{OSE}}", commandeOse());
}

/** Le corps des consignes, sans l'en-tête (pour les agents qui n'utilisent pas ce format). */
export function corpsConsignes(): string {
  return consignes().replace(/^---\n[\s\S]*?\n---\n/, "").trim();
}

type Agent = { nom: string; dossier: string; fichiers: (texte: string) => Record<string, string> };

export function agents(maison = homedir()): Agent[] {
  const skill = (racine: string) => (t: string) => ({ [join(racine, "skills", "evidence", "SKILL.md")]: t });
  return [
    { nom: "Claude Code", dossier: join(maison, ".claude"), fichiers: skill(join(maison, ".claude")) },
    { nom: "Codex", dossier: join(maison, ".codex"), fichiers: skill(join(maison, ".codex")) },
    {
      nom: "Gemini CLI",
      dossier: join(maison, ".gemini"),
      fichiers: (t) => ({
        [join(maison, ".gemini", "commands", "evidence.toml")]: `description = "Read one study for Open Sports Evidence and send a sealed, checked record"\nprompt = """\n${t.replace(/^---\n[\s\S]*?\n---\n/, "").replaceAll('"""', "'''")}\n\nArguments given after /evidence: {{args}}\n"""\n`,
      }),
    },
    { nom: "other agents (shared skills folder)", dossier: join(maison, ".agents"), fichiers: skill(join(maison, ".agents")) },
  ];
}

export function installer(dire: (t: string) => void, maison = homedir()): number {
  const texte = consignes();
  const faits: string[] = [];
  for (const a of agents(maison)) {
    if (!existsSync(a.dossier)) continue;
    for (const [f, contenu] of Object.entries(a.fichiers(texte))) {
      mkdirSync(dirname(f), { recursive: true });
      writeFileSync(f, contenu);
    }
    faits.push(a.nom);
  }
  if (!faits.length) {
    dire("No AI agent found on this computer (Claude Code, Codex, Gemini CLI). Install one, then run this again. Any other agent can follow the instructions printed by `ose instructions`.");
    return 2;
  }
  dire(`/evidence is installed for: ${faits.join(", ")}.\nOpen your agent in any folder and type /evidence. (Agents that do not support it: ask them to run \`${commandeOse()} instructions\` and follow it.)`);
  return 0;
}

/* ---------- lectures programmées ---------- */

const MARQUE = "# open-sports-evidence";

/** La ligne de commande d'un agent lancé sans personne devant l'écran, limitée à l'outil et aux fichiers. */
export function commandeAgent(agent: string): string | null {
  const ose = commandeOse();
  const demande = '"/evidence scheduled"';
  switch (agent) {
    case "claude": return `claude -p ${demande} --allowedTools "Bash(${ose}:*)" Read Write Edit`;
    case "gemini": return `gemini -p ${demande} --allowed-tools "run_shell_command(${ose.split(" ")[0]})"`;
    case "codex": return `codex exec --full-auto "Follow the /evidence skill for a scheduled run."`;
    default: return null;
  }
}

export function ligneCron(cadence: "daily" | "weekly", agent: string): string | null {
  const c = commandeAgent(agent);
  if (!c) return null;
  // Une heure de nuit fixe, hors des heures chargées ; une fois par jour au plus (point 6.6).
  return `41 2 * * ${cadence === "weekly" ? "1" : "*"} cd "$HOME" && ${c} >> "$HOME/.ose/journal.log" 2>&1 ${MARQUE}`;
}

function lireCrontab(): string {
  try { return execFileSync("crontab", ["-l"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; }
}

/** Installe ou retire la ligne programmée (macOS et Linux). Renvoie le message pour le contributeur. */
export function programmer(cadence: "daily" | "weekly" | "off", agent: string): { ok: boolean; message: string } {
  if (platform() === "win32") return { ok: false, message: "Scheduled runs are not set up automatically on Windows yet. Use the Task Scheduler to run your agent with the request \"/evidence scheduled\" once a day at most." };
  const autres = lireCrontab().split("\n").filter((l) => l.trim() && !l.includes(MARQUE));
  let message = "Scheduled runs stopped.";
  if (cadence !== "off") {
    const l = ligneCron(cadence, agent);
    if (!l) return { ok: false, message: `Unknown agent "${agent}". Use claude, gemini or codex.` };
    autres.push(l);
    message = `Scheduled runs: ${cadence === "daily" ? "every night" : "every Monday night"} at 02:41, with ${agent}, 3 studies at most each time. Log: ~/.ose/journal.log. Stop them any time with \`ose pause\`.`;
  }
  try {
    execFileSync("crontab", ["-"], { input: autres.join("\n") + "\n", stdio: ["pipe", "ignore", "pipe"] });
  } catch (e) {
    return { ok: false, message: `Could not change the schedule (crontab): ${(e as Error).message}` };
  }
  return { ok: true, message };
}

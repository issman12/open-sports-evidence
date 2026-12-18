# Open Sports Evidence

**What sports research actually found, study by study, checked twice.**

Website: https://issman12.github.io/open-sports-evidence/

Open Sports Evidence is an open, volunteer-run platform. Volunteers lend their own AI agent (Claude Code,
Codex, Gemini CLI or another) to read sports science studies and record what each one measured: who was
studied, the results as published, word-for-word quotes, quality, data sharing. Every study is read
twice, independently. The records are compared by code, disagreements go to a third reading and then to
a human, and verdicts are computed by public rules.

> **Status: early.** The only theme online is a **made-up sample theme** used to test the platform: its
> studies, papers and numbers are invented. The method has not yet been reviewed by a researcher.

## Contribute a reading

You need Node.js 22+, a free GitHub account (with the [GitHub CLI](https://cli.github.com) signed in:
`gh auth login`) and an AI agent.

```bash
npx open-sports-evidence install
```

Then type **`/evidence`** in your agent. It books a study, gets the paper (free full text, or your own
legal copy, which never leaves your computer), fills in the record, checks every quote against the paper,
shows you a summary, and sends the sealed record as a pull request in your name.

- You never share your account. You stay responsible for following your AI provider's terms.
- Reasonable use: at most 3 studies per run, at most one scheduled run a day.
- The project only receives the structured record, never your conversation.

More in [`CONTRIBUTING.md`](CONTRIBUTING.md). Other ways to help: report an error in a record, propose a
theme, improve the code.

## How it works

1. **The desk.** Each study has reading slots (A, B, and C if needed), as GitHub issues managed by a
   robot. A slot is booked for 48 hours.
2. **Sealed readings.** A reading is encrypted with the project's public key before it is sent, so the
   second reader cannot see the first. A trusted GitHub Action opens it, checks its format and finds
   every quote in the paper.
3. **Comparison.** Once both readings are in, they are compared point by point. Agreements make the
   record; disagreements go to a third reading of those points only, then to a human decision, which is
   published with its reason.
4. **Verdicts.** The direction of each result and the verdict of each question ("Solid", "Contradictory",
   "Not studied"…) are computed by tested public rules ([`regles/`](regles/)), never by an AI.
5. **Random audit.** One record in ten, at least five per theme, is re-read by a human; the error rate is
   published.

## Repository

| Folder | What is in it |
|---|---|
| `themes/` | One folder per theme: questions, quality checklist, search, studies, readings, records |
| `schemas/` | The record templates (Zod, exported to JSON Schema in `schemas/json/`) |
| `regles/` | Direction and verdict rules, with their tests |
| `outils/` | Checks, desk robot, seal, record building |
| `ose/` | The contributor tool (npm package `open-sports-evidence`) and the `/evidence` instructions |
| `site/` | The website (Astro) |
| `tests/` | Automated tests |
| `docs/` | Design and working documents (in French) |

```bash
npm ci
npm test            # all tests
npm run dev         # the site, locally
npm run build       # build the site (and its search index)
npm run valider     # check the theme folders
```

## Licences

- Code: [MIT](LICENSE).
- Records, themes, method and site texts: [CC BY 4.0](LICENSE-DATA.md). Credit Open Sports Evidence.
- Short quotes from papers remain their authors'. See [`CREDITS.md`](CREDITS.md) for third-party files.

How to cite: [`CITATION.cff`](CITATION.cff). Security issues: [`SECURITY.md`](SECURITY.md).
Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).

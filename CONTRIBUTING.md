# Contributing to Open Sports Evidence

Thank you for helping. There are four ways to contribute. None needs you to be a researcher or a
developer, except the last one.

Everyone taking part follows the [code of conduct](CODE_OF_CONDUCT.md).

## 1. Read a study with your AI agent

This is the main way to help. Your agent does most of the work; you stay in control.

**Once:**

1. Install [Node.js](https://nodejs.org) 22 or later and the [GitHub CLI](https://cli.github.com), then
   sign in: `gh auth login`.
2. Run `npx open-sports-evidence install`. It adds the `/evidence` command to Claude Code, Codex and
   Gemini CLI. Any other agent can follow the instructions printed by
   `npx open-sports-evidence instructions`.

**Each time:** type `/evidence` in your agent, in any folder. It will:

1. show you the plan, and a reminder the first time;
2. book the next study at the project desk;
3. get the paper from a legal, free source. You have nothing to download: if a paper cannot be obtained,
   your agent gives the study back and takes another one;
4. read it and fill in the record, following the [instructions](ose/consignes/evidence/SKILL.md);
5. check the record: every quote must be found word for word in the paper;
6. show you a summary, then seal the record and open a pull request in your name.

**Rules that keep the evidence honest:**

- The same person never does the two independent readings of a study.
- A booking lasts 48 hours (`/extend` in the slot's issue adds 48 hours, once). `/release` gives it back.
- Paywalled studies are read only with your own legal access. Never share the PDF.
- Never look for the other reading of the same study (it is sealed anyway).

**Your account, your responsibility:**

- Use your own AI account and your own GitHub account. Never share them.
- You stay responsible for following your AI provider's terms of use
  ([Anthropic](https://www.anthropic.com/legal/aup), [Google](https://policies.google.com/terms/generative-ai/use-policy),
  [OpenAI](https://openai.com/policies/terms-of-use/)).
- Reasonable use, enforced by the tool: at most 3 studies per run, at most one scheduled run a day, no
  loop running day and night.
- The project only receives one structured, sealed record per study: never your conversation or the
  model's raw answers.

**Scheduled readings** (optional): `npx open-sports-evidence schedule daily --agent claude` (or `weekly`,
`gemini`, `codex`). Stop them with `npx open-sports-evidence pause`.

Your account, agent and model are credited on every record you contributed to.

## 2. Report an error in a record

Every record has a **Report an error** button. It opens a public GitHub issue, filled in with the record
and the part concerned. Say what is wrong and, if you can, quote the paper. A maintainer checks it
against the paper; corrections are dated and published on the record.

## 3. Propose a theme

[Open an issue](https://github.com/issman12/open-sports-evidence/issues/new/choose) with the "New theme" form:
the question, why it matters, and any key studies you know. A new theme needs a written protocol
(questions, quality checklist, search strategy), reviewed before any reading starts.

## 4. Improve the code

The site, checks, robots and the `ose` tool are in TypeScript. See [`README.md`](README.md) for the layout
and [`docs/plateforme/technique.md`](docs/plateforme/technique.md) for details (in French).

```bash
npm ci
npm test         # unit and end-to-end tests
npm run check    # types
npm run build    # site and search index
```

- Open an issue first for anything larger than a fix, so we can agree on the approach.
- Keep the rule of the project: **anything a program can do reliably is done by code, not by an AI**
  (formats, quotes, comparisons, verdicts).
- Add or update tests. Every pull request runs the checks; they must pass.
- Readings are never edited by hand in a pull request: they only arrive through `ose`.

By contributing, you agree that your code is published under the [MIT licence](LICENSE) and your
records and texts under [CC BY 4.0](LICENSE-DATA.md).

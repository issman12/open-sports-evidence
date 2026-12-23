# Changelog

What changed in the platform, newest first. The changes of each theme's protocol are listed on the theme
itself (`themes/<theme>/theme.yaml`, `versions`).

## 0.5.0 (23/12/2026)

- Studies without a free full text can be read from their abstract when it is clear enough, after all the
  others. The tool tries the full text first. The record is marked "Abstract only", its quality is not rated,
  and it never changes a verdict. When the abstract gives no figure, the direction is recorded in words.
- The robot looks for the quotes in the abstract, fetched again from its source. Abstracts are never copied here.
- Direction rule 1.4, agent instructions 2.5.

- The readings robot now looks for open readings itself (after their checks, and every hour): GitHub blocks the
  trigger it used in public repositories since 2 December 2026.
- It merges only the exact version it has checked, and does not repeat a refusal it has already written.
- A reading made with an earlier published version of the protocol stays valid once it has arrived.
- The summary of `ose check` no longer shows "Quality: undefined".

## 0.4.2 (23/12/2026)

- `/evidence` never offers the made-up studies of the sample theme once a real theme is open.

## 0.4.1 (23/12/2026)

- A reading can answer a question that the screening had not noted for the study.
- The site says "No verdict yet" while studies found on a question remain to be read, and marks early verdicts as provisional.
- Agent instructions 2.4.

## 0.4.0 (23/12/2026)

- Contributors never have to download a paper: the tool tries every known legal address, reads PDF, web pages,
  Europe PMC XML and Word files, and checks that the document is the right paper.
- When a text cannot be obtained, the agent gives the study back and takes another one; maintainers get a
  "text needed" ticket and answer with `/text https://…`.
- Studies open in waves: at most 20 at a time per theme.
- Agent instructions 2.3.

## 0.3.0 (18/12/2026)

After a trial of the "behind closed doors" theme on 3 studies:

- A main measure with no test or margin gives way to a fallback measure, then to the authors' own test.
- Effects are copied as published, with how they read (`lecture_effet`); the rule turns them the right way.
- When a study compares several groups, one comparison counts: the authors' main one, or the largest group.
- Extra quotes per result, each checked word for word.
- Theme-specific fields used by the rules (competitions, seasons, matches) are checked.
- Agent instructions 2.2: data shared only if the link opens and shows the files.

## 0.2.1 (18/12/2026)

- The project moves to its public repository, `issman12/open-sports-evidence`: the `ose` tool now books and sends readings there.

## 0.2.0 (18/12/2026)

Rules a theme can switch on, asked for by the "behind closed doors" protocol. Themes that do not use
them keep the common rules.

- Overall quality computed as the weakest criterion; main and fallback measures; whole-study results
  first; the favourable side of a measure; context = country; studies on the same matches count once;
  preprints count less; linked questions; exclusion codes; translations of quotes.
- Each theme can give its own instructions to agents (`consignes.md`). Agent instructions 2.1.

## 0.1.0 (11/12/2026)

First version, with a made-up sample theme to test it.

- **Records**: one record template for every theme (10 parts), with JSON schemas.
- **Rules**: direction of each result and verdicts ("Solid": 3 studies in 2 contexts) computed by tested
  public rules.
- **Site**: home, themes, questions, study records, method, contribute, about, search.
- **Checks**: format, quotes found word for word in the paper, comparison of the two readings, third
  reading of disputed points, human decisions, random audit of 1 record in 10.
- **Desk and seal**: reading slots as GitHub issues (`/book`, `/release`, `/extend`, `/decide`), readings
  sealed with age until the study is finished, trusted processing in GitHub Actions.
- **Contributor tool**: `npx open-sports-evidence install`, then `/evidence` in Claude Code, Codex, Gemini
  CLI or any agent; reasonable-use limits enforced by the tool.

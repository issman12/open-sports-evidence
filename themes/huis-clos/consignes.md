# Theme instructions: empty stadiums and home advantage

These instructions add to the general reading instructions. They come from the theme protocol
(`protocole/huis-clos.md`, version 1.5). If they seem to conflict with the general instructions, follow
the general instructions.

Golden rule, as everywhere: **copy, do not judge**. Never compute, convert, reverse or round a number.
If the article does not say something, write `non-rapporte`.

## 1. Which results to copy

For each question the study addresses (see `questions.yaml`):

1. **The main measure** of the question (`mesures.principale`). If the study does not report it, the
   **first fallback** it does report (`mesures.repli`, in order). Set `role_mesure` to `principale` or
   `repli`. A **share** counts as the matching difference (for example "share of points won at home"
   is the main measure of `avantage-domicile`; "share of yellow cards given to the home team" is the
   main measure of `arbitrage`).
   - If that measure has **no test and no margin** (the authors only describe it), also copy the
     first fallback that has a test or a margin (`role_mesure: repli`).
   - A fallback counts as `repli` only if the paper gives **that measure itself** (for example the
     share of home wins in both groups). A test on the distribution of wins, draws and losses, or on
     observed versus expected counts, is a `test-auteurs`.
   - For a fallback, write in `mesure` the **exact name** given in `mesures.repli` of
     `questions.yaml` (for example `share of home wins`): the platform uses it to apply the order.
     The paper's own wording goes in the quote.
   - If none has, also copy **the authors' own test of the same question** (a model coefficient, a
     test on a related measure such as the distribution of wins, draws and losses, or a combined
     score): `role_mesure: test-auteurs`. Describe exactly what it measures in `mesure`. If the paper
     gives both a direct and a total effect for the question, copy the **total** effect.
2. **The overall result** (all competitions together): `niveau: global`.
3. **The result of each competition**, if the study gives them, **for the main measure (or the fallback
   used) only**: one result per competition, `niveau: sous-groupe`, and name the competition in `portee`.
4. **Secondary measures** (`mesures.secondaires` only): overall result only, `role_mesure: secondaire`.
   Fallback measures that you did not need are **not** copied.

If the study gives no overall result, copy each competition separately (`niveau: sous-groupe`).

**Several comparison groups.** If the study compares the matches without fans with several groups
with fans (for example the first part of the same season, and the previous season), copy **one result
per comparison group**. For each, set `comparaison_principale`: `oui` if the authors present it as
their main comparison **in so many words** ("our main comparison", "primarily"), `non` if they say so of
another one, `non-rapporte` otherwise. Do not infer it from the order or the length of the text.
Always give the number of matches of each group, as published, in `groupe_a.effectif` and
`groupe_b.effectif` (for example "306"); leave it out if the paper does not give it.

**No group B, no result.** If the study compares home and away teams **only within matches without
fans** (no matches with fans to compare with), it does not answer the question for that measure: do
not copy a result for it.

**Not copied**: figures that appear only in a graph, or only in online supplementary material that you
cannot read. If a robustness check or a control is only announced and reported in the supplement,
rate the quality criterion from what the paper itself shows.

## 2. Groups A and B are always the same way round

| Question | Group A (`groupe_a`) | Group B (`groupe_b`) |
|---|---|---|
| avantage-domicile, arbitrage, jeu, football-feminin, hors-covid | matches **without** spectators | matches **with** spectators |
| public-partiel | matches with a **reduced** crowd | matches with a **full** crowd, or **without** spectators, as the study compares them (one result per comparison) |
| retour-public | seasons **after fans came back** (2021-22 onwards) | seasons **before Covid** |

If the article presents them the other way round, still put each figure in the right group. Moving a
figure from one group to the other is allowed; changing it is not.

**How the effect reads: `lecture_effet`.** Copy the effect exactly as published, even if it is
"the other way round" or has no sign, and say how it reads:
- `a-moins-b`: after minus before, or without fans minus with fans;
- `b-moins-a`: before minus after (for example "the reduction from pre- to post-Covid");
- `a-sur-b` / `b-sur-a`: for a ratio;
- `baisse-sans-signe`: the paper gives a drop as a positive number ("a reduction of 1.47 shots");
  then set `effet.nature: difference`.

With `baisse-sans-signe`, `valeur_haute_favorable` describes **the quantity that dropped**. Example:
"home advantage in shots fell by 1.47" or "referees favoured the home team 0.44 cards less": what
dropped is an advantage of the home team, so `valeur_haute_favorable: oui`.

If you leave `lecture_effet` out, it means `a-moins-b` for a difference and `a-sur-b` for a ratio.
`a-sur-b` and `b-sur-a` go only with `effet.nature: rapport`; the others only with `difference`.

If the paper gives only the values of the two groups and no effect, write `effet: non-rapporte`.
Never subtract or divide the two values yourself.

## 3. Which way a measure reads: `valeur_haute_favorable`

For every result, answer: **does a larger value favour the home team?** (`favorable` in `questions.yaml`).

- Points, wins or goals of the home team, or "home minus away" for points, goals or shots: **oui**.
- Cards or fouls "home minus away" (more cards for the home team is bad for it): **non**.
- Cards or fouls "away minus home": **oui**.
- A **share** going to the home team: points or wins, **oui**; cards, fouls or penalties against it,
  **non**; penalties awarded to it, **oui**.
- A model coefficient: answer according to what the article says the coefficient measures. If the
  article does not make it clear, do not copy that coefficient as the result: copy instead the averages
  or another measure whose direction the article states clearly.

The number itself is copied exactly as published, never reversed.

## 4. Results from a statistical model

Many studies give a model coefficient instead of two averages (for example the coefficient of
"ghost game" or of the interaction "home × no crowd"). Then:

- `effet.type`: the model and the coefficient as named by the authors (for example "OLS coefficient
  of ghost games on home points difference");
- `effet.nature`: `difference` for a coefficient on an additive scale; `rapport` for an odds ratio,
  incidence rate ratio or similar, **only if the article gives it as a ratio**;
- `effet.valeur` and its confidence interval in `marge_basse` / `marge_haute` / `niveau_marge`. If the
  article gives only a standard error (or a t-statistic, or stars), write the margins as `non-rapporte`
  and rely on `significatif_selon_auteurs`: never compute an interval yourself;
- `groupe_a` / `groupe_b`: the two averages if the article gives them, otherwise `non-rapporte`;
- the citation must be the sentence or table line that says what the coefficient represents.

Do not convert a coefficient into points per match, a log-odds into an odds ratio, or a standard error
into a confidence interval.

## 5. Partial crowds and split seasons

- **The study explicitly compares crowd sizes** (empty, reduced, full): results go to `public-partiel`,
  one result per comparison. In `comparaison`, give the crowd size as published (percentage of
  capacity, number of spectators, limit set by the authorities, or attendance actually measured) and
  say which of these it is.
- **Only part of the crowd is banned** (for example away supporters): this is a reduced crowd. Results go to
  `public-partiel`, not to `hors-covid`, even when the ban has nothing to do with Covid.
- **The "no crowd" group in fact contains matches with a reduced crowd**: the results stay in the
  usual questions, but set `specifique.groupe_mele: oui` and give the share of such matches if known.
- **A season split in two** (for example 2019-20: crowds until March 2020, empty stadiums afterwards):
  copy the cut-off as given by the study (a date, or a round: "from round 26") in
  `specifique.saisons[].coupure`. Leave `coupure` out for seasons that are not split.

## 6. Theme-specific fields (`specifique`)

Use exactly these names. Country names in English, written the same way everywhere ("Germany",
"England", "Italy", "Spain", "Turkey", "Brazil"…). For England, Scotland, Wales and Northern Ireland,
use those names, not "United Kingdom".

```json
"specifique": {
  "competitions": [
    { "nom": "Bundesliga", "pays": "Germany", "division": 1, "sexe": "hommes", "niveau": "professionnel" }
  ],
  "saisons": [
    { "competition": "Bundesliga", "saison": "2019-20", "coupure": "matches from 16 May 2020 without spectators" }
  ],
  "matchs": { "sans_public": 306, "public_reduit": 0, "public_plein": 612 },
  "raison_huis_clos": "covid",
  "groupe_mele": "non",
  "terrain_neutre": "non-rapporte",
  "arbitrage_video": "non-rapporte",
  "source_donnees": "as named by the authors"
}
```

- `competitions`: one entry per competition. `division`: 1, 2… or `non-rapporte`; `sexe`: `hommes`,
  `femmes` or `non-rapporte` (use `hommes` or `femmes` only if the paper says so, or if the
  competition's own name says so, such as "Frauen-Bundesliga"); `niveau`: `professionnel`, `amateur`,
  `jeunes` or `non-rapporte`.
- **Competition names** (`nom`): use the usual English name of the competition, then the country in
  brackets if another competition has the same name. Examples: "Premier League", "Championship",
  "Bundesliga", "2. Bundesliga", "Bundesliga (Austria)", "La Liga", "La Liga 2", "Serie A", "Serie B",
  "Ligue 1", "Ligue 2", "Primeira Liga", "Super League (Greece)", "Süper Lig", "Eredivisie",
  "Premiership (Scotland)", "Série A (Brazil)", "Major League Soccer". Write the paper's own spelling in
  your quote, not in `nom`.
- `saisons`: one entry per competition **and** season studied. `competition` must be written exactly as
  the `nom` of an entry of `competitions`. `saison` in the form `2019-20` (or `2020` for calendar-year
  competitions). This list is used to find studies that analyse the same matches: be complete,
  including the seasons with fans used for comparison.
- `matchs`: numbers of matches as published; `non-rapporte` for an unknown number. Do not add up
  numbers yourself if the article does not give the total. Write `public_reduit: 0` only if the paper
  says there were no reduced crowds (or that they were excluded); otherwise `non-rapporte`.
- `raison_huis_clos`: `covid`, `sanction`, `securite`, `autre` or `non-rapporte`.
- `groupe_mele`, `terrain_neutre` (matches on neutral ground included?), `arbitrage_video` (video
  referee in place during the periods compared?): `oui`, `non` or `non-rapporte`, as stated by the study.
- `source_donnees`: the source of the match data, as named by the authors, or `non-rapporte`.

Also fill the common field `identite.relue_par_pairs`: `oui` for a journal article or a peer-reviewed
book chapter, `non` for a preprint, a working paper or a doctoral thesis, `non-rapporte` if unclear.

## 7. Quality: what "good", "fair" and "weak" mean

Rate each criterion `bon`, `moyen` or `faible`, with one sentence and a quotation. Do **not** give an
overall rating: the platform computes it (the lowest rating, transparency excluded).

**Size (`taille`)**: number of matches in the smaller of the two groups compared (usually the matches
without fans). Good: 1,000 or more. Fair: 300 to 999. Weak: under 300. Use `specifique.matchs`.

**Comparison (`comparaison`)**
- A model with team effects counts as "follows each team over time" only if the paper says it compares
  the same teams before and after.
- Good: same competitions, with at least two reference seasons, or a comparison group at the same time
  (for example matches that kept their crowd), or a model that follows each team over time.
- Fair: same competitions, with a single reference period (for example the first part of the same season).
- Weak: different competitions in the two groups, or the reference period is not stated.

**Other explanations (`autres-explications`)**. List fixed in advance:
1. team strength (ranking, betting odds, Elo rating);
2. congested schedule and fatigue;
3. rule changes at the same time (five substitutions, video referee);
4. what was at stake in the match (end of season, nothing to play for);
5. time of year (matches played in summer 2020).
- Good: team strength **and** at least two other items of the list, through the model or through the
  choice of matches compared.
- Fair: team strength only, or two other items without team strength.
- Weak: none.
- For `hors-covid`: to be rated good, the study must also take into account **why** the stadium was
  closed (a sanctioned club is not like the others).
- For `retour-public`: to be rated good, the study must take rule changes (item 3) into account.

**Which matches had fans (`classement-matchs`)**
- If the paper says there were no reduced crowds in the matches studied (or that they were excluded),
  "reduced crowds treated separately" is met.
- Good: crowd known match by match, or by competition and date with exceptions checked; reduced crowds
  treated separately.
- Fair: classified by a cut-off date without checking exceptions, or reduced crowds mixed in but stated.
- Weak: classification not explained, or reduced crowds mixed with empty stadiums without saying so.

**Matches analysed (`matchs-analyses`)**
- Good: all matches of the chosen competitions and seasons, or removals explained and under 5% of the total.
- Fair: removals explained but 5% or more, or the total given without detail.
- Weak: matches missing without explanation, or the choice of competitions not justified.

**Data source and measurement (`source-mesure`)**
- Good: a named, recognised source (league, federation or named data provider), and the same
  measurement in both periods.
- Fair: a named but unofficial and undescribed source.
- Weak: source not given, or a measurement that changes between periods without the study taking it
  into account (for example penalties before and after the video referee).

**Robustness (`solidite`)**
- Good: the main result is checked in at least two other ways (another model, another period, some
  matches removed), and every result announced in the methods is reported.
- Fair: checked in one other way only.
- Weak: a single analysis, or results announced in the methods are missing.

## 8. Quotations in other languages

Copy the quotation in the language of the article (it is checked word for word). Add an English
translation in `citation.traduction`.

## 9. Anomalies

Anything that looks like an anomaly (figures that do not add up, a sentence that contradicts a table, a
result announced in the methods but not reported) goes in `anomalies`, with both locations. Stay
factual: "anomaly", never "mistake".

## 10. Small points

- `citation: null` is fine for a quality rating when the paper has nothing to quote (for example
  when the source of the data is not given).
- `ou`: the section and, if any, the table ("Results, Table 3"). Page numbers are optional.
- When the text and a table give the same figure with different precision, copy the more precise one
  and say where it is.
- Counts given separately for each team (for example "8 home and 7 away red cards") are not a value
  of group A or B: do not copy them as a result unless the paper also gives a share or a difference.
- Copy the minus sign and spacing of numbers as printed (for example "− 0.30"); the platform reads
  them.
- When the figures of one result are in several sentences (for example the group values in one, the
  test in another), put the main quote in `citation` and the others in `autres_citations`. Each one is
  checked word for word.
- `donnees_code`: "oui" only if the link opens and shows the files. Explain in `donnees_code.detail`
  what the paper says (for example "data said to be in the supplement, no link").

## 11. Studies read from their abstract

Only when the tool says that it gives you the abstract, not the paper. Protocol part 5.8.

- **One result per question**: the authors' overall conclusion. No result per competition, no secondary
  measure.
- **Figures in the abstract** are copied as usual. **Only words**: use `dit_en_mots`, with the words of
  `sens` for that question, and quote the exact sentence.
- The abstract does not name the measure: `role_mesure: test-auteurs`.
- Quality is not assessed. Leave out competitions, seasons and numbers of matches that the abstract does
  not give. Never complete from memory or from another source.

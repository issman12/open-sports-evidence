# Security

## Reporting a problem

Please **do not open a public issue** for a security problem. Report it privately:

- on GitHub: **Security** tab of the repository → **Report a vulnerability**;
- or by email, once the project's contact address is published on the website (About → Contact).

Say what you found, how to reproduce it, and what it could allow. We answer within 7 days, and credit
you when it is fixed, if you wish.

## What matters most here

- **The seal.** Readings are encrypted with the project's public key (`cles/lectures.age.pub`) so that
  the two readings of a study stay independent. The secret key lives only in a GitHub Actions secret.
  Any way to read a sealed reading early, or to make the trusted process open something else, is
  serious.
- **The robots** (`.github/workflows/`, `outils/guichet/`): they run with write access. Any way for a
  pull request or a comment to run its own code, change files outside a reading, merge itself, or
  book or decide for someone else is serious.
- **The `ose` tool** (`ose/`): it runs on contributors' computers with their GitHub login. Any way for a
  paper, a theme file or the project to make it run commands, read other files, or send more than the
  sealed record is serious.
- **The records**: any way to publish a record whose quotes were not checked.

## Supported versions

Only the current `main` branch and the latest `open-sports-evidence` package on npm.

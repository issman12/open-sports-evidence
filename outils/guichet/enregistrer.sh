#!/usr/bin/env bash
# Enregistre sur la branche principale ce que le robot a changé (contrôles, fiches, lectures publiées,
# décisions, état des études). Ne fait rien s'il n'y a pas de changement. Réessaie si main a bougé.
set -euo pipefail
message="$1"
git config user.name "open-sports-evidence-robot"
git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
git add -A themes
if git diff --cached --quiet; then echo "Nothing to save."; exit 0; fi
git commit -q -m "$message"
for essai in 1 2 3 4; do
  if git push -q origin HEAD:"${BRANCHE:-main}"; then echo "Saved."; exit 0; fi
  sleep $((essai * 5))
  git pull -q --rebase origin "${BRANCHE:-main}"
done
echo "Could not save after 4 tries." >&2
exit 1

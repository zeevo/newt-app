#!/usr/bin/env bash
#
# Scaffold a fixed set of CLI combos with a built create-newt-app.
#
#   scripts/render-scaffolds.sh <path/to/dist/index.js> <out-dir>
#
# CI runs this once with the PR's CLI and once with main's, then diffs the two
# trees into a PR comment, so a reviewer sees what a template change emits.
set -euo pipefail

CLI="$(cd "$(dirname "$1")" && pwd)/$(basename "$1")"
OUT="$2"

# name|flags. Each combo reaches templates the others do not.
COMBOS=(
  "default|--yes"
  "full|--shadcn --testing vitest --database postgres --extras anti-slop --deployment standalone --include-example"
  "standalone-di|--nest di-only --deployment standalone --include-example"
  "spa|--deployment spa --shadcn --include-example --linter eslint"
  "di-shadcn-bare|--shadcn --nest di-only"
  "nest-off|--nest off"
  "nest-off-standalone|--nest off --deployment standalone"
  "stylex|--stylex --include-example"
  "stylex-di-bare|--stylex --nest di-only"
)

WORK="$(mktemp -d)"
mkdir -p "$OUT"
for combo in "${COMBOS[@]}"; do
  name="${combo%%|*}"
  flags="${combo#*|}"
  # Every combo uses the same project name, so the trees differ by selection only.
  # shellcheck disable=SC2086
  (cd "$WORK" && node "$CLI" my-app $flags --no-install --no-git >/dev/null)
  mv "$WORK/my-app" "$OUT/$name"
  # The only nondeterministic byte in a --no-install --no-git scaffold.
  sed -i.bak 's/^BETTER_AUTH_SECRET=.*/BETTER_AUTH_SECRET=<redacted>/' "$OUT/$name/.env"
  rm "$OUT/$name/.env.bak"
done

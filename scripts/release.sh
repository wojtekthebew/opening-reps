#!/usr/bin/env bash
set -euo pipefail

if [[ $# -ne 1 ]]; then
  echo "Usage: ./scripts/release.sh <tag>   (e.g. ./scripts/release.sh v33)" >&2
  exit 1
fi

TAG="$1"
REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
OUT_ZIP="/home/antigravity/opening-reps-${TAG}-source.zip"

cd "$REPO_ROOT"

if [[ -n "$(git status --porcelain)" ]]; then
  echo "ERROR: Working tree is dirty. Commit or stash changes before releasing." >&2
  exit 1
fi

echo "==> Running Node verification suite..."
node "$REPO_ROOT/tests/verify.js"

echo "==> Running headless Chrome E2E suite..."
python3 "$REPO_ROOT/tests/e2e_chrome.py"

if git rev-parse "$TAG" >/dev/null 2>&1; then
  echo "==> Tag $TAG already exists; archiving existing tag."
else
  git tag -a "$TAG" -m "Opening Reps $TAG release"
  echo "==> Created tag $TAG."
fi

rm -f "$OUT_ZIP"
git archive --format=zip --output="$OUT_ZIP" "$TAG"

echo "==> Verifying zip integrity & exclusions..."
unzip -t "$OUT_ZIP" | tail -n 2
if unzip -l "$OUT_ZIP" | grep -E '\.jks$|\.keystore$|assets/www/app\.js$'; then
  echo "ERROR: Forbidden file found in $OUT_ZIP!" >&2
  exit 1
fi

echo "==> Done: $OUT_ZIP"
ls -lh "$OUT_ZIP"

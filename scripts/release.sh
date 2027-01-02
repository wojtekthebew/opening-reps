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

if [[ ! "$TAG" =~ ^v[0-9]+$ ]]; then
  echo "ERROR: Tag must match ^v[0-9]+$ (got '$TAG')." >&2
  exit 1
fi
TAG_NUM="${TAG#v}"
MANIFEST_VER="$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' "$REPO_ROOT/AndroidManifest.xml" | head -n 1)"
EXPECTED_VER="1.${TAG_NUM}.0"
if [[ -z "$MANIFEST_VER" || "$MANIFEST_VER" != "$EXPECTED_VER" ]]; then
  echo "ERROR: Tag $TAG expects AndroidManifest.xml versionName=\"$EXPECTED_VER\", found \"${MANIFEST_VER:-<missing>}\"." >&2
  exit 1
fi

if [[ -n "$(git status --porcelain)" ]]; then
  echo "ERROR: Working tree is dirty. Commit or stash changes before releasing." >&2
  exit 1
fi

echo "==> Running Node verification suite..."
node "$REPO_ROOT/tests/verify.js"

echo "==> Running headless Chrome E2E suite..."
python3 "$REPO_ROOT/tests/e2e_chrome.py"

if git rev-parse -q --verify "refs/tags/$TAG" >/dev/null 2>&1; then
  TAG_COMMIT="$(git rev-parse "refs/tags/$TAG^{commit}")"
  HEAD_COMMIT="$(git rev-parse "HEAD^{commit}")"
  if [[ "$TAG_COMMIT" != "$HEAD_COMMIT" ]]; then
    echo "ERROR: Existing tag $TAG points to $TAG_COMMIT, not HEAD ($HEAD_COMMIT)." >&2
    exit 1
  fi
  echo "==> Tag $TAG already exists at HEAD; archiving existing tag."
else
  git tag -a "$TAG" -m "Opening Reps $TAG release"
  echo "==> Created tag $TAG."
fi

rm -f "$OUT_ZIP"
git archive --format=zip --output="$OUT_ZIP" "$TAG"

echo "==> Verifying zip integrity & exclusions..."
unzip -t "$OUT_ZIP" | tail -n 2
if unzip -Z1 "$OUT_ZIP" | grep -iE '\.(jks|keystore|p12|pem|pk8|key|apk|aab|idsig|zip)$|(^|/)(\.env|assets/www/app\.js)$'; then
  echo "ERROR: Forbidden file found in $OUT_ZIP!" >&2
  exit 1
fi

echo "==> Done: $OUT_ZIP"
ls -lh "$OUT_ZIP"

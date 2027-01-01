#!/usr/bin/env bash
set -euo pipefail

DRY_RUN=0
if [[ "${1:-}" == "--dry-run" ]]; then
  DRY_RUN=1
  shift
fi

if [[ $# -lt 1 || $# -gt 2 ]]; then
  echo "Usage: ./scripts/bump_version.sh [--dry-run] <new_ver_num> [new_version_code]" >&2
  echo "Example: ./scripts/bump_version.sh --dry-run 38" >&2
  exit 1
fi

NEW_VER="$1"
if ! [[ "$NEW_VER" =~ ^[0-9]+$ ]]; then
  echo "ERROR: new_ver_num must be an integer (e.g. 38), got '$NEW_VER'." >&2
  exit 1
fi

NEW_CODE="${2:-$((NEW_VER + 16))}"
if ! [[ "$NEW_CODE" =~ ^[0-9]+$ ]]; then
  echo "ERROR: new_version_code must be an integer, got '$NEW_CODE'." >&2
  exit 1
fi

REPO_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
export REPO_ROOT NEW_VER NEW_CODE DRY_RUN

node <<'NODE'
'use strict';
const fs = require('fs');
const path = require('path');

const root = process.env.REPO_ROOT;
const newVer = Number(process.env.NEW_VER);
const newCode = Number(process.env.NEW_CODE);
const dryRun = process.env.DRY_RUN === '1';

const manifestPath = path.join(root, 'AndroidManifest.xml');
const manifest = fs.readFileSync(manifestPath, 'utf8');
const codeM = manifest.match(/android:versionCode="(\d+)"/);
const nameM = manifest.match(/android:versionName="1\.(\d+)\.0"/);
if (!codeM || !nameM) {
  console.error('ERROR: Could not parse versionCode/versionName from AndroidManifest.xml');
  process.exit(1);
}

const curCode = Number(codeM[1]);
const curVer = Number(nameM[1]);
if (newVer <= curVer || newCode <= curCode) {
  console.error(`ERROR: Expected bump above v${curVer} (${curCode}), got v${newVer} (${newCode}).`);
  process.exit(1);
}

const curName = `1.${curVer}.0`;
const newName = `1.${newVer}.0`;
const curUa = `OpeningReps/1.${curVer}`;
const newUa = `OpeningReps/1.${newVer}`;

console.log(`${dryRun ? '[DRY RUN] ' : ''}Bumping v${curVer} (${curCode} / ${curName}) -> v${newVer} (${newCode} / ${newName})`);

const specs = [
  {
    file: 'AndroidManifest.xml',
    edits: [
      { from: `android:versionCode="${curCode}"`, to: `android:versionCode="${newCode}"`, count: 1 },
      { from: `android:versionName="${curName}"`, to: `android:versionName="${newName}"`, count: 1 },
    ],
  },
  {
    file: 'src/com/nara/openingreps/MainActivity.java',
    edits: [
      { from: `"${curUa}"`, to: `"${newUa}"`, count: 1 },
      { from: `" ${curUa}"`, to: `" ${newUa}"`, count: 1 },
    ],
  },
  {
    file: 'assets/www/index.html',
    edits: [
      { from: `<title>Opening Reps v${curVer}</title>`, to: `<title>Opening Reps v${newVer}</title>`, count: 1 },
      { from: `<span class="ver">v${curVer}</span>`, to: `<span class="ver">v${newVer}</span>`, count: 1 },
    ],
  },
  {
    file: 'assets/www/storage.js',
    edits: [
      { from: `OPENING REPS v${curVer} `, to: `OPENING REPS v${newVer} `, count: 2 },
      { from: `, v${curVer}:1`, to: `, v${curVer}:1, v${newVer}:1`, count: 1 },
    ],
  },
  {
    file: 'assets/www/srs.js',
    edits: [
      { from: `OPENING REPS v${curVer} `, to: `OPENING REPS v${newVer} `, count: 1 },
    ],
  },
  {
    file: 'assets/www/repertoire_mgr.js',
    edits: [
      { from: `OPENING REPS v${curVer} `, to: `OPENING REPS v${newVer} `, count: 1 },
      { from: `Opening Reps v${curVer} `, to: `Opening Reps v${newVer} `, count: 3 },
    ],
  },
  {
    file: 'assets/www/engine.js',
    edits: [
      { from: `OPENING REPS v${curVer} `, to: `OPENING REPS v${newVer} `, count: 1 },
    ],
  },
  {
    file: 'assets/www/drill.js',
    edits: [
      { from: `OPENING REPS v${curVer} `, to: `OPENING REPS v${newVer} `, count: 1 },
    ],
  },
  {
    file: 'assets/www/ui.js',
    edits: [
      { from: `OPENING REPS v${curVer} `, to: `OPENING REPS v${newVer} `, count: 1 },
    ],
  },
  {
    file: 'SPEC.md',
    edits: [
      {
        from: `\`v${curVer}\` = \`versionCode ${curCode}\` / \`versionName "${curName}"\``,
        to: `\`v${newVer}\` = \`versionCode ${newCode}\` / \`versionName "${newName}"\``,
        count: 1,
      },
      { from: curUa, to: newUa, count: 1 },
    ],
  },
  {
    file: 'tests/verify.js',
    edits: [
      {
        from: `manifest.includes('android:versionCode="${curCode}"') && manifest.includes('android:versionName="${curName}"'), 'AndroidManifest version must remain v${curVer} (${curCode} / ${curName})'`,
        to: `manifest.includes('android:versionCode="${newCode}"') && manifest.includes('android:versionName="${newName}"'), 'AndroidManifest version must remain v${newVer} (${newCode} / ${newName})'`,
        count: 1,
      },
      { from: `storageSrc.includes('v${curVer}:1'), true, 'v${curVer}:1 missing in storage.js'`, to: `storageSrc.includes('v${newVer}:1'), true, 'v${newVer}:1 missing in storage.js'`, count: 1 },
      { from: `manifestSrc.includes('android:versionCode="${curCode}"'), true, 'versionCode="${curCode}" missing'`, to: `manifestSrc.includes('android:versionCode="${newCode}"'), true, 'versionCode="${newCode}" missing'`, count: 1 },
      { from: `manifestSrc.includes('android:versionName="${curName}"'), true, 'versionName="${curName}" missing'`, to: `manifestSrc.includes('android:versionName="${newName}"'), true, 'versionName="${newName}" missing'`, count: 1 },
    ],
  },
];

let totalReplacements = 0;
const updates = [];

for (const spec of specs) {
  const fullPath = path.join(root, spec.file);
  if (!fs.existsSync(fullPath)) {
    console.error(`ERROR: Missing target file ${spec.file}`);
    process.exit(1);
  }
  let src = fs.readFileSync(fullPath, 'utf8');
  let fileCount = 0;
  for (const ed of spec.edits) {
    const parts = src.split(ed.from);
    const found = parts.length - 1;
    if (found !== ed.count) {
      console.error(`ERROR: ${spec.file}: expected ${ed.count} occurrence(s) of ${JSON.stringify(ed.from)}, found ${found}`);
      process.exit(1);
    }
    src = parts.join(ed.to);
    fileCount += found;
  }
  totalReplacements += fileCount;
  updates.push({ file: spec.file, fullPath, src, fileCount });
  console.log(`  OK: ${spec.file} (${fileCount} replacement${fileCount === 1 ? '' : 's'})`);
}

if (!dryRun) {
  for (const u of updates) {
    fs.writeFileSync(u.fullPath, u.src, 'utf8');
  }
  console.log(`Applied ${totalReplacements} replacements across ${updates.length} files.`);
} else {
  console.log(`Dry run OK: ${totalReplacements} replacements validated across ${updates.length} files (no files modified).`);
}
NODE

if [[ "$DRY_RUN" -eq 0 ]]; then
  echo "==> Checking JS syntax..."
  for f in repertoire.js chess.js storage.js srs.js repertoire_mgr.js engine.js drill.js ui.js; do
    node --check "$REPO_ROOT/assets/www/$f"
  done
  node --check "$REPO_ROOT/tests/verify.js"
  echo "==> All JS syntax checks passed."
fi

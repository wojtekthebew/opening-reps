# Opening Reps — Project Spec & Invariants

- **Repo:** `/home/antigravity/opening-reps` (single Git repo on `main`, starting at tag `v32` = `versionCode 48` / `versionName "1.32.0"`).
- **Package:** `com.nara.openingreps` (Android WebView offline chess opening trainer).
- **Keystore:** `nara-release.jks` stays **outside** Git and **outside** all source `.zip` exports (kept locally in archived `opening-reps-v29`/`v30` only).
- **Archived legacy folders:** `/home/antigravity/opening-reps-v24`..`v32` and older `opening-reps-v*-source.zip` files are read-only archives — never modify them.

## 1. Workflow Rules
- **No folder cloning (`vN -> v(N+1)`):** Work directly on `/home/antigravity/opening-reps` with clean Git commits.
- **No automatic zipping:** Do **not** build a `.zip` after every edit or discussion. Only run `scripts/release.sh` (which tags and exports a clean source `.zip` via `git archive`) when explicitly asked to cut a release.
- **Deliverable:** Source `.zip` only (no APK build unless explicitly requested).
- **Repertoire tweaks = JSON patches first:** Opening line edits (e.g., Dragon `...Nxd4`) do **not** require a new app release. Deliver standalone AI Sync JSON patches (`{add, update, remove}`) unless asked to bake them into `assets/www/repertoire.js`.
- **Opening theory authority:** **Lichess Explorer** (cloud SF NNUE + real database win rates at the user's rating bracket) is the source of truth for *which* lines to play. Do **not** treat the bundled pre-NNUE `stockfish.asm.js` as an opening-theory authority — use Node + `chess.js` strictly for legality, zero-conflict audits, move-order/comment checks, JSON patches, and PGN tree exports.

## 2. Module Layout (`assets/www/`)
Loaded in order by `index.html` (no bundler, no `app.js`):
1. `repertoire.js` — built-in `window.DATA` (`460` lines across `21` groups)
2. `chess.js` — board/SAN/FEN/PGN tree engine (bare pawn promotions default to `Q`)
3. `storage.js` — profiles, Android bridge (`saveFileWithCallback`), dirty flush, study-day helpers, `bumpNewToday`, state/prefs, backup/restore
4. `srs.js` — 3-layer FSRS-5 memory engine, migrations, `gradeAnki`, `overrideLastGrade`, `POS_M`, `DAILY_STAT.snap` v6, `evaluateDrillGrade`
5. `repertoire_mgr.js` — compile/conflict checks, filters, AI Sync/Packs, Audit, game analysis, Customizer
6. `engine.js` — Sandbox, Spar, offline Stockfish inline/worker, `exploreGap`, `sbSaveLine`
7. `drill.js` — Blitz, Spot Drill, `pickLine` tiered priority draw, `startLine`/`step`/`play`/`finish`, drag/tap input
8. `ui.js` — rendering, arrows/book, search, daily bar, active mix chips, Tree/Stats/Timer panels, profile switcher, event wiring, boot

## 3. Intentional SRS, Profile & UI Invariants (Don't "Fix" These)
- **Profiles:** `nara` (~1200, Scotch + Sicilian Dragon + active mix) and `yatta` (~300, Italian + Dragon + Scandi/French/Alapin). Each runs independently on its own phone; keep both presets conflict-free (`0` Core conflicts).
- **Learning & FSRS priors:**
  - Single `10m` learning/relearning lock-in step (no `5m`).
  - Conservative chess initial stability priors (`1.2d` Good / `4d` Easy instead of raw FSRS-5 `3.17d` / `15.69d`).
  - 4 AM study-day rollover (`localDayKey()`), **not** `elapsedDays < 1`.
  - Authoritative **Layer 1 FSRS-5** (`S`, `D`, `lastRev`, `ivl`, `due`) never gets fake chess penalties; isolated low-severity slips use **`Partial`** (due: 1d confirm with `partialTs` anchor without overwriting `ivl`; early: practice-only).
  - **Multi-guess / hint-depth (v32 Option A1, soft `+0.20` nudge):** `1×` miss eligible for `partial`; `2×` misses adds `+0.20` (`mid` `1.00→1.20`, `tail` `0.65→0.85`); `3+` misses forces `again` (`Blanked at ...`); any exact-move reveal (`hintLvl >= 2`, including `miss + piece hint + miss`) forces `again` (`Move revealed at ...`). Logs optional `REVLOG.gf` when `maxFail >= 2`.
  - Same-study-day Good/Hard practice cannot farm stability.
  - `DAILY_STAT.snap` v6 keeps `newIds` strictly disjoint from `ids` (Core queue lines only), counts only `revIds` against `Max Reviews`, and guards `extPending` across the 4 AM rollover.
- **UI invariants:** Quiet `Too easy` / `Felt shaky` overrides, understated toasts, hesitation nudge default ON, no Dev Time-Travel UI, single `#sparBtn2`, `#hintBtn` disabled in Learn & when done, responsive mobile layout (`360x800` and `390x844` zero horizontal overflow).

## 4. Android Persistence & SDK Compatibility (Keep Unchanged)
- Native file/flag names in `src/com/nara/openingreps/MainActivity.java`:
  - `reps_atomic_v29.json`
  - `origin_migrated_v29.flag`
  - `legacy_file_origin_v28.json`
- Web storage flag in `assets/www/storage.js`: `'__v29_origin_migrated'`.
- Keep `@Override` **omitted** above `shouldOverrideUrlLoading(WebView, WebResourceRequest)` in `MainActivity.java` for `android-23` SDK compatibility.

## 5. Verification & Release Commands
- **Run unit + simulation checks:** `node tests/verify.js`
- **Run Chrome E2E (`360x800` & `390x844`):** `python3 tests/e2e_chrome.py`
- **Cut a release zip (only when asked):**
  - Bump version in `AndroidManifest.xml`, `assets/www/index.html`, module headers / export headers, and `savePrefs()` (`vN:1`).
  - Commit cleanly, then run `./scripts/release.sh v33` (runs both test suites, creates annotated tag, exports `/home/antigravity/opening-reps-v33-source.zip` via `git archive`, checks `unzip -t` and absence of `.jks` / `app.js`).

## 6. Pending / Next Ideas (Optional)
- **Dragon `9.Bc4` Yugoslav patch (`dr` JSON patch):** Replace `...Ne5` with **`...Nxd4 12.Bxd4 b5!`** (Topalov setup; user's Lichess SF 20 NNUE depth 38 gave `+0.3` & Black 55% vs 39% over 109K games, vs `+1.0` for `11...Ne5`), waiting on user's Lichess Explorer lines.
- **Test polish:** Add anonymized backup migration fixtures (v24/v29/v32) and keep real move-by-move click-through drill coverage in `tests/e2e_chrome.py`.
- **Single version constant:** Optional cleanup so releases bump version from one place.

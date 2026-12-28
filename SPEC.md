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

## 5. Session Workflow Protocol (How We Work Together)
1. **Start of every chat:** Read `SPEC.md` and `git log -n 5 --oneline`, then confirm scope before editing code.
2. **Design / SRS / Queue changes:** Audit first (read the real code + any user-supplied backup JSON / screenshot / FEN), present findings or a `/plan`, and wait for approval before modifying code.
3. **Implementation:** Edit directly inside `/home/antigravity/opening-reps` on `main` (or a feature branch if large). Never clone `opening-reps-vN` folders. Make small, focused commits with clear messages.
4. **Verification (mandatory before claiming done):**
   - `node tests/verify.js` — syntax (`node --check` all 8 JS files), `javac` on `MainActivity.java`, hygiene (no `.jks`, no `app.js`, no duplicate HTML IDs, no `var(--text)`, no curly apostrophes in code JS, Android persistence keys preserved), 460-line repertoire integrity (`0` conflicts on `nara` & `yatta`), all SRS/queue/grading unit tests, PGN tree round-trip, and 10-day / 250+ rep lifecycle simulation (`0` issues).
   - `python3 tests/e2e_chrome.py` — real headless Chrome Playwright at `360x800` and `390x844` (64 squares, `0` horizontal overflow, header/Filter/Tree/Stats layout, single Spar button, disabled Hint states, real tap-through drill to Finish Card, backup import + reload persistence, Spot Drill, PGN export, profile switch, Blitz, `0` `pageerror`, `0` HTTP `>=400`, `0` `console.error`).
5. **Repertoire edits:** Deliver standalone AI Sync JSON patches (`{add, update, remove}`) validated with Node + `chess.js` (100% legal SANs, ending on user's move, `0` Core self-branching conflicts, accurate move comments/plans) rather than cutting a full app release. Only bake into `assets/www/repertoire.js` when asked.
6. **Cutting a release zip (OPT-IN ONLY — never automatic):**
   - Only when the user explicitly asks to release `vN`:
     1. Bump version in `AndroidManifest.xml` (`versionCode` + `versionName`), `assets/www/index.html` (`<title>` + `.ver`), module headers (`storage.js`, `srs.js`, `repertoire_mgr.js`, `engine.js`, `drill.js`, `ui.js`), export strings (`repertoire_mgr.js`, `ui.js`), and `savePrefs()` (`vN:1`).
     2. Commit cleanly on `main`.
     3. Run `./scripts/release.sh vN` — runs both test suites, creates annotated tag `vN`, exports `/home/antigravity/opening-reps-vN-source.zip` via `git archive` (automatically excluding `.git*`, `SPEC.md`, `tests/`, `scripts/`, `*.jks`, `app.js`), and runs `unzip -t` + exclusion checks.

## 6. Pending Backlog (Deferred — Only Work On When Asked)
- **Dragon `9.Bc4` Yugoslav patch (`dr` JSON patch):** Replace `...Ne5` with **`...Nxd4 12.Bxd4 b5!`** (Topalov setup; user's Lichess SF 20 NNUE depth 38 gave `+0.3` & Black 55% vs 39% over 109K games, vs `+1.0` for `11...Ne5`), using Lichess Explorer lines provided by the user.
- **Scotch cleanup & Deep Research expansion (`sc` JSON patch):**
  - Export Core-only PGN (strip `t: "alt"` lines `sc_mieses`, `sc_4k_5d6_bxc6_bd2`, `sc_4d6` so Deep Research sees zero conflicts).
  - Fix 3 verified blunders: delete `sc_4k_5d6_bxc6_bd2` (`11.O-O-O?? Qxh1`), replace `sc_pgn_1797399488712_0_1` (`3...d6 4.d5 Nb4 5.h3 Nf6 6.Be3?? Nxe4` + hanging `b2`) and `sc_pgn_1797399179649_0_0` (`3...d6 4.d5 Nb8 ... 9.O-O? bxc4 10.Bxc4 Nxe4`), and decide on `sc_qg6_nc3_c6` (`10.Bd3 Qxg2` gambit vs `10.Bg5`).
  - Fix 2 comment mismatches (`sc_potter_a5` `O-O-O` vs `O-O`/double pin; `sc_qg6_nc3_ne7_nc6` `11...Kd8` guards `c7`).
  - Expand missing branches via Deep Research (`4...Bb4+` Malaniuk, `4...Qh4` Steinitz sublines, `3...Nxd4`, `3...d5`, `4...Nxd4 5.Qxd4 Ne7 / 6.e5 Qe6`, plus lock in `4...Bc5 5.Nb3` Potter and choose `5.Nc3` vs `5.Nxc6` vs `4...Nf6`).
- **Test & tooling polish:**
  - Add anonymized backup migration fixtures (v24/v29/v32) in `tests/`.
  - Optional single `APP_VERSION` / bump script so releases don't edit 8 files by hand.
  - Optional `exportToPGN` toggle to exclude `t: "alt"` lines when exporting a clean Core-only PGN for Deep Research / Lichess Studies.


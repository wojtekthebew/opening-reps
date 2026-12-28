# Opening Reps — Project Spec & Invariants

- **Repo:** `wojtekthebew/opening-reps` on GitHub (`main` branch, currently at app version `v32` = `versionCode 48` / `versionName "1.32.0"` — check `AndroidManifest.xml` for live version). Auto-cloned at `/home/antigravity/wojtekthebew/opening-reps`.
- **Package:** `com.nara.openingreps` (Android WebView offline chess opening trainer).
- **Keystore:** `nara-release.jks` stays **outside** Git and **outside** all source `.zip` exports (kept locally for sideloaded builds).

## 1. Workflow & Repertoire Policy
- **Single Git repo & auto-push:** Work directly on `main` (or a feature branch if large). Never clone `opening-reps-vN` folders. Push verified commits (`node tests/verify.js` + `python3 tests/e2e_chrome.py` passing) to `origin/main` automatically without waiting for confirmation (never force-push).
- **No automatic zipping:** Do **not** cut a `.zip` after every edit. Only run `scripts/release.sh <tag>` when explicitly asked to release.
- **Deliverable:** Source `.zip` only via `git archive` (no APK build unless explicitly requested).
- **Repertoire delivery policy:**
  - **Small ad-hoc hotfixes (1–3 lines between app releases):** Deliver standalone AI Sync JSON patches (`{add, update, remove}`).
  - **Major opening overhauls or sessions also modifying app code:** Bake directly into `assets/www/repertoire.js` as clean pretty-printed `window.DATA = [...];\n` (matched by `#dlRepJsBtn`), keeping `tests/verify.js`, fresh installs, and all profiles aligned on the canonical book.
- **Opening theory authority:** **Lichess Explorer** (cloud SF NNUE + real database win rates at the user's rating bracket) decides *which* lines to play. Do **not** treat the bundled pre-NNUE `stockfish.asm.js` as an opening-theory authority — use Node + `chess.js` strictly for legality, zero-conflict audits, move-order/comment checks, JSON patches, and PGN tree exports.

## 2. Module Layout (`assets/www/`)
Loaded in order by `index.html` (no bundler, no `app.js`):
1. `repertoire.js` — built-in `window.DATA` across `21` opening groups (pure `window.DATA = [...];\n`)
2. `chess.js` — board/SAN/FEN/PGN tree engine (bare pawn promotions default to `Q`, `exportToPGN` supports `tree`/`flat` and `{ coreOnly }`)
3. `storage.js` — profiles, Android bridge (`saveFileWithCallback`), dirty flush, DST-safe study-day helpers (`localDayKey`/`prevStudyDayKey` from `studyDayStart`), `bumpNewToday` (Core-only), state/prefs (`S.subtreeFilter`, `S.focusGids`, `S.gmFilter`, persisted `S.newRot`), local-only compact `GAME_CACHE` (`pKey('gameCache')`, 150-game cap, excluded from `encodeSave()`), backup/restore
4. `srs.js` — 3-layer FSRS-5 memory engine, migrations, `gradeAnki`, `overrideLastGrade`, `POS_M` (with move-key `mv` verification), `DAILY_STAT.snap` v6, `evaluateDrillGrade`, `classifyErrorZone`, `isLiveSkipBlocked`, soft-coupled `reviewPriority`
5. `repertoire_mgr.js` — compile/conflict checks, filters (`passSubtree`), AI Sync/Packs, Audit, `parsePgnToCompactGames` / `analyzeGames` / `recomputeGameScan` (4-way taxonomy, Transposition Recovery, Blitz/Rapid Clock Hesitation, Mix Blind Spots, speed/rated filters), Customizer (`★` Focus toggle)
6. `engine.js` — Sandbox, Spar, offline Stockfish inline/worker, `exploreGap`, `sbSaveLine`
7. `drill.js` — Blitz, Spot Drill (including `'live'` / `'live+hes'`), `pickLine` tiered priority draw, Feature 3 `pickNewLine` (`gid`-partitioned 50/50 W/B + 2:1 `★` Focus + blended Unseen Book Hit / trunk-first / short tie-break), `startLine` (with live skip suppression)/`step`/`play`/`finish`, `POS_M`-credited `Smart` denominator, drag/tap input
8. `ui.js` — rendering, arrows/book, search, daily bar, active mix chips (with `★` Focus badge), Breadcrumb Tree (`⚡ Drill Subtree`), `📥 From Games` drawer (incremental Lichess sync, speed/rated filters, 7-section report, `⚔️ Spar from leaf`, Live Mistakes Spot Drill), Stats/Settings/Timer panels, Core-only PGN export, profile switcher, event wiring, boot

## 3. Intentional SRS, Profile & UI Invariants
- **Profiles:** `nara` (~1200, Scotch + Sicilian Dragon + active mix, default `S.focusGids: ['sc','dr']`) and `yatta` (~300, Italian + Dragon + Scandi/French/Alapin, default `S.focusGids: []`). Each runs independently; both presets must stay conflict-free (`0` Core conflicts).
- **Board overlays (`p.a`):** Valid formats are `g:a1-a2` (green break arrow), `b:a1-a2` (blue route arrow), `r:a1-a2` (red threat/tactic arrow), and `r:d5` (single-square red target circle).
- **Layer 1 — Authoritative FSRS-5 (`ST[id]`):**
  - Single `10m` learning/relearning lock-in step (no `5m`).
  - Conservative chess initial stability priors (`1.2d` Good / `4d` Easy instead of raw FSRS-5 `3.17d` / `15.69d`).
  - 4 AM study-day rollover via DST-safe calendar keys (`localDayKey()` and `prevStudyDayKey()` derived from `studyDayStart()`), **not** `elapsedDays < 1` or raw `- 4h` / `- DAY` subtraction.
  - Isolated low-severity slips use **`Partial`** (due: 1d confirm with `partialTs` anchor without overwriting `ivl`; early: practice-only).
  - **Multi-guess / hint-depth (Option A1, soft `+0.20` nudge):** `1×` miss eligible for `partial`; `2×` misses adds `+0.20` (`mid` `1.00→1.20`, `tail` `0.65→0.85`); `3+` misses forces `again` (`Blanked at ...`); any exact-move reveal (`hintLvl >= 2`, including `miss + piece hint + miss` or mid-drill `enterSandbox()` peeking a user turn) forces `again` (`Move revealed at ...`) and blocks `POS_M`/`POS_ERR` credit via `S.plyHinted.has(S.ply)`. Logs optional `REVLOG.gf` when `maxFail >= 2`.
  - **Deep-tree error zones (`classifyErrorZone`):** `trunk` (`forceAgain: true`) covers `ply < 6` and early/hub positions (`ply < 10 && fan >= 4`); `branch` (`forceAgain: true`) applies only to early/mid splits (`bp < 18`) outside the late tail; `tail` (`0.65`, non-fatal) applies to the final `>= 72%` of user moves on lines with `>= 9` user moves regardless of late `bp`.
  - **`Smart` auto-skip denominator:** `finish()` credits `POS_M`-verified auto-skipped user plies (`isAutoPos(..., move)`) in `attemptedCount`, so long mastered trunks never shrink to `attemptedCount = 4` while unlearned manual `Start: Branch` skips do not get free credit.
  - Same-study-day Good/Hard practice cannot farm stability.
  - `DAILY_STAT.snap` v6 keeps `newIds` strictly disjoint from `ids` (Core queue lines only; non-Core `bumpNewToday` returns early), counts `dueRelearnRevIds` and only `revIds` against `Max Reviews`, keeps `effectiveNewCap()` stable as due reviews are worked mid-day, and guards `extPending` across the 4 AM rollover.
  - `overrideLastGrade` restores/snapshots every `ST[id]` field used by `gradeAnki()`, and both `easy` and `shaky` clear stale `S.retryQ` / `S.retryPly` / `S.retryLeft` / `S.spotOnly`.
- **Layer 2 — Move-Verified Automatic Positions (`POS_M[pk]`):**
  - Stores `.mv` (`from-to[promo]`) alongside `ok`/`S`/`last`/`bad`. `isAutoPos(pk, now, expMove)` returns `false` if `.mv` differs from `expMove`.
  - `syncSrsOnLineMoveChange()` invalidates `POS_M[pk]` and conflicting `POS_ERR[pk].moves[newSan]` at diverging plies on move edits/resets, and `play()` resets stability if `.mv` changed on an existing entry. Wrong moves delete `.mv`.
  - One-time `POS_M._m33ScReconciled` clears legacy keyless `.mv` entries at the 6 positions where Scotch unified theory replaced v32 moves.
- **Layer 3 — Weak-Spot Tracking (`POS_ERR[pk]`):**
  - Exponential recency decay, `3/3` clean streak marks a spot `✓ Fixed`, feeds `Spot Drill`, and contributes a bounded weak-spot boost (`<= 1.2`) to `reviewPriority()`.
- **Feature 3 — New-Line Queue Pacing & Opening Interleaving (`pickNewLine`):**
  - Partitions `newPool` by `gid`. On mixed tabs (`Due Now` / `Mix all`), enforces 50/50 White/Black alternation via `S.newRot.lastSide`, 2:1 `★` Focus (`S.focusGids`, toggled in Core & Sidelines `#repModal` and badged on Mix chips) vs non-focused per color via `S.newRot.focusStreak`, and least-recently-seen `gid` rotation via `S.newRot.recentNewGids`. `S.newRot` is persisted in `pKey('prefs')` (validated/clamped on load); rotation advances on actual intro start/completion (`bumpNewToday`) or explicit `advanceNextLine()` skip in `random` mode, never on unplayed `startLine`, reloads, or restarts.
  - Within each `gid`, ranks lines by blended **Urgent Unseen Book Hit** (`count >= 2` or `winRate <= 50%` or `dev <= 14`, ordered by `score`) first, then **trunk-first** (earlier `firstUnmasteredPly`, then higher shared `hubFanout`), then non-urgent 1-off unseen hit, then **short tie-break** (`moves.length`).
- **Lichess `GAME_SCAN` Cache, 4-Way Taxonomy & Soft SRS Coupling:**
  - Compact local-only `GAME_CACHE` (`pKey('gameCache')`, capped at 150 games, deduplicated by game ID, incremental `&since=newestTs+1` Lichess fetch with `clocks=true`, offline boot hydration + offline `recomputeGameScan()` on `rebuildRepertoire()`, strictly **excluded** from `encodeSave()` / `applySavePayload()`). Scans tag `source: 'raw' | 'cache'`; raw pasted/loaded PGN scans are preserved across `finish()`, drawer reopen, and `refreshGameScanAfterChange()` instead of being overwritten by `GAME_CACHE`.
  - Client-side speed (`bullet`/`blitz`/`rapid`/`classical`) and `Rated` filtering without network calls.
  - **4-way branch taxonomy:** `unseenHits` (all matching Core lines `isNew`, urgency + recency-weighted score), `lapses` (`>= 1` studied Core line, aliased by `errs`), `gaps` (True Opponent Sidelines anchored at in-book `hubPk: keys[dev]` and ranked by Pain Score), and `horizons` / `strugglingHorizons` (clean Core leaves with `<= 40%` over `2+` games, offering `⚔️ Spar from leaf`).
  - **Transposition Recovery (`transpositions`):** Opponent departures that rejoin Core within 6 plies (`dev+1..dev+6`) are separated from True Opponent Sidelines into a dedicated `🔀 Move-Order Transpositions` sub-section, using the Core book move for `returnSan` on user turns.
  - **Speed-aware Clock Hesitation (`hesitations`):** Flags in-book user moves (`k <= 12` or `isAutoPos`) on **Blitz** (`>= max(12%, 12s)`) and **Rapid** (`>= max(15%, 45s)`) only; **Classical** (`>= 30m` / `classical`) and **Bullet** are never flagged.
  - **Mix Blind Spots (`blindSpots`):** When active Core exits early (`walk.dev < 4`) but `ALL_POS_INDEX` matches an inactive group or `Alt` line deeper (`allDev >= max(4, walk.dev + 2)`), surfaces one-tap `➕ Enable in Mix` / `⭐ Promote to Core` (conflict-checked).
  - **Soft SRS coupling only (`GAME_SCAN` NEVER mutates `ST` intervals or `POS_M`):** `reviewPriority()` adds bounded soft boosts for unresolved `lapses` (`<= +4.0`) and non-skipped `hubGapPks` (fanout-tapered by `Math.sqrt(3 / fan)` down to `0.4` on broad early trunks; full `0.9..1.8` on local hubs `fan <= 3`; `+0.4` same-`gid` fallback) while keeping overdue relearning (`>= 115`) and learning (`>= 100`) tiers strictly above routine reviews; Smart auto-skip (and Subtree Smart jump) pauses at `isLiveSkipBlocked(pk)` (`lapsePks`, plus `hesPks` when `pauseSkipOnHes` is ON); post-game drill proof (`POS_M[pk].last > gameLastTs` or clean `lastRev > gameLastTs`) marks lapses/hesitations `resolved` and clears their active skip-block, boost, and Spot Drill entry; `toggleSpotDrill(true, 'live'|'live+hes')` drills unresolved live mistakes directly.
- **Navigation & UI invariants:**
  - `S.spotOnly` (ungraded `"schedule kept"` reinforcement) is used strictly for schedule-kept partials (`partialConfirm`, `tailGrad`, `provGrad`, early/warmup `partial`), never for `again` lapses or `learning`/`relearning` retries (which run `gradeAnki(..., { fromRetry: true })` and restart the full `10m` lock-in timer).
  - Two-phase `partialTs` stores `prePartialD` so confirm-day failures never double-stack `D` penalties, and delayed confirmations credit elapsed retention above frozen `pendingS`.
  - `Felt shaky` (`overrideLastGrade('shaky')`) is hidden and rejected on `again` grades so it cannot forgive a lapse or inflate `postRelearnS`; valid overrides nudge `D` and call `refreshDailySnap()`.
  - `POS_ERR` requires `>= 10m` spacing since `lastOk` for the final `2 -> 3` (`✓ Fixed`) streak tick; Smart auto-skip credits `POS_M`-verified skipped user plies in `attemptedCount`, `acc`, and Finish Card `cleanCnt / totalUser`; branch switches sync `S.mistakes`/`S.usedHint`/`moveTimes`, clear stale `firstWrong`/`lastWrong`, preserve `S.sel === 'random'`, and intro-gate unseen targets; `📖 Learn` mode is strictly read-only for unseen lines, and `openLineInLearn` temporarily pins `S._learnPinnedSel` (clearing incompatible `S.subtreeFilter` without mutating `S.filt`) so returning via `Drill` / `#fcDrillBtn` resumes `S.sel === 'random'`.
  - `isDrillUiPaused()` / `syncDrillPauseState()` pause `S.moveHiddenAt`/`S.lineHiddenAt` (and guard `autoNextTimer`) whenever the tab is hidden, Sandbox is active, or a panel/modal/drawer is open so open overlays never trigger false Hesitation Nudges.
  - `⚡ Drill Subtree` from `🌳 Tree` or `📥 From Games` sets `S.subtreeFilter` (strictly scopes `tabLines` with `S.struct` respected on `Due Now` and no `tier === 'off'` leakage on fallbacks, `pickLine`, `retryScopeLines`, `practiceBase`, and `altLine` ID-checked auto-switching; `passSubtree` ignores `[+#!?]`, `canonicalSubtreePrefix` falls back to `pk` lookup in `ALL`; bypasses `Due Now` daily snap cap; starts near the subtree move in `Smart` mode; exits via `✕ All`, tab switch, profile switch, active-mix change, `Tree` clear button, or Android Back).
  - Core-only `.pgn` export (`#pgnCoreOnly`) skips `alt`, `trap`, and `off` lines for clean Lichess Studies / Deep Research exports.
  - Quiet `Too easy` / `Felt shaky` overrides, understated toasts, hesitation nudge default ON, no Dev Time-Travel UI, single `#sparBtn2`, `#hintBtn` disabled in Learn & when done, zero horizontal overflow at `360x800` and `390x844`.
  - Straight ASCII apostrophes only in the 7 code JS files; never use `var(--text)`.

## 4. Android Persistence & SDK Compatibility (Keep Unchanged)
- Native file/flag names in `src/com/nara/openingreps/MainActivity.java`:
  - `reps_atomic_v29.json`
  - `origin_migrated_v29.flag`
  - `legacy_file_origin_v28.json`
- Web storage flag in `assets/www/storage.js`: `'__v29_origin_migrated'`.
- Keep `@Override` **omitted** above `shouldOverrideUrlLoading(WebView, WebResourceRequest)` in `MainActivity.java` for `android-23` SDK compatibility.

## 5. Verification & Release Protocol
1. **Start of every chat:** Read `SPEC.md` and `git log -n 5 --oneline`, then confirm scope before modifying code.
2. **Design / SRS / Queue changes:** Audit actual code first, present findings or a plan, and wait for approval before modifying code.
3. **Implementation & Push:** Edit directly inside the repo with small, focused commits. Keep code/test scripts outside the repo (or clean up temp files). Once mandatory verification passes, `git push origin main` automatically (never force-push).
4. **Mandatory verification before claiming done:**
   - `node tests/verify.js` — syntax (`node --check` all 8 JS files), `javac` on `MainActivity.java`, hygiene (no `.jks`, no `app.js`, no duplicate HTML IDs, no `var(--text)`, no curly apostrophes in code JS, Android persistence keys preserved), built-in repertoire integrity (`0` conflicts on `nara` & `yatta`), SRS/queue/grading/POS_M/Subtree/PGN unit tests, Feature 3 `newPool` pacing + `GAME_CACHE` + 4-way `GAME_SCAN` taxonomy + Transposition Recovery + Blitz/Rapid Clock Hesitation + Blind Spots + soft SRS coupling + Live Spot Drill unit tests, PGN tree round-trip, and 10-day / 250+ rep lifecycle simulation (`0` issues).
   - `python3 tests/e2e_chrome.py` — headless Chrome Playwright at `360x800` and `390x844` (64 squares, `0` horizontal overflow, panels, single Spar button, disabled Hint states, tap-through drill to Finish Card, Subtree Drill open/banner/exit, `★` Focus toggle in `#repModal` + Mix chip badge, `📥 From Games` drawer filters + all 7 scan sections + Live Mistakes Spot Drill + Clear cache with `0` overflow, optional backup reload via `OPENING_REPS_BACKUP`, Spot Drill, PGN export, profile switch, Blitz, `0` `pageerror`, `0` HTTP `>=400`, `0` `console.error`).
5. **Cutting a release zip (OPT-IN ONLY):**
   - Only when explicitly asked to release `vN`:
     1. Bump version in `AndroidManifest.xml`, `assets/www/index.html`, module headers (`storage.js`, `srs.js`, `repertoire_mgr.js`, `engine.js`, `drill.js`, `ui.js`), export strings (`repertoire_mgr.js`), and `savePrefs()` (`vN:1`).
     2. Commit cleanly on `main` and push `origin/main` (plus tag `vN`).
     3. Run `./scripts/release.sh vN` (runs both suites, tags `vN`, exports `/home/antigravity/opening-reps-vN-source.zip` via `git archive` honoring `.gitattributes`, verifies `unzip -t` and exclusions).

## 6. Pending Backlog (Work On When Asked)
- **Scotch (`sc`) status:** Unified 211-branch Lichess repertoire baked directly into `assets/www/repertoire.js` (`209` Core + `2` Traps, `0` conflicts, `0` Black-ending stubs, `11...Kf8` unified on `12.Be3`).
- **Feature 3 & Lichess `GAME_SCAN` status:** Shipped — color-balanced `gid`-partitioned `newPool` with 2:1 `★` Focus and blended Unseen Book Hit / trunk-first / short tie-break, plus compact 150-game `GAME_CACHE`, 4-way taxonomy, Transposition Recovery, Blitz/Rapid Clock Hesitation, Mix Blind Spots, and soft SRS coupling.
- **Dragon (`dr`) status:** Unified 43-branch Open Sicilian Dragon Lichess repertoire baked directly into `assets/www/repertoire.js` (`87` total `dr` lines: `43` Unified Open + `18` compatible Open sidelines + `26` Anti-Sicilians; `85` Core + `2` Traps, `0` conflicts, `0` White-ending stubs, `11...Nxd4 12.Bxd4 b5!` main line, `dr_yug_9ooo` ID preserved, `LEGACY_DR_DIVERGED_KEYS` one-time `POS_M` cleanup via `_m33DrReconciled`).
- **Test & release tooling polish:**
  - Anonymized backup migration fixtures (`v24`/`v29`/`v32`) in `tests/`.
  - Optional single version-bump helper script so releases don't edit 8 files by hand.


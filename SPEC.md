# Opening Reps - Project Spec & Live Invariants

- **Repo:** `wojtekthebew/opening-reps` on GitHub (`main` branch).
- **Live app version:** `v38` = `versionCode 54` / `versionName "1.38.0"` (check `AndroidManifest.xml` as source of truth).
  - Ships post-`v37` unification (`ce62813`), SRS Phase 1 (`77ac9de`), and SRS Phase 2 (`4deea9d`).
- **Package:** `com.nara.openingreps` (offline Android WebView chess opening trainer, raw Android SDK, zero bundler/Gradle/AndroidX).
- **Keystore:** `nara-release.jks` stays **outside** Git and **outside** all source `.zip` exports.

---

## 1. Workflow & Repertoire Snapshot

- **Single Git repo & auto-push:** Work directly on `main` (never clone `opening-reps-vN` folders). After `node tests/verify.js` and `python3 tests/e2e_chrome.py` both pass, commit cleanly and `git push origin main` without waiting (never force-push).
- **No automatic zipping:** Do **not** cut a `.zip` after edits. Only run `./scripts/release.sh vN` when explicitly asked for an APK source zip.
- **Opening-theory authority:** **Lichess Explorer** (cloud SF NNUE + real database win rates at the user's rating bracket) decides *which* opening moves/lines to play. Never use bundled pre-NNUE `stockfish.asm.js` to judge or rewrite opening theory.
- **Repertoire delivery:** Small ad-hoc hotfixes (1-3 lines between releases) -> standalone AI Sync JSON `{add, update, remove}`. Major overhauls -> bake into `assets/www/repertoire.js` as clean pretty-printed `window.DATA = [...];\n` (matched by `#dlRepJsBtn`).
- **Live `assets/www/repertoire.js` snapshot (`21` groups, `653` lines, `0` Core conflicts):**
  - `nara` (`14` groups, `focusGids: ['sc','dr']`): `447` lines (`395` Core, `24` Traps, `28` Alt/Extra).
  - `yatta` (`7` groups, `focusGids: []`): `229` lines (`200` Core, `14` Traps, `15` Alt/Extra).
  - `yatta_starter` (`🐉 Starter` preset): `148` Core (`95W / 53B`), `33` `dr` Core + `52` deep `dr` branches demoted to `'extra'`, `focusGids: ['it','dr']`, `0` conflicts. `round_yatta` (`+ e4/e5 & Reti`) adds `pe,ph,ot,ret`.
  - `SHARED_BRO_GIDS = ['dr','qg','si','sd','fr','cw']`: `174` lines (`151` Core, `10` Traps, `13` Alt/Extra).
  - Major openings: `sc` Scotch `211` (`209` Core, `2` Traps, `11...Kf8` -> `12.Be3`), `dr` Dragon `87` (`85` Core, `2` Traps, `dr_yug_9ooo` preserved, `_m33DrReconciled`), `it` Italian `55` (`49` Core, `4` Traps, `2` Evans Alts, `55/55` `c`-less with valid `p.a`).
  - Annotation coverage: `524/653` `c`-less (`55/55` `it`), `88/653` `p`-less (`58 ck`, `16 si`, `7 al`, `6 sd`, `1 ph`; `0 it`).

---

## 2. Module Layout & Storage Matrix

### Exact 8-Script Load Order (`assets/www/index.html`, no bundler, no `app.js`)
1. `repertoire.js` - Built-in `window.DATA` across `21` opening groups.
2. `chess.js` - Board/SAN/FEN/PGN tree engine (`OVERLAY_RE`, strict `parseFEN()`, `hasLegalEnPassant()` checking `pos.b[pos.ep] === null`, `inCheck()` `s < 0` guard, iterative `parsePgnTree()`, `exportToPGN` tree/flat/`{ coreOnly }`, pure pin-aware non-spoiling `diagnoseTacticalSlip()`). **Has NO `legalMoves(pos)`** - enumerate via `userMove(pos, from, to)` + `colorOf(pc)`.
3. `storage.js` - Profiles, prefs, `DIRTY_STORE` per-kind delete-on-success flush + bounded retry backoff (`500..12000ms`, 5 attempts) + `DIRTY_PENDING_BY_PROFILE` isolation across `switchProfile()`, `loadStorage()` shape checks + `ST_NONNEG_FIELDS` (`m38`, `partialConfirmRetry`, `depthPly`, `stageIntroFromPly`) + `migrateSt15..23/38`, `mergeMaps()`, `GAME_CACHE` (`150 li + 150 cc`), `WORKOUT_REC` (32 keys), `CC_SYNC`, `REHEARSAL_LOG`, `RIVAL_REC` (`17` keys), `buildNativeSnapshotPayload()`, `encodeSave()` / staged `applySavePayload()`, DST-safe 4 AM helpers (`studyDayStart`, `localDayKey`, `prevStudyDayKey`), `syncNativeStreakWidget()`.
4. `srs.js` - 3-layer FSRS-5 engine (`fsrsNextD` symmetric damping), `migrateSt38()`, `reconcileAutoSnapCap()`, `effectiveReviewCap()`, `pickBacklogReviews()`, `computeInitialDepthPly()`, `computeNextStageDepthPly()`, `stageMetaForLine()`, `effectiveEndPly()`, `gradeAnki()`, `overrideLastGrade()`, opt-in DST-safe `loadBalancedFuzzIvl()` (`ANKI_DEFAULTS.loadBalance: false`, `2d->3d` spillover + `+2.5` sibling load), `mergePosMInto()`, `DAILY_STAT.snap` v6, `classifyErrorZone()`, `isLiveSkipBlocked()`, `reviewPriority()`, `pickBreakthroughCue()`, `computeDailyReceipt()`, `computeStabilityLadder()`, `computeDueForecast7d()`, `computeRhythm30d()`, `computeConquestStats()`, `computeReflexStats()`, `computeStructureStats()`, `computeOpeningHorizon()`.
5. `repertoire_mgr.js` - Compile/conflict checks, `CORE_PK_MV` user-turn `side|pk` index + `isNonCorePosConflict()`, `passSubtree()`, AI Sync/Packs (`importRepertoirePack()`, `validateAIPatch()`), Audit, dual-platform PGN/Chess.com parsers (`parseClkSec()` `H:MM:SS` & `MM:SS` `<60`, Daily `1/N`, `60`-ply compact/replay cap), `fetchChessComMonthArchive()` (plain `fetch(url)`, `<= 6` months `reps.cc.*`, `6h` seal grace, draw results), `analyzeGames()` (`bySrc`, `platform` filter, `bounties`, `kills`, 4-way taxonomy), `extractBountiesAndKills()` (`extractChessComBountiesAndKills` alias), `isBountyResolved()` (`allowStFallback: false`), `collectTranspositionHubs()`, `buildSiblingContrast()`, `synthesizeMovePurpose()`, `synthesizeFallbackPlan()`, `SHARED_BRO_GIDS`, `OR-YYYYMMDD-NN`, `OR1:`, and `OR2:` codecs.
6. `engine.js` - Sandbox (`enterSandbox()`, `exitSandbox()`), Spar, offline `stockfish.asm.js` inline/worker (inline depth `<= 9` on `file://`, `SF_CB_JOB`, `60s` `SF_REAP_TIMER`, `stopSandboxEngine(force)`), `exploreGap()`, `sbSaveLine()`.
7. `drill.js` - Drill/Learn/Spot/Blitz/Input (`S.stageIntro` / `S.stageIntroEndPly` / `S.stageFullOverride`, sibling learning guard in `learningWorkingSet` & `pickDiverseInGid`), `S.workout` Training Studio (`pressure`, `cram`, `gauntlet`, `transpose`, `planquiz`, `shadow`, `curveball`, `warmup`), consolidated `S.sub` single-line sub-runners (`rewind`, `lockIn`, `revenge`, `ghostDuel`, `OR2:` `startHubClash()`), `isUngradedRun()`, `pickLine()`, `pickNewLine()`, `applyMisclickUndo()`, `canAutoSwitch`, `recordRivalOutcome()`, decoupled `haptic()`.
8. `ui.js` - DOM/SVG rendering, Contender C responsive shell, `#mvNoteBox` & `renderIdea()`, Finish Card / daily receipt / `fivePip` receipt, `#statsPanel` cards, `#treePanel` + Sibling Contrast, `From Games` drawer (`GM_FETCH_ID` / `AbortController`), `#workoutSheet`, `#profileModal` / `#repModal`, `switchProfile()` (`prepProfileSwitchExit()`), `__handleAndroidBack()`, `Escape` / `f` shortcuts, `FileReader.onerror` handlers, boot.

### Native Android Files (`src/com/nara/openingreps/`)
- `MainActivity.java` - WebView host, `APP_CSP`, `DISK_LOCK` atomic snapshot persistence + `.bak` recovery, `migrate.html` origin migration, SAF pickers, `AndroidBridge` methods, `PREFS_CLIP` toast-free clipboard detection.
- `StreakWidgetProvider.java` - API-21 raw-SDK `2x1` 3-state home widget (`Idle` / `Amber Danger 18:00-03:59` / `Locked In`), DST-safe 4 AM rollover, `AlarmManager` boundary flips, `RECEIVE_BOOT_COMPLETED`, `singleTop` deep-link (`five_pip_lock_in`), profile-tagged subtitle.
- `R.java` - Generated/checked-in resource IDs.

### Storage & Backup Exclusion Matrix
| Store / Key | In `encodeSave()` (`REPS_V4`) | In `buildNativeSnapshotPayload()` | Reset by `resetAllSrsData()` | Notes |
| :--- | :---: | :---: | :---: | :--- |
| `st`, `posM`, `posErr`, `revlog`, `notes`, `patches`, `tiers`, `blitz`, `time`, `daily`, `gapSkip`, `prefs`, `newDay`, `newCap`, `lastBak` | Yes (`prefs`/`daily`/`gapSkip` optional) | Yes | Core SRS cleared (`tiers`/`prefs` kept) | `REPS_V4` cross-profile import skips `obj.prefs` and prompts before overwriting. |
| `workoutRec` (`pKey('workoutRec')`) | **No** (excluded) | Yes | Yes | Exact **32** scalar keys, `<= 2048B`, `cbBestCp: -9999` unset sentinel. |
| `gameCache` (`pKey('gameCache')`) | **No** (excluded) | **No** | No (cleared by `clearGameCache()`) | `{ user, users:{li,cc}, games, newestTs, newestTsBySrc:{li,cc} }`, `150 li + 150 cc`. Quota-skip + toast. |
| `ccSync` (`pKey('ccSync')`) | **No** (excluded) | **No** | Yes | Bounties/kills/resolvedIds/processedIds. Quota-skip + toast. Cleared by `clearGameCache()`. |
| `rehearsal` (`pKey('rehearsal')`) | **No** (excluded) | **No** | Yes | 100-entry 4-ply repair log. Quota-skip + toast. |
| `rivalRec` (`pKey('rivalRec')`) | **No** (excluded) | **No** | Yes | **17** scalar keys `<= 512B`, `isValidDayKey` on `seedLastYmd`. Quota-skip + toast. |
| `reps.cc.<user>.<YYYY>_<MM>` | **No** (excluded) | **No** | No (`clearGameCache()` deletes all) | Pruned to `<= 6` newest months; `6h` post-month seal grace; `force` overrides sealed. |
| `pKey('gmUsers')` / `pKey('gmUser')` | **No** (excluded) | Yes (`reps.p.*`) | No | Remembers `{ li, cc }` handles separately so switching syncs doesn't overwrite. |

---

## 3. Live SRS, Game Intelligence, Coaching, Studio & UI Contracts

- **Layer 1 - Authoritative FSRS-5 (`ST[id]`):**
  - Single `10m` learning/relearning step; conservative chess priors (`1.2d` Good / `4d` Easy); Day-1 consolidation floor (`S <= 1.5 && q !== 'easy' -> ivl=1` even at `fsrsRet=0.85`); `elapsedDays` `0.80 * safeDayDiff(now, revAnchor)` rollover floor when `!isSameStudyDay && wasDue` (keeping `snapToStudyDay()` `<3h` snap); symmetric `fsrsNextD()` downward damping + `Good`-streak `D` recovery (`nextStreak >= 2, D > 5.0`); 4-point D-firewall (`S.intro`/lapses stamp `dDay`, `learning D <= 6.2`, `relearning D` frozen, `isWarm`/`fromRetry`/`isEarly`/`abandoned` guard `D`, abandoned multi-miss `review` still lapses with `dDay`); `fuzzIvl()` default, opt-in `loadBalancedFuzzIvl()` (`1` def + `7` calls = `8`, `2d->3d` spillover + `+2.5` sibling load).
  - First-class `'easy'`: 6-gate Implicit Auto-Easy (`1.35x` bonus, blocked on frozen timer `sec <= 1 && maxSec <= 0.15`, hints, misclick, retry); `hesitationNudge` demoted to coaching-only (`q: 'good', isHesitation: true`).
  - `Partial`: `awaitingPartialConfirm` caps `g=3` at `prevS * 1.85`, fails off `r.partialTs`, allows 1-time `zone === 'tail'` re-confirm via `partialConfirmRetry`; length-calibrated `partial` on `>=10`-move non-trap `review` lines (single `ply>=6` blank, single 1-try trunk/branch order slip, or 2-slip `testedUserMoves>=9 && acc>=0.84`) + accuracy-blended forget (`prevS>=3, totalUser>=10, acc>=0.78`). Logs `REVLOG.gf` (`maxFail >= 2`) and `'e'` flag (excluded from `sessionStats.done` outside review).
  - `migrateSt38()` non-destructively heals inflated `D` (never deletes `ST` rows) + `reconcileAutoSnapCap()` shrinks oversized saved `daily.snap` when `maxRevDay === 0`. `effectiveReviewCap()` budget governor (`12..35`, return-from-break `<=20`), `pickBacklogReviews()` 80/20 rescue vs `R < 0.65` drainage, and `#fcParkBtn` (`Park to Sideline`) when `lapses >= 4 || leech === 1`.
  - Progressive depth scaffolding (`r.depthPly` + `r.stageIntroFromPly`) **isolated strictly to graded Drill** (`effectiveEndPly()` bypassed in Learn/Spot/Blitz/Workout/sub-runners/`ungradedReplay`): chunks active Core non-trap `>=9`-move lines (~6 novel moves, micro-tail `<=3` snaps full), decoupled Stage `k->k+1` unlock (`S >= 2.5 || s >= 2`, no `extPending`/`due=now`), reload-safe `S.stageIntro` (`learnTs > lastRev`), `stageIntroMissOnly` `+10m` retry with zero lapse/D/S hit, `overrideLastGrade()` rollback/grant atomicity, `Young` cap in `computeStabilityLadder()`, straight ASCII `Stage X · ply A/B` label.
  - `DAILY_STAT.snap` v6 keeps `newIds` disjoint from `ids` (Core queue only), counts `dueRelearnRevIds` + `revIds` against `Max Reviews`, keeps `effectiveNewCap()` stable (`<=7d` recency filter on `globalLearning >= 6`), honors `tabLocalNewCap()`, preserves 4 AM `isWarmDeferredReview` & `extPending`.
  - `overrideLastGrade()` snapshots/restores every `ST[id]` field (incl. `m38`, `partialConfirmRetry`, `depthPly`, `stageIntroFromPly`), hides/rejects `Felt shaky` on `again`, clears retry/spot/flag, cancels `S.rewindTimer`, re-arms `S.lockIn.timerId`, and guards `isUngradedRun()`.
- **Layer 2 (`POS_M[pk]`) & Layer 3 (`POS_ERR[pk]`):**
  - `POS_M` stores `.mv` (`from-to[promo]`) and FSRS-lite `.S` (seeded `1.2` on `curS <= 0`); `CORE_PK_MV` (user-turn `side|pk` active Core) guards both `play()` and `attemptMove()` via `isNonCorePosConflict()`, and `_m38CoreReconciled` purges conflicting legacy `.mv`. `isAutoPos()` uses `0.88` hysteresis at `ok >= 5` (`0.93` below `5`), rejects mismatched `.mv`; same-day clean `play()` refreshes `.last` only; wrong moves delete `.mv`; `_m33ScReconciled` / `_m33DrReconciled` kept. `mergePosMInto()` is commutative/associative.
  - `POS_ERR` uses exponential recency decay, requires `>= 10m` spacing for the `2 -> 3` (`✓ Fixed`) tick, feeds `Spot Drill`, and contributes bounded boost (`<= 1.2`) to `reviewPriority()`.
- **Feature 3 (`pickNewLine` & Sibling Guard):** Partitions `newPool` by `gid`; on mixed tabs enforces 50/50 White/Black (`S.newRot.lastSide`), 2:1 `★` Focus (`S.focusGids`), and LRU `gid` rotation (`S.newRot.recentNewGids`); within `gid` ranks Urgent Unseen Book Hit > trunk-first > non-urgent hit > short tie-break. `pickDiverseInGid()` avoids sisters of active `learning`/`relearning` lines; `learningWorkingSet()` diversifies sisters when `ranked.length > lim`.
- **Unified Dual-Platform `GAME_CACHE` & `GAME_SCAN` (SOFT SRS coupling only - never mutates `ST` or `POS_M`):**
  - `GAME_CACHE` stores `150 li + 150 cc` independently with `users: { li, cc }` and `newestTsBySrc: { li, cc }`; same-`src` username change replaces only that platform (`GAME_CACHE.user` mirrored to active handle).
  - `S.gmFilter`: `{ speeds, ratedOnly, pauseSkipOnHes, spotIncludeHes, platform: 'all'|'li'|'cc' }`. Platform pills (`[data-gmp]`) live in `#gmFilterRow` (never `.gm-top-row`).
  - `parseClkSec()` accepts `H:MM:SS(.d)` and `MM:SS(.d)` with `mm < 60 && ss < 60`; `parsePgnTimeControl()` recognizes Daily `1/N` (`speed: 'daily'`); Chess.com `rated` uses boolean `g.rated`, draws map `userObj.result` to `0.5`, `speed` defaults to `'unknown'` (hesitations only flag `'blitz'` and `'rapid'`, never `'bullet'`/`'classical'`/`'daily'`/`'unknown'`). Compact/replay cap is `60` plies.
  - `analyzeGames()` tracks `bySrc`, `gameDepths`, `gidDepths`, 4-way taxonomy (`unseenHits`, `lapses`/`errs`, `gaps` keyed `side + '|' + posKey`, `horizons`/`strugglingHorizons`), `transpositions` (6-ply rejoin + `returnPrefix`/`returnMoves`/`returnMoveKey`), `hesitations`, `blindSpots` (`walk.dev < 4`, trap promote suppressed), Branch-3 promo-aware `dev >= 1` `nonCoreHits`, and unified `bounties` & `kills` (`extractBountiesAndKills()`).
  - `hitTrapNode` is true **only** when the user plays a trap-exclusive expected move (`ent.hasTrapLine && !ent.hasCoreLine`); `studiedLineId` prefers Core before `trap`/`extra`; transposition bounties store `ply: anchorPly` (`gamePly` kept).
  - `isBountyResolved()` delegates to `isLiveSpotResolvedAfter(b.pk, endMs, anchorLine ? [anchorLine] : [], { allowStFallback: false })` so bare `ST.lastRev` never falsely resolves bounties; requires explicit `resolvedAt`/`resolvedIds`, verified `POS_M[b.pk]`, or `3/3` `POS_ERR[b.pk]` after `endMs`.
- **Analytics, Tree & Deterministic Coaching:**
  - Finish Card `.fc-hi` shows at most ONE `.fc-cue` pill (`pickBreakthroughCue`) + plain `lf.rewindClean` span (`'🔒 Repair clean'` / `'🔒 Repair done'`); `#dailyBar .db-done` renders `computeDailyReceipt()`.
  - `#statsPanel` Progress tab: KPI `.st-grid` -> `#stM2Card` (Stability Ladder + 7d Forecast + 30d Rhythm) -> `#stM3Cards` (Conquest + Reflex `<svg viewBox="0 0 300 58">`, `{ activeOnly: true }`) -> `#stWorkoutPbCard` (8-tile `WORKOUT_REC` PB strip) -> `By Opening | By Structure` toggle + 12-segment Automaticity Horizon strip.
  - `#treePanel` adds Sibling Contrast (`Compare (N)`, `buildSiblingContrast()`, leaf-only `S.treePreviewArrows` filtered by `OVERLAY_RE`).
  - Pure pin-aware read-only `synthesizeMovePurpose()` (`<= 90` chars, `textContent`-only) fills `#mvNoteBox` on `Learn` past `bp` and during 4-ply Repair; `synthesizeFallbackPlan()` adds a read-only `.bp-grid` card under the `p`-less fallback notice.
- **Training Studio (`S.workout`) & Consolidated Single-Line Sub-Runners (`S.sub`):**
  - `S.workout` (6-store byte-identical isolation, `#modeSeg` stays 3 buttons): `pressure`, `cram`, `gauntlet`, `transpose` (+ Cold-Board Flash), `planquiz` (+ `p.st` fallback), `shadow` (2/4-ply + `fullBlind` inside `.col-top` `#shadowBar`), `curveball` (inline SF depth `<= 9`, `cbBestCp: -9999` sentinel, passive Lichess analysis link, zero unauthenticated `lichess.org/api` fetches), `warmup` (4-stage 8-card circuit).
  - `S.sub` consolidates single-line runners (`rewind`, `lockIn`, `revenge`, `ghostDuel`) while keeping legacy `S.inRewindPhase`, `S.lockIn`, `S.ghostDuel`, and `S.revengeBounty` synced on `S`.
  - `isUngradedRun()` protects `ST`/`POS_M`/`POS_ERR`/`DAILY_STAT`/`REVLOG`/`PATCHES` (while preserving Spot Drill `POS_M`/`POS_ERR` tracking via `canTrackPos`/`canTrackWrongPos`). `exitActiveSubRunner()` / `exitRivalryAndLockInModes()` clean up across `openLineInLearn`, `[data-st-gid]`, `[data-st-struct]`, `exploreGap`, `drillSubtreeFromPath`, `sparFromLeaf`, `resetAllSrsData`, `applySavePayload(REPLACE)`, `switchProfile`, and `__handleAndroidBack()` (including `cancelRewindToFinish()` during 4-ply repair).
  - `380ms` `S.rewindTimer` and `520ms` `S.lockIn.timerId` (`armLockInAdvanceTimer()`) abort on `overrideLastGrade()`/`sandbox`/`workout`/`mode !== 'drill'` and defer via `deferredAdvanceFn` while `isDrillUiPaused()`.
  - 5-Pip Lock-In (`S.lockIn`): reads `GAME_SCAN.bounties` -> `CC_SYNC.bounties` -> `GAME_SCAN.lapses`, saves/restores clamped `prevTab`, tracks `results[]` with amber `.or-pip.slip` (`li.completed` only on clean), blocks `#next` on `allowSkip: false` pips, guards `recordDailyStreakLockIn()` on required pips completed, and emits a `mode: 'fivePip'` summary receipt with Done + Pin Widget buttons.
  - Combo juice: `COMBO_PENTATONIC_HZ`, `beepCombo()`, `250ms` opp delay at `comboStreak >= 3`, visible outer-ring `#boardWrap.combo-{ok,hot,bad}` (honoring `prefers-reduced-motion: reduce`).
  - Two-Phone Rivalry: `OR-YYYYMMDD-NN` Daily 60s Seeded Blitz (strict UTC calendar round-trip, `altLine()` blocked), `OR1:` single-line Ghost Duel, and `OR2:` 3-line Hub Clash (`encodeOr2ClashCode`/`decodeOr2ClashCode`, `SHARED_BRO_GIDS` hubs with `>= 3` replies, `<= 200ms` equal-slip Draw, `RIVAL_REC` persisted, `#woRivalStrip`, `#woStartClashBtn`, `onGhostClipDetected()` `SHOW_FIRST_LAUNCH` guard + `OR2 -> OR1 -> Daily`).
- **Contender C Responsive Shell (`style.css`, `index.html`):**
  - Portrait `<720px`: 3 exact-DOM-order wrappers (`.col-top`, `.col-board`, `.col-info`), `#boardWrap` + `#drillBtns` (`44px`) + `#moves` above `800px` fold, `#status:not(.err)` hidden `<=520px`.
  - Tablet/landscape (`>=720px` and `600px+` short landscape): explicit 12-row non-overlapping CSS Grid. `#workoutSheet` & modals stay outside `#app`; `#shadowBar` stays inside `.col-top`; `overflow-x` stays unmasked; coarse-pointer `>=44px` floors on interactive controls including `#gmFilterRow .gm-chip`, `#woStartClashBtn`, `#dbExitPipBtn`, `.duel-clip-bar button`, `.gm-bounty-item button`, `#woDuelInput`, and `.tb-tabs button`.

---

## 4. Android Native, Persistence, Widget & SDK-23 Invariants

- **Keep unchanged in `MainActivity.java` / `storage.js`:** `reps_atomic_v29.json`, `origin_migrated_v29.flag`, `legacy_file_origin_v28.json`, `'__v29_origin_migrated'`.
- **Keep `@Override` omitted** above `shouldOverrideUrlLoading(WebView, WebResourceRequest)` for `android-23` compatibility.
- **`DISK_LOCK` & `.bak` recovery:** All 6 `ioPool` tasks go through `submitIo()`; `writeFileAtomicallyLocked()` preserves valid `<target>.bak` on rename failure; `SnapshotKvInspector` rejects empty `kv: {}`/missing-`.st` overwrites unless forced; script-free `assets/www/migrate.html` uses injected Retry/Continue recovery UI; `DOWNLOAD_FALLBACK_SHIM_JS` never overwrites `saveFileWithCallback` `Promise<boolean>`.
- **`APP_CSP` & manifest:** `connect-src` includes `https://lichess.org` and `https://api.chess.com`, `form-action 'none'; frame-ancestors 'none'`, `X-Content-Type-Options: nosniff`, `usesCleartextTraffic="false"`, `android:allowBackup="true"`, zero new permissions (no `VIBRATE`), UA appends `OpeningReps/1.38`.
- **Widget & clipboard (`StreakWidgetProvider.java`, `MainActivity.java`):** `onStreakLockedInForProfile(int, String, String)` (2-arg preserved) writes `profile_name` into `or_widget_prefs` subtitle; synced from `resetAllSrsData()`, `applySavePayload()`, `switchProfile()`, and `#profCustomizeBtn` first-launch exit. `PREFS_CLIP = "or_clip_prefs"` persists `lastOwnCopiedText` & `lastSeenClipTimestamp`, suppresses cold-launch external clip popups (`-1L`), recognizes `OR1`/`OR2`/`OR_BLITZ` labels, and resets API `<26` clip signature in `onPause()`.

---

## 5. Critical Test & Code Landmines (Do Not Break)

1. **`switchProfile()` regex (`tests/verify.js:687`):** Must reach `penalizeIfDirty()` within **`700` chars** of `function switchProfile(pid){` (currently `604` chars via `prepProfileSwitchExit()`).
2. **`[data-st-gid]` regex (`tests/verify.js:689`):** Click handler must keep `penalizeIfDirty()` as the very first statement inside `el.onclick = () => { penalizeIfDirty(); ... }`.
3. **`fetch(` counts (`tests/verify.js:11810-11815`):** `ui.js = 1` (`#gmFetchBtn`), `repertoire_mgr.js = 1` (plain `fetch(url)` for Chess.com), `engine.js = 0`, `drill.js = 0`. Zero unauthenticated `lichess.org/api` requests on boot or workouts.
4. **`mergeGamesIntoCache()` contract (`tests/verify.js:1691,1718-1726`):** Must cap at **`150` per platform** (`150 li` + `150 cc`), replace on same-`src` user change, and mirror `GAME_CACHE.user = cleanUser`.
5. **Sub-runner test fields:** Keep `S.inRewindPhase`, `S.lockIn`, `S.ghostDuel`, and `S.revengeBounty` synced alongside `S.sub` (`tests/verify.js` & `tests/e2e_chrome.py` read them directly).
6. **Novice fallback contract (`tests/e2e_chrome.py:4693-4723`):** Keep `#mvNoteBox` showing `'Line goal: ' + S.line.i` on `S.mode === 'learn' && S.ply <= (S.line.bp || 2)`, keep `#mvNoteBox` hidden on `S.mode === 'drill' && S.intro`, and keep `'No structure blueprint recorded yet - see the recap above.'` on `S.planOpen && !p`.
7. **From Games layout (`tests/e2e_chrome.py:1861,1868,5077-5087`):** Keep `.gm-top-row` single-row (no platform chips inside it), keep `.gm-sec-hd` as direct children of `#gmOut`, keep `#gmBountyBox` using `.gm-bounty-hd` and `[data-cc-bounty="0"]`.
8. **Unit-test modal pause state:** `createAppEnv({ profile: 'nara' })` boots with `SHOW_FIRST_LAUNCH = true` and `#profileModal.style.display = 'flex'`; tests exercising timers or `onGhostClipDetected()` must set `SHOW_FIRST_LAUNCH = false` AND hide `#profileModal`.
9. **Chess engine & code hygiene:** No `legalMoves(pos)` (use `userMove` + `colorOf`), strip `/^[wb]\|/` from `GAME_SCAN.gaps` keys before matching `line.keys`, validate `p.a` with `OVERLAY_RE`, straight ASCII apostrophes only in all 7 code JS files, zero `var(--text)`, `escHtml()` / `textContent` on all dynamic HTML, no duplicate HTML IDs.
10. **Strict `isBountyResolved()` proof:** Never re-enable bare `ST[id].lastRev` fallback in `isBountyResolved()` (`{ allowStFallback: false }`).

---

## 6. Verification, Release Tooling & Pending Backlog

### Mandatory Verification Commands (run sequentially from repo root)
- `node tests/verify.js` - `122 tests passed, exitCode=0` (syntax, `javac` + JVM native/widget tests, hygiene, conflict checks, FSRS/queue/stats/migration, Training Studio M2/M3/M4, Phase 3 + v38 + SRS Phase 1/2 suites, 10-day sim).
- `python3 tests/e2e_chrome.py` - `675 PASS, 0 FAIL`, `ALL CHROME E2E CHECKS PASSED.` across `360x800`, `390x844`, `820x1180`, `1024x768`, `800x360`, `844x390` + coarse checks + `REPS_V4` round-trip + Yatta cold-start + Phase 3/v38 flows. Pass `OPENING_REPS_BACKUP=/path/to/backup.json` when verifying real user backups.
- `bash /home/antigravity/.gemini/skills/build-apk/scripts/apk_checklist.sh --repo /home/antigravity/wojtekthebew/opening-reps --mode audit` (or `--mode build --out /tmp/opening-reps-verify.apk && rm -f /tmp/opening-reps-verify.apk` -> `15 passed, 1 expected warning (allowBackup="true"), 0 failed`).

### Cutting a Release Source Zip (Opt-In Only)
1. `./scripts/bump_version.sh --dry-run <N>` (preview all 11 version sites), then `./scripts/bump_version.sh <N>` (updates `AndroidManifest.xml`, `MainActivity.java` UA, `index.html`, `storage.js` + `v<N>:1`, `srs.js`, `repertoire_mgr.js`, `engine.js`, `drill.js`, `ui.js`, `SPEC.md`, `tests/verify.js` and runs `node --check`).
2. Commit & push `origin/main`.
3. `./scripts/release.sh v<N>` (runs both suites, tags `v<N>`, exports `/home/antigravity/opening-reps-v<N>-source.zip` via `git archive` honoring `.gitattributes`, verifies `unzip -t` and absence of `.jks`/`.keystore`/`app.js`), then `git push origin v<N>`.

### Pending Backlog
- **Two minor non-blocking verifier notes from `ce62813`:**
  1. `srs.js` + `drill.js`: overriding a clean graded `S.lockIn` pip to `'again'` inside the `520ms` window holds on `lf.overridden` without flipping `li.results[li.idx].ok` to `false`.
  2. `MainActivity.java`: clearing `lastLegacyClipSig` in `onPause()` on API `< 26` can re-show the passive `#duelClipBar` check prompt on resume with unchanged external text; if first-ever focus on API `< 26` sees `OR1`/`OR2`, `lastSeenClipTimestamp` stays `-1L` and suppresses the next external clip once.
- **`v39+` optional ideas:** `kind: 'colorprep'` (`White Prep` / `Black Prep` 90s workout), anonymized `v24`/`v29`/`v32` backup fixtures in `tests/fixtures/`, optional `BeltMap` prefix chapters.

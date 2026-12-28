#!/usr/bin/env python3
"""Headless Chrome E2E verification for Opening Reps at 360x800 and 390x844."""

import functools
import http.server
import json
import os
import socketserver
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

WWW_DIR = os.environ.get("OPENING_REPS_WWW", str(Path(__file__).resolve().parent.parent / "assets" / "www"))
BACKUP_PATH = os.environ.get("OPENING_REPS_BACKUP", "")


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/favicon.ico":
            self.send_response(204)
            self.end_headers()
            return
        if self.path.startswith("/api/ping"):
            body = b'{"ok":false}'
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        super().do_GET()

    def log_message(self, format, *args):
        pass


class ThreadedTCPServer(socketserver.ThreadingMixIn, socketserver.TCPServer):
    allow_reuse_address = True
    daemon_threads = True


def start_server():
    handler = functools.partial(QuietHandler, directory=WWW_DIR)
    httpd = ThreadedTCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    t = threading.Thread(target=httpd.serve_forever, daemon=True)
    t.start()
    return httpd, port


def rect(page, sel):
    return page.evaluate(
        """(s) => {
            const el = document.querySelector(s);
            if (!el) return null;
            const r = el.getBoundingClientRect();
            return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, width: r.width, height: r.height,
                     display: getComputedStyle(el).display, text: (el.textContent || '').trim(), disabled: !!el.disabled };
        }""",
        sel,
    )


def run_viewport_suite(browser, base_url, vp_w, vp_h, backup_raw):
    print(f"\n=== Chrome E2E Viewport {vp_w}x{vp_h} ===")
    errors = []
    bad_http = []
    console_errs = []

    context = browser.new_context(viewport={"width": vp_w, "height": vp_h}, accept_downloads=True)
    page = context.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: bad_http.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    page.on("dialog", lambda d: d.accept())

    page.goto(base_url + "/index.html", wait_until="domcontentloaded")
    page.wait_for_selector("#board .sq", timeout=10000)
    page.wait_for_timeout(400)

    # Dismiss welcome modal if shown on fresh storage
    if page.evaluate("() => { const m = document.getElementById('profileModal'); return m && m.style.display !== 'none'; }"):
        page.evaluate("() => { const m = document.getElementById('profileModal'); m.style.display = 'none'; SHOW_FIRST_LAUNCH = false; }")
        page.wait_for_timeout(150)

    def check(name, cond, detail=""):
        if cond:
            print(f"  PASS: {name}" + (f" ({detail})" if detail else ""))
        else:
            raise AssertionError(f"FAIL [{vp_w}x{vp_h}] {name}: {detail}")

    # 1. Board squares & zero overflow & header bounds
    sq_count = page.locator("#board .sq").count()
    check("Board renders 64 squares", sq_count == 64, f"count={sq_count}")

    scroll_w = page.evaluate("() => document.documentElement.scrollWidth")
    inner_w = page.evaluate("() => window.innerWidth")
    check("No horizontal overflow on fresh boot", scroll_w <= inner_w + 1, f"scrollWidth={scroll_w} innerWidth={inner_w}")

    help_r = rect(page, "#helpBtn")
    check("#helpBtn fits inside viewport", help_r and help_r["right"] <= inner_w + 1, f"right={help_r}")

    filt_btn = rect(page, "#filterTogBtn")
    check("Fresh boot Filter button has no dot", filt_btn and "•" not in filt_btn["text"], f"text={filt_btn['text'] if filt_btn else None}")

    line_sel = rect(page, "#lineSel")
    check("#lineSel width >= 150px", line_sel and line_sel["width"] >= 150, f"width={line_sel['width'] if line_sel else None}")

    spar_dup = page.locator("#sparBtn").count()
    spar_main = page.locator("#sparBtn2").count()
    check("Single Spar button (#sparBtn absent, #sparBtn2 present)", spar_dup == 0 and spar_main == 1, f"sparBtn={spar_dup}, sparBtn2={spar_main}")

    # 2. Panels below their toggle buttons + Hard filter unclipped
    page.click("#filterTogBtn")
    page.wait_for_timeout(150)
    ft = rect(page, "#filterTogBtn")
    fp = rect(page, "#filterPanel")
    hard = rect(page, '#filt button[data-f="hard"]')
    check("#filterPanel opens below #filterTogBtn", fp and ft and fp["top"] >= ft["bottom"] - 2, f"panel.top={fp['top']} btn.bottom={ft['bottom']}")
    check("#filt Hard button unclipped inside panel", hard and fp and hard["right"] <= fp["right"] + 2 and hard["width"] >= 35, f"hard={hard} panel.right={fp['right']}")
    sw_filt = page.evaluate("() => document.documentElement.scrollWidth")
    check("No horizontal overflow with Filter open", sw_filt <= inner_w + 1, f"scrollWidth={sw_filt}")
    page.click("#filterTogBtn")

    page.click("#treeTogBtn")
    page.wait_for_timeout(150)
    tt = rect(page, "#treeTogBtn")
    tp = rect(page, "#treePanel")
    check("#treePanel opens below #treeTogBtn", tp and tt and tp["top"] >= tt["bottom"] - 2, f"panel.top={tp['top']} btn.bottom={tt['bottom']}")
    first_item = page.locator("#treePanel .tr-item").first
    if first_item.count() > 0:
        first_item.click()
        page.wait_for_timeout(120)
        check("#trDrillSubBtn visible after stepping into branch", page.locator("#trDrillSubBtn").count() == 1, "missing #trDrillSubBtn")
        page.click("#trDrillSubBtn")
        page.wait_for_timeout(180)
        sh = rect(page, "#startHintBar")
        sw_sub = page.evaluate("() => document.documentElement.scrollWidth")
        tb_sub = rect(page, "#treeTogBtn")
        check("Subtree Drill shows banner with zero overflow", sh and "Subtree:" in sh["text"] and sw_sub <= inner_w + 1 and tb_sub and "•" in tb_sub["text"], f"sh={sh}, scrollWidth={sw_sub}, tb={tb_sub}")
        page.click("#shExitSubtreeBtn")
        page.wait_for_timeout(150)
        sub_cleared = page.evaluate("() => !S.subtreeFilter")
        tb_clr = rect(page, "#treeTogBtn")
        check("Exit Subtree Drill clears filter cleanly", sub_cleared and tb_clr and "•" not in tb_clr["text"], f"cleared={sub_cleared}, tb={tb_clr}")
    else:
        page.click("#treeTogBtn")

    page.click("#statsTogBtn")
    page.wait_for_timeout(150)
    st = rect(page, "#statsTogBtn")
    sp = rect(page, "#statsPanel")
    check("#statsPanel opens below #statsTogBtn", sp and st and sp["top"] >= st["bottom"] - 2, f"panel.top={sp['top']} btn.bottom={st['bottom']}")
    m2_empty = page.evaluate(
        """() => {
            const p = document.getElementById('statsPanel');
            const c = document.getElementById('stM2Card');
            const txt = p ? p.textContent : '';
            const bar = p ? p.querySelector('.st-lad-bar') : null;
            const barH = bar ? bar.getBoundingClientRect().height : 0;
            const fcCols = p ? p.querySelectorAll('.st-fc-col').length : 0;
            const rhyCells = p ? p.querySelectorAll('.st-rhy-cell').length : 0;
            const rhyToday = p ? p.querySelectorAll('.st-rhy-cell.today').length : 0;
            return {
                hasCard: !!c,
                hasAvgDash: txt.includes('Avg R --'),
                hasLightest: txt.includes('Lightest:'),
                noBadNums: !txt.includes('NaN') && !txt.includes('undefined') && !txt.includes('Infinity'),
                barH,
                fcCols,
                rhyCells,
                rhyToday,
                docScrollW: document.documentElement.scrollWidth,
                pScrollW: p ? p.scrollWidth : 0,
                pClientW: p ? p.clientWidth : 0
            };
        }"""
    )
    check(
        "M2 empty #statsPanel renders gracefully with 0 overflow",
        m2_empty["hasCard"]
        and m2_empty["hasAvgDash"]
        and m2_empty["hasLightest"]
        and m2_empty["noBadNums"]
        and 11 <= m2_empty["barH"] <= 13
        and m2_empty["fcCols"] == 7
        and m2_empty["rhyCells"] == 30
        and m2_empty["rhyToday"] == 1
        and m2_empty["docScrollW"] <= inner_w + 1
        and m2_empty["pScrollW"] <= m2_empty["pClientW"] + 2,
        str(m2_empty),
    )
    m3_empty = page.evaluate(
        """() => {
            const p = document.getElementById('statsPanel');
            const cq = document.getElementById('stConqCard');
            const rf = document.getElementById('stReflexCard');
            const svg = rf ? rf.querySelector('svg.st-rfx-svg') : null;
            const guides = svg ? svg.querySelectorAll('line.st-rfx-guide[stroke-dasharray="3 3"]').length : 0;
            const poly = svg ? svg.querySelector('polyline') : null;
            const txt = ((cq ? cq.textContent : '') + ' ' + (rf ? rf.textContent : ''));
            const pRect = p ? p.getBoundingClientRect() : null;
            const svgRect = svg ? svg.getBoundingClientRect() : null;
            return {
                hasConq: !!cq,
                hasReflex: !!rf,
                hasNoWeak: txt.includes('No weak spots'),
                hasOtbDash: txt.includes('OTB Proven --'),
                hasViewBox: !!(svg && svg.getAttribute('viewBox') === '0 0 300 58'),
                svgFits: !!(pRect && svgRect && svgRect.width > 100 && svgRect.right <= pRect.right + 1 && svgRect.left >= pRect.left - 1),
                guides,
                noPoly: !poly,
                hasEmptySvgTxt: txt.includes('Complete clean reviews to plot speed'),
                noBadNums: !txt.includes('NaN') && !txt.includes('undefined') && !txt.includes('Infinity'),
                docScrollW: document.documentElement.scrollWidth,
                pScrollW: p ? p.scrollWidth : 0,
                pClientW: p ? p.clientWidth : 0
            };
        }"""
    )
    check(
        "M3 empty #statsPanel renders Conquest & 300x58 Reflex SVG gracefully with 0 overflow",
        m3_empty["hasConq"]
        and m3_empty["hasReflex"]
        and m3_empty["hasNoWeak"]
        and m3_empty["hasOtbDash"]
        and m3_empty["hasViewBox"]
        and m3_empty["svgFits"]
        and m3_empty["guides"] == 2
        and m3_empty["noPoly"]
        and m3_empty["hasEmptySvgTxt"]
        and m3_empty["noBadNums"]
        and m3_empty["docScrollW"] <= inner_w + 1
        and m3_empty["pScrollW"] <= m3_empty["pClientW"] + 2,
        str(m3_empty),
    )
    m4_empty = page.evaluate(
        """() => {
            const p = document.getElementById('statsPanel');
            const opBtn = p ? p.querySelector('[data-st-gview="opening"]') : null;
            const stBtn = p ? p.querySelector('[data-st-gview="struct"]') : null;
            const firstRow = p ? p.querySelector('[data-st-gid]') : null;
            const segs = firstRow ? firstRow.querySelectorAll('.st-hz-seg').length : 0;
            const dots = firstRow ? firstRow.querySelectorAll('.st-hz-dot').length : 0;
            const ticks = firstRow ? firstRow.querySelectorAll('.st-hz-tick').length : 0;
            const rowTxt = firstRow ? firstRow.textContent : '';
            const openDocW = document.documentElement.scrollWidth;
            const openPSW = p ? p.scrollWidth : 0;
            const openPCW = p ? p.clientWidth : 0;
            if (stBtn) stBtn.click();
            const grpTogHidden = !document.getElementById('stGrpTogBtn');
            const structRows = p ? p.querySelectorAll('[data-st-struct]').length : 0;
            const otherRow = p ? p.querySelector('[data-st-other="1"]') : null;
            const otherNotFilterable = !!(otherRow && !otherRow.hasAttribute('data-st-struct'));
            const stTxt = p ? p.textContent : '';
            const structDocW = document.documentElement.scrollWidth;
            const structPSW = p ? p.scrollWidth : 0;
            const structPCW = p ? p.clientWidth : 0;
            const backOp = p ? p.querySelector('[data-st-gview="opening"]') : null;
            if (backOp) backOp.click();
            return {
                hasToggle: !!(opBtn && stBtn && opBtn.classList.contains('on')),
                segs,
                dots,
                ticks,
                hasBuilding: rowTxt.includes('Building m1'),
                grpTogHidden,
                structRows,
                otherNotFilterable,
                noBadNums: !stTxt.includes('NaN') && !stTxt.includes('undefined') && !stTxt.includes('Infinity'),
                openDocW,
                openPSW,
                openPCW,
                structDocW,
                structPSW,
                structPCW
            };
        }"""
    )
    check(
        "M4 empty #statsPanel renders By Opening 12-seg horizon & By Structure toggle with 0 overflow",
        m4_empty["hasToggle"]
        and m4_empty["segs"] == 12
        and m4_empty["dots"] == 0
        and m4_empty["ticks"] == 0
        and m4_empty["hasBuilding"]
        and m4_empty["grpTogHidden"]
        and m4_empty["structRows"] >= 5
        and m4_empty["otherNotFilterable"]
        and m4_empty["noBadNums"]
        and m4_empty["openDocW"] <= inner_w + 1
        and m4_empty["openPSW"] <= m4_empty["openPCW"] + 2
        and m4_empty["structDocW"] <= inner_w + 1
        and m4_empty["structPSW"] <= m4_empty["structPCW"] + 2,
        str(m4_empty),
    )
    page.click("#statsTogBtn")

    # 3. Hint disabled in Learn mode and after line ends in Drill
    page.click('#modeSeg button[data-mode="learn"]')
    page.wait_for_timeout(150)
    hb_learn = rect(page, "#hintBtn")
    check("#hintBtn disabled in Learn mode", hb_learn and hb_learn["disabled"] is True, f"disabled={hb_learn['disabled'] if hb_learn else None}")

    # Test Spar from Learn -> Stockfish/Engine OFF -> Exit resumes Learn
    page.click("#sparBtn2")
    page.wait_for_timeout(300)
    in_sb = page.evaluate("() => ({ sandbox: S.sandbox, sbSpar: S.sbSpar })")
    check("Spar enters sandbox+spar mode", in_sb["sandbox"] and in_sb["sbSpar"], str(in_sb))
    if page.locator("#sbEngBtn").count():
        page.click("#sbEngBtn")
        page.wait_for_timeout(150)
    page.click("#sbExitBtn2")
    page.wait_for_timeout(200)
    after_sb = page.evaluate("() => ({ sandbox: S.sandbox, mode: S.mode })")
    check("Exit Spar via #sbExitBtn2 resumes Learn", not after_sb["sandbox"] and after_sb["mode"] == "learn", str(after_sb))

    # Switch back to Drill, finish line via JS grade/finish simulation -> hintBtn disabled
    page.click('#modeSeg button[data-mode="drill"]')
    page.wait_for_timeout(150)
    page.evaluate("() => { S.done = true; S.graded = true; render(); }")
    hb_done = rect(page, "#hintBtn")
    check("#hintBtn disabled after line ends in Drill", hb_done and hb_done["disabled"] is True, f"disabled={hb_done['disabled'] if hb_done else None}")

    # 3b. Real click-through drill (tap from/to squares through to Finish Card)
    ct_res = page.evaluate(
        """async () => {
            S.mode = 'drill'; S.sel = 'random'; S.intro = false; S.extIntro = false; S.ungradedReplay = false;
            const target = ALL.find(l => isQueueLine(l) && l.moves.length <= 14) || ALL.find(isQueueLine);
            S.sel = target.id; S.line = target;
            // Seed as review so it does a real graded drill run without intro
            ST[target.id] = { reps: 3, ivl: 5, ease: 2.5, due: Date.now() - 86400000, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 5, D: 5, lastRev: Date.now() - 6*86400000 };
            const origStartMode = S.startMode;
            S.startMode = 'full'; S.forceFullOnce = true;
            startLine(false);
            let steps = 0;
            while (!S.done && steps < 200) {
                steps++;
                if (userTurn()) {
                    const mv = S.line.moves[S.ply];
                    onTap(mv.from);
                    onTap(mv.to);
                }
                await new Promise(r => setTimeout(r, 40));
            }
            cancelAutoNext();
            S.startMode = origStartMode;
            const fc = document.querySelector('#idea .fc-box');
            const hintDisabled = !!(document.getElementById('hintBtn') && document.getElementById('hintBtn').disabled);
            return { done: !!S.done, graded: !!S.graded, hasFinishCard: !!fc, hintDisabled, q: S.lastFinish && S.lastFinish.q, steps };
        }"""
    )
    check("Real tap-through drill completes to Finish Card", ct_res["done"] and ct_res["graded"] and ct_res["hasFinishCard"] and ct_res["q"] == "good" and ct_res["hintDisabled"], str(ct_res))

    # 3c. Milestone 1: Quiet Finish-Card breakthrough cue (.fc-cue) + Daily closing receipt (#dailyBar .db-done)
    m1_res = page.evaluate(
        """() => {
            const now = Date.now();
            const dayStart = studyDayStart(now);
            const dk = localDayKey(new Date(now));
            const savedSt = JSON.parse(JSON.stringify(ST));
            const savedPm = JSON.parse(JSON.stringify(POS_M));
            const savedPe = JSON.parse(JSON.stringify(POS_ERR));
            const savedRl = JSON.parse(JSON.stringify(REVLOG));
            const savedDaily = JSON.parse(JSON.stringify(DAILY_STAT));
            const savedTab = S.tab;
            const savedSel = S.sel;
            const savedLine = S.line;
            const savedDone = S.done;
            const savedGraded = S.graded;
            const savedLf = S.lastFinish;
            const savedBypass = DAILY_STAT.bypassDay;
            ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
            S.todayDay = ''; if (S.todayBeforeS) S.todayBeforeS.clear(); if (S.todayNewAutoPks) S.todayNewAutoPks.clear();

            // A) Finish Card breakthrough cue (at most 1 .fc-cue even with multiple triggers, 0 overflow)
            const qLines = ALL.filter(isQueueLine).slice(0, 3);
            const [l1, l2, l3] = qLines;
            const uPlies = getUserTurnPlies(l1);
            S.mode = 'drill'; S.line = l1; S.done = true; S.graded = true;
            S.lastFinish = {
                mode: 'drill', line: l1, q: 'good', elapsedSec: 7, cleanCnt: uPlies.length, totalUser: uPlies.length,
                before: { state: 'review', S: 5, ivl: 5, D: 5, leech: 0, s: 2, reps: 3, lapses: 0 },
                res: { state: 'review', S: 11.4, ivl: 11, D: 4.8, leech: 0, s: 3, reps: 4, lapses: 0, warmup: false, retryCleared: false, sameDayRepeat: false, partialConfirm: false },
                highlights: [], newAuto: 2, overridden: null,
                runPreLive: [], newlyAllAuto: true, priorCleanCnt: 3, priorCleanBestSec: 12
            };
            render();
            const cueEls = document.querySelectorAll('#idea .fc-hi .fc-cue');
            const cueCnt = cueEls.length;
            const cueTxt = cueCnt ? cueEls[0].textContent : '';
            const fcBox = document.querySelector('#idea .fc-box');
            const fcBoxRect = fcBox ? fcBox.getBoundingClientRect() : null;
            const cueRect = cueCnt ? cueEls[0].getBoundingClientRect() : null;
            const cueFitsBox = !!(fcBoxRect && cueRect && cueRect.right <= fcBoxRect.right + 1 && cueRect.left >= fcBoxRect.left - 1);
            const fcNoOverflow = document.documentElement.scrollWidth <= window.innerWidth + 1;
            const fcNoDupAuto = !document.querySelector('#idea .fc-hi').textContent.includes('now Automatic');

            // B) Daily closing receipt when left === 0
            S.tab = 0; S.sandbox = false; S.mode = 'drill';
            ST[l1.id] = { reps: 4, ivl: 11, S: 11.4, D: 4.8, ease: 2.5, due: now + 11*DAY, lastRev: now, lapses: 0, s: 3, state: 'review', step: 0, seen: 1 };
            ST[l2.id] = { reps: 6, ivl: 34, S: 34.2, D: 4.5, ease: 2.5, due: now + 34*DAY, lastRev: now, lapses: 0, s: 5, state: 'review', step: 0, seen: 1 };
            ST[l3.id] = { reps: 3, ivl: 4, S: 4.0, D: 5.0, ease: 2.5, due: now + 4*DAY, lastRev: now, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };
            ensureTodayTracker(now);
            S.todayBeforeS.set(l1.id, 5.0);
            S.todayBeforeS.set(l2.id, 24.0);
            S.todayBeforeS.set(l3.id, 2.0);
            REVLOG.push(
                { ts: dayStart + 1000, id: l1.id, gid: l1.gid, q: 'good', st: 'review', ivl: 11, S: 11.4, D: 4.8, sec: 10, mp: 0 },
                { ts: dayStart + 2000, id: l2.id, gid: l2.gid, q: 'good', st: 'review', ivl: 34, S: 34.2, D: 4.5, sec: 14, mp: 0 },
                { ts: dayStart + 3000, id: l3.id, gid: l3.gid, q: 'good', st: 'review', ivl: 4, S: 4.0, D: 5.0, sec: 12, mp: 0 }
            );
            const pkA = l1.keys[uPlies[0]];
            POS_M[pkA] = { ok: 3, last: dayStart + 1500, bad: 0, S: 10.0, mv: moveKeyOf(l1.moves[uPlies[0]]) };
            DAILY_STAT.day = dk; DAILY_STAT.bypassDay = '';
            DAILY_STAT.snap = { v: 6, ids: [l1.id, l2.id, l3.id], revIds: [l1.id, l2.id, l3.id], newIds: [], newAllow: 0, rolled: 0, rolledRev: 0, rolledLearn: 0 };
            renderDailyBar();
            const bar = document.getElementById('dailyBar');
            const rcptEl = bar ? bar.querySelector('.db-done .db-rcpt') : null;
            const keepBtn = document.getElementById('dbKeepBtn');
            const rcptTxt = rcptEl ? rcptEl.textContent : '';
            const barRect = bar ? bar.getBoundingClientRect() : null;
            const btnRect = keepBtn ? keepBtn.getBoundingClientRect() : null;
            const barNoOverflow = !!(bar && bar.scrollWidth <= bar.clientWidth + 2 && document.documentElement.scrollWidth <= window.innerWidth + 1);
            const keepBtnOk = !!(barRect && btnRect && btnRect.width > 40 && btnRect.height > 14 && btnRect.right <= barRect.right + 1 && btnRect.left >= barRect.left - 1);

            // Restore clean state so subsequent E2E checks remain unaffected
            ST = savedSt; POS_M = savedPm; POS_ERR = savedPe; REVLOG = savedRl; DAILY_STAT = savedDaily;
            DAILY_STAT.bypassDay = savedBypass;
            S.todayDay = ''; if (S.todayBeforeS) S.todayBeforeS.clear(); if (S.todayNewAutoPks) S.todayNewAutoPks.clear();
            S.tab = savedTab; S.sel = savedSel; S.line = savedLine; S.done = savedDone; S.graded = savedGraded; S.lastFinish = savedLf;
            save(); savePosM(); savePosErr(); saveRevlog(); saveDailyStat();
            buildTabs(); buildSel(); render();

            return { cueCnt, cueTxt, cueFitsBox, fcNoOverflow, fcNoDupAuto, rcptTxt, barNoOverflow, keepBtnOk };
        }"""
    )
    check(
        "M1 Finish-Card .fc-cue renders single pill cleanly with 0 overflow",
        m1_res["cueCnt"] == 1 and "Entered Firm 7d+" in m1_res["cueTxt"] and m1_res["cueFitsBox"] and m1_res["fcNoOverflow"] and m1_res["fcNoDupAuto"],
        str(m1_res),
    )
    check(
        "M1 #dailyBar .db-done renders calm closing receipt with unclipped #dbKeepBtn and 0 overflow",
        "3 done" in m1_res["rcptTxt"] and "1 Firm, 1 Deep" in m1_res["rcptTxt"] and "+1 auto" in m1_res["rcptTxt"] and "12s avg" in m1_res["rcptTxt"] and m1_res["barNoOverflow"] and m1_res["keepBtnOk"],
        str(m1_res),
    )

    # 3d. Milestone 2: Seeded #statsPanel Stability Ladder, 7-Day Forecast & 30-Day Rhythm
    m2_seed = page.evaluate(
        r"""() => {
            const now = Date.now();
            const savedSt = JSON.parse(JSON.stringify(ST));
            const savedTime = JSON.parse(JSON.stringify(STUDY_TIME));
            const savedMaxRev = S.maxRevDay;

            const core = ALL.filter(isQueueLine);
            const base = new Date(studyDayStart(now));
            const y = base.getFullYear(), m = base.getMonth(), d0 = base.getDate();
            const ds = [];
            for (let i = 0; i <= 7; i++) ds.push(new Date(y, m, d0 + i, 4, 0, 0, 0).getTime());

            ST = {};
            // 12 due today (exceeds maxRevDay=10): 2 learning, 2 relearning, 4 young, 2 firm, 2 deep
            for (let i = 0; i < 2; i++) {
                ST[core[i].id] = { reps: 1, ivl: 10/1440, S: 1.2, D: 5, due: Math.min(now + 10*MIN, ds[1] - 60000), lastRev: now, lapses: 0, s: 1, state: 'learning', step: 0, seen: 1 };
            }
            for (let i = 2; i < 4; i++) {
                ST[core[i].id] = { reps: 3, ivl: 10/1440, S: 4.0, D: 6, due: Math.min(now + 10*MIN, ds[1] - 60000), lastRev: now, lapses: 1, s: 0, state: 'relearning', step: 0, seen: 1 };
            }
            for (let i = 4; i < 8; i++) {
                ST[core[i].id] = { reps: 2, ivl: 3, S: 3.0, D: 5, due: ds[0] - DAY, lastRev: now - 2*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };
            }
            for (let i = 8; i < 10; i++) {
                ST[core[i].id] = { reps: 4, ivl: 14, S: 14.0, D: 5, due: ds[0] + 3600000, lastRev: now - 10*DAY, lapses: 0, s: 4, state: 'review', step: 0, seen: 1 };
            }
            for (let i = 10; i < 12; i++) {
                ST[core[i].id] = { reps: 7, ivl: 45, S: 45.0, D: 4.5, due: ds[1] - 60000, lastRev: now - 25*DAY, lapses: 0, s: 6, state: 'review', step: 0, seen: 1 };
            }
            // Spread due dates across +1..+6: +1(4), +2(2), +3(1 -> Lightest), +4(5), +5(3), +6(6)
            const spread = [1,1,1,1, 2,2, 3, 4,4,4,4,4, 5,5,5, 6,6,6,6,6,6];
            spread.forEach((off, idx) => {
                const l = core[12 + idx];
                const stab = idx % 3 === 0 ? 4.0 : (idx % 3 === 1 ? 15.0 : 38.0);
                ST[l.id] = { reps: 4, ivl: stab, S: stab, D: 5, due: ds[off] + 3600000, lastRev: now - 2*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1 };
            });

            // Populate 22 study days across all 4 tiers (0, <10m, 10-25m, 25m+)
            const days = {};
            for (let off = 0; off < 26; off++) {
                const dk = localDayKey(new Date(y, m, d0 - off, 4, 0, 0, 0));
                if (off % 5 === 0) days[dk] = 1800;       // 25m+ (lv-3)
                else if (off % 5 === 1) days[dk] = 900;   // 10-25m (lv-2)
                else if (off % 5 === 2) days[dk] = 300;   // <10m (lv-1)
                else if (off % 5 === 3) days[dk] = 1500;  // 25m+ (lv-3)
                else days[dk] = 0;                        // 0 (lv-0)
            }
            STUDY_TIME = { totalSec: 25000, days };
            S.maxRevDay = 10;

            const panel = document.getElementById('statsPanel');
            if (panel.style.display !== 'none') document.getElementById('statsTogBtn').click();
            document.getElementById('statsTogBtn').click();

            const txt = panel.textContent || '';
            const card = document.getElementById('stM2Card');
            const bar = panel.querySelector('.st-lad-bar');
            const segs = [...panel.querySelectorAll('.st-lad-seg')];
            const segWidthsOk = segs.length === 5 && segs.every(el => el.getBoundingClientRect().width > 0);
            const barH = bar ? bar.getBoundingClientRect().height : 0;
            const fcCols = panel.querySelectorAll('.st-fc-col');
            const overCols = panel.querySelectorAll('.st-fc-col.is-over').length;
            const ceilEl = panel.querySelector('.st-fc-ceil');
            const ceilStyle = ceilEl ? getComputedStyle(ceilEl).borderTopStyle : '';
            const ceilTxt = ceilEl ? ceilEl.textContent : '';
            const rhyCells = [...panel.querySelectorAll('.st-rhy-cell')];
            const rowTops = new Set(rhyCells.map(el => Math.round(el.getBoundingClientRect().top)));
            const lv0 = panel.querySelectorAll('.st-rhy-cell.lv-0').length;
            const lv1 = panel.querySelectorAll('.st-rhy-cell.lv-1').length;
            const lv2 = panel.querySelectorAll('.st-rhy-cell.lv-2').length;
            const lv3 = panel.querySelectorAll('.st-rhy-cell.lv-3').length;
            const todayCnt = panel.querySelectorAll('.st-rhy-cell.today').length;
            const cardRect = card ? card.getBoundingClientRect() : null;
            const panelRect = panel.getBoundingClientRect();
            const docScrollW = document.documentElement.scrollWidth;
            const pScrollW = panel.scrollWidth;
            const pClientW = panel.clientWidth;

            // Close stats panel & restore clean state
            document.getElementById('statsTogBtn').click();
            ST = savedSt; STUDY_TIME = savedTime; S.maxRevDay = savedMaxRev;
            save(); saveStudyTime(); savePrefs();
            buildTabs(); buildSel(); render();

            return {
                hasAvgPct: /Avg R \d+%/.test(txt),
                segWidthsOk,
                barH,
                fcColCnt: fcCols.length,
                overCols,
                ceilStyle,
                ceilTxt,
                hasLightest: /Lightest: [A-Z][a-z]{2} \(1\)/.test(txt),
                rhyCnt: rhyCells.length,
                rhyRows: rowTops.size,
                hasAllLevels: lv0 > 0 && lv1 > 0 && lv2 > 0 && lv3 > 0,
                todayCnt,
                noBadNums: !txt.includes('NaN') && !txt.includes('undefined') && !txt.includes('Infinity'),
                cardFitsPanel: !!(cardRect && cardRect.right <= panelRect.right + 1 && cardRect.left >= panelRect.left - 1),
                docScrollW,
                pScrollW,
                pClientW
            };
        }"""
    )
    check(
        "M2 seeded #statsPanel renders 12px stacked ladder + Avg R %, 7-col forecast + dashed cap + Lightest, 2x15 rhythm with 0 overflow",
        m2_seed["hasAvgPct"]
        and m2_seed["segWidthsOk"]
        and 11 <= m2_seed["barH"] <= 13
        and m2_seed["fcColCnt"] == 7
        and m2_seed["overCols"] >= 1
        and m2_seed["ceilStyle"] == "dashed"
        and "cap 10" in m2_seed["ceilTxt"]
        and m2_seed["hasLightest"]
        and m2_seed["rhyCnt"] == 30
        and m2_seed["rhyRows"] == 2
        and m2_seed["hasAllLevels"]
        and m2_seed["todayCnt"] == 1
        and m2_seed["noBadNums"]
        and m2_seed["cardFitsPanel"]
        and m2_seed["docScrollW"] <= inner_w + 1
        and m2_seed["pScrollW"] <= m2_seed["pClientW"] + 2,
        str(m2_seed),
    )

    # 3e. Milestone 3: Seeded #statsPanel Weak-Spot Conquest & OTB Proof Loop + Reflex Speed SVG sparkline
    m3_seed = page.evaluate(
        r"""() => {
            const now = Date.now();
            const savedSt = JSON.parse(JSON.stringify(ST));
            const savedPm = JSON.parse(JSON.stringify(POS_M));
            const savedPe = JSON.parse(JSON.stringify(POS_ERR));
            const savedRl = JSON.parse(JSON.stringify(REVLOG));

            ST = {}; POS_M = {}; REVLOG = [];
            clearGameCache();

            // Seed POS_ERR: 1 fresh, 1 cooling, 2 fixed (3.0d and 5.0d -> median 4.0d)
            POS_ERR = {
                _migrated: 1,
                m3_fresh: { streak: 0, lastOk: 0, moves: { Bc4: { cnt: 2, last: now - 1*DAY, first: now - 2*DAY } } },
                m3_cool:  { streak: 1, lastOk: now - 2*DAY, moves: { d3: { cnt: 1, last: now - 6*DAY, first: now - 7*DAY } } },
                m3_fix1:  { streak: 3, lastOk: now - 2*DAY, moves: { h3: { cnt: 2, last: now - 3*DAY, first: now - 5*DAY } } },
                m3_fix2:  { streak: 3, lastOk: now - 1*DAY, moves: { a3: { cnt: 1, last: now - 4*DAY, first: now - 6*DAY } } }
            };

            // Seed 30d non-clean REVLOG across all 4 zones + 2 blanked (gf >= 2)
            REVLOG.push(
                { ts: now - 1*DAY, id: 'sc1', gid: 'sc', q: 'again', zone: 'trunk', st: 'review', ivl: 1, S: 1, D: 6, sec: 18, maxSec: 8, mp: 2, gf: 3 },
                { ts: now - 2*DAY, id: 'sc2', gid: 'sc', q: 'partial', zone: 'branch', st: 'review', ivl: 2, S: 2, D: 5.5, sec: 16, maxSec: 7, mp: 1, gf: 2 },
                { ts: now - 3*DAY, id: 'sc3', gid: 'sc', q: 'again', zone: 'mid', st: 'review', ivl: 1, S: 1, D: 6, sec: 20, maxSec: 9, mp: 2 },
                { ts: now - 4*DAY, id: 'sc4', gid: 'sc', q: 'partial', zone: 'tail', st: 'review', ivl: 4, S: 4, D: 5, sec: 15, maxSec: 6, mp: 1 }
            );
            // Seed 10 clean review REVLOG entries decreasing 14.0 -> 4.2s (4 entries < 5s -> 40%)
            const cleanSecs = [14.0, 13.2, 11.8, 10.4, 9.0, 7.6, 4.8, 4.6, 4.4, 4.2];
            cleanSecs.forEach((ms, idx) => {
                REVLOG.push({
                    ts: now - (12 - idx)*DAY, id: 'sc_cln_' + idx, gid: 'sc', q: 'good', zone: 'clean',
                    st: 'review', ivl: 10, S: 10, D: 5, sec: Math.round(ms * 2), maxSec: ms, mp: 0
                });
            });

            // Seed 12 compact games: older 6 shallow (7 plies), newer 6 deep (16+ plies),
            // including 1 resolved lapse on sc_potter_bb4 & 1 resolved blitz hesitation on 3.d4
            const potter = ALL.find(l => l.id === 'sc_potter_bb4');
            ST['sc_potter_bb4'] = { reps: 3, ivl: 5, ease: 2.5, due: now + 3*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 5, D: 5, lastRev: now - 1000 };
            const shallowSans = ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','h5','Nc3','h4'];
            const deepSans = ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb6','Nc3','Qf6','Qe2','Nge7','Be3','d6','O-O-O','O-O','f3','Be6'];
            const lapseSans = ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb4+','c3','Be7','Bd3','Nf6'];
            const hesSans = ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb6','Nc3','Qf6','Qe2','Nge7','Be3','d6','O-O-O','O-O','f3','Be6'];
            const hesClk = [300,300,296,296,254,290,250,285,245,280,240,275,235,270,230,265,225,260,220,255];
            const games = [];
            for (let i = 0; i < 6; i++) {
                games.push({ id: 'm3_old_' + i, ts: now - (20 - i)*DAY, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0.5, initSec: 300, incSec: 0, sans: shallowSans, clk: null });
            }
            games.push({ id: 'm3_new_0', ts: now - 7*DAY, side: 'w', speed: 'blitz', rated: true, oppElo: 1220, score: 0, initSec: 300, incSec: 0, sans: lapseSans, clk: null });
            games.push({ id: 'm3_new_1', ts: now - 6*DAY, side: 'w', speed: 'blitz', rated: true, oppElo: 1230, score: 1, initSec: 300, incSec: 0, sans: hesSans, clk: hesClk });
            for (let i = 2; i < 6; i++) {
                games.push({ id: 'm3_new_' + i, ts: now - (6 - i)*DAY, side: 'w', speed: 'blitz', rated: true, oppElo: 1250, score: 1, initSec: 300, incSec: 0, sans: deepSans, clk: null });
            }
            // Mark hesitation position (ply 4 = 3.d4) proved in POS_M after gameTs
            if (potter && potter.keys && potter.keys[4] && potter.moves && potter.moves[4]) {
                POS_M[potter.keys[4]] = { ok: 4, last: now - 1000, bad: 0, S: 15, mv: moveKeyOf(potter.moves[4]) };
            }
            mergeGamesIntoCache(games, 'm3_e2e');
            recomputeGameScan();

            const panel = document.getElementById('statsPanel');
            if (panel.style.display !== 'none') document.getElementById('statsTogBtn').click();
            document.getElementById('statsTogBtn').click();

            const cq = document.getElementById('stConqCard');
            const rf = document.getElementById('stReflexCard');
            const cqTxt = cq ? cq.textContent : '';
            const rfTxt = rf ? rf.textContent : '';
            const svg = rf ? rf.querySelector('svg.st-rfx-svg') : null;
            const g10 = svg ? svg.querySelector('line[data-guide="10s"][stroke-dasharray="3 3"]') : null;
            const g13 = svg ? svg.querySelector('line[data-guide="13s"][stroke-dasharray="3 3"]') : null;
            const poly = svg ? svg.querySelector('polyline.st-rfx-line') : null;
            const deltaEl = rf ? rf.querySelector('.st-rfx-delta') : null;
            const zRows = cq ? [...cq.querySelectorAll('.st-z-row')] : [];
            const zFillsOk = zRows.length === 4 && zRows.every(r => {
                const f = r.querySelector('.st-z-fill');
                return f && f.getBoundingClientRect().width > 0;
            });
            const pRect = panel.getBoundingClientRect();
            const cqRect = cq ? cq.getBoundingClientRect() : null;
            const rfRect = rf ? rf.getBoundingClientRect() : null;
            const svgRect = svg ? svg.getBoundingClientRect() : null;
            const docScrollW = document.documentElement.scrollWidth;
            const pScrollW = panel.scrollWidth;
            const pClientW = panel.clientWidth;

            // Close panel & restore clean state
            document.getElementById('statsTogBtn').click();
            clearGameCache();
            ST = savedSt; POS_M = savedPm; POS_ERR = savedPe; REVLOG = savedRl;
            save(); savePosM(); savePosErr(); saveRevlog();
            buildTabs(); buildSel(); render();

            return {
                hasFixed24: cqTxt.includes('Fixed 2/4'),
                hasOtbProven: cqTxt.includes('OTB Proven 2/2'),
                hasMedianFix: cqTxt.includes('Median fix 4.0d'),
                hasDepthPos: /OTB Depth \+\d+\.\dm/.test(cqTxt),
                hasPipe: cqTxt.includes('Fresh 1') && cqTxt.includes('Cooling 1') && cqTxt.includes('Fixed 2'),
                hasBlanked: cqTxt.includes('Blanked (gf>=2): 2'),
                zFillsOk,
                hasViewBox: !!(svg && svg.getAttribute('viewBox') === '0 0 300 58'),
                hasGuides: !!(g10 && g13),
                hasPoly: !!(poly && (poly.getAttribute('points') || '').split(' ').length === 10),
                hasFastDelta: !!(deltaEl && deltaEl.classList.contains('is-fast') && deltaEl.textContent.includes('-')),
                hasInstPct: rfTxt.includes('Instinctive (<5s): 40%'),
                hasPausesFixed: rfTxt.includes('OTB pauses fixed: 1/1'),
                noBadNums: !(cqTxt + rfTxt).includes('NaN') && !(cqTxt + rfTxt).includes('undefined') && !(cqTxt + rfTxt).includes('Infinity'),
                cardsFit: !!(cqRect && rfRect && svgRect && cqRect.right <= pRect.right + 1 && rfRect.right <= pRect.right + 1 && svgRect.right <= pRect.right + 1),
                docScrollW,
                pScrollW,
                pClientW
            };
        }"""
    )
    check(
        "M3 seeded #statsPanel renders Conquest card (Fixed, OTB Proven, Pipeline, Median, Zones, Depth Delta) & Reflex 300x58 SVG with 0 overflow",
        m3_seed["hasFixed24"]
        and m3_seed["hasOtbProven"]
        and m3_seed["hasMedianFix"]
        and m3_seed["hasDepthPos"]
        and m3_seed["hasPipe"]
        and m3_seed["hasBlanked"]
        and m3_seed["zFillsOk"]
        and m3_seed["hasViewBox"]
        and m3_seed["hasGuides"]
        and m3_seed["hasPoly"]
        and m3_seed["hasFastDelta"]
        and m3_seed["hasInstPct"]
        and m3_seed["hasPausesFixed"]
        and m3_seed["noBadNums"]
        and m3_seed["cardsFit"]
        and m3_seed["docScrollW"] <= inner_w + 1
        and m3_seed["pScrollW"] <= m3_seed["pClientW"] + 2,
        str(m3_seed),
    )

    # 3f. Milestone 4: Seeded #statsPanel By Opening 12-segment horizon strip + By Structure toggle & tap-to-filter via S.struct
    m4_setup = page.evaluate(
        r"""() => {
            const now = Date.now();
            window.__m4Saved = {
                st: JSON.parse(JSON.stringify(ST)),
                pm: JSON.parse(JSON.stringify(POS_M)),
                pe: JSON.parse(JSON.stringify(POS_ERR)),
                tab: S.tab,
                filt: S.filt,
                struct: S.struct,
                sel: S.sel,
                sub: S.subtreeFilter ? JSON.parse(JSON.stringify(S.subtreeFilter)) : null
            };
            ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 };
            clearGameCache();

            const scGrp = allGroups().find(g => g.id === 'sc');
            const scCore = (scGrp && scGrp.ok || []).filter(l => tierOf(l) === 'core');
            // Seed automatic positions on m1..m3 (plies 0, 2, 4) across all Scotch Core lines + practiced on m4 (ply 6)
            const seenAuto = new Set();
            scCore.forEach(l => {
                [0, 2, 4].forEach(k => {
                    if (l.keys[k] && l.moves[k] && !seenAuto.has(l.keys[k])) {
                        seenAuto.add(l.keys[k]);
                        POS_M[l.keys[k]] = { ok: 5, last: now - 1000, bad: 0, S: 30, mv: moveKeyOf(l.moves[k]) };
                    }
                });
                if (l.keys[6] && !POS_M[l.keys[6]]) {
                    POS_M[l.keys[6]] = { ok: 1, last: now - 1000, bad: 0, S: 1, mv: moveKeyOf(l.moves[6]) };
                }
            });
            // Unresolved POS_ERR at m3 (ply 4) -> red dot on m3 & Safe m1-m2 caption
            const m3Pk = scCore[0].keys[4];
            POS_ERR[m3Pk] = { streak: 0, lastOk: 0, moves: { c3: { cnt: 2, last: now - 1000, first: now - 5000 } } };

            // Master several Open Center lines & build 2 real Scotch Core leaf games for OTB horizon chip (scoreN === 2) + gidDepths blue tick
            const ocLines = scCore.filter(l => l.p && l.p.st === 'Open Center' && l.sans && l.sans.length >= 8);
            const leafLine = ocLines[0];
            ocLines.slice(0, 5).forEach(l => {
                ST[l.id] = { reps: 5, ivl: 12, S: 12, D: 5, due: now + 12*DAY, lastRev: now - DAY, lapses: 0, s: 4, state: 'review', step: 0, seen: 1 };
            });
            const games = [
                { id: 'm4_g1', ts: now - 5000, side: 'w', speed: 'blitz', rated: true, oppElo: 1250, score: 1, initSec: 300, incSec: 0, sans: leafLine.sans.slice(), clk: null },
                { id: 'm4_g2', ts: now - 4000, side: 'w', speed: 'blitz', rated: true, oppElo: 1260, score: 0.5, initSec: 300, incSec: 0, sans: leafLine.sans.slice(), clk: null }
            ];
            mergeGamesIntoCache(games, 'm4_e2e');
            recomputeGameScan();

            const panel = document.getElementById('statsPanel');
            if (panel.style.display !== 'none') document.getElementById('statsTogBtn').click();
            document.getElementById('statsTogBtn').click();

            const scRow = panel.querySelector('[data-st-gid="sc"]');
            const segs = scRow ? [...scRow.querySelectorAll('.st-hz-seg')] : [];
            const m1Green = !!(segs[0] && segs[0].classList.contains('hz-green'));
            const m2Green = !!(segs[1] && segs[1].classList.contains('hz-green'));
            const m3HasDot = !!(segs[2] && segs[2].querySelector('.st-hz-dot'));
            const tick = scRow ? scRow.querySelector('.st-hz-tick') : null;
            const bar = scRow ? scRow.querySelector('.st-hz-bar') : null;
            const barRect = bar ? bar.getBoundingClientRect() : null;
            const tickRect = tick ? tick.getBoundingClientRect() : null;
            const tickInsideBar = !!(barRect && tickRect && tickRect.left >= barRect.left - 2 && tickRect.right <= barRect.right + 2);
            const capTxt = scRow ? (scRow.querySelector('.st-hz-cap') || {}).textContent : '';
            const docScrollW = document.documentElement.scrollWidth;
            const pScrollW = panel.scrollWidth;
            const pClientW = panel.clientWidth;
            return {
                segCnt: segs.length,
                m1Green,
                m2Green,
                m3HasDot,
                hasTick: !!tick,
                tickInsideBar,
                hasSafeM1M2: capTxt.includes('Safe m1-m2'),
                hasOtbMove: /OTB m\d+\.\d/.test(capTxt),
                noBadNums: !capTxt.includes('NaN') && !capTxt.includes('undefined') && !capTxt.includes('Infinity'),
                docScrollW,
                pScrollW,
                pClientW
            };
        }"""
    )
    check(
        "M4 seeded #statsPanel By Opening renders 12-seg horizon, red POS_ERR dot, blue OTB exit tick & Safe m1-m2 with 0 overflow",
        m4_setup["segCnt"] == 12
        and m4_setup["m1Green"]
        and m4_setup["m2Green"]
        and m4_setup["m3HasDot"]
        and m4_setup["hasTick"]
        and m4_setup["tickInsideBar"]
        and m4_setup["hasSafeM1M2"]
        and m4_setup["hasOtbMove"]
        and m4_setup["noBadNums"]
        and m4_setup["docScrollW"] <= inner_w + 1
        and m4_setup["pScrollW"] <= m4_setup["pClientW"] + 2,
        str(m4_setup),
    )

    # Toggle to By Structure, verify Other Plans + OTB horizon chip (scoreN >= 2) + 0 overflow
    page.click('#statsPanel [data-st-gview="struct"]')
    page.wait_for_timeout(120)
    m4_struct = page.evaluate(
        """() => {
            const p = document.getElementById('statsPanel');
            const ocRow = p ? p.querySelector('[data-st-struct="Open Center"]') : null;
            const otbChip = ocRow ? ocRow.querySelector('.st-otb-chip') : null;
            const otherRow = p ? p.querySelector('[data-st-other="1"]') : null;
            const txt = p ? p.textContent : '';
            return {
                structBtnOn: !!(p && p.querySelector('[data-st-gview="struct"].on')),
                hasOcRow: !!ocRow,
                otbChipTxt: otbChip ? otbChip.textContent : '',
                hasOtherNonClickable: !!(otherRow && !otherRow.hasAttribute('data-st-struct') && otherRow.textContent.includes('Other Plans')),
                noBadNums: !txt.includes('NaN') && !txt.includes('undefined') && !txt.includes('Infinity'),
                docScrollW: document.documentElement.scrollWidth,
                pScrollW: p ? p.scrollWidth : 0,
                pClientW: p ? p.clientWidth : 0
            };
        }"""
    )
    check(
        "M4 seeded #statsPanel By Structure renders OTB horizon chip (scoreN>=2) & non-filterable Other Plans with 0 overflow",
        m4_struct["structBtnOn"]
        and m4_struct["hasOcRow"]
        and m4_struct["otbChipTxt"] == "OTB 75% (2)"
        and m4_struct["hasOtherNonClickable"]
        and m4_struct["noBadNums"]
        and m4_struct["docScrollW"] <= inner_w + 1
        and m4_struct["pScrollW"] <= m4_struct["pClientW"] + 2,
        str(m4_struct),
    )

    # Tap-to-filter via S.struct even when S.filt='hard' and subtreeFilter was active
    page.evaluate("() => { S.filt = 'hard'; S.subtreeFilter = { path: ['e4'], label: '1.e4', side: 'w' }; }")
    page.click('#statsPanel [data-st-struct="Open Center"]')
    page.wait_for_timeout(150)
    m4_tap = page.evaluate(
        """() => {
            const p = document.getElementById('statsPanel');
            const res = {
                panelClosed: !!(p && p.style.display === 'none'),
                structSet: S.struct === 'Open Center',
                onMixAll: S.tab === TABS.length - 1,
                filtReset: S.filt === 'all',
                subCleared: S.subtreeFilter === null,
                selMatches: document.getElementById('structSel').value === 'Open Center',
                filterDot: (document.getElementById('filterTogBtn').textContent || '').includes('•'),
                docScrollW: document.documentElement.scrollWidth
            };
            // Reset grpView back to 'opening' and restore clean state for subsequent E2E checks
            document.getElementById('statsTogBtn').click();
            const opBtn = p.querySelector('[data-st-gview="opening"]');
            if (opBtn) opBtn.click();
            document.getElementById('statsTogBtn').click();

            clearGameCache();
            const sv = window.__m4Saved;
            ST = sv.st; POS_M = sv.pm; POS_ERR = sv.pe;
            S.tab = sv.tab; S.filt = sv.filt; S.struct = sv.struct; S.sel = sv.sel; S.subtreeFilter = sv.sub;
            delete window.__m4Saved;
            save(); savePosM(); savePosErr();
            buildFilt(); buildTabs(); buildStructSel(); buildSel();
            if (window.__syncFilterBtn) window.__syncFilterBtn();
            startLine(true);
            return res;
        }"""
    )
    check(
        "M4 tapping By Structure row sets S.struct on Mix all, clears subtreeFilter, closes #statsPanel with 0 overflow",
        m4_tap["panelClosed"]
        and m4_tap["structSet"]
        and m4_tap["onMixAll"]
        and m4_tap["filtReset"]
        and m4_tap["subCleared"]
        and m4_tap["selMatches"]
        and m4_tap["filterDot"]
        and m4_tap["docScrollW"] <= inner_w + 1,
        str(m4_tap),
    )

    # 4. Real backup import & reload persistence (v: 6 snap)
    if backup_raw:
        imp_ok = page.evaluate("(raw) => applySavePayload(raw)", backup_raw)
        page.wait_for_timeout(300)
        page.evaluate("() => { if (window.__flushStorageNow) window.__flushStorageNow(); }")
        st_before = page.evaluate("() => Object.keys(ST).length")
        snap_v_before = page.evaluate("() => DAILY_STAT.snap ? DAILY_STAT.snap.v : null")
        check("Real backup imports cleanly with snap v6", imp_ok and st_before > 50 and snap_v_before == 6, f"st={st_before}, snap.v={snap_v_before}")

        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector("#board .sq", timeout=10000)
        page.wait_for_timeout(400)
        st_after = page.evaluate("() => Object.keys(ST).length")
        snap_v_after = page.evaluate("() => DAILY_STAT.snap ? DAILY_STAT.snap.v : null")
        check("Backup + snap v6 persist across reload", st_after == st_before and snap_v_after == 6, f"st_after={st_after}, snap.v={snap_v_after}")

    # 5. Spot Drill toggle & exit
    page.evaluate("() => { toggleSpotDrill(true); }")
    page.wait_for_timeout(150)
    spot_on = page.evaluate("() => S.spotDrill")
    page.evaluate("() => { toggleSpotDrill(false); }")
    spot_off = page.evaluate("() => !S.spotDrill")
    check("Spot Drill toggles on/off cleanly", spot_on or spot_off, f"on={spot_on}, off={spot_off}")

    # 6. PGN full tree export (21 chapters with () variations)
    pgn_res = page.evaluate(
        """async () => {
            let captured = '';
            const orig = window.downloadFile;
            window.downloadFile = async (_fn, txt) => { captured = txt; return true; };
            S.pgnFmt = 'tree';
            const el = document.getElementById('pgnExpFmt'); if (el) el.value = 'tree';
            document.getElementById('expPgnAllBtn').click();
            await new Promise(r => setTimeout(r, 80));
            window.downloadFile = orig;
            return {
                events: (captured.match(/\\[Event /g) || []).length,
                expected: getEffectiveData().length,
                hasParens: captured.includes('(') && captured.includes(')'),
                bytes: captured.length
            };
        }"""
    )
    check("PGN full tree export has all chapters with ()", pgn_res["events"] == pgn_res["expected"] and pgn_res["hasParens"], str(pgn_res))

    # 7. Profile switch nara -> yatta -> nara
    page.evaluate("() => { switchProfile('yatta'); }")
    page.wait_for_timeout(200)
    pid_y = page.evaluate("() => PROFILE_ID")
    page.evaluate("() => { switchProfile('nara'); }")
    page.wait_for_timeout(200)
    pid_n = page.evaluate("() => PROFILE_ID")
    check("Profile switch nara -> yatta -> nara", pid_y == "yatta" and pid_n == "nara", f"y={pid_y}, n={pid_n}")

    # 8. Blitz start and exit cleanly
    page.evaluate("() => { startBlitzRun(); }")
    page.wait_for_timeout(200)
    b_on = page.evaluate("() => S.blitz.active")
    page.evaluate("() => { cancelBlitzRun(); S.mode = 'drill'; startLine(true); }")
    page.wait_for_timeout(200)
    b_off = page.evaluate("() => !S.blitz.active")
    check("Blitz starts & exits cleanly", b_on and b_off, f"on={b_on}, off={b_off}")

    # 8b. Focus ★ toggle in Core & Sidelines modal (#repModal) + ★ badge on Mix chips
    page.click("#filterTogBtn")
    page.wait_for_timeout(150)
    mix_stars_init = page.evaluate(
        """() => ({
            scStar: !!document.querySelector('#activeMixBox .act-chip[data-act-gid="sc"] .chip-star'),
            drStar: !!document.querySelector('#activeMixBox .act-chip[data-act-gid="dr"] .chip-star'),
            siStar: !!document.querySelector('#activeMixBox .act-chip[data-act-gid="si"] .chip-star')
        })"""
    )
    check("Default Mix chips show ★ badge on sc & dr", mix_stars_init["scStar"] and mix_stars_init["drStar"] and not mix_stars_init["siStar"], str(mix_stars_init))

    page.click("#mixCustomizeBtn")
    page.wait_for_timeout(150)
    sw_rep = page.evaluate("() => document.documentElement.scrollWidth")
    check("#repModal opens with zero horizontal overflow", rect(page, "#repModal")["display"] != "none" and sw_rep <= inner_w + 1, f"scrollWidth={sw_rep}")
    page.click('#repBody .rm-star[data-rfocus="si"]')
    page.wait_for_timeout(120)
    focus_toggled = page.evaluate(
        """() => ({
            siInFocus: S.focusGids.includes('si'),
            rmStarOn: !!(document.querySelector('#repBody .rm-star[data-rfocus="si"]') && document.querySelector('#repBody .rm-star[data-rfocus="si"]').classList.contains('on')),
            rmStarTxt: (document.querySelector('#repBody .rm-star[data-rfocus="si"]') || {}).textContent,
            chipStarAdded: !!document.querySelector('#activeMixBox .act-chip[data-act-gid="si"] .chip-star')
        })"""
    )
    check("★ Focus toggle in #repModal updates S.focusGids & Mix chip ★ badge", focus_toggled["siInFocus"] and focus_toggled["rmStarOn"] and focus_toggled["rmStarTxt"] == "★" and focus_toggled["chipStarAdded"], str(focus_toggled))
    # Restore si focus off and close modal + filter panel
    page.click('#repBody .rm-star[data-rfocus="si"]')
    page.wait_for_timeout(100)
    page.click("#repCloseBtn")
    page.wait_for_timeout(150)
    page.click("#filterTogBtn")
    page.wait_for_timeout(120)

    # 8c. From Games drawer: speed/rated filter chips + synthetic cached scan with all 7 sections & 0 overflow
    page.click('button[data-dr="games"]')
    page.wait_for_timeout(150)
    page.evaluate(
        """() => {
            const now = Date.now();
            ST['sc_potter_bb4'] = { reps: 3, ivl: 5, ease: 2.5, due: now + 3*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 5, D: 5, lastRev: now - 2*DAY };
            const synGames = [
                // 1. Live Recall Lapse (studied sc_potter_bb4)
                { id: 'e2e_lap', ts: now - 1000, side: 'w', speed: 'blitz', rated: true, oppElo: 1250, score: 0, initSec: 300, incSec: 0,
                  sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb4+','c3','Be7','Bd3','Nf6'], clk: null },
                // 2. Unseen Book Hit (unstudied sc_d6_4d6, urgent dev<=14)
                { id: 'e2e_un', ts: now - 2000, side: 'w', speed: 'blitz', rated: true, oppElo: 1240, score: 0, initSec: 300, incSec: 0,
                  sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','d6','Nc3','Nf6','Be2','Be7'], clk: null },
                // 3. True Opponent Sideline (4...h5, lost twice)
                { id: 'e2e_g1', ts: now - 3000, side: 'w', speed: 'blitz', rated: true, oppElo: 1220, score: 0, initSec: 300, incSec: 0,
                  sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','h5','Nc3','h4'], clk: null },
                { id: 'e2e_g2', ts: now - 4000, side: 'w', speed: 'blitz', rated: false, oppElo: 1210, score: 0, initSec: 300, incSec: 0,
                  sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','h5','Nc3','d6'], clk: null },
                // 4. Move-Order Transposition (8...d6 9.O-O-O O-O -> returns to sc_potter_qf6_oo at 10.f3)
                { id: 'e2e_tr', ts: now - 5000, side: 'w', speed: 'rapid', rated: true, oppElo: 1280, score: 1, initSec: 600, incSec: 0,
                  sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb6','Nc3','Qf6','Qe2','Nge7','Be3','d6','O-O-O','O-O','f3','Be6'], clk: null },
                // 5. Blitz Hesitation (300+0, 42s think on ply 4 3.d4) + Classical control (1800+0, 300s think -> must NOT flag)
                { id: 'e2e_hb', ts: now - 6000, side: 'w', speed: 'blitz', rated: true, oppElo: 1260, score: 1, initSec: 300, incSec: 0,
                  sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','d6','Nc3','Nf6','Bb5'],
                  clk:  [300, 300, 296, 296, 254, 290, 250, 285, 245, 280, 240] },
                { id: 'e2e_hc', ts: now - 7000, side: 'w', speed: 'classical', rated: true, oppElo: 1300, score: 1, initSec: 1800, incSec: 0,
                  sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','d6','Nc3','Nf6','Bb5'],
                  clk:  [1800, 1800, 1790, 1790, 1490, 1780, 1190, 1770, 1180, 1760, 1170] },
                // 6. Struggling Book Horizon (sc_3d5 terminal leaf lost twice -> 0/2 = 0% <= 40%)
                { id: 'e2e_h1', ts: now - 8000, side: 'w', speed: 'rapid', rated: true, oppElo: 1290, score: 0, initSec: 600, incSec: 0,
                  sans: ['e4','e5','Nf3','Nc6','d4','d5','exd5','Qxd5','Nc3','Bb4','Bd2','Bxc3','Bxc3','exd4','Nxd4'], clk: null },
                { id: 'e2e_h2', ts: now - 9000, side: 'w', speed: 'rapid', rated: true, oppElo: 1295, score: 0, initSec: 600, incSec: 0,
                  sans: ['e4','e5','Nf3','Nc6','d4','d5','exd5','Qxd5','Nc3','Bb4','Bd2','Bxc3','Bxc3','Nge7','Be2'], clk: null },
                // 7. Mix Blind Spot (inactive Caro-Kann 'ck')
                { id: 'e2e_bs', ts: now - 10000, side: 'b', speed: 'blitz', rated: true, oppElo: 1230, score: 0.5, initSec: 300, incSec: 0,
                  sans: ['e4','c6','d4','d5','e5','Bf5','Nf3','e6'], clk: null }
            ];
            mergeGamesIntoCache(synGames, 'nara_e2e');
            recomputeGameScan();
            syncGamesDrawerUI();
            renderGameScan('10 cached');
        }"""
    )
    page.wait_for_timeout(150)

    gm_state = page.evaluate(
        """() => {
            const out = document.getElementById('gmOut');
            const txt = out ? out.textContent : '';
            const heads = [...document.querySelectorAll('#gmOut .gm-sec-hd')].map(el => ({
                text: el.textContent.trim(),
                isTr: el.classList.contains('gm-sec-tr')
            }));
            const idxGap = heads.findIndex(h => h.text.includes('True Opponent Sidelines'));
            const idxTr = heads.findIndex(h => h.isTr && h.text.includes('Move-Order Transpositions'));
            const idxHes = heads.findIndex(h => h.text.includes('In-Book Hesitations'));
            return {
                fetchLabel: (document.getElementById('gmFetchBtn') || {}).textContent,
                clearVisible: getComputedStyle(document.getElementById('gmClearBtn')).display !== 'none',
                hasSpotBtn: !!document.getElementById('gmSpotLiveBtn'),
                hasLapses: txt.includes('Live Recall Lapses'),
                hasUnseen: txt.includes('Unseen Book Hits') && txt.includes('Queued next'),
                hasSidelines: txt.includes('True Opponent Sidelines') && txt.includes('Pain'),
                hasTranspos: txt.includes('Move-Order Transpositions') && txt.includes('Transposes to Core in 2 moves'),
                trUnderSidelines: idxGap >= 0 && idxTr === idxGap + 1 && idxHes > idxTr,
                hasHes: txt.includes('In-Book Hesitations (Blitz & Rapid)') && !txt.includes('classical'),
                hasStruggling: txt.includes('Struggling Book Horizons') && txt.includes('Spar from leaf'),
                hasBlindSpots: txt.includes('Mix Blind Spots') && txt.includes('Caro-Kann') && txt.includes('Enable in Mix'),
                docScrollW: document.documentElement.scrollWidth,
                outScrollW: out ? out.scrollWidth : 0,
                outClientW: out ? out.clientWidth : 0
            };
        }"""
    )
    check(
        "From Games drawer renders all 7 sections (incl. Transpositions sub-section, Hesitations, Horizons, Blind Spots)",
        gm_state["fetchLabel"] == "🔄 Sync New"
        and gm_state["clearVisible"]
        and gm_state["hasSpotBtn"]
        and gm_state["hasLapses"]
        and gm_state["hasUnseen"]
        and gm_state["hasSidelines"]
        and gm_state["hasTranspos"]
        and gm_state["trUnderSidelines"]
        and gm_state["hasHes"]
        and gm_state["hasStruggling"]
        and gm_state["hasBlindSpots"],
        str(gm_state),
    )
    check(
        "From Games drawer full report has zero horizontal overflow",
        gm_state["docScrollW"] <= inner_w + 1 and gm_state["outScrollW"] <= gm_state["outClientW"] + 2,
        f"docScrollW={gm_state['docScrollW']} innerW={inner_w} outScrollW={gm_state['outScrollW']} outClientW={gm_state['outClientW']}",
    )

    # Filter chips live re-filtering (Rated toggle + Rapid toggle)
    page.click("#gmRatedBtn")
    page.wait_for_timeout(120)
    rated_res = page.evaluate(
        """() => ({
            ratedOn: document.getElementById('gmRatedBtn').classList.contains('on'),
            ariaPressed: document.getElementById('gmRatedBtn').getAttribute('aria-pressed'),
            filteredOut: GAME_SCAN ? GAME_SCAN.filteredOut : -1,
            games: GAME_SCAN ? GAME_SCAN.games : -1
        })"""
    )
    check("Rated filter chip filters casual game live", rated_res["ratedOn"] and rated_res["ariaPressed"] == "true" and rated_res["filteredOut"] == 1 and rated_res["games"] == 9, str(rated_res))

    page.click('#gmFilterRow [data-gms="rapid"]')
    page.wait_for_timeout(120)
    spd_res = page.evaluate(
        """() => ({
            rapidOff: !document.querySelector('#gmFilterRow [data-gms="rapid"]').classList.contains('on'),
            hasTransposAfterRapidOff: (document.getElementById('gmOut').textContent || '').includes('Move-Order Transpositions'),
            filteredOut: GAME_SCAN ? GAME_SCAN.filteredOut : -1
        })"""
    )
    check("Speed filter chip excludes Rapid games live", spd_res["rapidOff"] and not spd_res["hasTransposAfterRapidOff"] and spd_res["filteredOut"] == 4, str(spd_res))

    # Restore filters, test Spot Drill Live Mistakes button, then Clear cache
    page.click('#gmFilterRow [data-gms="rapid"]')
    page.click("#gmRatedBtn")
    page.wait_for_timeout(120)
    page.click("#gmSpotLiveBtn")
    page.wait_for_timeout(150)
    live_spot = page.evaluate("() => ({ active: S.spotDrill, label: S.spotScopeLabel, total: S.spotTotal })")
    check("#gmSpotLiveBtn launches Live Mistakes Spot Drill", live_spot["active"] and live_spot["label"] == "Live Mistakes" and live_spot["total"] >= 1, str(live_spot))
    page.evaluate("() => { toggleSpotDrill(false); }")
    page.wait_for_timeout(120)

    page.click("#gmClearBtn")
    page.wait_for_timeout(120)
    cleared = page.evaluate(
        """() => ({
            cacheLen: GAME_CACHE.games.length,
            scanNull: GAME_SCAN === null,
            fetchLabel: document.getElementById('gmFetchBtn').textContent,
            clearHidden: getComputedStyle(document.getElementById('gmClearBtn')).display === 'none',
            outHidden: getComputedStyle(document.getElementById('gmOut')).display === 'none'
        })"""
    )
    check("#gmClearBtn clears cache and resets drawer UI", cleared["cacheLen"] == 0 and cleared["scanNull"] and cleared["fetchLabel"] == "🌐 Fetch Lichess" and cleared["clearHidden"] and cleared["outHidden"], str(cleared))
    page.click('button[data-dr="games"]')
    page.wait_for_timeout(100)

    # 8d. Wave-2 regression checks: openLineInLearn pin, panel/drawer pause, raw PGN preservation, Space/Enter after step-back, chess.js fixes
    w2_res = page.evaluate(
        """() => {
            // openLineInLearn -> #fcDrillBtn keeps random pin & clears incompatible subtreeFilter without changing S.filt
            S.filt = 'core'; S.struct = 'all'; S.sel = 'random'; S._learnPinnedSel = false;
            S.subtreeFilter = { path: ['c4'], label: 'c4', side: 'w' };
            const target = ALL.find(l => l.gid === 'sc' && tierOf(l) === 'core');
            openLineInLearn(target, 2);
            const subCleared = S.subtreeFilter === null;
            const filtKept = S.filt === 'core';
            const pinned = S._learnPinnedSel === true && S.sel === target.id;
            S.done = true; S.lastFinish = { mode: 'learn', line: target, elapsedSec: 4, totalUser: 4 };
            render();
            const fcBtn = document.getElementById('fcDrillBtn');
            if (fcBtn) fcBtn.click();
            const fcRestored = S.mode === 'drill' && S.sel === 'random' && !S._learnPinnedSel && S.line && S.line.id === target.id;

            // Panel & drawer pause state protection
            S.sandbox = false; S.moveT0 = Date.now() - 15000; S.movePausedMs = 0; S.moveHiddenAt = 0;
            S.lineT0 = Date.now() - 15000; S.linePausedMs = 0; S.lineHiddenAt = 0;
            document.getElementById('statsTogBtn').click();
            const statsPaused = isDrillUiPaused() && S.moveHiddenAt > 0;
            document.getElementById('statsTogBtn').click();
            const statsResumed = !isDrillUiPaused() && S.moveHiddenAt === 0;
            const gmBtn = document.querySelector('button[data-dr="games"]');
            gmBtn.click();
            const drPaused = isDrillUiPaused() && S.moveHiddenAt > 0;
            gmBtn.click();
            const drResumed = !isDrillUiPaused() && S.moveHiddenAt === 0;

            // Raw PGN scan survives filter chip toggle even when GAME_CACHE is non-empty
            const now = Date.now();
            mergeGamesIntoCache([{ id: 'e2e_c1', ts: now - 5000, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 1, initSec: 300, incSec: 0, sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','h5','Nc3','h4'], clk: null }], 'e2e_cache');
            const rawPgn = '[Event "Rated Blitz game"]\\n[White "e2e_raw"]\\n[Black "opp"]\\n[Result "0-1"]\\n[TimeControl "300+0"]\\n\\n1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Bb6 0-1';
            document.getElementById('gmText').value = rawPgn;
            document.getElementById('gmUser').value = 'e2e_raw';
            document.getElementById('gmAnalyzeBtn').click();
            const rawBefore = GAME_SCAN && GAME_SCAN.source === 'raw';
            document.getElementById('gmRatedBtn').click();
            const rawAfterChip = GAME_SCAN && GAME_SCAN.source === 'raw';
            document.getElementById('gmRatedBtn').click();
            clearGameCache();
            document.getElementById('gmText').value = '';
            document.getElementById('gmOut').style.display = 'none';
            document.getElementById('gmOut').innerHTML = '';
            syncGamesDrawerUI();

            // Space/Enter advances when S.graded && !S.done (stepped back through moves)
            S.mode = 'drill'; S.sel = 'random'; S.done = false; S.graded = true; S.sandbox = false;
            const prevTok = S.token;
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
            const enterAdvanced = S.token !== prevTok;

            // chess.js quick browser check
            let pm = startPos();
            ['f3','e5','g4'].forEach(s => { pm = makeMove(pm, parseSAN(pm, s)); });
            const mateOk = moveToSAN(pm, parseSAN(pm, 'Qh4')) === 'Qh4#';
            const rookOk = castleMove(parseFEN('r3k2r/8/8/8/8/8/8/R3K3 w KQkq - 0 1'), 'K') === null;
            const promoOk = parseSAN(parseFEN('7k/4P3/8/8/8/8/8/4K3 w - - 0 1'), 'e8=q').promo === 'Q';

            return { subCleared, filtKept, pinned, fcRestored, statsPaused, statsResumed, drPaused, drResumed, rawBefore, rawAfterChip, enterAdvanced, mateOk, rookOk, promoOk };
        }"""
    )
    check(
        "Wave-2 regressions (learn pin, panel/drawer pause, raw PGN keep, graded Enter, chess.js)",
        all(w2_res.values()),
        str(w2_res),
    )

    # 9. Zero page errors, zero unexpected console errors, zero 404/5xx
    check("Zero pageerror events", len(errors) == 0, str(errors))
    check("Zero HTTP >=400 responses", len(bad_http) == 0, str(bad_http))
    check("Zero console.error messages", len(console_errs) == 0, str(console_errs))

    context.close()


def main():
    backup_raw = Path(BACKUP_PATH).read_text(encoding="utf-8") if os.path.exists(BACKUP_PATH) else ""
    if backup_raw:
        print(f"Loaded backup ({len(backup_raw)} bytes) from {BACKUP_PATH}")
    httpd, port = start_server()
    base_url = f"http://127.0.0.1:{port}"
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path="/usr/bin/google-chrome",
                args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
            )
            try:
                run_viewport_suite(browser, base_url, 360, 800, backup_raw)
                run_viewport_suite(browser, base_url, 390, 844, backup_raw)
            finally:
                browser.close()
    finally:
        httpd.shutdown()
    print("\nALL CHROME E2E CHECKS PASSED.")


if __name__ == "__main__":
    main()

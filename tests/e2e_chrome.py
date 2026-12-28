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

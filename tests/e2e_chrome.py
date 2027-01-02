#!/usr/bin/env python3
"""Headless Chrome E2E verification for Opening Reps across 6 phone, tablet & landscape viewports."""

import functools
import http.server
import json
import os
import re
import socketserver
import sys
import threading
from pathlib import Path
from playwright.sync_api import sync_playwright

WWW_DIR = os.environ.get("OPENING_REPS_WWW", str(Path(__file__).resolve().parent.parent / "assets" / "www"))
BACKUP_PATH = os.environ.get("OPENING_REPS_BACKUP") or str(Path(__file__).resolve().parent / "fixtures" / "progress-v37-day2b.json")


def load_app_csp():
    java_path = Path(__file__).resolve().parent.parent / "src" / "com" / "nara" / "openingreps" / "MainActivity.java"
    src = java_path.read_text(encoding="utf-8")
    m = re.search(r'static\s+final\s+String\s+APP_CSP\s*=\s*((?:"[^"]*"\s*\+?\s*)+);', src, re.S)
    if not m:
        raise RuntimeError("Could not extract MainActivity.APP_CSP")
    csp = "".join(re.findall(r'"([^"]*)"', m.group(1)))
    for req in ("default-src 'self'", "worker-src 'self' blob:", "form-action 'none'", "frame-ancestors 'none'"):
        if req not in csp:
            raise RuntimeError(f"APP_CSP missing required directive {req!r}: {csp!r}")
    return csp


APP_CSP = load_app_csp()

MIME_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".mjs": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".wasm": "application/wasm",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".ico": "image/x-icon",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".woff2": "font/woff2",
    ".mp3": "audio/mpeg",
    ".wav": "audio/wav",
    ".ogg": "audio/ogg",
    ".txt": "text/plain; charset=utf-8",
    ".pgn": "text/plain; charset=utf-8",
}


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def guess_type(self, path):
        ext = Path(path).suffix.lower()
        if ext in MIME_TYPES:
            return MIME_TYPES[ext]
        return super().guess_type(path)

    def end_headers(self):
        self.send_header("Content-Security-Policy", APP_CSP)
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()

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


def attach_lichess_blocker(page, lichess_api_reqs):
    def _block(route):
        if route.request.url not in lichess_api_reqs:
            lichess_api_reqs.append(route.request.url)
        route.abort()

    page.route("**/lichess.org/api/**", _block)
    page.route("**/api.chess.com/**", _block)
    page.on(
        "request",
        lambda r: lichess_api_reqs.append(r.url)
        if ("lichess.org/api" in r.url or "api.chess.com" in r.url) and r.url not in lichess_api_reqs
        else None,
    )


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


def run_viewport_suite(browser, base_url, vp_w, vp_h, backup_raw, failures=None):
    print(f"\n=== Chrome E2E Viewport {vp_w}x{vp_h} ===")
    errors = []
    bad_http = []
    console_errs = []
    req_failed = []
    lichess_api_reqs = []
    doc_headers = {}
    asset_mimes = {}

    context = browser.new_context(viewport={"width": vp_w, "height": vp_h}, accept_downloads=True)
    page = context.new_page()
    attach_lichess_blocker(page, lichess_api_reqs)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)

    def _on_response(r):
        if r.status >= 400:
            bad_http.append(f"{r.status} {r.url}")
        if r.url == base_url + "/index.html":
            doc_headers.update({k.lower(): v for k, v in r.headers.items()})
        elif r.url.startswith(base_url + "/") and r.url.endswith(".js"):
            asset_mimes["js"] = r.headers.get("content-type", "")
        elif r.url.startswith(base_url + "/") and r.url.endswith(".css"):
            asset_mimes["css"] = r.headers.get("content-type", "")

    page.on("response", _on_response)
    page.on("requestfailed", lambda r: req_failed.append(f"{r.url}: {r.failure}") if r.url.startswith(base_url) else None)
    page.on("dialog", lambda d: d.accept())

    page.goto(base_url + "/index.html", wait_until="domcontentloaded")
    page.wait_for_selector("#board .sq", timeout=10000)
    page.wait_for_timeout(400)

    def check(name, cond, detail=""):
        if cond:
            print(f"  PASS: {name}" + (f" ({detail})" if detail else ""))
        else:
            msg = f"FAIL [{vp_w}x{vp_h}] {name}: {detail}"
            if failures is not None:
                print(f"  {msg}")
                failures.append(msg)
            else:
                raise AssertionError(msg)

    # Fresh-launch #profileModal check (visible, paused, 86vh cap & scroll, welcome pick, #profCloseBtn & Escape)
    pm_fresh = page.evaluate(
        """() => {
            const m = document.getElementById('profileModal');
            const card = m ? m.querySelector('.modal-card') : null;
            const r = card ? card.getBoundingClientRect() : null;
            let scrolledOk = true;
            if (card && card.scrollHeight > card.clientHeight + 2) {
                card.scrollTop = card.scrollHeight;
                scrolledOk = card.scrollTop > 0;
                card.scrollTop = 0;
            }
            const cs = card ? getComputedStyle(card) : null;
            return {
                visible: !!(m && m.style.display !== 'none' && getComputedStyle(m).display !== 'none'),
                paused: typeof isDrillUiPaused === 'function' ? isDrillUiPaused() : false,
                cardOvfY: cs ? cs.overflowY : '',
                cardH: r ? r.height : 0,
                innerH: window.innerHeight,
                scrolledOk,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    check(
        "Fresh-launch #profileModal visible, pauses drill, capped at ~86vh/scrollable & 0 overflow",
        pm_fresh["visible"]
        and pm_fresh["paused"]
        and pm_fresh["cardOvfY"] == "auto"
        and pm_fresh["cardH"] <= pm_fresh["innerH"] * 0.88 + 2
        and pm_fresh["scrolledOk"]
        and pm_fresh["sw"] <= pm_fresh["iw"] + 1,
        str(pm_fresh),
    )
    if pm_fresh["visible"]:
        page.click('#profList [data-pid="nara"]')
        page.wait_for_timeout(150)
    pm_dismiss = page.evaluate(
        """() => {
            const m = document.getElementById('profileModal');
            return { hiddenAfterPick: !!(m && m.style.display === 'none'), unpausedAfterPick: typeof isDrillUiPaused === 'function' ? !isDrillUiPaused() : true };
        }"""
    )
    page.click("#profileBtn")
    page.wait_for_timeout(100)
    pm_reopen_paused = page.evaluate("() => isDrillUiPaused()")
    page.click("#profCloseBtn")
    page.wait_for_timeout(100)
    pm_close_ok = page.evaluate("() => document.getElementById('profileModal').style.display === 'none' && !isDrillUiPaused()")
    page.click("#profileBtn")
    page.wait_for_timeout(100)
    page.keyboard.press("Escape")
    page.wait_for_timeout(100)
    pm_esc_ok = page.evaluate("() => document.getElementById('profileModal').style.display === 'none' && !isDrillUiPaused()")
    check(
        "#profileModal dismisses via welcome pick, #profCloseBtn, and Escape",
        pm_dismiss["hiddenAfterPick"] and pm_dismiss["unpausedAfterPick"] and pm_reopen_paused and pm_close_ok and pm_esc_ok,
        f"pick={pm_dismiss} reopenPaused={pm_reopen_paused} closeBtn={pm_close_ok} esc={pm_esc_ok}",
    )

    has_data_favicon = page.evaluate(
        """() => {
            const lk = document.querySelector('link[rel="icon"]');
            return !!(lk && lk.getAttribute('href') === 'data:,');
        }"""
    )
    check('<link rel="icon" href="data:,"> present', has_data_favicon, str(has_data_favicon))
    check(
        "H8-05 HTTP headers enforce MainActivity.APP_CSP + nosniff + accurate .js/.css MIME types",
        doc_headers.get("content-security-policy") == APP_CSP
        and "form-action 'none'" in doc_headers.get("content-security-policy", "")
        and "frame-ancestors 'none'" in doc_headers.get("content-security-policy", "")
        and doc_headers.get("x-content-type-options") == "nosniff"
        and asset_mimes.get("js", "").startswith("application/javascript")
        and asset_mimes.get("css", "").startswith("text/css"),
        f"csp={doc_headers.get('content-security-policy')!r} nosniff={doc_headers.get('x-content-type-options')!r} mimes={asset_mimes}",
    )

    is_short_landscape = vp_w >= 600 and vp_h <= 500 and vp_w > vp_h
    is_split = vp_w >= 720 or is_short_landscape
    is_phone_portrait = vp_w <= 440 and vp_h > vp_w

    # 1. Board squares, unmasked overflow-x, default hidden overlays, layout & header bounds
    sq_count = page.locator("#board .sq").count()
    check("Board renders 64 squares", sq_count == 64, f"count={sq_count}")

    ovf_modes = page.evaluate(
        """() => {
            const pick = (el) => el ? getComputedStyle(el).overflowX : null;
            return {
                html: pick(document.documentElement),
                body: pick(document.body),
                app: pick(document.getElementById('app'))
            };
        }"""
    )
    check(
        "Unmasked overflow-x on html, body, #app (not hidden/clip)",
        all(v not in ("hidden", "clip", None) for v in ovf_modes.values()),
        str(ovf_modes),
    )

    paused_defaults = page.evaluate(
        """() => {
            const ids = ['repModal', 'helpModal', 'workoutSheet', 'statsPanel', 'treePanel', 'filterPanel'];
            const out = {};
            for (const id of ids) {
                const el = document.getElementById(id);
                out[id] = !!el && el.style.display === 'none' && getComputedStyle(el).display === 'none';
            }
            return out;
        }"""
    )
    check(
        "All 6 isDrillUiPaused() overlays default to display:none",
        all(paused_defaults.values()),
        str(paused_defaults),
    )

    scroll_w = page.evaluate("() => document.documentElement.scrollWidth")
    inner_w = page.evaluate("() => window.innerWidth")
    inner_h = page.evaluate("() => window.innerHeight")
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

    # 1b. Adaptive layout mode (sticky 2-col split vs single-col) & above-the-fold checks
    layout_m = page.evaluate(
        """() => {
            const app = document.getElementById('app');
            const cb = document.querySelector('.col-board');
            const ci = document.querySelector('.col-info');
            const bw = document.getElementById('boardWrap');
            const db = document.getElementById('drillBtns');
            const mv = document.getElementById('moves');
            const r = (el) => {
                if (!el) return null;
                const b = el.getBoundingClientRect();
                return { left: b.left, top: b.top, right: b.right, bottom: b.bottom, width: b.width, height: b.height };
            };
            const appCs = getComputedStyle(app);
            const cbCs = getComputedStyle(cb);
            const cols = appCs.gridTemplateColumns ? appCs.gridTemplateColumns.trim().split(/\\s+/).filter(Boolean).length : 0;
            return {
                appDisplay: appCs.display,
                gridCols: cols,
                cbPos: cbCs.position,
                cb: r(cb),
                ci: r(ci),
                bw: r(bw),
                db: r(db),
                mv: r(mv),
                innerH: window.innerHeight
            };
        }"""
    )
    if is_split:
        check(
            "Sticky 2-col split shell active (right rail beside board)",
            layout_m["appDisplay"] == "grid"
            and layout_m["gridCols"] == 2
            and layout_m["cbPos"] == "sticky"
            and layout_m["ci"]["left"] >= layout_m["cb"]["right"] - 1,
            str(layout_m),
        )
    else:
        check(
            "Single-column shell active on portrait phone",
            layout_m["appDisplay"] != "grid" and layout_m["ci"]["top"] >= layout_m["cb"]["bottom"] - 2,
            str(layout_m),
        )

    if is_phone_portrait:
        check(
            "Above-the-fold: #boardWrap, #drillBtns & #moves fit within innerHeight",
            layout_m["bw"]["bottom"] <= inner_h + 1
            and layout_m["db"]["bottom"] <= inner_h + 1
            and layout_m["mv"]["bottom"] <= inner_h + 1,
            f"innerH={inner_h} bw.bot={layout_m['bw']['bottom']} db.bot={layout_m['db']['bottom']} mv.bot={layout_m['mv']['bottom']}",
        )
    elif (vp_w, vp_h) == (1024, 768) or is_short_landscape:
        check(
            "Above-the-fold: #boardWrap & #drillBtns fit within innerHeight",
            layout_m["bw"]["bottom"] <= inner_h + 1 and layout_m["db"]["bottom"] <= inner_h + 1,
            f"innerH={inner_h} bw.bot={layout_m['bw']['bottom']} db.bot={layout_m['db']['bottom']}",
        )

    # 1c. Boot touch-target floors (WCAG 2.5.8 >=24px everywhere; #drillBtns >=44px on portrait/tablet)
    tap_check = page.evaluate(
        """() => {
            const under24 = [];
            document.querySelectorAll('header button, #tabs button, .line-row button, .ctl-row button, #drillBtns button').forEach(el => {
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden') return;
                const r = el.getBoundingClientRect();
                if (r.width === 0 && r.height === 0) return;
                if (r.width < 23.5 || r.height < 23.5) {
                    under24.push({ id: el.id || el.className || el.textContent.trim(), w: r.width, h: r.height });
                }
            });
            const drillHeights = [...document.querySelectorAll('#drillBtns button')]
                .filter(el => getComputedStyle(el).display !== 'none')
                .map(el => ({ id: el.id || el.textContent.trim(), h: el.getBoundingClientRect().height }));
            return { under24, drillHeights };
        }"""
    )
    check("Boot interactive buttons meet WCAG 2.5.8 >=24x24px floor", len(tap_check["under24"]) == 0, str(tap_check["under24"]))
    min_drill_h = 31.5 if is_short_landscape else 43.5
    check(
        f"#drillBtns height >= {int(round(min_drill_h))}px",
        len(tap_check["drillHeights"]) >= 3 and all(x["h"] >= min_drill_h for x in tap_check["drillHeights"]),
        str(tap_check["drillHeights"]),
    )
    drill_4btn = page.evaluate(
        """() => {
            const savedLastWrong = S.lastWrong;
            const savedMode = S.mode;
            const savedDone = S.done;
            const savedSb = S.sandbox;
            const savedWo = S.workout;
            try {
                S.mode = 'drill'; S.done = false; S.sandbox = false; S.workout = null;
                S.lastWrong = { ply: S.ply, pos: S.pos, san: 'a3' };
                render();
                const db = document.getElementById('drillBtns');
                const dbR = db.getBoundingClientRect();
                const ids = ['hintBtn', 'checkWrongBtn', 'restartBtn', 'nextBtn'];
                const info = ids.map(id => {
                    const el = document.getElementById(id);
                    if (!el) return { id, missing: true };
                    const cs = getComputedStyle(el);
                    const r = el.getBoundingClientRect();
                    return {
                        id,
                        visible: cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0,
                        scrollW: el.scrollWidth,
                        clientW: el.clientWidth,
                        clipped: el.scrollWidth > el.clientWidth + 1,
                        right: r.right,
                        dbRight: dbR.right,
                        overflowsParent: r.right > dbR.right + 1
                    };
                });
                const chkVisible = !!(info.find(x => x.id === 'checkWrongBtn') || {}).visible;
                const rst = info.find(x => x.id === 'restartBtn') || {};
                const anyClipped = info.filter(x => !x.visible || x.clipped || x.overflowsParent);
                return { chkVisible, rstOk: !!(rst.visible && !rst.clipped && !rst.overflowsParent), anyClipped, info };
            } finally {
                S.lastWrong = savedLastWrong;
                S.mode = savedMode;
                S.done = savedDone;
                S.sandbox = savedSb;
                S.workout = savedWo;
                render();
            }
        }"""
    )
    check(
        "Wave 2a #restartBtn & all 4 #drillBtns buttons 0-clip with #checkWrongBtn visible",
        drill_4btn["chkVisible"] and drill_4btn["rstOk"] and len(drill_4btn["anyClipped"]) == 0,
        str(drill_4btn),
    )

    # 2. Panels below their toggle buttons + Hard filter unclipped + UI-11 (no #q auto-focus)
    page.click("#filterTogBtn")
    page.wait_for_timeout(150)
    ft = rect(page, "#filterTogBtn")
    fp = rect(page, "#filterPanel")
    hard = rect(page, '#filt button[data-f="hard"]')
    check("#filterPanel opens below #filterTogBtn", fp and ft and fp["top"] >= ft["bottom"] - 2, f"panel.top={fp['top']} btn.bottom={ft['bottom']}")
    check("#filt Hard button unclipped inside panel", hard and fp and hard["right"] <= fp["right"] + 2 and hard["width"] >= 35, f"hard={hard} panel.right={fp['right']}")
    active_after_filt = page.evaluate("() => document.activeElement ? document.activeElement.id : ''")
    check("UI-11 #filterTogBtn does not auto-focus #q", active_after_filt != "q", f"activeElement={active_after_filt}")
    sw_filt = page.evaluate("() => document.documentElement.scrollWidth")
    check("No horizontal overflow with Filter open", sw_filt <= inner_w + 1, f"scrollWidth={sw_filt}")
    page.click("#filterTogBtn")

    page.click("#treeTogBtn")
    page.wait_for_timeout(150)
    tt = rect(page, "#treeTogBtn")
    tp = rect(page, "#treePanel")
    check("#treePanel opens below #treeTogBtn", tp and tt and tp["top"] >= tt["bottom"] - 2, f"panel.top={tp['top']} btn.bottom={tt['bottom']}")
    tree_btns = page.evaluate(
        """() => {
            const p = document.getElementById('treePanel');
            const crumbs = [...p.querySelectorAll('.tr-crumb')].filter(el => getComputedStyle(el).display !== 'none');
            const sides = [...p.querySelectorAll('.tr-sides button')].filter(el => getComputedStyle(el).display !== 'none');
            const allH = (els) => els.map(el => el.getBoundingClientRect().height);
            return {
                crumbCnt: crumbs.length,
                crumbMinH: crumbs.length ? Math.min(...allH(crumbs)) : 0,
                sideCnt: sides.length,
                sideMinH: sides.length ? Math.min(...allH(sides)) : 0,
                docScrollW: document.documentElement.scrollWidth,
                pScrollW: p ? p.scrollWidth : 0,
                pClientW: p ? p.clientWidth : 0
            };
        }"""
    )
    check(
        "#treePanel .tr-crumb & .tr-sides button meet WCAG 2.5.8 >=24px height with 0 overflow",
        tree_btns["crumbCnt"] >= 1
        and tree_btns["crumbMinH"] >= 24
        and tree_btns["sideCnt"] >= 3
        and tree_btns["sideMinH"] >= 24
        and tree_btns["docScrollW"] <= inner_w + 1
        and tree_btns["pScrollW"] <= tree_btns["pClientW"] + 2,
        str(tree_btns),
    )

    # UI-18: Switching directly from open #treePanel to #filterTogBtn never flashes unpaused
    ui18 = page.evaluate(
        """() => {
            const orig = window.syncDrillPauseState;
            let sawUnpaused = false;
            window.syncDrillPauseState = function() {
                if (typeof isDrillUiPaused === 'function' && !isDrillUiPaused()) sawUnpaused = true;
                return orig ? orig.apply(this, arguments) : undefined;
            };
            document.getElementById('filterTogBtn').click();
            window.syncDrillPauseState = orig;
            const filtOpen = document.getElementById('filterPanel').style.display !== 'none';
            const treeClosed = document.getElementById('treePanel').style.display === 'none';
            // Switch back to #treePanel cleanly for subtree drill test
            document.getElementById('treeTogBtn').click();
            return { sawUnpaused, filtOpen, treeClosed };
        }"""
    )
    page.wait_for_timeout(120)
    check("UI-18 #filterTogBtn from open #treePanel never flashes unpaused", not ui18["sawUnpaused"] and ui18["filtOpen"] and ui18["treeClosed"], str(ui18))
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
    # 2b. #statsPanel bento layout (>=720px), all 5 analytics visuals zero overflow, Settings sub-tab
    st_visuals = page.evaluate(
        """() => {
            const p = document.getElementById('statsPanel');
            const pRect = p.getBoundingClientRect();
            const checkEl = (sel) => {
                const el = p.querySelector(sel);
                if (!el) return { found: false };
                const r = el.getBoundingClientRect();
                return {
                    found: true,
                    fitsRight: r.right <= pRect.right + 2,
                    fitsLeft: r.left >= pRect.left - 2,
                    noSelfOvf: el.scrollWidth <= el.clientWidth + 2 || el.tagName.toLowerCase() === 'svg'
                };
            };
            const visuals = {
                reflexSvg: checkEl('#stReflexCard svg.st-rfx-svg'),
                reflexWrap: checkEl('#stReflexCard .st-rfx-wrap'),
                ladderBar: checkEl('#stLadderSec .st-lad-bar'),
                forecastGrid: checkEl('#stForecastSec .st-fc-grid'),
                rhythmGrid: checkEl('#stRhythmSec .st-rhy-grid'),
                horizonBar: checkEl('.st-hz-bar')
            };
            const kpis = [...p.querySelectorAll('.st-grid > *')].slice(0, 3).map(el => el.getBoundingClientRect());
            const m2Card = p.querySelector('#stM2Card');
            const m2R = m2Card.getBoundingClientRect();
            const m2Cs = getComputedStyle(m2Card);
            const m2InnerW = m2R.width - parseFloat(m2Cs.paddingLeft || 0) - parseFloat(m2Cs.paddingRight || 0) - parseFloat(m2Cs.borderLeftWidth || 0) - parseFloat(m2Cs.borderRightWidth || 0);
            const lad = p.querySelector('#stLadderSec').getBoundingClientRect();
            const fc = p.querySelector('#stForecastSec').getBoundingClientRect();
            const rhy = p.querySelector('#stRhythmSec').getBoundingClientRect();
            const cq = p.querySelector('#stConqCard').getBoundingClientRect();
            const rf = p.querySelector('#stReflexCard').getBoundingClientRect();
            const listCols = [...p.querySelectorAll('.st-lists-grid > .st-list-col')].map(el => el.getBoundingClientRect());
            return {
                visuals,
                kpi3Col: kpis.length === 3 && Math.abs(kpis[0].top - kpis[2].top) <= 4 && kpis[2].left > kpis[0].right - 2,
                ladFull: lad.width >= (m2InnerW - 2),
                ladW: lad.width,
                m2InnerW,
                fcRhySide: Math.abs(fc.top - rhy.top) <= 2 && rhy.left >= fc.right - 2,
                fcTop: fc.top,
                rhyTop: rhy.top,
                m3Side: Math.abs(cq.top - rf.top) <= 6 && rf.left >= cq.right - 2,
                lists2Col: listCols.length === 2 && Math.abs(listCols[0].top - listCols[1].top) <= 6 && listCols[1].left >= listCols[0].right - 2,
                docScrollW: document.documentElement.scrollWidth,
                pScrollW: p.scrollWidth,
                pClientW: p.clientWidth
            };
        }"""
    )
    check(
        "All 5 #statsPanel analytics visuals & .st-rfx-wrap fit with zero horizontal overflow",
        all(v["found"] and v["fitsRight"] and v["fitsLeft"] and v["noSelfOvf"] for v in st_visuals["visuals"].values())
        and st_visuals["docScrollW"] <= inner_w + 1
        and st_visuals["pScrollW"] <= st_visuals["pClientW"] + 2,
        str(st_visuals["visuals"]),
    )
    if vp_w >= 720:
        check(
            "#statsPanel bento 3-col KPI / 2-col M2, M3 & lists active on >=720px",
            st_visuals["kpi3Col"]
            and st_visuals["ladFull"]
            and st_visuals["fcRhySide"]
            and st_visuals["m3Side"]
            and st_visuals["lists2Col"],
            str({k: st_visuals[k] for k in ("kpi3Col", "ladFull", "fcRhySide", "m3Side", "lists2Col")}),
        )

    st_prog_sels = page.evaluate(
        """() => {
            const p = document.getElementById('statsPanel');
            const sels = [...p.querySelectorAll('.st-sel')].filter(el => getComputedStyle(el).display !== 'none');
            return { cnt: sels.length, minH: sels.length ? Math.min(...sels.map(el => el.getBoundingClientRect().height)) : 0 };
        }"""
    )
    min_sel_h = 33.5 if vp_w >= 720 else 29.5
    check(
        "#statsPanel Progress .st-sel controls meet target heights",
        st_prog_sels["cnt"] >= 1 and st_prog_sels["minH"] >= min_sel_h,
        str(st_prog_sels),
    )

    page.click('#statsPanel [data-stab="settings"]')
    page.wait_for_timeout(120)
    st_set = page.evaluate(
        """() => {
            const p = document.getElementById('statsPanel');
            const tabOn = !!(p.querySelector('[data-stab="settings"].on'));
            const tabH = Math.min(...[...p.querySelectorAll('.st-tab')].map(el => el.getBoundingClientRect().height));
            const ctrls = [...p.querySelectorAll('.set-row select, .set-row button')].filter(el => getComputedStyle(el).display !== 'none');
            const ctrlMinH = ctrls.length ? Math.min(...ctrls.map(el => el.getBoundingClientRect().height)) : 0;
            return {
                tabOn,
                tabH,
                ctrlCnt: ctrls.length,
                ctrlMinH,
                docScrollW: document.documentElement.scrollWidth,
                pScrollW: p.scrollWidth,
                pClientW: p.clientWidth
            };
        }"""
    )
    check(
        "#statsPanel Settings sub-tab renders with 0 overflow & target heights",
        st_set["tabOn"]
        and st_set["tabH"] >= 37.5
        and st_set["ctrlCnt"] >= 10
        and st_set["ctrlMinH"] >= 33.5
        and st_set["docScrollW"] <= inner_w + 1
        and st_set["pScrollW"] <= st_set["pClientW"] + 2,
        str(st_set),
    )
    m1_set = page.evaluate(
        """() => {
            const lb0 = document.getElementById('setLoadBalance');
            const hp0 = document.getElementById('setHaptics');
            const init = {
                lbTxt: lb0 ? lb0.textContent : '',
                lbPressed: lb0 ? lb0.getAttribute('aria-pressed') : '',
                hpTxt: hp0 ? hp0.textContent : '',
                hpPressed: hp0 ? hp0.getAttribute('aria-pressed') : ''
            };
            if (lb0) lb0.click();
            const lbAfter = document.getElementById('setLoadBalance');
            const lbFocused = document.activeElement && document.activeElement.id === 'setLoadBalance';
            const lbOn = !!(lbAfter && lbAfter.textContent === 'ON' && lbAfter.getAttribute('aria-pressed') === 'true' && ankiCfg().loadBalance === true);
            const lbSaved = JSON.parse(localStorage.getItem(pKey('prefs')) || '{}').anki?.loadBalance === true;
            if (lbAfter) lbAfter.click();
            const hpMid = document.getElementById('setHaptics');
            if (hpMid) hpMid.click();
            const hpAfter = document.getElementById('setHaptics');
            const hpFocused = document.activeElement && document.activeElement.id === 'setHaptics';
            const hpOff = !!(hpAfter && hpAfter.textContent === 'OFF' && hpAfter.getAttribute('aria-pressed') === 'false' && S.haptics === false);
            const hpSaved = JSON.parse(localStorage.getItem(pKey('prefs')) || '{}').haptics === false;
            if (hpAfter) hpAfter.click();
            const sw = document.documentElement.scrollWidth;
            return { init, lbFocused, lbOn, lbSaved, hpFocused, hpOff, hpSaved, sw, iw: window.innerWidth };
        }"""
    )
    check(
        "M1 Settings #setLoadBalance & #setHaptics toggle, refocus, persist & have 0 overflow",
        m1_set["init"]["lbTxt"] == "OFF"
        and m1_set["init"]["lbPressed"] == "false"
        and m1_set["init"]["hpTxt"] == "ON"
        and m1_set["init"]["hpPressed"] == "true"
        and m1_set["lbFocused"]
        and m1_set["lbOn"]
        and m1_set["lbSaved"]
        and m1_set["hpFocused"]
        and m1_set["hpOff"]
        and m1_set["hpSaved"]
        and m1_set["sw"] <= m1_set["iw"] + 1,
        str(m1_set),
    )
    page.click('#statsPanel [data-stab="progress"]')
    page.wait_for_timeout(80)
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
            const keepBtnH = btnRect ? btnRect.height : 0;
            const keepBtnOk = !!(barRect && btnRect && btnRect.width > 40 && btnRect.height >= 35.5 && btnRect.right <= barRect.right + 1 && btnRect.left >= barRect.left - 1);

            // C) Finish Card action/override buttons unclipped & meet touch-target floors
            S.lastFinish = {
                mode: 'drill', line: l1, q: 'good', elapsedSec: 9, cleanCnt: Math.max(0, uPlies.length - 1), totalUser: uPlies.length,
                before: { state: 'review', S: 5, ivl: 5, D: 5, leech: 0, s: 2, reps: 3, lapses: 2 },
                res: { state: 'review', S: 5, ivl: 5, D: 5.5, leech: 1, s: 2, reps: 4, lapses: 4, warmup: false, retryCleared: false, sameDayRepeat: false, partialConfirm: false },
                highlights: [], newAuto: 0, overridden: null,
                lastWrong: { ply: uPlies[0] || 0, badSan: 'h3', pk: l1.keys[uPlies[0] || 0] }
            };
            render();
            const fcBox2 = document.querySelector('#idea .fc-box');
            const fcBox2R = fcBox2 ? fcBox2.getBoundingClientRect() : null;
            const fcBtns = {};
            ['fcEasyBtn', 'fcShakyBtn', 'fcCheckWrongBtn', 'fcFixWeakBtn'].forEach(id => {
                const el = document.getElementById(id);
                if (!el || !fcBox2R) { fcBtns[id] = { found: false }; return; }
                const r = el.getBoundingClientRect();
                fcBtns[id] = {
                    found: true,
                    h: r.height,
                    fits: r.width > 30 && r.left >= fcBox2R.left - 1 && r.right <= fcBox2R.right + 1
                };
            });
            const fcBtnsNoOvf = document.documentElement.scrollWidth <= window.innerWidth + 1;

            // Restore clean state so subsequent E2E checks remain unaffected
            ST = savedSt; POS_M = savedPm; POS_ERR = savedPe; REVLOG = savedRl; DAILY_STAT = savedDaily;
            DAILY_STAT.bypassDay = savedBypass;
            S.todayDay = ''; if (S.todayBeforeS) S.todayBeforeS.clear(); if (S.todayNewAutoPks) S.todayNewAutoPks.clear();
            S.tab = savedTab; S.sel = savedSel; S.line = savedLine; S.done = savedDone; S.graded = savedGraded; S.lastFinish = savedLf;
            save(); savePosM(); savePosErr(); saveRevlog(); saveDailyStat();
            buildTabs(); buildSel(); render();

            return { cueCnt, cueTxt, cueFitsBox, fcNoOverflow, fcNoDupAuto, rcptTxt, barNoOverflow, keepBtnOk, keepBtnH, fcBtns, fcBtnsNoOvf };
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
    fcb = m1_res["fcBtns"]
    check(
        "Finish Card buttons (#fcEasyBtn, #fcShakyBtn, #fcCheckWrongBtn, #fcFixWeakBtn) unclipped & meet target floors",
        m1_res["fcBtnsNoOvf"]
        and all(fcb[k]["found"] and fcb[k]["fits"] for k in ("fcEasyBtn", "fcShakyBtn", "fcCheckWrongBtn", "fcFixWeakBtn"))
        and fcb["fcEasyBtn"]["h"] >= 33.5
        and fcb["fcShakyBtn"]["h"] >= 33.5
        and fcb["fcCheckWrongBtn"]["h"] >= 31.5
        and fcb["fcFixWeakBtn"]["h"] >= 31.5,
        str(fcb),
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

            // Seed POS_ERR using real active user-turn keys: 1 fresh, 1 cooling, 2 fixed (3.0d and 5.0d -> median 4.0d)
            // plus 1 orphan key and 1 inactive-opening user-turn key that computeConquestStats(t, { activeOnly: true }) must exclude
            const actKeys = [];
            const actKeySet = new Set();
            const actIds = [];
            for (const l of ALL) {
                if (!isActiveLine(l) || tierOf(l) === 'off') continue;
                if (l.id && actIds.length < 4) actIds.push(l.id);
                if (!Array.isArray(l.keys)) continue;
                const wt = l.side === 'w' ? 0 : 1;
                const lim = Array.isArray(l.moves) ? l.moves.length : Math.max(0, l.keys.length - 1);
                for (let j = wt; j < lim; j += 2) {
                    const k = l.keys[j];
                    if (k) {
                        actKeySet.add(k);
                        if (actKeys.length < 4 && !actKeys.includes(k)) actKeys.push(k);
                    }
                }
            }
            let inactPk = '';
            for (const l of ALL) {
                if (isActiveLine(l) || !Array.isArray(l.keys)) continue;
                const wt = l.side === 'w' ? 0 : 1;
                const lim = Array.isArray(l.moves) ? l.moves.length : Math.max(0, l.keys.length - 1);
                for (let j = wt; j < lim; j += 2) {
                    if (l.keys[j] && !actKeySet.has(l.keys[j])) { inactPk = l.keys[j]; break; }
                }
                if (inactPk) break;
            }
            POS_ERR = {
                _migrated: 1,
                [actKeys[0]]: { streak: 0, lastOk: 0, moves: { Bc4: { cnt: 2, last: now - 1*DAY, first: now - 2*DAY } } },
                [actKeys[1]]: { streak: 1, lastOk: now - 2*DAY, moves: { d3: { cnt: 1, last: now - 6*DAY, first: now - 7*DAY } } },
                [actKeys[2]]: { streak: 3, lastOk: now - 2*DAY, moves: { h3: { cnt: 2, last: now - 3*DAY, first: now - 5*DAY } } },
                [actKeys[3]]: { streak: 3, lastOk: now - 1*DAY, moves: { a3: { cnt: 1, last: now - 4*DAY, first: now - 6*DAY } } },
                orphan_old_pk: { streak: 0, lastOk: 0, moves: { h5: { cnt: 9, last: now - 1000, first: now - 2000 } } }
            };
            if (inactPk) {
                POS_ERR[inactPk] = { streak: 0, lastOk: 0, moves: { h6: { cnt: 4, last: now - 1000, first: now - 2000 } } };
            }

            // Seed 30d non-clean REVLOG across all 4 zones using real active line IDs + 2 blanked (gf >= 2)
            REVLOG.push(
                { ts: now - 1*DAY, id: actIds[0], gid: 'sc', q: 'again', zone: 'trunk', st: 'review', ivl: 1, S: 1, D: 6, sec: 18, maxSec: 8, mp: 2, gf: 3 },
                { ts: now - 2*DAY, id: actIds[1], gid: 'sc', q: 'partial', zone: 'branch', st: 'review', ivl: 2, S: 2, D: 5.5, sec: 16, maxSec: 7, mp: 1, gf: 2 },
                { ts: now - 3*DAY, id: actIds[2], gid: 'sc', q: 'again', zone: 'mid', st: 'review', ivl: 1, S: 1, D: 6, sec: 20, maxSec: 9, mp: 2 },
                { ts: now - 4*DAY, id: actIds[3], gid: 'sc', q: 'partial', zone: 'tail', st: 'review', ivl: 4, S: 4, D: 5, sec: 15, maxSec: 6, mp: 1 }
            );
            // Seed 10 clean review REVLOG entries decreasing 14.0 -> 4.2s (4 entries < 5s -> 40%)
            const cleanSecs = [14.0, 13.2, 11.8, 10.4, 9.0, 7.6, 4.8, 4.6, 4.4, 4.2];
            cleanSecs.forEach((ms, idx) => {
                REVLOG.push({
                    ts: now - (12 - idx)*DAY, id: actIds[idx % actIds.length], gid: 'sc', q: 'good', zone: 'clean',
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
        saved_ls = page.evaluate("() => Object.assign({}, localStorage)")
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

        page.evaluate("(saved) => { window.__flushStorageNow = null; window.__flushStudyTime = null; if (typeof DIRTY_STORE !== 'undefined') DIRTY_STORE.clear(); if (typeof DIRTY_PENDING_BY_PROFILE !== 'undefined') DIRTY_PENDING_BY_PROFILE.clear(); if (typeof dirtyFlushTimer !== 'undefined' && dirtyFlushTimer) { clearTimeout(dirtyFlushTimer); dirtyFlushTimer = 0; } if (typeof atomicMirrorTimer !== 'undefined' && atomicMirrorTimer) { clearTimeout(atomicMirrorTimer); atomicMirrorTimer = 0; } localStorage.clear(); for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v); }", saved_ls)
        page.reload(wait_until="domcontentloaded")
        page.wait_for_selector("#board .sq", timeout=10000)
        page.wait_for_timeout(300)

    # 5. Spot Drill toggle & exit (seed active POS_ERR if empty so both ON and OFF are genuinely exercised)
    spot_res = page.evaluate(
        """() => {
            const savedPe = JSON.parse(JSON.stringify(POS_ERR));
            const savedTab = S.tab, savedFilt = S.filt, savedStruct = S.struct, savedSub = S.subtreeFilter;
            const res = buildSpotQueue();
            if (!res.items.length) {
                const line = ALL.find(l => isQueueLine(l) && l.keys && l.keys.length && getUserTurnPlies(l).length);
                const pk = line.keys[getUserTurnPlies(line)[0]];
                POS_ERR[pk] = { streak: 0, lastOk: 0, moves: { a3: { cnt: 2, last: Date.now(), first: Date.now() - 1000 } } };
            }
            toggleSpotDrill(true);
            const on = !!S.spotDrill;
            const total = S.spotTotal || 0;
            const hasCur = !!S.spotCur;
            toggleSpotDrill(false);
            const off = !S.spotDrill;
            POS_ERR = savedPe;
            savePosErr();
            S.tab = savedTab; S.filt = savedFilt; S.struct = savedStruct; S.subtreeFilter = savedSub;
            return { on, off, total, hasCur };
        }"""
    )
    check("Spot Drill toggles on/off cleanly", spot_res["on"] and spot_res["off"] and spot_res["total"] >= 1 and spot_res["hasCur"], str(spot_res))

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

    # 7. Profile switch nara -> yatta -> nara + UI-10 (closes overlays) + SRS-01 (aborts on dirty store)
    sw_res = page.evaluate(
        """() => {
            // Open #filterPanel, .drawer.open (games), and #helpModal before switching
            const fp = document.getElementById('filterPanel');
            if (fp && fp.style.display === 'none') document.getElementById('filterTogBtn').click();
            const gmBtn = document.querySelector('button[data-dr="games"]');
            if (gmBtn && !document.getElementById('dr-games').classList.contains('open')) gmBtn.click();
            const hm = document.getElementById('helpModal');
            if (hm) hm.style.display = 'flex';
            const pausedBefore = isDrillUiPaused();

            const okY = switchProfile('yatta');
            const pidY = PROFILE_ID;
            const overlaysClosed = fp.style.display === 'none'
                && document.querySelectorAll('.drawer.open').length === 0
                && hm.style.display === 'none'
                && !isDrillUiPaused();

            // Simulate transient QuotaExceededError during switchProfile('nara') -> must abort cleanly
            const origSetItem = Storage.prototype.setItem;
            let abortRet = null, pidAfterAbort = '', dirtyAfterAbort = false;
            try {
                Storage.prototype.setItem = function() {
                    const err = new DOMException('Quota exceeded', 'QuotaExceededError');
                    throw err;
                };
                save();
                abortRet = switchProfile('nara');
                pidAfterAbort = PROFILE_ID;
                dirtyAfterAbort = typeof hasDirtyProfileStores === 'function' ? hasDirtyProfileStores() : false;
            } finally {
                Storage.prototype.setItem = origSetItem;
            }
            flushDirtyStorageNow();
            const dirtyCleared = typeof hasDirtyProfileStores === 'function' ? !hasDirtyProfileStores() : true;
            const okN = switchProfile('nara');
            const pidN = PROFILE_ID;
            return { pausedBefore, okY, pidY, overlaysClosed, abortRet, pidAfterAbort, dirtyAfterAbort, dirtyCleared, okN, pidN };
        }"""
    )
    page.wait_for_timeout(150)
    check(
        "Profile switch nara -> yatta -> nara (UI-10 closes overlays, SRS-01 aborts when DIRTY_STORE flush fails)",
        sw_res["pausedBefore"]
        and sw_res["okY"] is True
        and sw_res["pidY"] == "yatta"
        and sw_res["overlaysClosed"]
        and sw_res["abortRet"] is False
        and sw_res["pidAfterAbort"] == "yatta"
        and sw_res["dirtyAfterAbort"]
        and sw_res["dirtyCleared"]
        and sw_res["okN"] is True
        and sw_res["pidN"] == "nara",
        str(sw_res),
    )

    # 8. Blitz start and exit cleanly
    page.evaluate("() => { startBlitzRun(); }")
    page.wait_for_timeout(200)
    b_on = page.evaluate("() => S.blitz.active")
    page.evaluate("() => { cancelBlitzRun(); S.mode = 'drill'; startLine(true); }")
    page.wait_for_timeout(200)
    b_off = page.evaluate("() => !S.blitz.active")
    check("Blitz starts & exits cleanly", b_on and b_off, f"on={b_on}, off={b_off}")

    # 8b. Focus ★ toggle in Core & Sidelines modal (#repModal) + expanded .rm-grp 2-col span & target floors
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
    focus_click_err = ""
    try:
        page.click('#repBody .rm-star[data-rfocus="si"]', timeout=3000)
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
    except Exception as exc:
        focus_click_err = str(exc).splitlines()[0]
        check("★ Focus toggle in #repModal clickable (not intercepted by collapsed .rm-grp)", False, focus_click_err)
    # Expand Scotch group and verify .is-exp full-width 2-col span (>=720px), uncollapsed heights, #repDoneBtn, and floor heights
    exp_click_err = ""
    try:
        page.click('#repBody [data-rexp="sc"]', timeout=3000)
        page.wait_for_timeout(150)
    except Exception as exc:
        exp_click_err = str(exc).splitlines()[0]
        page.evaluate("() => { const b = document.querySelector('#repBody [data-rexp=\"sc\"]'); if (b) b.click(); }")
        page.wait_for_timeout(150)
    rep_exp = page.evaluate(
        """() => {
            const body = document.getElementById('repBody');
            const bodyR = body.getBoundingClientRect();
            const bodyCs = getComputedStyle(body);
            const padX = parseFloat(bodyCs.paddingLeft || 0) + parseFloat(bodyCs.paddingRight || 0);
            const expGrp = body.querySelector('.rm-grp.is-exp');
            const expR = expGrp ? expGrp.getBoundingClientRect() : null;
            const collapsed = [...body.querySelectorAll('.rm-grp:not(.is-exp)')].map(el => el.getBoundingClientRect());
            const collapsedMinH = collapsed.length ? Math.min(...collapsed.map(r => r.height)) : 0;
            let twoColCollapsed = false;
            for (let i = 0; i + 1 < collapsed.length; i++) {
                if (Math.abs(collapsed[i].top - collapsed[i + 1].top) <= 4 && collapsed[i + 1].left >= collapsed[i].right - 2) {
                    twoColCollapsed = true;
                    break;
                }
            }
            const doneBtn = document.getElementById('repDoneBtn');
            const doneR = doneBtn ? doneBtn.getBoundingClientRect() : null;
            const minH = (sel) => {
                const els = [...body.querySelectorAll(sel)].filter(el => getComputedStyle(el).display !== 'none');
                return els.length ? Math.min(...els.map(el => el.getBoundingClientRect().height)) : 0;
            };
            const modalCard = document.querySelector('#repModal .rep-card');
            return {
                hasIsExp: !!expGrp,
                expSpansFull: !!(expR && expR.width >= (bodyR.width - padX - 4)),
                expH: expR ? expR.height : 0,
                collapsedMinH,
                twoColCollapsed,
                doneVisible: !!(doneBtn && doneR && doneR.height >= 43.5 && doneR.width >= 100),
                doneH: doneR ? doneR.height : 0,
                starMinH: minH('.rm-star'),
                segMinH: minH('.rm-seg button'),
                ltierMinH: minH('.rm-ltier'),
                docScrollW: document.documentElement.scrollWidth,
                cardScrollOvf: modalCard ? (modalCard.scrollWidth > modalCard.clientWidth + 2) : false
            };
        }"""
    )
    min_star_h = 39.5 if vp_w >= 720 else 37.5
    check(
        "#repModal expanded .rm-grp (.is-exp), uncollapsed heights, #repDoneBtn & target floors OK with 0 overflow",
        not exp_click_err
        and rep_exp["hasIsExp"]
        and rep_exp["expH"] >= 150
        and rep_exp["collapsedMinH"] >= 40
        and (not (vp_w >= 720) or (rep_exp["expSpansFull"] and rep_exp["twoColCollapsed"]))
        and rep_exp["doneVisible"]
        and rep_exp["starMinH"] >= min_star_h
        and rep_exp["segMinH"] >= 33.5
        and rep_exp["ltierMinH"] >= 29.5
        and rep_exp["docScrollW"] <= inner_w + 1
        and not rep_exp["cardScrollOvf"],
        f"expClickErr={exp_click_err!r} {rep_exp}",
    )
    # Collapse Scotch, restore si focus off, and close modal + filter panel
    page.evaluate(
        """() => {
            const expB = document.querySelector('#repBody [data-rexp="sc"]');
            if (expB && document.querySelector('#repBody .rm-grp.is-exp')) expB.click();
            if (S.focusGids.includes('si')) {
                const siB = document.querySelector('#repBody .rm-star[data-rfocus="si"]');
                if (siB) siB.click();
            }
        }"""
    )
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
                // 3. True Opponent Sidelines (4...h5 and 4...f6, each lost twice -> >=2 cards in .gm-cards)
                { id: 'e2e_g1', ts: now - 3000, side: 'w', speed: 'blitz', rated: true, oppElo: 1220, score: 0, initSec: 300, incSec: 0,
                  sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','h5','Nc3','h4'], clk: null },
                { id: 'e2e_g2', ts: now - 4000, side: 'w', speed: 'blitz', rated: false, oppElo: 1210, score: 0, initSec: 300, incSec: 0,
                  sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','h5','Nc3','d6'], clk: null },
                { id: 'e2e_g3', ts: now - 4200, side: 'w', speed: 'blitz', rated: true, oppElo: 1215, score: 0, initSec: 300, incSec: 0,
                  sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','f6','Nc3','d6'], clk: null },
                { id: 'e2e_g4', ts: now - 4400, side: 'w', speed: 'blitz', rated: true, oppElo: 1205, score: 0, initSec: 300, incSec: 0,
                  sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','f6','Nc3','Bb4'], clk: null },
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
            renderGameScan('12 cached');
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

    gm_layout = page.evaluate(
        """() => {
            const out = document.getElementById('gmOut');
            const row = document.querySelector('#dr-games .gm-top-row');
            const inp = document.getElementById('gmUser');
            const fetchBtn = document.getElementById('gmFetchBtn');
            const loadBtn = document.getElementById('gmLoadBtn');
            const clrBtn = document.getElementById('gmClearBtn');
            const r = (el) => el ? el.getBoundingClientRect() : null;
            const rowR = r(row), inpR = r(inp), fetchR = r(fetchBtn), loadR = r(loadBtn), clrR = r(clrBtn);
            const headsDirect = [...out.querySelectorAll('.gm-sec-hd')].every(h => h.parentElement === out);
            const skipBtn = out.querySelector('[data-gskip]');
            const skipCs = skipBtn ? getComputedStyle(skipBtn) : null;
            const skipR = r(skipBtn);
            const skipRow = skipBtn ? skipBtn.closest('.drow') : null;
            const sibAdd = skipRow ? [...skipRow.querySelectorAll('button')].find(b => b !== skipBtn) : null;
            const sibAddR = r(sibAdd);
            const chk = document.getElementById('gmPauseHesChk');
            const chkR = r(chk);
            const chkLbl = chk ? chk.closest('label') : null;
            const chkLblR = r(chkLbl);
            const cardGrids = [...out.querySelectorAll('.gm-cards')];
            const gmCards2ColGrid = cardGrids.length > 0 && cardGrids.every(g => {
                const cs = getComputedStyle(g);
                const cols = cs.gridTemplateColumns ? cs.gridTemplateColumns.trim().split(/\\s+/).filter(Boolean).length : 0;
                return cs.display === 'grid' && cols === 2;
            });
            const twoCardGrid = cardGrids.find(g => g.querySelectorAll('.pv-item').length >= 2);
            const twoCards = twoCardGrid ? [...twoCardGrid.querySelectorAll('.pv-item')].slice(0, 2).map(el => el.getBoundingClientRect()) : [];
            return {
                headsDirect,
                inpFullRow: !!(rowR && inpR && inpR.width >= rowR.width - 6),
                clearSameRowAsFetch: !!(fetchR && loadR && clrR && Math.abs(clrR.top - fetchR.top) <= 4 && Math.abs(clrR.top - loadR.top) <= 4 && clrR.right <= rowR.right + 2),
                allOneRow: !!(inpR && fetchR && loadR && clrR && Math.abs(clrR.top - inpR.top) <= 4 && Math.abs(fetchR.top - inpR.top) <= 4 && Math.abs(loadR.top - inpR.top) <= 4 && clrR.right <= rowR.right + 2),
                skipDashed: !!(skipCs && skipCs.borderTopStyle === 'dashed'),
                skipSeparated: !!(skipR && (!sibAddR || Math.abs(skipR.top - sibAddR.top) > 6 || skipR.left >= sibAddR.right + 10)),
                chkW: chkR ? chkR.width : 0,
                chkH: chkR ? chkR.height : 0,
                chkLblH: chkLblR ? chkLblR.height : 0,
                gmCardsCnt: cardGrids.length,
                gmCards2ColGrid,
                hasTwoCardGrid: !!twoCardGrid,
                cards2Col: twoCards.length === 2 && Math.abs(twoCards[0].top - twoCards[1].top) <= 6 && twoCards[1].left >= twoCards[0].right - 2
            };
        }"""
    )
    if vp_w <= 440:
        top_row_ok = gm_layout["inpFullRow"] and gm_layout["clearSameRowAsFetch"]
    elif vp_w >= 640:
        top_row_ok = gm_layout["allOneRow"]
    else:
        top_row_ok = True
    check(
        "From Games layout (.gm-top-row, [data-gskip] dashed separation, #gmPauseHesChk, .gm-cards 2-col, direct .gm-sec-hd)",
        gm_layout["headsDirect"]
        and top_row_ok
        and gm_layout["skipDashed"]
        and gm_layout["skipSeparated"]
        and gm_layout["chkW"] >= 19.5
        and gm_layout["chkH"] >= 19.5
        and gm_layout["chkLblH"] >= 29.5
        and (not (vp_w >= 720) or (gm_layout["gmCards2ColGrid"] and gm_layout["hasTwoCardGrid"] and gm_layout["cards2Col"])),
        str(gm_layout),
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
    check("Rated filter chip filters casual game live", rated_res["ratedOn"] and rated_res["ariaPressed"] == "true" and rated_res["filteredOut"] == 1 and rated_res["games"] == 11, str(rated_res))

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

    # M2 contextual launcher: From Games Sec 5 data-hpress closes drawer & launches focused Pressure
    hp_btn = page.locator("#gmOut [data-hpress]").first
    if hp_btn.count() > 0:
        hp_btn.click()
        page.wait_for_timeout(180)
        hp_res = page.evaluate(
            """() => ({
                drawerClosed: document.querySelectorAll('.drawer.open').length === 0,
                woKind: S.workout ? S.workout.kind : '',
                woSub: S.workout ? S.workout.sub : '',
                hasTrackOn: !!document.querySelector('#shotClockTrack.on'),
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            })"""
        )
        check(
            "M2 From Games Sec 5 [data-hpress] closes drawer & starts focused Pressure",
            hp_res["drawerClosed"]
            and hp_res["woKind"] == "pressure"
            and hp_res["woSub"] == "blitz"
            and hp_res["hasTrackOn"]
            and hp_res["sw"] <= hp_res["iw"] + 1,
            str(hp_res),
        )
        page.keyboard.press("Escape")
        page.wait_for_timeout(120)
        page.click('button[data-dr="games"]')
        page.wait_for_timeout(120)
    else:
        check("M2 From Games Sec 5 [data-hpress] rendered for seeded Blitz hesitation", False, "no [data-hpress] button found")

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
            const fenNoRook = parseFEN('r3k2r/8/8/8/8/8/8/R3K3 w KQkq - 0 1') === null;
            const noRookPos = parseFEN('r3k2r/8/8/8/8/8/8/R3K3 w Qkq - 0 1');
            noRookPos.cr.K = 1;
            const rookOk = fenNoRook && castleMove(noRookPos, 'K') === null;
            const promoOk = parseSAN(parseFEN('7k/4P3/8/8/8/8/8/4K3 w - - 0 1'), 'e8=q').promo === 'Q';

            return { subCleared, filtKept, pinned, fcRestored, statsPaused, statsResumed, drPaused, drResumed, rawBefore, rawAfterChip, enterAdvanced, mateOk, rookOk, promoOk };
        }"""
    )
    check(
        "Wave-2 regressions (learn pin, panel/drawer pause, raw PGN keep, graded Enter, chess.js)",
        all(w2_res.values()),
        str(w2_res),
    )

    # 8d-2. Milestone 1 cherry-picks & shortcut checks (nonCoreHits/blindSpots, tacDiff, treePreviewArrows, Escape/f)
    m1_e2e = page.evaluate(
        """() => {
            // A) nonCoreHits & blindSpots badges with trap promote suppression & XSS escape
            const savedScan = GAME_SCAN;
            const trapLine = ALL.find(l => l.k === 'p' || tierOf(l) === 'trap') || { id: 'e2e_trap', gid: 'sc', n: '<img src=x onerror=alert(1)>', k: 'p', moves: [], sans: [] };
            const xssTrap = Object.assign({}, trapLine, { n: '<img src=x onerror=alert(1)>', k: 'p' });
            const fakeNonCore = new Map([['w|nc1', {
                gapKey: 'w|nc1', hubPk: 'h1', gid: trapLine.gid || 'sc', name: '<b class="inj">Scotch Trap</b>', side: 'w',
                reason: 'trap', san: 'Qh5', count: 2, scored: 1, scoreN: 2, maxDepth: 8, sampleLine: xssTrap, samplePrefix: ['e4', 'e5', 'Nf3', 'Nc6']
            }]]);
            const fakeBs = new Map([['b|bs1', {
                hubPk: 'h2', gid: trapLine.gid || 'sc', name: 'Trap Blind Spot', side: 'b',
                reason: 'trap', count: 1, scored: 0, scoreN: 1, maxDepth: 6, sampleLine: xssTrap, samplePrefix: ['e4', 'e5']
            }]]);
            GAME_SCAN = {
                source: 'raw', games: 2, filteredOut: 0,
                lapses: new Map(), unseenHits: new Map(), gaps: new Map(), transpositions: new Map(),
                hesitations: new Map(), horizons: new Map(), strugglingHorizons: new Map(),
                blindSpots: fakeBs, nonCoreHits: fakeNonCore,
                lapsePks: new Set(), hesPks: new Set(), hubGapPks: new Map(), unseenByLineId: new Map(), lapseByLineId: new Map()
            };
            const gmBtn = document.querySelector('button[data-dr="games"]');
            const drGm = document.getElementById('dr-games');
            if (gmBtn && !drGm.classList.contains('open')) gmBtn.click();
            renderGameScan('m1');
            const out = document.getElementById('gmOut');
            const ncHtml = out.innerHTML || '';
            const ncOk = ncHtml.includes('Non-Core Repertoire Hits') &&
                ncHtml.includes('Trap') &&
                out.querySelectorAll('[data-bspromote]').length === 0 &&
                out.querySelectorAll('[data-ncpromote]').length === 0 &&
                out.querySelectorAll('img').length === 0 &&
                out.querySelectorAll('b.inj').length === 0 &&
                out.scrollWidth <= out.clientWidth + 2 &&
                document.documentElement.scrollWidth <= window.innerWidth + 1;
            if (gmBtn && drGm.classList.contains('open')) gmBtn.click();
            out.style.display = 'none';
            out.innerHTML = '';
            GAME_SCAN = savedScan;

            // B) #mvNoteBox S.tacDiff outside cMap via textContent (XSS safe + pressure suppression) & Wave 2a no cMap spoiler in active workout
            const savedLine = S.line, savedPly = S.ply, savedMode = S.mode, savedDone = S.done, savedIntro = S.intro, savedExt = S.extIntro, savedSb = S.sandbox, savedTac = S.tacDiff, savedWo = S.workout, savedMissed = S.plyMissed;
            const noCommentLine = ALL.find(l => isQueueLine(l) && (!l.c || !l.c[getUserTurnPlies(l)[0]])) || ALL.find(isQueueLine);
            const ncPly = getUserTurnPlies(noCommentLine)[0] || 0;
            const xssTac = '<img src=x onerror=window.__tacXss=1> Leaves a piece hanging';
            S.line = Object.assign({}, noCommentLine, { c: {} });
            S.ply = ncPly; S.mode = 'drill'; S.done = false; S.intro = false; S.extIntro = false; S.sandbox = false; S.workout = null;
            S.tacDiff = xssTac;
            render();
            const mn = document.getElementById('mvNoteBox');
            const tacShown = !!(mn && mn.style.display === 'block' && mn.textContent === xssTac && mn.querySelectorAll('img').length === 0 && !window.__tacXss);
            S.workout = { kind: 'pressure' };
            render();
            const tacSuppressedPressure = !!(mn && mn.style.display === 'none');
            const cmapSpoiler = 'SECRET_CMAP_SPOILER';
            S.line = Object.assign({}, noCommentLine, { c: { [ncPly]: cmapSpoiler } });
            S.tacDiff = ''; S.intro = true; S.workout = null; S.plyMissed = new Set();
            render();
            const cmapShownOutsideWo = !!(mn && mn.style.display === 'block' && mn.textContent.includes(cmapSpoiler));
            S.workout = { kind: 'cram', over: false };
            render();
            const cmapNoSpoilerIntro = !!(mn && mn.style.display === 'none' && !mn.textContent.includes(cmapSpoiler));
            S.intro = false; S.plyMissed = new Set([ncPly]);
            render();
            const cmapNoSpoilerMissed = !!(mn && mn.style.display === 'none' && !mn.textContent.includes(cmapSpoiler));
            S.line = savedLine; S.ply = savedPly; S.mode = savedMode; S.done = savedDone; S.intro = savedIntro; S.extIntro = savedExt; S.sandbox = savedSb; S.tacDiff = savedTac; S.workout = savedWo; S.plyMissed = savedMissed;
            render();

            // C) S.treePreviewArrows leaf-only preview + clear on close
            const scCoreAll = ALL.filter(l => l.gid === 'sc' && tierOf(l) === 'core' && l.sans && l.sans.length >= 4);
            const leafWithArrows = scCoreAll.find(l => l.p && Array.isArray(l.p.a) && l.p.a.length > 0 && !scCoreAll.some(o => o.id !== l.id && o.sans.length >= l.sans.length && l.sans.every((s, idx) => o.sans[idx] === s)));
            const savedTab = S.tab, savedFilt = S.filt, savedStruct = S.struct, savedArrows = S.showArrows, savedSel = S.sel, savedLineC = S.line, savedModeC = S.mode;
            S.tab = TABS.findIndex(t => t.gid === 'sc');
            if (S.tab < 0) S.tab = 0;
            S.filt = 'all'; S.struct = 'all'; S.showArrows = true; S.mode = 'learn';
            const tbBtn = document.getElementById('treeTogBtn');
            const tp = document.getElementById('treePanel');
            if (tp.style.display === 'none') tbBtn.click();
            S.treePath = leafWithArrows ? leafWithArrows.sans.slice(0, 2) : [];
            window.renderTreePanel();
            const nonLeafNull = S.treePreviewArrows === null;
            let leafPopOk = false;
            if (leafWithArrows) {
                S.treePath = leafWithArrows.sans.slice();
                window.renderTreePanel();
                render();
                const svgEl = document.getElementById('planSvg');
                leafPopOk = Array.isArray(S.treePreviewArrows) && S.treePreviewArrows.length > 0 && !!(svgEl && svgEl.innerHTML.length > 0);
            }
            if (window.__closeTree) window.__closeTree();
            const closedCleared = S.treePreviewArrows === null && tp.style.display === 'none';
            S.tab = savedTab; S.filt = savedFilt; S.struct = savedStruct; S.showArrows = savedArrows; S.sel = savedSel; S.line = savedLineC; S.mode = savedModeC;
            buildTabs(); buildSel(); render();

            // D) f/F flip shortcut (blocked inside input & modal) + Escape closes #promoModal
            const prevFlipState = S.flipped;
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', bubbles: true }));
            const flippedByF = S.flipped !== prevFlipState;
            const qInp = document.getElementById('q');
            const fp = document.getElementById('filterPanel');
            const savedFpDisp = fp.style.display;
            fp.style.display = 'block';
            const beforeQ = S.flipped;
            qInp.dispatchEvent(new KeyboardEvent('keydown', { key: 'F', bubbles: true }));
            const blockedInInput = S.flipped === beforeQ;
            fp.style.display = savedFpDisp;
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', bubbles: true }));
            const flippedBack = S.flipped === prevFlipState;
            const pm = document.createElement('div');
            pm.id = 'promoModal';
            pm.style.display = 'flex';
            document.body.appendChild(pm);
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
            const escClosedPromo = !document.getElementById('promoModal');

            return { ncOk, tacShown, tacSuppressedPressure, cmapShownOutsideWo, cmapNoSpoilerIntro, cmapNoSpoilerMissed, nonLeafNull, leafPopOk, closedCleared, flippedByF, blockedInInput, flippedBack, escClosedPromo };
        }"""
    )
    check(
        "M1 E2E (nonCoreHits/blindSpots no trap promote, tacDiff textContent XSS-safe, leaf treePreviewArrows, f/Escape shortcuts)",
        all(m1_e2e.values()),
        str(m1_e2e),
    )

    # 8e. Phase 1 UI/WebView & hardening checks
    # (i) Simultaneous overlays: #filterPanel + #statsPanel + #blitzHud + #sbBar open at once -> zero vertical overlap
    sim_ov = page.evaluate(
        """() => {
            const ids = ['filterPanel', 'statsPanel', 'blitzHud', 'sbBar'];
            const saved = {};
            ids.forEach(id => {
                const el = document.getElementById(id);
                saved[id] = el ? el.style.display : '';
                if (el) el.style.display = (id === 'sbBar') ? 'flex' : 'block';
            });
            const rects = ids.map(id => {
                const el = document.getElementById(id);
                const r = el.getBoundingClientRect();
                return { id, top: r.top, bottom: r.bottom, left: r.left, right: r.right, height: r.height };
            });
            const overlaps = [];
            for (let i = 0; i < rects.length; i++) {
                for (let j = i + 1; j < rects.length; j++) {
                    const a = rects[i], b = rects[j];
                    const yOvl = a.top < b.bottom - 1 && b.top < a.bottom - 1;
                    const xOvl = a.left < b.right - 1 && b.left < a.right - 1;
                    if (yOvl && xOvl) overlaps.push([a.id, b.id]);
                }
            }
            const cb = document.querySelector('.col-board');
            const cbR = cb ? cb.getBoundingClientRect() : null;
            const stageOvl = [];
            if (cbR) {
                for (const r of rects) {
                    if (r.bottom > cbR.top + 1 && r.top < cbR.bottom - 1 && r.right > cbR.left + 1 && r.left < cbR.right - 1) {
                        stageOvl.push(r.id);
                    }
                }
            }
            const sw = document.documentElement.scrollWidth;
            ids.forEach(id => {
                const el = document.getElementById(id);
                if (el) el.style.display = saved[id];
            });
            return { rects, overlaps, stageOvl, sw, iw: window.innerWidth };
        }"""
    )
    check(
        "Simultaneous overlays (#filterPanel+#statsPanel+#blitzHud+#sbBar) have zero overlap & 0 overflow",
        len(sim_ov["overlaps"]) == 0
        and len(sim_ov["stageOvl"]) == 0
        and all(r["height"] > 0 for r in sim_ov["rects"])
        and sim_ov["sw"] <= sim_ov["iw"] + 1,
        str(sim_ov),
    )

    # (ii) #helpModal role="dialog", scrollable on short landscape, #helpCloseBtn reachable + UI-08 keydown guard
    page.click("#helpBtn")
    page.wait_for_timeout(120)
    help_and_ui08 = page.evaluate(
        """() => {
            const modal = document.getElementById('helpModal');
            const card = modal ? modal.querySelector('.modal-card') : null;
            const closeBtn = document.getElementById('helpCloseBtn');
            const bgCs = modal ? getComputedStyle(modal) : null;
            const cardCs = card ? getComputedStyle(card) : null;
            const closeR = closeBtn ? closeBtn.getBoundingClientRect() : null;
            let scrolledOk = true;
            if (card && card.scrollHeight > card.clientHeight + 2) {
                card.scrollTop = card.scrollHeight;
                scrolledOk = card.scrollTop > 0;
                card.scrollTop = 0;
            }
            // UI-08: Enter & Space while #helpModal is open must NOT advance behind modal
            const savedDone = S.done, savedGraded = S.graded, savedSb = S.sandbox, savedMode = S.mode;
            S.done = true; S.graded = true; S.sandbox = false; S.mode = 'drill';
            const tok0 = S.token;
            if (closeBtn) closeBtn.focus();
            if (closeBtn) {
                closeBtn.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
                closeBtn.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
            }
            document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
            document.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }));
            const advBehindModal = S.token !== tok0;
            S.done = savedDone; S.graded = savedGraded; S.sandbox = savedSb; S.mode = savedMode;
            return {
                role: modal ? modal.getAttribute('role') : null,
                bgOvfY: bgCs ? bgCs.overflowY : null,
                cardOvfY: cardCs ? cardCs.overflowY : null,
                cardSH: card ? card.scrollHeight : 0,
                cardCH: card ? card.clientHeight : 0,
                scrolledOk,
                closeTop: closeR ? closeR.top : -1,
                closeBottom: closeR ? closeR.bottom : -1,
                innerH: window.innerHeight,
                advBehindModal
            };
        }"""
    )
    page.click("#helpCloseBtn")
    page.wait_for_timeout(100)
    check(
        "#helpModal has role=dialog, is scrollable & #helpCloseBtn reachable on short landscape",
        help_and_ui08["role"] == "dialog"
        and help_and_ui08["bgOvfY"] == "auto"
        and help_and_ui08["cardOvfY"] == "auto"
        and help_and_ui08["scrolledOk"]
        and help_and_ui08["closeTop"] >= 0
        and help_and_ui08["closeBottom"] <= help_and_ui08["innerH"] + 1
        and (not is_short_landscape or help_and_ui08["cardSH"] > help_and_ui08["cardCH"]),
        str(help_and_ui08),
    )
    check(
        "UI-08 keydown Enter/Space while #helpModal is open does not advance behind modal",
        help_and_ui08["advBehindModal"] is False,
        str(help_and_ui08),
    )

    # (iii) #status.err wraps cleanly without pushing #helpBtn off-screen
    err_wrap = page.evaluate(
        """() => {
            const st = document.getElementById('status');
            const savedCls = st.className, savedHtml = st.innerHTML;
            st.className = 'err';
            st.innerHTML = 'Repertoire compile error: Scotch_SuperLongUnbreakableLineIdentifier_0123456789ABCDEF<br>Second line conflict detail';
            const cs = getComputedStyle(st);
            const hb = document.getElementById('helpBtn').getBoundingClientRect();
            const stR = st.getBoundingClientRect();
            const res = {
                visible: cs.display !== 'none',
                whiteSpace: cs.whiteSpace,
                stRight: stR.right,
                helpRight: hb.right,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
            st.className = savedCls;
            st.innerHTML = savedHtml;
            return res;
        }"""
    )
    check(
        "#status.err wraps cleanly with #helpBtn inside viewport & 0 overflow",
        err_wrap["visible"]
        and err_wrap["whiteSpace"] == "normal"
        and err_wrap["sw"] <= err_wrap["iw"] + 1
        and err_wrap["helpRight"] <= err_wrap["iw"] + 1,
        str(err_wrap),
    )

    # (iv) 18-character profile name in .prof-pill keeps #helpBtn inside viewport with ellipsis + visible caret
    prof_ell = page.evaluate(
        """() => {
            const p = currentProfile();
            const savedName = p.name;
            p.name = 'AlexandriaBartholo';
            const nameLen = p.name.length;
            updateProfileBtn();
            const btn = document.getElementById('profileBtn');
            const nm = btn.querySelector('.prof-name');
            const caret = btn.querySelector('.prof-caret');
            const nmCs = nm ? getComputedStyle(nm) : null;
            const btnR = btn.getBoundingClientRect();
            const caretR = caret ? caret.getBoundingClientRect() : null;
            const hbR = document.getElementById('helpBtn').getBoundingClientRect();
            const res = {
                nameLen,
                hasEllipsis: !!(nmCs && nmCs.textOverflow === 'ellipsis' && nmCs.overflow === 'hidden'),
                caretVisible: !!(caretR && caretR.width > 0 && caretR.right <= btnR.right + 1),
                helpRight: hbR.right,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
            p.name = savedName;
            updateProfileBtn();
            return res;
        }"""
    )
    check(
        "18-char profile name in .prof-pill keeps #helpBtn inside viewport with ellipsis & visible caret",
        prof_ell["nameLen"] == 18
        and prof_ell["hasEllipsis"]
        and prof_ell["caretVisible"]
        and prof_ell["helpRight"] <= prof_ell["iw"] + 1
        and prof_ell["sw"] <= prof_ell["iw"] + 1,
        str(prof_ell),
    )

    # (v) Worst-case .ctl-row stress (Tree •, Filter •, #diskBadge, Sandbox: ON)
    ctl_stress = page.evaluate(
        """() => {
            const tb = document.getElementById('treeTogBtn');
            const fb = document.getElementById('filterTogBtn');
            const sb = document.getElementById('sandboxBtn');
            const db = document.getElementById('diskBadge');
            const saved = {
                tbT: tb.textContent, tbC: tb.className,
                fbT: fb.textContent, fbC: fb.className,
                sbT: sb ? sb.textContent : '', sbC: sb ? sb.className : '',
                dbD: db.style.display, dbC: db.className, dbT: db.textContent
            };
            tb.textContent = 'Tree •'; tb.classList.add('on');
            fb.textContent = 'Filter •'; fb.classList.add('on');
            if (sb) { sb.textContent = 'Sandbox: ON'; sb.classList.add('on'); }
            db.style.display = 'inline-flex'; db.classList.add('on'); db.textContent = '💾 Disk Sync';
            const dbR = db.getBoundingClientRect();
            const wb = document.getElementById('workoutBtn');
            const wbR = wb ? wb.getBoundingClientRect() : null;
            const hbR = document.getElementById('helpBtn').getBoundingClientRect();
            const res = {
                dbVisible: getComputedStyle(db).display !== 'none' && dbR.width > 20,
                wbVisible: !!(wb && getComputedStyle(wb).display !== 'none' && wbR && wbR.width > 20),
                wbRight: wbR ? wbR.right : 9999,
                dbRight: dbR.right,
                helpRight: hbR.right,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
            tb.textContent = saved.tbT; tb.className = saved.tbC;
            fb.textContent = saved.fbT; fb.className = saved.fbC;
            if (sb) { sb.textContent = saved.sbT; sb.className = saved.sbC; }
            db.style.display = saved.dbD; db.className = saved.dbC; db.textContent = saved.dbT;
            return res;
        }"""
    )
    check(
        ".ctl-row worst-case (Tree •, Filter •, #diskBadge, Sandbox: ON, #workoutBtn) has 0 page overflow & unclipped #helpBtn",
        ctl_stress["dbVisible"]
        and ctl_stress["wbVisible"]
        and ctl_stress["wbRight"] <= ctl_stress["iw"] + 1
        and ctl_stress["sw"] <= ctl_stress["iw"] + 1
        and ctl_stress["helpRight"] <= ctl_stress["iw"] + 1
        and (not is_phone_portrait or ctl_stress["dbRight"] <= ctl_stress["iw"] + 1),
        str(ctl_stress),
    )

    # (vi) UI-01: null entry in POS_ERR[pk].moves does not crash render() or #statsPanel
    ui01_res = page.evaluate(
        """() => {
            const savedPe = JSON.parse(JSON.stringify(POS_ERR));
            const savedLine = S.line, savedPly = S.ply;
            const line = ALL.find(l => isQueueLine(l) && l.keys && getUserTurnPlies(l).length);
            const uPly = getUserTurnPlies(line)[0];
            const pk = line.keys[uPly];
            POS_ERR[pk] = { streak: 0, lastOk: 0, moves: { e4: null, d4: { cnt: 1, last: Date.now() } } };
            let ok = true, errMsg = '';
            try {
                S.line = line; S.ply = uPly;
                render();
                const sp = document.getElementById('statsPanel');
                const wasClosed = sp.style.display === 'none';
                if (wasClosed) document.getElementById('statsTogBtn').click();
                if (wasClosed) document.getElementById('statsTogBtn').click();
            } catch (e) {
                ok = false;
                errMsg = String(e);
            } finally {
                POS_ERR = savedPe;
                savePosErr();
                S.line = savedLine; S.ply = savedPly;
                render();
            }
            return { ok, errMsg };
        }"""
    )
    check("UI-01 null in POS_ERR[pk].moves does not crash render() or #statsPanel", ui01_res["ok"], str(ui01_res))

    # (vii) UI-09: initStudyTimer() ticks when unpaused and pauses when #filterPanel is open
    page.evaluate(
        """() => {
            ['repModal','helpModal','profileModal','statsPanel','treePanel','filterPanel'].forEach(id => {
                const el = document.getElementById(id); if (el) el.style.display = 'none';
            });
            document.querySelectorAll('.drawer.open').forEach(d => d.classList.remove('open'));
            if (window.__syncFilterBtn) window.__syncFilterBtn();
            document.body.click();
        }"""
    )
    saved_total_sec = page.evaluate("() => STUDY_TIME.totalSec || 0")
    page.wait_for_timeout(1350)
    ticked_sec = page.evaluate("() => STUDY_TIME.totalSec || 0")
    page.click("#filterTogBtn")
    page.evaluate("() => document.getElementById('filterPanel').click()")
    paused_base = page.evaluate("() => STUDY_TIME.totalSec || 0")
    page.wait_for_timeout(2200)
    paused_after = page.evaluate("() => STUDY_TIME.totalSec || 0")
    page.click("#filterTogBtn")
    check(
        "UI-09 initStudyTimer() ticks unpaused and pauses while #filterPanel is open",
        ticked_sec > saved_total_sec and paused_after == paused_base,
        f"unpaused={saved_total_sec}->{ticked_sec}, filterOpen={paused_base}->{paused_after}",
    )

    # 8f. Milestone 2 Training Studio Phase 1 MVP (placement, modal close, pressure zero-CLS, cram Day-1, gauntlet hideName, hz-cram stopPropagation, trGauntletBtn)
    wo_place = page.evaluate(
        """() => {
            const ws = document.getElementById('workoutSheet');
            const app = document.getElementById('app');
            return {
                exists: !!ws,
                outsideApp: !!(ws && app && document.querySelector('#app #workoutSheet') === null && ws.parentElement !== app && ws.parentElement === document.body),
                btnInCtlRow: !!document.querySelector('.ctl-row #workoutBtn'),
                trackInBoardCol: !!document.querySelector('.col-board #shotClockTrack')
            };
        }"""
    )
    check(
        "M2 #workoutSheet is direct child outside #app, #workoutBtn in .ctl-row & #shotClockTrack in .col-board",
        all(wo_place.values()),
        str(wo_place),
    )

    # Open/close #workoutSheet via #workoutBtn, #woCloseBtn, backdrop click, and Escape
    page.click("#workoutBtn")
    page.wait_for_timeout(120)
    ws_open = page.evaluate(
        """() => {
            const ws = document.getElementById('workoutSheet');
            const card = ws ? ws.querySelector('.wo-card') : null;
            const cs = card ? getComputedStyle(card) : null;
            const r = card ? card.getBoundingClientRect() : null;
            let scrolledOk = true;
            if (card && card.scrollHeight > card.clientHeight + 2) {
                card.scrollTop = card.scrollHeight;
                scrolledOk = card.scrollTop > 0;
                card.scrollTop = 0;
            }
            return {
                visible: !!(ws && ws.style.display !== 'none' && getComputedStyle(ws).display !== 'none'),
                paused: isDrillUiPaused(),
                ovfY: cs ? cs.overflowY : '',
                fitsH: !!(r && r.height <= window.innerHeight + 1),
                cardMaxOk: !!(r && r.height <= window.innerHeight - 22),
                bgNoScroll: !!(ws && ws.scrollHeight <= ws.clientHeight + 2),
                bgScrollH: ws ? ws.scrollHeight : 0,
                bgClientH: ws ? ws.clientHeight : 0,
                scrolledOk,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    page.click("#woCloseBtn")
    page.wait_for_timeout(100)
    ws_close_btn = page.evaluate("() => document.getElementById('workoutSheet').style.display === 'none' && !isDrillUiPaused()")

    page.click("#workoutBtn")
    page.wait_for_timeout(100)
    page.mouse.click(4, 4)
    page.wait_for_timeout(100)
    ws_backdrop = page.evaluate("() => document.getElementById('workoutSheet').style.display === 'none' && !isDrillUiPaused()")

    page.click("#workoutBtn")
    page.wait_for_timeout(100)
    page.keyboard.press("Escape")
    page.wait_for_timeout(100)
    ws_esc = page.evaluate("() => document.getElementById('workoutSheet').style.display === 'none' && !isDrillUiPaused()")
    check(
        "M2 #workoutSheet opens/scrolls (single-scroll, no backdrop double-scroll) with 0 overflow and closes via #woCloseBtn, backdrop & Escape",
        ws_open["visible"]
        and ws_open["paused"]
        and ws_open["ovfY"] == "auto"
        and ws_open["fitsH"]
        and ws_open["cardMaxOk"]
        and ws_open["bgNoScroll"]
        and ws_open["scrolledOk"]
        and ws_open["sw"] <= ws_open["iw"] + 1
        and ws_close_btn
        and ws_backdrop
        and ws_esc,
        f"open={ws_open} closeBtn={ws_close_btn} backdrop={ws_backdrop} esc={ws_esc}",
    )

    # Pressure start -> active .sc-track.on -> tick -> stop with zero CLS and zero #boardWrap/#drillBtns shift
    cls_res = page.evaluate(
        """async () => {
            // Prepare clean baseline with shot-clock idle
            if (S.workout) exitWorkout(true);
            let clsVal = 0;
            let po = null;
            if (typeof PerformanceObserver === 'function') {
                try {
                    po = new PerformanceObserver(list => {
                        for (const entry of list.getEntries()) {
                            if (!entry.hadRecentInput) clsVal += (entry.value || 0);
                        }
                    });
                    po.observe({ type: 'layout-shift', buffered: false });
                } catch (e) {}
            }
            const snapTops = () => ({
                bw: document.getElementById('boardWrap').getBoundingClientRect().top,
                db: document.getElementById('drillBtns').getBoundingClientRect().top
            });
            // Measure shot-clock idle -> start -> tick -> stop INSIDE active pressure state (zero DOM toggle above board)
            openWorkoutSheet();
            document.getElementById('woStartPressureBtn').click();
            await new Promise(r => setTimeout(r, 320));
            const activeOn = !!document.querySelector('#shotClockTrack.on');
            const fill0 = (document.getElementById('shotClockFill') || {}).style?.transform || '';
            const tStart = snapTops();
            clsVal = 0;
            await new Promise(r => setTimeout(r, 350));
            const fill1 = (document.getElementById('shotClockFill') || {}).style?.transform || '';
            const tTick = snapTops();
            pauseWorkoutClock();
            updateShotClockUi(0);
            await new Promise(r => setTimeout(r, 80));
            const tStop = snapTops();
            if (po) po.disconnect();
            const sw = document.documentElement.scrollWidth;
            const iw = window.innerWidth;
            return {
                activeOn,
                fillChanged: fill0 !== fill1,
                clsVal,
                bwStartTick: Math.abs(tTick.bw - tStart.bw),
                bwStartStop: Math.abs(tStop.bw - tStart.bw),
                dbStartTick: Math.abs(tTick.db - tStart.db),
                dbStartStop: Math.abs(tStop.db - tStart.db),
                sw,
                iw
            };
        }"""
    )
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)
    after_esc_wo = page.evaluate("() => ({ exited: S.workout === null, trackOff: !document.querySelector('#shotClockTrack.on') })")
    check(
        "M2 Pressure shot-clock active .sc-track.on, ticks, stops with 0 CLS, 0 #boardWrap/#drillBtns shift & Escape exits",
        cls_res["activeOn"]
        and cls_res["fillChanged"]
        and after_esc_wo["trackOff"]
        and cls_res["clsVal"] == 0
        and cls_res["bwStartTick"] == 0
        and cls_res["bwStartStop"] == 0
        and cls_res["dbStartTick"] == 0
        and cls_res["dbStartStop"] == 0
        and cls_res["sw"] <= cls_res["iw"] + 1
        and after_esc_wo["exited"],
        f"{cls_res} afterEsc={after_esc_wo}",
    )

    # Cram Day-1 flows: expiring shows friendly #woEmptyMsg when 0 matches; horizon & traps launch cleanly
    cram_res = page.evaluate(
        """() => {
            const savedPm = JSON.parse(JSON.stringify(POS_M));
            const savedSt = JSON.parse(JSON.stringify(ST));
            const savedPe = JSON.parse(JSON.stringify(POS_ERR));
            const savedRl = JSON.parse(JSON.stringify(REVLOG));
            POS_M = {}; ST = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
            try {
                openWorkoutSheet();
                document.querySelector('[data-wo-cram="expiring"]').click();
                document.getElementById('woStartCramBtn').click();
                const em = document.getElementById('woEmptyMsg');
                const expEmptyOk = !S.workout && em && em.style.display === 'block' && (em.textContent || '').includes('No Expiring Auto');
                document.querySelector('[data-wo-cram="horizon"]').click();
                document.getElementById('woStartCramBtn').click();
                const hzOk = !!(S.workout && S.workout.kind === 'cram' && S.workout.sub === 'horizon');
                const hzSw = document.documentElement.scrollWidth;
                exitWorkout(true);
                openWorkoutSheet();
                document.querySelector('[data-wo-cram="traps"]').click();
                document.getElementById('woStartCramBtn').click();
                const trOk = !!(S.workout && S.workout.kind === 'cram' && S.workout.sub === 'traps');
                exitWorkout(true);
                return { expEmptyOk, hzOk, trOk, hzSw, iw: window.innerWidth };
            } finally {
                POS_M = savedPm; ST = savedSt; POS_ERR = savedPe; REVLOG = savedRl;
                closeWorkoutSheet();
                startLine(true);
            }
        }"""
    )
    check(
        "M2 Cram Day-1 flows: Expiring shows #woEmptyMsg, Horizon & Traps launch cleanly with 0 overflow",
        cram_res["expEmptyOk"] and cram_res["hzOk"] and cram_res["trOk"] and cram_res["hzSw"] <= cram_res["iw"] + 1,
        str(cram_res),
    )

    # Gauntlet start (hideName hides title & submeta without mutating S.hideName), #dailyBar hidden during workout & Escape exit
    daily_setup = page.evaluate(
        """() => {
            const prevHide = S.hideName;
            const prevTab = S.tab;
            const dueIdx = TABS.findIndex(t => t.isDueTab);
            if (dueIdx >= 0) { S.tab = dueIdx; render(); }
            const db = document.getElementById('dailyBar');
            const visibleBefore = !!(db && getComputedStyle(db).display !== 'none');
            S.hideName = false;
            return { prevHide, prevTab, visibleBefore };
        }"""
    )
    page.click("#workoutBtn")
    page.wait_for_timeout(100)
    page.click("#woStartGauntletBtn")
    page.wait_for_timeout(160)
    ga_res = page.evaluate(
        """() => {
            const db = document.getElementById('dailyBar');
            return {
                kind: S.workout ? S.workout.kind : '',
                woHide: !!(S.workout && S.workout.hideName === true),
                userHideKeptFalse: S.hideName === false,
                dailyHiddenInWo: !!(db && getComputedStyle(db).display === 'none'),
                titleHidden: (document.getElementById('title').textContent || '').includes('[Name Hidden]'),
                subHidden: (document.getElementById('submeta').textContent || '').includes('Blind Recall'),
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)
    ga_exited = page.evaluate(
        """(s) => {
            const ok = S.workout === null;
            const db = document.getElementById('dailyBar');
            const dailyRestored = !!(db && getComputedStyle(db).display !== 'none');
            S.hideName = s.prevHide;
            S.tab = s.prevTab;
            render();
            return { ok, dailyRestored };
        }""",
        daily_setup,
    )
    check(
        "Wave 2a #dailyBar hidden during active workout (visible on Due tab before/after)",
        daily_setup["visibleBefore"] and ga_res["dailyHiddenInWo"] and ga_exited["dailyRestored"],
        f"before={daily_setup['visibleBefore']} inWo={ga_res['dailyHiddenInWo']} after={ga_exited['dailyRestored']}",
    )
    check(
        "M2 Gauntlet enables hideName (hides title/submeta, keeps S.hideName false) & Escape exits",
        ga_res["kind"] == "gauntlet"
        and ga_res["woHide"]
        and ga_res["userHideKeptFalse"]
        and ga_res["titleHidden"]
        and ga_res["subHidden"]
        and ga_res["sw"] <= ga_res["iw"] + 1
        and ga_exited["ok"],
        f"{ga_res} exited={ga_exited}",
    )

    # #statsPanel Horizon Cram button stops propagation (does NOT fire [data-st-gid] or switch tab)
    page.click("#statsTogBtn")
    page.wait_for_timeout(150)
    hz_tab_before = page.evaluate("() => S.tab")
    hz_btn = page.locator("#statsPanel .st-hz-cram").first
    hz_cnt = hz_btn.count()
    check("M2 #statsPanel .st-hz-cram button rendered", hz_cnt >= 1, f"count={hz_cnt}")
    hz_gid = ""
    hz_cram_res = {"kind": "", "sub": "", "gid": "", "panelClosed": False, "tabAfter": -1, "sw": 0, "iw": inner_w}
    if hz_cnt >= 1:
        hz_gid = hz_btn.get_attribute("data-hz-cram") or ""
        hz_btn.click()
        page.wait_for_timeout(150)
        hz_cram_res = page.evaluate(
            """(expectedGid) => ({
                kind: S.workout ? S.workout.kind : '',
                sub: S.workout ? S.workout.sub : '',
                gid: S.workout && S.workout.cfg ? S.workout.cfg.gid : '',
                panelClosed: document.getElementById('statsPanel').style.display === 'none',
                tabAfter: S.tab,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            })""",
            hz_gid,
        )
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)
    check(
        "M2 #statsPanel .st-hz-cram stops propagation (starts Horizon Cram without firing [data-st-gid])",
        hz_cnt >= 1
        and hz_cram_res["kind"] == "cram"
        and hz_cram_res["sub"] == "horizon"
        and hz_cram_res["gid"] == hz_gid
        and hz_cram_res["panelClosed"]
        and hz_cram_res["tabAfter"] == hz_tab_before
        and hz_cram_res["sw"] <= hz_cram_res["iw"] + 1,
        f"cnt={hz_cnt} expectedGid={hz_gid} tabBefore={hz_tab_before} res={hz_cram_res}",
    )

    # #treePanel #trGauntletBtn on a branching hub launches matching hub
    tr_hub_setup = page.evaluate(
        """() => {
            const hub = collectGauntletHubs({}).find(h => h.prefixSans && h.prefixSans.length >= 2);
            if (!hub) return null;
            window.__e2eTrSaved = { tab: S.tab, filt: S.filt, struct: S.struct };
            const ti = TABS.findIndex(t => t.gid === hub.gid);
            S.tab = ti >= 0 ? ti : TABS.length - 1;
            S.filt = 'all'; S.struct = 'all';
            const tp = document.getElementById('treePanel');
            if (tp.style.display === 'none') document.getElementById('treeTogBtn').click();
            S.treePath = hub.prefixSans.slice();
            window.renderTreePanel();
            return { hubPk: hub.hubPk, hasBtn: !!document.getElementById('trGauntletBtn') };
        }"""
    )
    tr_g_ok = False
    tr_g_detail = str(tr_hub_setup)
    if tr_hub_setup and tr_hub_setup["hasBtn"]:
        page.click("#trGauntletBtn")
        page.wait_for_timeout(150)
        tr_g = page.evaluate(
            """() => ({
                kind: S.workout ? S.workout.kind : '',
                hubPk: S.workout && S.workout.handoff ? S.workout.handoff.hubPk : '',
                treeClosed: document.getElementById('treePanel').style.display === 'none'
            })"""
        )
        tr_g_ok = tr_g["kind"] == "gauntlet" and tr_g["hubPk"] == tr_hub_setup["hubPk"] and tr_g["treeClosed"]
        tr_g_detail = f"setup={tr_hub_setup} after={tr_g}"
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)
    page.evaluate(
        """() => {
            if (window.__e2eTrSaved) {
                S.tab = window.__e2eTrSaved.tab; S.filt = window.__e2eTrSaved.filt; S.struct = window.__e2eTrSaved.struct;
                delete window.__e2eTrSaved;
                buildTabs(); buildStructSel(); buildSel(); startLine(true);
            }
            if (window.__closeTree) window.__closeTree();
        }"""
    )
    check("M2 #treePanel #trGauntletBtn launches matching branching hub", tr_g_ok, tr_g_detail)

    # 8f-bis. v36 Phase 1: Bet B #treePanel Sibling Contrast + B1 + B-S2 + CP1 multi-touch + bug-4 #3 + bug-4 #5
    betb_setup = page.evaluate(
        """() => {
            const scTab = TABS.findIndex(t => t.gid === 'sc');
            if (scTab < 0) return null;
            window.__e2eBetBSaved = {
                tab: S.tab, filt: S.filt, struct: S.struct, mode: S.mode, done: S.done,
                graded: S.graded, line: S.line, showArrows: S.showArrows, workout: S.workout,
                treePath: (S.treePath || []).slice(), treeView: S.treeView, treeContrast: S.treeContrast
            };
            S.tab = scTab; S.filt = 'all'; S.struct = 'all'; S.mode = 'learn';
            S.done = true; S.graded = true; S.workout = null; S.showArrows = true;
            const tp = document.getElementById('treePanel');
            if (tp.style.display === 'none') document.getElementById('treeTogBtn').click();
            S.treeView = 'tree'; S.treeContrast = null;
            S.treePath = ['e4', 'e5', 'Nf3', 'Nc6', 'd4'];
            window.renderTreePanel();
            return { hasCompareBtn: !!document.getElementById('trCompareBtn') };
        }"""
    )
    betb_ok = False
    betb_detail = str(betb_setup)
    if betb_setup and betb_setup["hasCompareBtn"]:
        page.click("#trCompareBtn")
        page.wait_for_timeout(120)
        cmp_init = page.evaluate(
            """() => {
                const cards = [...document.querySelectorAll('#treePanel .tr-cmp-card')];
                const pills = [...document.querySelectorAll('#treePanel .tr-sib-pill')];
                const txt = cards.map(c => c.textContent || '').join(' ');
                const badTxt = /\\b(undefined|NaN)\\b/.test(txt);
                const prevXBtn = document.querySelector('#treePanel [data-cmp-prev="a"]');
                return {
                    view: S.treeView,
                    cards: cards.length,
                    pills: pills.length,
                    badTxt,
                    hasPrevX: !!(prevXBtn && !prevXBtn.disabled),
                    sw: document.documentElement.scrollWidth,
                    iw: window.innerWidth
                };
            }"""
        )
        # Toggle Preview X, Preview Y, and Shared (using Nf6 + f5 on Scotch 3.d4)
        page.click('#treePanel [data-cmp-prev="a"]')
        page.wait_for_timeout(80)
        prev_x = page.evaluate(
            """() => {
                const svg = document.getElementById('planSvg');
                const cnt = svg ? svg.querySelectorAll('line,circle,path').length : 0;
                return { cnt, arrowsLen: Array.isArray(S.treePreviewArrows) ? S.treePreviewArrows.length : 0 };
            }"""
        )
        page.click('#treePanel [data-cmp-prev="b"]')
        page.wait_for_timeout(80)
        prev_y = page.evaluate(
            """() => {
                const svg = document.getElementById('planSvg');
                const cnt = svg ? svg.querySelectorAll('line,circle,path').length : 0;
                return { cnt, arrowsLen: Array.isArray(S.treePreviewArrows) ? S.treePreviewArrows.length : 0 };
            }"""
        )
        prev_shared = page.evaluate(
            """() => {
                let p = startPos();
                ['e4', 'e5', 'Nf3', 'Nc6', 'd4'].forEach(s => { p = makeMove(p, parseSAN(p, s)); });
                const nf6Mk = moveKeyOf(parseSAN(p, 'Nf6'));
                const f5Mk = moveKeyOf(parseSAN(p, 'f5'));
                if (!S.treeContrast) return { ok: false };
                S.treeContrast.moveKeyA = nf6Mk;
                S.treeContrast.moveKeyB = f5Mk;
                S.treeContrast.previewKey = 'shared';
                window.renderTreePanel();
                window.__syncTreeBoard();
                const btn = document.querySelector('#treePanel [data-cmp-prev="shared"]');
                const svg = document.getElementById('planSvg');
                return {
                    ok: !!(btn && !btn.disabled && svg && svg.querySelectorAll('line,circle,path').length > 0 && Array.isArray(S.treePreviewArrows) && S.treePreviewArrows.length > 0),
                    arrows: S.treePreviewArrows
                };
            }"""
        )
        # B1: unanswered drill on one of the contrasted lines hides #planSvg preview arrows
        b1_drill = page.evaluate(
            """() => {
                const scLine = ALL.find(l => l.gid === 'sc' && S.treeContrast && (l.moves[5] && (moveKeyOf(l.moves[5]) === S.treeContrast.moveKeyA || moveKeyOf(l.moves[5]) === S.treeContrast.moveKeyB)));
                if (!scLine) return { ok: false };
                S.mode = 'drill'; S.done = false; S.graded = false; S.line = scLine;
                S.treeContrast.previewKey = 'a';
                window.renderTreePanel();
                window.__syncTreeBoard();
                const svg = document.getElementById('planSvg');
                const prevBtnsDisabled = ['a', 'b', 'shared'].every(k => {
                    const b = document.querySelector('#treePanel [data-cmp-prev="' + k + '"]');
                    return !b || b.disabled;
                });
                const svgEmpty = !svg || svg.querySelectorAll('line,circle,path').length === 0;
                return { ok: prevBtnsDisabled && svgEmpty && S.treePreviewArrows === null, prevBtnsDisabled, svgEmpty };
            }"""
        )
        # Escape steps 'contrast' -> 'tree', then closes #treePanel
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)
        esc_step1 = page.evaluate("() => ({ open: document.getElementById('treePanel').style.display !== 'none', view: S.treeView })")

        # B-S2: #trPlyNote renders safely via textContent on a noted ply (and neutralizes HTML payload)
        bs2 = page.evaluate(
            """() => {
                S.mode = 'learn'; S.done = true; S.graded = true;
                const scN = ALL.find(l => l.gid === 'sc' && l.sans && l.sans.slice(0, 9).join(' ') === 'e4 e5 Nf3 Nc6 d4 Nxd4 Nxd4 exd4 Qxd4' && l.c && l.c[8]);
                if (!scN) return { ok: false, reason: 'no_sc_note' };
                const origNote = scN.c[8];
                window.__e2eXss = 0;
                try {
                    scN.c[8] = origNote + ' <img src=x onerror="window.__e2eXss=1">';
                    S.treePath = scN.sans.slice(0, 9);
                    window.renderTreePanel();
                    const el = document.getElementById('trPlyNote');
                    return {
                        ok: !!(el && el.textContent.includes(origNote) && el.textContent.includes('<img') && el.querySelector('img') === null && window.__e2eXss === 0),
                        txt: el ? el.textContent : ''
                    };
                } finally {
                    scN.c[8] = origNote;
                    delete window.__e2eXss;
                }
            }"""
        )
        page.keyboard.press("Escape")
        page.wait_for_timeout(100)
        esc_step2 = page.evaluate("() => document.getElementById('treePanel').style.display === 'none'")

        betb_ok = (
            cmp_init["view"] == "contrast"
            and cmp_init["cards"] == 2
            and cmp_init["pills"] >= 2
            and not cmp_init["badTxt"]
            and cmp_init["hasPrevX"]
            and cmp_init["sw"] <= cmp_init["iw"] + 1
            and prev_x["cnt"] > 0 and prev_x["arrowsLen"] > 0
            and prev_y["cnt"] > 0 and prev_y["arrowsLen"] > 0
            and prev_shared["ok"]
            and b1_drill["ok"]
            and esc_step1["open"] and esc_step1["view"] == "tree"
            and bs2["ok"]
            and esc_step2
        )
        betb_detail = f"init={cmp_init} prevX={prev_x} prevY={prev_y} shared={prev_shared} b1={b1_drill} esc1={esc_step1} bs2={bs2} esc2={esc_step2}"

    page.evaluate(
        """() => {
            if (window.__e2eBetBSaved) {
                const sv = window.__e2eBetBSaved;
                S.tab = sv.tab; S.filt = sv.filt; S.struct = sv.struct; S.mode = sv.mode;
                S.done = sv.done; S.graded = sv.graded; S.line = sv.line; S.showArrows = sv.showArrows;
                S.workout = sv.workout; S.treePath = sv.treePath; S.treeView = sv.treeView; S.treeContrast = sv.treeContrast;
                delete window.__e2eBetBSaved;
                if (window.__closeTree) window.__closeTree();
                buildTabs(); buildStructSel(); buildSel(); startLine(false);
            }
        }"""
    )
    check("Bet B #treePanel Sibling Contrast, arrow previews, B1 drill hide, B-S2 textContent note, Escape step-back & 0 overflow", betb_ok, betb_detail)

    # CP1 / bug-4 #1: synthetic multi-touch PointerEvent sequence does NOT abort finger 1 active drag
    mt_res = page.evaluate(
        """() => {
            const sv = { mode: S.mode, done: S.done, sandbox: S.sandbox, workout: S.workout, line: S.line, pos: S.pos, ply: S.ply, intro: S.intro, extIntro: S.extIntro };
            try {
                if (document.getElementById('treePanel')) document.getElementById('treePanel').style.display = 'none';
                S.mode = 'drill'; S.done = false; S.sandbox = false; S.workout = null; S.intro = false; S.extIntro = false;
                const l0 = ALL.find(l => l.side === 'w' && l.moves.length >= 2) || ALL[0];
                S.line = l0; S.pos = startPos(); S.ply = 0; S.selSq = -1;
                render();
                const board = document.getElementById('board');
                const sq1 = board.querySelector('.sq[data-i="' + sqi('e2') + '"]');
                const sq2 = board.querySelector('.sq[data-i="' + sqi('d2') + '"]');
                if (!sq1 || !sq2) return { ok: false, reason: 'missing_sq' };
                const r1 = sq1.getBoundingClientRect();
                const r2 = sq2.getBoundingClientRect();
                sq1.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 1, button: 0, clientX: r1.left + 8, clientY: r1.top + 8, bubbles: true, cancelable: true }));
                const drag1Started = !!(DRAG && DRAG.pointerId === 1);
                sq2.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 2, button: 0, clientX: r2.left + 8, clientY: r2.top + 8, bubbles: true, cancelable: true }));
                const drag1AliveAfterDown2 = !!(DRAG && DRAG.pointerId === 1);
                board.dispatchEvent(new PointerEvent('pointercancel', { pointerId: 2, bubbles: true }));
                const drag1AliveAfterCancel2 = !!(DRAG && DRAG.pointerId === 1);
                board.dispatchEvent(new PointerEvent('pointerup', { pointerId: 1, clientX: r1.left + 8, clientY: r1.top + 8, bubbles: true }));
                const dragClearedAfterUp1 = DRAG === null;
                return { ok: drag1Started && drag1AliveAfterDown2 && drag1AliveAfterCancel2 && dragClearedAfterUp1, drag1Started, drag1AliveAfterDown2, drag1AliveAfterCancel2, dragClearedAfterUp1 };
            } finally {
                if (typeof cleanupDrag === 'function') cleanupDrag();
                Object.assign(S, sv);
                render();
            }
        }"""
    )
    check("CP1 / bug-4 #1 multi-touch pointerdown/pointercancel #2 does not abort finger 1 drag", mt_res["ok"], str(mt_res))

    # bug-4 #3: tapping an empty square while #statsPanel is open does NOT set S.uiPauseOverride or resume drill
    pause_res = page.evaluate(
        """() => {
            const sp = document.getElementById('statsPanel');
            const wasOpen = sp.style.display;
            const prevOverride = S.uiPauseOverride;
            const prevSel = S.selSq;
            try {
                sp.style.display = 'block';
                S.uiPauseOverride = false;
                S.selSq = -1;
                if (typeof syncDrillPauseState === 'function') syncDrillPauseState();
                const emptyIdx = S.pos && S.pos.b ? S.pos.b.findIndex(p => !p) : -1;
                const sq = emptyIdx >= 0 ? document.querySelector('#board .sq[data-i="' + emptyIdx + '"]') : null;
                if (!sq) return { ok: false, reason: 'no_empty_sq' };
                const r = sq.getBoundingClientRect();
                sq.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 7, button: 0, clientX: r.left + 8, clientY: r.top + 8, bubbles: true, cancelable: true }));
                sq.dispatchEvent(new PointerEvent('pointerup', { pointerId: 7, clientX: r.left + 8, clientY: r.top + 8, bubbles: true }));
                return { ok: S.uiPauseOverride === false && isDrillUiPaused() === true, override: S.uiPauseOverride, paused: isDrillUiPaused() };
            } finally {
                if (typeof cleanupDrag === 'function') cleanupDrag();
                sp.style.display = wasOpen;
                S.uiPauseOverride = prevOverride;
                S.selSq = prevSel;
                if (typeof syncDrillPauseState === 'function') syncDrillPauseState();
            }
        }"""
    )
    check("bug-4 #3 empty-square tap with #statsPanel open keeps S.uiPauseOverride=false and drill paused", pause_res["ok"], str(pause_res))

    # bug-4 #5: on 800x360 compact landscape, 5-button #drillBtns has 0 overflow and #repModal .rep-card scrolls cleanly with #repWarn visible
    if vp_w == 800 and vp_h == 360:
        b45_btns = page.evaluate(
            """() => {
                const sv = { lastWrong: S.lastWrong, misclickSnap: S.misclickSnap, mode: S.mode, done: S.done, sandbox: S.sandbox, workout: S.workout };
                try {
                    S.mode = 'drill'; S.done = false; S.sandbox = false; S.workout = null;
                    S.lastWrong = { ply: S.ply, pos: S.pos, san: 'a3' };
                    S.misclickSnap = { lineId: S.line ? S.line.id : '', ply: S.ply, expiresAt: Date.now() + 60000 };
                    render();
                    const db = document.getElementById('drillBtns');
                    const dbR = db.getBoundingClientRect();
                    const ids = ['undoSlipBtn', 'checkWrongBtn', 'hintBtn', 'restartBtn', 'nextBtn'];
                    const vis = ids.map(id => {
                        const el = document.getElementById(id);
                        if (!el) return { id, missing: true };
                        const cs = getComputedStyle(el);
                        const r = el.getBoundingClientRect();
                        return { id, shown: cs.display !== 'none' && r.width > 0, clipped: r.right > dbR.right + 1.5 || el.scrollWidth > el.clientWidth + 1.5 };
                    });
                    return {
                        ok: document.documentElement.scrollWidth <= window.innerWidth + 1 && vis.filter(x => x.shown).length === 5 && vis.every(x => !x.clipped),
                        sw: document.documentElement.scrollWidth, iw: window.innerWidth, vis
                    };
                } finally {
                    Object.assign(S, sv);
                    render();
                }
            }"""
        )
        page.click("#profileBtn")
        page.wait_for_timeout(80)
        page.click("#profCustomizeBtn")
        page.wait_for_timeout(120)
        b45_rep = page.evaluate(
            """() => {
                const card = document.querySelector('#repModal .rep-card');
                const warn = document.getElementById('repWarn');
                const prevWarn = warn ? warn.innerHTML : '';
                const prevDisp = warn ? warn.style.display : '';
                try {
                    if (warn) { warn.style.display = 'block'; warn.textContent = 'E2E scroll visibility warning check'; }
                    const cs = card ? getComputedStyle(card) : null;
                    let scrolled = true;
                    if (card && card.scrollHeight > card.clientHeight + 2) {
                        card.scrollTop = card.scrollHeight;
                        scrolled = card.scrollTop > 0;
                        card.scrollTop = 0;
                    }
                    const warnVisible = !!(warn && warn.getBoundingClientRect().height > 0);
                    return {
                        ok: !!(card && cs && cs.overflowY === 'auto' && scrolled && warnVisible && document.documentElement.scrollWidth <= window.innerWidth + 1),
                        ovfY: cs ? cs.overflowY : '', scrolled, warnVisible,
                        sw: document.documentElement.scrollWidth, iw: window.innerWidth
                    };
                } finally {
                    if (warn) { warn.innerHTML = prevWarn; warn.style.display = prevDisp; }
                }
            }"""
        )
        page.click("#repDoneBtn")
        page.wait_for_timeout(100)
        check("bug-4 #5 800x360 5-button #drillBtns 0 overflow & #repModal .rep-card scrolls with #repWarn visible", b45_btns["ok"] and b45_rep["ok"], f"btns={b45_btns} rep={b45_rep}")

    # 8g. Milestone 3 Training Studio Phase 2 (transpose, planquiz, shadow) — offline, zero SRS mutation
    m3_pre = page.evaluate(
        """() => ({
            hideName: S.hideName,
            srs: JSON.stringify({ ST, POS_M, POS_ERR, DAILY_STAT, REVLOG, PATCHES }),
            modeSegCnt: document.querySelectorAll('#modeSeg button').length,
            scriptsCnt: document.querySelectorAll('script[src]').length,
            scriptsOrder: [...document.querySelectorAll('script[src]')].map(s => s.getAttribute('src')),
            wsOutsideApp: (() => {
                const ws = document.getElementById('workoutSheet');
                const app = document.getElementById('app');
                return !!(ws && app && !app.contains(ws) && ws.parentElement === document.body);
            })()
        })"""
    )
    page.evaluate("() => { S.hideName = false; }")
    page.click("#workoutBtn")
    page.wait_for_timeout(120)
    m3_sheet = page.evaluate(
        """() => {
            const ws = document.getElementById('workoutSheet');
            const card = ws ? ws.querySelector('.wo-card') : null;
            const els = {
                woTransposeCold: !!document.getElementById('woTransposeCold'),
                woStartTransposeBtn: !!document.getElementById('woStartTransposeBtn'),
                woPqChips: ws ? ws.querySelectorAll('[data-wo-pq]').length : 0,
                woStartPlanQuizBtn: !!document.getElementById('woStartPlanQuizBtn'),
                woShChips: ws ? ws.querySelectorAll('[data-wo-sh]').length : 0,
                woShadowBlind: !!document.getElementById('woShadowBlind'),
                woStartShadowBtn: !!document.getElementById('woStartShadowBtn'),
            };
            return {
                els,
                trInfo: (document.getElementById('woTransposeInfo')?.textContent || '').trim(),
                pqInfo: (document.getElementById('woPlanQuizInfo')?.textContent || '').trim(),
                shInfo: (document.getElementById('woShadowInfo')?.textContent || '').trim(),
                docScrollW: document.documentElement.scrollWidth,
                iw: window.innerWidth,
                cardScrollW: card ? card.scrollWidth : 0,
                cardClientW: card ? card.clientWidth : 0,
            };
        }"""
    )
    expected_scripts = [
        "repertoire.js", "chess.js", "storage.js", "srs.js",
        "repertoire_mgr.js", "engine.js", "drill.js", "ui.js",
    ]
    check(
        "M3 #workoutSheet outside #app, #modeSeg=3, 8 scripts in order, M3 sections render with 0 overflow",
        m3_pre["wsOutsideApp"]
        and m3_pre["modeSegCnt"] == 3
        and m3_pre["scriptsCnt"] == 8
        and m3_pre["scriptsOrder"] == expected_scripts
        and m3_sheet["els"]["woTransposeCold"]
        and m3_sheet["els"]["woStartTransposeBtn"]
        and m3_sheet["els"]["woPqChips"] == 4
        and m3_sheet["els"]["woStartPlanQuizBtn"]
        and m3_sheet["els"]["woShChips"] == 2
        and m3_sheet["els"]["woShadowBlind"]
        and m3_sheet["els"]["woStartShadowBtn"]
        and m3_sheet["docScrollW"] <= m3_sheet["iw"] + 1
        and m3_sheet["cardScrollW"] <= m3_sheet["cardClientW"] + 2,
        f"pre={m3_pre} sheet={m3_sheet}",
    )

    # (a) transpose E2E with cold: true
    page.evaluate("() => { const cb = document.getElementById('woTransposeCold'); if (cb) cb.checked = true; }")
    page.click("#woStartTransposeBtn")
    page.wait_for_timeout(120)
    tr_res = page.evaluate(
        """() => ({
            kind: S.workout ? S.workout.kind : '',
            woHide: !!(S.workout && S.workout.hideName === true),
            userHideKeptFalse: S.hideName === false,
            coldFlash: !!document.querySelector('#boardWrap.wo-cold-flash'),
            hasAltChip: !!document.querySelector('#moves .wo-alt-chip'),
            titleHidden: (document.getElementById('title').textContent || '').includes('[Name Hidden]'),
            sw: document.documentElement.scrollWidth,
            iw: window.innerWidth
        })"""
    )
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)
    tr_after = page.evaluate(
        """() => {
            const cb = document.getElementById('woTransposeCold');
            if (cb) cb.checked = false;
            return {
                exited: S.workout === null,
                flashCleared: !document.querySelector('#boardWrap.wo-cold-flash')
            };
        }"""
    )
    check(
        "M3 Transpose (cold:true) activates #boardWrap.wo-cold-flash, hides name without mutating S.hideName, 0 overflow & Escape exits",
        tr_res["kind"] == "transpose"
        and tr_res["woHide"]
        and tr_res["userHideKeptFalse"]
        and tr_res["coldFlash"]
        and tr_res["hasAltChip"]
        and tr_res["titleHidden"]
        and tr_res["sw"] <= tr_res["iw"] + 1
        and tr_after["exited"]
        and tr_after["flashCleared"],
        f"{tr_res} after={tr_after}",
    )

    # (b) planquiz E2E: hidden #planSvg while unanswered, DOM tap answer, empty/opp-origin real drag preview, struct fallback
    page.click("#workoutBtn")
    page.wait_for_timeout(100)
    page.click('#workoutSheet [data-wo-pq="b"]')
    page.click("#woStartPlanQuizBtn")
    page.wait_for_timeout(140)
    pq_init = page.evaluate(
        """() => {
            const svg = document.getElementById('planSvg');
            const cur = S.workout && S.workout.cur;
            return {
                kind: S.workout ? S.workout.kind : '',
                woHide: !!(S.workout && S.workout.hideName === true),
                userHideKeptFalse: S.hideName === false,
                svgEmpty: !!(svg && svg.innerHTML.trim() === '' && svg.children.length === 0),
                pqMode: cur ? cur.pqMode : '',
                fromSq: (cur && cur.pqHintMove) ? cur.pqHintMove.from : -1,
                toSq: (cur && cur.pqHintMove) ? cur.pqHintMove.to : -1,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    pq_tap_ok = False
    pq_tap_detail = str(pq_init)
    if pq_init["pqMode"] == "arrow" and pq_init["fromSq"] >= 0 and pq_init["toSq"] >= 0:
        page.click(f'#board .sq[data-i="{pq_init["fromSq"]}"]')
        page.click(f'#board .sq[data-i="{pq_init["toSq"]}"]')
        page.wait_for_timeout(140)
        pq_after_tap = page.evaluate(
            """() => {
                const svg = document.getElementById('planSvg');
                const re = (typeof OVERLAY_RE !== 'undefined') ? OVERLAY_RE : /^([gbr]:[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/;
                const toks = (S.workout && Array.isArray(S.workout.pqRevealTokens)) ? S.workout.pqRevealTokens : [];
                return {
                    revealed: !!(S.workout && S.workout.cur && S.workout.cur.pqRevealed),
                    tokCnt: toks.length,
                    toksValid: toks.length > 0 && toks.every(t => typeof t === 'string' && re.test(t)),
                    svgShapes: svg ? svg.querySelectorAll('line, circle').length : 0
                };
            }"""
        )
        pq_tap_ok = pq_after_tap["revealed"] and pq_after_tap["toksValid"] and pq_after_tap["svgShapes"] >= 1
        pq_tap_detail = f"init={pq_init} afterTap={pq_after_tap}"
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)

    # Empty/opponent-origin arrow drag + dashed preview check
    pq_drag_setup = page.evaluate(
        """() => {
            if (!startWorkout('planquiz', { pqKind: 'b', limit: 20 })) return null;
            const w = S.workout;
            const q = w.queue || [];
            const origKind = w.cur;
            const findEmptyOrOpp = (card) => {
                if (!card || card.pqMode !== 'arrow' || !card.pqAcceptsArrows || !card.pqHintMove) return null;
                let p = startPos();
                for (let k = 0; k < card.line.moves.length; k++) p = makeMove(p, card.line.moves[k]);
                const pc = p.b[card.pqHintMove.from];
                if (!pc || colorOf(pc) !== card.line.side) {
                    return { from: card.pqHintMove.from, to: card.pqHintMove.to, occ: pc || 'empty' };
                }
                return null;
            };
            let pickedIdx = -1, hit = null;
            for (let i = 0; i < q.length; i++) {
                const h = findEmptyOrOpp(q[i]);
                if (h) { pickedIdx = i; hit = h; break; }
            }
            if (pickedIdx < 0) return { found: false };
            w.idx = pickedIdx;
            loadWorkoutCard();
            const svg = document.getElementById('planSvg');
            return {
                found: true,
                from: hit.from,
                to: hit.to,
                occ: hit.occ,
                svgEmpty: !!(svg && svg.innerHTML.trim() === '')
            };
        }"""
    )
    pq_drag_ok = False
    pq_drag_detail = str(pq_drag_setup)
    if pq_drag_setup and pq_drag_setup.get("found") and pq_drag_setup.get("svgEmpty"):
        from_loc = page.locator(f'#board .sq[data-i="{pq_drag_setup["from"]}"]')
        to_loc = page.locator(f'#board .sq[data-i="{pq_drag_setup["to"]}"]')
        from_loc.scroll_into_view_if_needed()
        to_loc.scroll_into_view_if_needed()
        fb = from_loc.bounding_box()
        tb = to_loc.bounding_box()
        if fb and tb:
            fx, fy = fb["x"] + fb["width"] / 2, fb["y"] + fb["height"] / 2
            tx, ty = tb["x"] + tb["width"] / 2, tb["y"] + tb["height"] / 2
            page.mouse.move(fx, fy)
            page.mouse.down()
            page.mouse.move(tx, ty, steps=6)
            page.wait_for_timeout(60)
            mid_drag = page.evaluate(
                """() => ({
                    hasDashedPreview: !!document.querySelector('#planSvg line[stroke-dasharray]')
                })"""
            )
            page.mouse.up()
            page.wait_for_timeout(140)
            after_drag = page.evaluate(
                """() => {
                    const svg = document.getElementById('planSvg');
                    const re = (typeof OVERLAY_RE !== 'undefined') ? OVERLAY_RE : /^([gbr]:[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/;
                    const toks = (S.workout && Array.isArray(S.workout.pqRevealTokens)) ? S.workout.pqRevealTokens : [];
                    return {
                        revealed: !!(S.workout && S.workout.cur && S.workout.cur.pqRevealed),
                        toksValid: toks.length > 0 && toks.every(t => typeof t === 'string' && re.test(t)),
                        svgShapes: svg ? svg.querySelectorAll('line, circle').length : 0
                    };
                }"""
            )
            pq_drag_ok = mid_drag["hasDashedPreview"] and after_drag["revealed"] and after_drag["toksValid"] and after_drag["svgShapes"] >= 1
            pq_drag_detail = f"setup={pq_drag_setup} mid={mid_drag} after={after_drag}"
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)

    # Struct fallback quiz check
    pq_st_init = page.evaluate(
        """() => {
            if (!startWorkout('planquiz', { pqMode: 'struct', limit: 1 })) return null;
            const svg = document.getElementById('planSvg');
            const btns = [...document.querySelectorAll('#idea .wo-pq-opt[data-pq-choice]')];
            const cur = S.workout && S.workout.cur;
            const matchIdx = cur && Array.isArray(cur.pqChoices) ? cur.pqChoices.indexOf(cur.pqCorrectSt) : -1;
            return {
                pqMode: cur ? cur.pqMode : '',
                svgEmpty: !!(svg && svg.innerHTML.trim() === ''),
                choiceCnt: btns.length,
                distinctCnt: new Set(btns.map(b => b.textContent.trim())).size,
                matchIdx,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    pq_st_ok = False
    pq_st_detail = str(pq_st_init)
    if pq_st_init and pq_st_init["pqMode"] == "struct" and pq_st_init["choiceCnt"] == 3 and pq_st_init["matchIdx"] >= 0:
        page.click(f'#idea .wo-pq-opt[data-pq-choice="{pq_st_init["matchIdx"]}"]')
        page.wait_for_timeout(100)
        pq_st_after = page.evaluate(
            """() => ({
                hasOkCls: !!document.querySelector('#idea .wo-pq-opt.ok'),
                cleared: S.workout ? S.workout.cleared : 0
            })"""
        )
        pq_st_ok = (
            pq_st_init["svgEmpty"]
            and pq_st_init["distinctCnt"] == 3
            and pq_st_init["sw"] <= pq_st_init["iw"] + 1
            and pq_st_after["hasOkCls"]
            and pq_st_after["cleared"] == 1
        )
        pq_st_detail = f"init={pq_st_init} after={pq_st_after}"
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)
    page.evaluate("() => { const m = document.querySelector('#workoutSheet [data-wo-pq=\"mix\"]'); if (m) m.click(); }")
    check(
        "M3 Plan Tap hides #planSvg while unanswered, accepts tap & empty/opp-origin drag preview, reveals valid tokens & 3-choice struct fallback",
        pq_init["kind"] == "planquiz"
        and pq_init["woHide"]
        and pq_init["userHideKeptFalse"]
        and pq_init["svgEmpty"]
        and pq_init["sw"] <= pq_init["iw"] + 1
        and pq_tap_ok
        and pq_drag_ok
        and pq_st_ok,
        f"tap={pq_tap_detail} drag={pq_drag_detail} struct={pq_st_detail}",
    )

    # (c) shadow E2E (blindPlies: 2, fullBlind: true, #shadowBar in .col-top, 0 CLS blind toggle, clean exit)
    page.click("#workoutBtn")
    page.wait_for_timeout(100)
    page.click('#workoutSheet [data-wo-sh="2"]')
    page.evaluate("() => { const cb = document.getElementById('woShadowBlind'); if (cb) cb.checked = true; }")
    page.click("#woStartShadowBtn")
    page.wait_for_timeout(140)
    sh_init = page.evaluate(
        """() => {
            const sb = document.getElementById('shadowBar');
            const app = document.getElementById('app');
            const b = document.getElementById('board');
            const pcs = [...document.querySelectorAll('#board .pc')];
            const visMv = document.querySelectorAll('#moves .mv:not(.fut)').length;
            const sbR = sb ? sb.getBoundingClientRect() : null;
            return {
                kind: S.workout ? S.workout.kind : '',
                blindPlies: S.workout ? S.workout.blindPlies : 0,
                fullBlind: !!(S.workout && S.workout.fullBlind === true),
                sbVisible: !!(sb && sb.style.display !== 'none' && getComputedStyle(sb).display !== 'none'),
                sbInColTop: !!document.querySelector('.col-top #shadowBar'),
                sbNotDirectAppChild: !!(sb && app && sb.parentElement !== app),
                chipCnt: sb ? sb.querySelectorAll('.wo-sh-chip').length : 0,
                startPly: S.workout && S.workout.cur ? S.workout.cur.startPly : -1,
                targetPly: S.workout && S.workout.cur ? S.workout.cur.targetPly : -1,
                visMv,
                boardBlindCls: !!(b && b.classList.contains('wo-blind')),
                allPcOpacity0: pcs.length > 0 && pcs.every(el => getComputedStyle(el).opacity === '0'),
                sbNoSelfOvf: !!(sb && sb.scrollWidth <= sb.clientWidth + 2),
                sbFitsRight: !!(sbR && sbR.right <= window.innerWidth + 1),
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    sh_cls = page.evaluate(
        """async () => {
            let clsVal = 0;
            let po = null;
            if (typeof PerformanceObserver === 'function') {
                try {
                    po = new PerformanceObserver(list => {
                        for (const entry of list.getEntries()) {
                            if (!entry.hadRecentInput) clsVal += (entry.value || 0);
                        }
                    });
                    po.observe({ type: 'layout-shift', buffered: false });
                } catch (e) {}
            }
            const rectOf = () => {
                const r = document.getElementById('board').getBoundingClientRect();
                return { top: r.top, left: r.left, width: r.width, height: r.height };
            };
            const r0 = rectOf();
            document.getElementById('woBlindTogBtn').click();
            await new Promise(r => setTimeout(r, 60));
            const offPcs = [...document.querySelectorAll('#board .pc')];
            const offState = {
                blindOff: !document.getElementById('board').classList.contains('wo-blind'),
                allPcOpacity1: offPcs.length > 0 && offPcs.every(el => getComputedStyle(el).opacity === '1'),
                rect: rectOf()
            };
            document.getElementById('woBlindTogBtn').click();
            await new Promise(r => setTimeout(r, 60));
            const onPcs = [...document.querySelectorAll('#board .pc')];
            const onState = {
                blindOn: document.getElementById('board').classList.contains('wo-blind'),
                allPcOpacity0: onPcs.length > 0 && onPcs.every(el => getComputedStyle(el).opacity === '0'),
                rect: rectOf()
            };
            if (po) po.disconnect();
            const sameRect = (a, b) => a.top === b.top && a.left === b.left && a.width === b.width && a.height === b.height;
            return {
                clsVal,
                offBlindOk: offState.blindOff && offState.allPcOpacity1,
                onBlindOk: onState.blindOn && onState.allPcOpacity0,
                rectStableOff: sameRect(r0, offState.rect),
                rectStableOn: sameRect(r0, onState.rect),
                r0, rOff: offState.rect, rOn: onState.rect
            };
        }"""
    )
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)
    sh_exit = page.evaluate(
        """() => {
            const cb = document.getElementById('woShadowBlind');
            if (cb) cb.checked = false;
            const b = document.getElementById('board');
            const sb = document.getElementById('shadowBar');
            const pcs = [...document.querySelectorAll('#board .pc')];
            return {
                exited: S.workout === null,
                sbHidden: !!(sb && sb.style.display === 'none'),
                blindCleared: !!(b && !b.classList.contains('wo-blind')),
                allPcOpacity1: pcs.length > 0 && pcs.every(el => getComputedStyle(el).opacity === '1')
            };
        }"""
    )
    check(
        "M3 Shadow (2-ply blindfold) renders #shadowBar in .col-top, hides chips from #moves, opacity:0 with 0 CLS toggle & Escape restores board",
        sh_init["kind"] == "shadow"
        and sh_init["blindPlies"] == 2
        and sh_init["fullBlind"]
        and sh_init["sbVisible"]
        and sh_init["sbInColTop"]
        and sh_init["sbNotDirectAppChild"]
        and sh_init["chipCnt"] == 2
        and sh_init["visMv"] == sh_init["startPly"]
        and sh_init["visMv"] < sh_init["targetPly"]
        and sh_init["boardBlindCls"]
        and sh_init["allPcOpacity0"]
        and sh_init["sbNoSelfOvf"]
        and sh_init["sbFitsRight"]
        and sh_init["sw"] <= sh_init["iw"] + 1
        and sh_cls["clsVal"] == 0
        and sh_cls["offBlindOk"]
        and sh_cls["onBlindOk"]
        and sh_cls["rectStableOff"]
        and sh_cls["rectStableOn"]
        and sh_exit["exited"]
        and sh_exit["sbHidden"]
        and sh_exit["blindCleared"]
        and sh_exit["allPcOpacity1"],
        f"init={sh_init} cls={sh_cls} exit={sh_exit}",
    )

    m3_post = page.evaluate(
        """(prevHideName) => {
            S.hideName = prevHideName;
            const postSrs = JSON.stringify({ ST, POS_M, POS_ERR, DAILY_STAT, REVLOG, PATCHES });
            const raw = encodeSave();
            const decoded = JSON.parse(decodeURIComponent(escape(atob(raw.slice('REPS_V4:'.length)))));
            const woStr = JSON.stringify(WORKOUT_REC);
            const m3Keys = ['trRuns','trStreakBest','trColdBest','pqRuns','pqPctBest','pqStreakBest','shRuns','sh2Best','sh4Best','shBlindBest'];
            return {
                postSrs,
                woSize: woStr.length,
                noWoInBackup: !('workoutRec' in decoded) && !('workout' in decoded) && m3Keys.every(k => !(k in decoded))
            };
        }""",
        m3_pre["hideName"],
    )
    check(
        "M3 workouts leave all 6 SRS stores byte-identical & exclude WORKOUT_REC (<=2048B) from encodeSave()",
        m3_post["postSrs"] == m3_pre["srs"] and m3_post["noWoInBackup"] and m3_post["woSize"] <= 2048,
        f"srsSame={m3_post['postSrs'] == m3_pre['srs']} noWoInBackup={m3_post['noWoInBackup']} woSize={m3_post['woSize']}",
    )

    # 8h. Milestone 4 Training Studio Phase 3 (warmup, curveball, 0-CLS shot-clock, #statsPanel PB strip, zero lichess.org/api calls)
    m4_pre = page.evaluate(
        """async () => {
            const btn = document.getElementById('workoutBtn');
            const ws = document.getElementById('workoutSheet');
            const app = document.getElementById('app');
            const track = document.getElementById('shotClockTrack');
            const r0 = track ? track.getBoundingClientRect() : null;
            let clsVal = 0;
            let po = null;
            if (typeof PerformanceObserver === 'function') {
                try {
                    po = new PerformanceObserver(list => {
                        for (const entry of list.getEntries()) {
                            if (!entry.hadRecentInput) clsVal += (entry.value || 0);
                        }
                    });
                    po.observe({ type: 'layout-shift', buffered: false });
                } catch (e) {}
            }
            openWorkoutSheet();
            await new Promise(r => setTimeout(r, 80));
            const card = ws ? ws.querySelector('.wo-card') : null;
            const sheetEls = {
                wuSec: !!document.getElementById('woWarmupSec'),
                wuInfo: !!document.getElementById('woWarmupInfo'),
                wuBtn: !!document.getElementById('woStartWarmupBtn'),
                cbSec: !!document.getElementById('woCurveballSec'),
                cbSrcCnt: ws ? ws.querySelectorAll('[data-wo-cbsrc]').length : 0,
                cbPliesCnt: ws ? ws.querySelectorAll('[data-wo-cbplies]').length : 0,
                cbInfo: !!document.getElementById('woCurveballInfo'),
                cbBtn: !!document.getElementById('woStartCurveballBtn'),
                cardNoOvf: !!(card && card.scrollWidth <= card.clientWidth + 2),
                docScrollW: document.documentElement.scrollWidth,
                iw: window.innerWidth,
            };
            closeWorkoutSheet();
            await new Promise(r => setTimeout(r, 80));
            if (po) po.disconnect();
            const r1 = track ? track.getBoundingClientRect() : null;
            return {
                hasBtn: !!btn,
                outsideApp: !!(ws && app && !app.contains(ws) && ws.parentElement === document.body),
                trackH: r0 ? Math.round(r0.height) : -1,
                trackStable: !!(r0 && r1 && r0.top === r1.top && r0.left === r1.left && r0.width === r1.width && r0.height === r1.height),
                clsVal,
                sheetEls,
                hideName: S.hideName,
                srs: JSON.stringify({ ST, POS_M, POS_ERR, DAILY_STAT, REVLOG, PATCHES }),
            };
        }"""
    )
    check(
        "M4 #workoutSheet outside #app, permanent 4px #shotClockTrack (0 CLS) & M4 controls render with 0 overflow",
        m4_pre["hasBtn"]
        and m4_pre["outsideApp"]
        and m4_pre["trackH"] == 4
        and m4_pre["trackStable"]
        and m4_pre["clsVal"] == 0
        and m4_pre["sheetEls"]["wuSec"]
        and m4_pre["sheetEls"]["wuInfo"]
        and m4_pre["sheetEls"]["wuBtn"]
        and m4_pre["sheetEls"]["cbSec"]
        and m4_pre["sheetEls"]["cbSrcCnt"] == 4
        and m4_pre["sheetEls"]["cbPliesCnt"] == 2
        and m4_pre["sheetEls"]["cbInfo"]
        and m4_pre["sheetEls"]["cbBtn"]
        and m4_pre["sheetEls"]["cardNoOvf"]
        and m4_pre["sheetEls"]["docScrollW"] <= m4_pre["sheetEls"]["iw"] + 1,
        str({k: v for k, v in m4_pre.items() if k != "srs"}),
    )

    # Warmup: launch via #woStartWarmupBtn, confirm 8-card circuit, 0px overflow & Escape exit
    page.click("#workoutBtn")
    page.wait_for_timeout(100)
    page.click("#woStartWarmupBtn")
    page.wait_for_timeout(140)
    wu_res = page.evaluate(
        """() => ({
            kind: S.workout ? S.workout.kind : '',
            qLen: S.workout && Array.isArray(S.workout.queue) ? S.workout.queue.length : 0,
            stagesCnt: S.workout && Array.isArray(S.workout.wuStages) ? S.workout.wuStages.length : 0,
            sw: document.documentElement.scrollWidth,
            iw: window.innerWidth
        })"""
    )
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)
    wu_exited = page.evaluate("() => S.workout === null && S.sandbox === false")
    check(
        "M4 warmup launches 8-card circuit via #woStartWarmupBtn with 0 overflow & Escape exits cleanly",
        wu_res["kind"] == "warmup"
        and wu_res["qLen"] == 8
        and wu_res["stagesCnt"] == 4
        and wu_res["sw"] <= wu_res["iw"] + 1
        and wu_exited,
        f"{wu_res} exited={wu_exited}",
    )

    # Curveball: launch via #workoutBtn -> #woStartCurveballBtn, verify sandbox/spar/#sbSaveBtn disabled/#sbEngine hidden,
    # finish round, verify exact disclaimer & passive rel="noopener" Lichess analysis link, S.sandbox === false & Escape exit
    page.click("#workoutBtn")
    page.wait_for_timeout(100)
    page.click("#woStartCurveballBtn")
    page.wait_for_timeout(180)
    cb_active = page.evaluate(
        """() => {
            const active = !!(S.workout && S.workout.kind === 'curveball' && S.sandbox === true && S.sbSpar === true);
            const sbSave = document.getElementById('sbSaveBtn');
            const sbEng = document.getElementById('sbEngine');
            const saveDisabled = !!(sbSave && sbSave.disabled === true);
            const engHidden = !sbEng || getComputedStyle(sbEng).display === 'none';
            const sw = document.documentElement.scrollWidth;
            const iw = window.innerWidth;
            if (active && S.workout.cb) {
                if (S.workout.cb.waitingDeviation) applyCurveballFallbackDeviation(S.workout, 'e2e_fast');
                finishCurveballRound();
            }
            const idea = document.getElementById('idea');
            const html = idea ? idea.innerHTML : '';
            const lic = idea ? idea.querySelector('a.wo-btn.wo-lic-link') : null;
            return {
                active,
                saveDisabled,
                engHidden,
                sw,
                iw,
                hasDisc: html.includes('Tactical check only - verify opening theory on Lichess Explorer'),
                hasLic: !!(lic && lic.tagName === 'A' && (lic.getAttribute('href') || '').startsWith('https://lichess.org/analysis/standard/') && (lic.getAttribute('rel') || '').includes('noopener')),
                sbClosedOnFinish: S.sandbox === false
            };
        }"""
    )
    page.keyboard.press("Escape")
    page.wait_for_timeout(120)
    cb_exited = page.evaluate("() => S.workout === null && S.sandbox === false")
    check(
        "M4 curveball runs in S.sandbox/sbSpar (#sbSaveBtn disabled, #sbEngine hidden), shows disclaimer + Lichess rel=noopener link & exits cleanly",
        cb_active["active"]
        and cb_active["saveDisabled"]
        and cb_active["engHidden"]
        and cb_active["sw"] <= cb_active["iw"] + 1
        and cb_active["hasDisc"]
        and cb_active["hasLic"]
        and cb_active["sbClosedOnFinish"]
        and cb_exited,
        f"{cb_active} exited={cb_exited}",
    )

    # #statsPanel WORKOUT_REC PB strip: verify '--' (0 runs / pending first / -9999 sentinel), '-0.25' / '-1.25' pawn units, '+1.45', 8 .st-wo-tile tiles, 0 undefined/NaN, 0px overflow
    cb_fmt_res = page.evaluate(
        """() => {
            const savedRec = JSON.parse(JSON.stringify(WORKOUT_REC));
            const savedWo = S.workout;
            const dk = localDayKey();
            try {
                // 0 runs -> '--' in both PB card and finish card
                WORKOUT_REC = sanitizeWorkoutRec({ v: 1, lastDay: dk, totalRuns: 1, cbRuns: 0, cbHeldBest: 0, cbBestCp: 0 });
                S.workout = { kind: 'curveball', over: true, cleared: 0, total: 1, fails: 1, cb: { waitingEval: false, held: false, deltaCp: -950, evalSource: 'stockfish' } };
                const pb0Html = buildStatsWorkoutPbHtml();
                const fin0Html = workoutFinishCard();
                const pb0OneRun = pb0Html.includes('1 run') && !pb0Html.includes('1 runs');
                const zeroDash = pb0Html.includes('-- · 0r') && !pb0Html.includes('+0cp') && !pb0Html.includes('0.00') && fin0Html.includes('<div class="k">Personal Best</div><div class="v">--</div>');

                // Pending first run -> '--'
                S.workout = { kind: 'curveball', over: true, cleared: 0, total: 1, fails: 0, cb: { waitingEval: true, held: false, deltaCp: null, evalSource: 'pending' } };
                const pbPendHtml = buildStatsWorkoutPbHtml();
                const finPendHtml = workoutFinishCard();
                const pendDash = pbPendHtml.includes('-- · 0r') && finPendHtml.includes('<div class="k">Personal Best</div><div class="v">--</div>');

                // Held non-SF run (cbBestCp: -9999 sentinel) -> '3 held · --' / 'best -- · 1r'
                WORKOUT_REC = sanitizeWorkoutRec({ v: 1, lastDay: dk, totalRuns: 1, cbRuns: 1, cbHeldBest: 3, cbBestCp: -9999 });
                S.workout = { kind: 'curveball', over: true, cleared: 1, total: 1, fails: 0, cb: { waitingEval: false, held: true, deltaCp: null, evalSource: 'unavailable' } };
                const pbNoSfHtml = buildStatsWorkoutPbHtml();
                const finNoSfHtml = workoutFinishCard();
                const noSfSentinelOk = pbNoSfHtml.includes('best -- · 1r') && !pbNoSfHtml.includes('-99.99') && finNoSfHtml.includes('3 held · --') && !finNoSfHtml.includes('-99.99');

                // Held -25cp SF run -> '-0.25'
                WORKOUT_REC = sanitizeWorkoutRec({ v: 1, lastDay: dk, totalRuns: 2, cbRuns: 2, cbHeldBest: 3, cbBestCp: -25 });
                S.workout = { kind: 'curveball', over: true, cleared: 1, total: 1, fails: 0, cb: { waitingEval: false, held: true, deltaCp: -25, evalSource: 'stockfish' } };
                const pbNeg25Html = buildStatsWorkoutPbHtml();
                const finNeg25Html = workoutFinishCard();
                const neg25Ok = pbNeg25Html.includes('best -0.25 · 2r') && finNeg25Html.includes('3 held · -0.25') && !finNeg25Html.includes('-25cp');

                // Negative held PB (-125 cp -> '-1.25', never '-125cp')
                WORKOUT_REC = sanitizeWorkoutRec({ v: 1, lastDay: dk, totalRuns: 2, cbRuns: 2, cbHeldBest: 1, cbBestCp: -125 });
                S.workout = { kind: 'curveball', over: true, cleared: 1, total: 1, fails: 0, cb: { waitingEval: false, held: true, deltaCp: -125, evalSource: 'stockfish' } };
                const pbNegHtml = buildStatsWorkoutPbHtml();
                const finNegHtml = workoutFinishCard();
                const negPawnsOk = pbNegHtml.includes('best -1.25') && !pbNegHtml.includes('-125cp') && finNegHtml.includes('1 held · -1.25') && !finNegHtml.includes('-125cp');
                return { pb0OneRun, zeroDash, pendDash, noSfSentinelOk, neg25Ok, negPawnsOk, pbNoSfHtml: pbNoSfHtml.slice(0, 300), finNoSfHtml: finNoSfHtml.slice(0, 300), pbNegHtml: pbNegHtml.slice(0, 300), finNegHtml: finNegHtml.slice(0, 300) };
            } finally {
                WORKOUT_REC = savedRec;
                S.workout = savedWo;
            }
        }"""
    )
    check(
        "M4 / Wave 2a cbBestCp pawn-unit formatting ('-0.25' / '-1.25' / '--' sentinel, pending '--', '1 run' pluralization)",
        cb_fmt_res["pb0OneRun"] and cb_fmt_res["zeroDash"] and cb_fmt_res["pendDash"] and cb_fmt_res["noSfSentinelOk"] and cb_fmt_res["neg25Ok"] and cb_fmt_res["negPawnsOk"],
        str(cb_fmt_res),
    )

    seed_ok = page.evaluate(
        """() => {
            const dk = localDayKey();
            WORKOUT_REC = sanitizeWorkoutRec({
                v: 1, lastDay: dk, totalRuns: 12, totalCleared: 48,
                prBulletBest: 5, prBlitzBest: 9, prRapidBest: 6, prStreakBest: 7, prFastMs: 920,
                crRuns: 3, crClearedBest: 10, crCleanPctBest: 88,
                gaRuns: 2, gaCleanBest: 4, gaHubsCleared: 2,
                trRuns: 2, trStreakBest: 5, trColdBest: 3,
                pqRuns: 2, pqPctBest: 90, pqStreakBest: 4,
                shRuns: 2, sh2Best: 4, sh4Best: 2, shBlindBest: 1,
                cbRuns: 2, cbHeldBest: 3, cbBestCp: 145,
                wuRuns: 3, wuBestSec: 185, wuStreak: 4, wuLastDay: dk
            });
            return Object.keys(WORKOUT_REC).length === 32;
        }"""
    )
    page.click("#statsTogBtn")
    page.wait_for_timeout(160)
    pb_res = page.evaluate(
        """() => {
            const card = document.getElementById('stWorkoutPbCard');
            const sp = document.getElementById('statsPanel');
            const txt = card ? (card.textContent || '') : '';
            const tiles = card ? [...card.querySelectorAll('.st-wo-tile')] : [];
            const labels = tiles.map(t => (t.querySelector('.st-wo-k')?.textContent || '').trim());
            const cbTile = tiles.find(t => (t.querySelector('.st-wo-k')?.textContent || '').trim() === 'Curveball');
            const cbTileTxt = cbTile ? (cbTile.textContent || '') : '';
            const cardR = card ? card.getBoundingClientRect() : null;
            const tilesFit = !!(cardR && tiles.every(t => {
                const r = t.getBoundingClientRect();
                return r.left >= cardR.left - 1 && r.right <= cardR.right + 1;
            }));
            const expectedLabels = ['Pressure', 'Cram', 'Gauntlet', 'Transpose', 'Plan Tap', 'Shadow', 'Curveball', 'Warmup'];
            return {
                exists: !!card,
                tileCnt: tiles.length,
                labelsOk: expectedLabels.every(lbl => labels.includes(lbl)),
                cbPawnPos: cbTileTxt.includes('best +1.45') && !cbTileTxt.includes('145cp'),
                tilesFit,
                noBadTxt: !!card && !txt.includes('undefined') && !txt.includes('NaN') && !txt.includes('Infinity'),
                spOvf: sp ? (sp.scrollWidth <= sp.clientWidth + 1) : false,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    page.click("#statsTogBtn")
    page.wait_for_timeout(100)
    check(
        "M4 #statsPanel WORKOUT_REC PB strip (32 keys) renders 8 .st-wo-tile tiles (+1.45 pawns) with 0px horizontal overflow",
        seed_ok
        and pb_res["exists"]
        and pb_res["tileCnt"] == 8
        and pb_res["labelsOk"]
        and pb_res["cbPawnPos"]
        and pb_res["tilesFit"]
        and pb_res["noBadTxt"]
        and pb_res["spOvf"]
        and pb_res["sw"] <= pb_res["iw"] + 1,
        f"seedOk={seed_ok} pb={pb_res}",
    )

    m4_post = page.evaluate(
        """(prevHideName) => {
            S.hideName = prevHideName;
            return JSON.stringify({ ST, POS_M, POS_ERR, DAILY_STAT, REVLOG, PATCHES });
        }""",
        m4_pre["hideName"],
    )
    check(
        "M4 workouts leave all 6 SRS stores byte-identical",
        m4_post == m4_pre["srs"],
        f"srsSame={m4_post == m4_pre['srs']}",
    )

    lichess_api_hits = [u for u in bad_http if "lichess.org/api" in u] + lichess_api_reqs
    check("M4 zero unauthenticated lichess.org/api requests during suite", len(lichess_api_hits) == 0, str(lichess_api_hits))

    # 9. Zero page errors, zero unexpected console errors, zero 404/5xx, zero local requestfailed
    check("Zero pageerror events", len(errors) == 0, str(errors))
    check("Zero HTTP >=400 responses", len(bad_http) == 0, str(bad_http))
    check("Zero local requestfailed events", len(req_failed) == 0, str(req_failed))
    check("Zero console.error messages", len(console_errs) == 0, str(console_errs))

    context.close()


def run_coarse_tablet_check(browser, base_url, vp_w=820, vp_h=1180, failures=None):
    print(f"\n=== Chrome E2E Coarse-Pointer {vp_w}x{vp_h} ===")
    errors = []
    bad_http = []
    console_errs = []
    req_failed = []
    lichess_api_reqs = []
    is_wide_coarse = vp_w >= 720
    context = browser.new_context(viewport={"width": vp_w, "height": vp_h}, has_touch=True, is_mobile=True)
    page = context.new_page()
    attach_lichess_blocker(page, lichess_api_reqs)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: bad_http.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    page.on("requestfailed", lambda r: req_failed.append(f"{r.url}: {r.failure}") if r.url.startswith(base_url) else None)
    page.on("dialog", lambda d: d.accept())
    page.goto(base_url + "/index.html", wait_until="domcontentloaded")
    page.wait_for_selector("#board .sq", timeout=10000)
    page.wait_for_timeout(300)
    if page.evaluate("() => { const m = document.getElementById('profileModal'); return m && m.style.display !== 'none'; }"):
        page.click('#profList [data-pid="nara"]')
        page.wait_for_timeout(120)
    res = page.evaluate(
        """(isWide) => {
            const coarse = window.matchMedia('(pointer: coarse)').matches;
            const bad = [];
            const sel = isWide
                ? '.iconBtn,.pillTog,.ctl-row .pillTog,#modeSeg button,#lineSel,#drillBtns button,#workoutBtn,.prof-pill,.tab,.tb-tabs button'
                : '#drillBtns button,#modeSeg button,.tb-tabs button';
            const minWSel = '.iconBtn,.ctl-row .pillTog';
            document.querySelectorAll(sel).forEach(el => {
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden') return;
                const r = el.getBoundingClientRect();
                if (r.width === 0 && r.height === 0) return;
                const needW = isWide && el.matches(minWSel);
                if (r.height < 43.5 || (needW && r.width < 43.5)) {
                    bad.push({ id: el.id || el.className, w: r.width, h: r.height });
                }
            });
            const woBtn = document.getElementById('workoutBtn');
            const woBtnH = woBtn ? woBtn.getBoundingClientRect().height : 0;
            return { coarse, bad, woBtnH, sw: document.documentElement.scrollWidth, iw: window.innerWidth };
        }""",
        is_wide_coarse,
    )
    # Also verify #workoutSheet max-height/single-scroll & coarse 44px .wo-btn/.wo-chip/.wo-chk/.iconBtn targets
    page.click("#workoutBtn")
    page.wait_for_timeout(120)
    wo_coarse = page.evaluate(
        """() => {
            const ws = document.getElementById('workoutSheet');
            const card = ws ? ws.querySelector('.wo-card') : null;
            const cs = card ? getComputedStyle(card) : null;
            const r = card ? card.getBoundingClientRect() : null;
            const badWo = [];
            ws.querySelectorAll('.iconBtn, .wo-btn, .wo-chip, .wo-chk').forEach(el => {
                const er = el.getBoundingClientRect();
                if (er.width === 0 && er.height === 0) return;
                const needW = el.classList.contains('iconBtn') || el.classList.contains('wo-chip');
                if (er.height < 43.5 || (needW && er.width < 43.5)) {
                    badWo.push({ id: el.id || el.className, w: er.width, h: er.height });
                }
            });
            const chkCnt = ws.querySelectorAll('.wo-chk').length;
            let finBtnCoarse44 = false;
            for (const sheet of document.styleSheets) {
                let rules;
                try { rules = sheet.cssRules; } catch (_) { continue; }
                for (const rule of rules) {
                    if (rule.conditionText && rule.conditionText.includes('pointer: coarse')) {
                        for (const sub of rule.cssRules || []) {
                            if (sub.selectorText && sub.selectorText.includes('.wo-fin-btns .wo-btn') && sub.style.minHeight === '44px') {
                                finBtnCoarse44 = true;
                            }
                        }
                    }
                }
            }
            return {
                ovfY: cs ? cs.overflowY : '',
                fitsH: !!(r && r.height <= window.innerHeight + 1),
                bgNoScroll: !!(ws && ws.scrollHeight <= ws.clientHeight + 2),
                chkCnt,
                hasWuBtn: !!document.getElementById('woStartWarmupBtn'),
                hasCbBtn: !!document.getElementById('woStartCurveballBtn'),
                cbSrcCnt: ws.querySelectorAll('[data-wo-cbsrc]').length,
                cbPliesCnt: ws.querySelectorAll('[data-wo-cbplies]').length,
                finBtnCoarse44,
                badWo,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    page.click("#woCloseBtn")
    page.wait_for_timeout(100)
    # Also verify active #shadowBar .wo-sh-tog & rendered .wo-fin-btns .wo-btn reach >=44px on coarse viewports
    page.evaluate("() => { startWorkout('shadow', { blindPlies: 2, fullBlind: true, limit: 1 }); }")
    page.wait_for_timeout(120)
    sh_coarse = page.evaluate(
        """() => {
            const sb = document.getElementById('shadowBar');
            const tog = document.getElementById('woBlindTogBtn');
            const togH = tog ? tog.getBoundingClientRect().height : 0;
            return {
                sbVisible: !!(sb && sb.style.display !== 'none'),
                sbNoSelfOvf: !!(sb && sb.scrollWidth <= sb.clientWidth + 2),
                togH,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    sh_mv = page.evaluate(
        """() => {
            if (!S.workout || !S.line || !S.line.moves) return null;
            const m = S.line.moves[S.ply];
            return m ? { from: m.from, to: m.to } : null;
        }"""
    )
    fin_btns_coarse = {"cnt": 0, "badFin": []}
    if sh_mv:
        page.click(f'#board .sq[data-i="{sh_mv["from"]}"]')
        page.click(f'#board .sq[data-i="{sh_mv["to"]}"]')
        page.wait_for_timeout(1100)
        fin_btns_coarse = page.evaluate(
            """() => {
                const btns = [...document.querySelectorAll('#idea .wo-fin-btns .wo-btn')];
                const badFin = btns.filter(el => el.getBoundingClientRect().height < 43.5).map(el => ({ t: el.textContent.trim(), h: el.getBoundingClientRect().height }));
                return { cnt: btns.length, badFin };
            }"""
        )
    page.keyboard.press("Escape")
    page.wait_for_timeout(100)
    page.click("#statsTogBtn")
    page.wait_for_timeout(120)
    hz_coarse = page.evaluate(
        """() => {
            const badHz = [];
            const checkGrp = (root, sel, minWSel) => {
                root.querySelectorAll(sel).forEach(el => {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden') return;
                    const er = el.getBoundingClientRect();
                    if (er.width === 0 && er.height === 0) return;
                    const needW = minWSel && el.matches(minWSel);
                    if (er.height < 43.5 || (needW && er.width < 43.5)) {
                        badHz.push({ id: el.id || el.className, w: er.width, h: er.height });
                    }
                });
            };
            const sp = document.getElementById('statsPanel');
            if (sp) {
                checkGrp(sp, '#stCloseBtn,.st-tab,.st-seg-btn,.st-sel,.st-hz-cram,.st-btns button', '#stCloseBtn,.st-hz-cram,.st-btns button');
                const setTab = sp.querySelector('[data-stab="settings"]');
                if (setTab) {
                    setTab.click();
                    checkGrp(sp, '.set-row select,.set-row button', '');
                    const progTab = sp.querySelector('[data-stab="progress"]');
                    if (progTab) progTab.click();
                }
            }
            const card = document.getElementById('stWorkoutPbCard');
            const txt = card ? (card.textContent || '') : '';
            return {
                cnt: document.querySelectorAll('#statsPanel .st-hz-cram').length,
                badHz,
                pbExists: !!card,
                pbTiles: card ? card.querySelectorAll('.st-wo-tile').length : 0,
                pbNoBadTxt: !!card && !txt.includes('undefined') && !txt.includes('NaN') && !txt.includes('Infinity'),
                spOvf: sp ? (sp.scrollWidth <= sp.clientWidth + 1) : false,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    page.click("#statsTogBtn")
    page.wait_for_timeout(80)

    # Check #treePanel, #repModal, #dr-games (plus #profileModal/#helpModal on narrow <720px) coarse 44px & 0 overflow
    page.click("#treeTogBtn")
    page.wait_for_timeout(120)
    tr_coarse = page.evaluate(
        """() => {
            const p = document.getElementById('treePanel');
            const bad = [];
            if (p) {
                p.querySelectorAll('#treeCloseBtn,.tree-hd button,.tr-crumb,.tr-sides button,.tr-item,.tree-go').forEach(el => {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden') return;
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 && r.height === 0) return;
                    const needW = el.matches('#treeCloseBtn,.tr-crumb,.tr-sides button');
                    if (r.height < 43.5 || (needW && r.width < 43.5)) bad.push({ id: el.id || el.className, w: r.width, h: r.height });
                });
                // Bet B Sibling Contrast coarse checks on Scotch 3.d4 hub
                const sv = { tab: S.tab, filt: S.filt, struct: S.struct, treePath: (S.treePath || []).slice(), treeView: S.treeView, treeContrast: S.treeContrast };
                const scTab = TABS.findIndex(t => t.gid === 'sc');
                if (scTab >= 0) {
                    S.tab = scTab; S.filt = 'all'; S.struct = 'all'; S.treeView = 'tree'; S.treeContrast = null;
                    S.treePath = ['e4', 'e5', 'Nf3', 'Nc6', 'd4'];
                    window.renderTreePanel();
                    const cmpBtn = document.getElementById('trCompareBtn');
                    if (!cmpBtn) {
                        bad.push({ id: 'missing:#trCompareBtn', w: 0, h: 0 });
                    } else {
                        const cr = cmpBtn.getBoundingClientRect();
                        if (cr.height < 43.5) bad.push({ id: 'trCompareBtn', w: cr.width, h: cr.height });
                        cmpBtn.click();
                        p.querySelectorAll('.tr-sib-pill,.tr-prev-btn,#trCompareBackBtn').forEach(el => {
                            const cs = getComputedStyle(el);
                            if (cs.display === 'none' || cs.visibility === 'hidden') return;
                            const r = el.getBoundingClientRect();
                            if (r.width === 0 && r.height === 0) return;
                            const needW = el.matches('.tr-sib-pill,.tr-prev-btn');
                            if (r.height < 43.5 || (needW && r.width < 43.5)) bad.push({ id: el.id || el.className, w: r.width, h: r.height });
                        });
                        if (p.scrollWidth > p.clientWidth + 2 || document.documentElement.scrollWidth > window.innerWidth + 1) {
                            bad.push({ id: 'contrastOverflow', w: p.scrollWidth, h: document.documentElement.scrollWidth });
                        }
                    }
                    S.tab = sv.tab; S.filt = sv.filt; S.struct = sv.struct;
                    S.treePath = sv.treePath; S.treeView = sv.treeView; S.treeContrast = sv.treeContrast;
                    window.renderTreePanel();
                }
            }
            return { bad, ovf: p ? (p.scrollWidth <= p.clientWidth + 2) : false, sw: document.documentElement.scrollWidth, iw: window.innerWidth };
        }"""
    )
    page.click("#treeTogBtn")
    page.wait_for_timeout(80)

    page.click("#profileBtn")
    page.wait_for_timeout(80)
    page.click("#profCustomizeBtn")
    page.wait_for_timeout(120)
    rep_coarse = page.evaluate(
        """() => {
            const m = document.getElementById('repModal');
            const bad = [];
            if (m) {
                m.querySelectorAll('.iconBtn,.rm-star,.rm-seg button,.rm-exp,.rep-presets button').forEach(el => {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden') return;
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 && r.height === 0) return;
                    const needW = el.matches('.iconBtn,.rm-star,.rm-seg button');
                    if (r.height < 43.5 || (needW && r.width < 43.5)) bad.push({ id: el.id || el.className, w: r.width, h: r.height });
                });
            }
            return { bad, ovf: m ? (m.scrollWidth <= m.clientWidth + 2) : false, sw: document.documentElement.scrollWidth, iw: window.innerWidth };
        }"""
    )
    page.click("#repCloseBtn")
    page.wait_for_timeout(80)

    gm_tab = page.locator('.tb-tabs button[data-dr="games"]')
    gm_coarse = {"bad": [], "ovf": False, "sw": 0, "iw": vp_w}
    if gm_tab.count() > 0:
        gm_tab.click()
        page.wait_for_timeout(120)
        gm_coarse = page.evaluate(
            """() => {
                const dr = document.getElementById('dr-games');
                const bad = [];
                if (dr) {
                    dr.querySelectorAll('#gmUser,.gm-top-row button,.gm-chip,.gm-chk-row label').forEach(el => {
                        const cs = getComputedStyle(el);
                        if (cs.display === 'none' || cs.visibility === 'hidden') return;
                        const r = el.getBoundingClientRect();
                        if (r.width === 0 && r.height === 0) return;
                        if (r.height < 43.5) bad.push({ id: el.id || el.className, w: r.width, h: r.height });
                    });
                }
                return { bad, ovf: dr ? (dr.scrollWidth <= dr.clientWidth + 2) : false, sw: document.documentElement.scrollWidth, iw: window.innerWidth };
            }"""
        )
        gm_tab.click()
        page.wait_for_timeout(80)

    modal_extra_bad = []
    if not is_wide_coarse:
        page.click("#profileBtn")
        page.wait_for_timeout(100)
        modal_extra_bad += page.evaluate(
            """() => {
                const m = document.getElementById('profileModal');
                const bad = [];
                if (m) m.querySelectorAll('.iconBtn,#profCustomizeBtn,.prof-add input,.prof-add button').forEach(el => {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden') return;
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 && r.height === 0) return;
                    const needW = el.classList.contains('iconBtn');
                    if (r.height < 43.5 || (needW && r.width < 43.5)) bad.push({ id: el.id || el.className, w: r.width, h: r.height });
                });
                return bad;
            }"""
        )
        page.click("#profCloseBtn")
        page.wait_for_timeout(80)
        page.click("#helpBtn")
        page.wait_for_timeout(100)
        modal_extra_bad += page.evaluate(
            """() => {
                const m = document.getElementById('helpModal');
                const bad = [];
                if (m) m.querySelectorAll('.iconBtn').forEach(el => {
                    const cs = getComputedStyle(el);
                    if (cs.display === 'none' || cs.visibility === 'hidden') return;
                    const r = el.getBoundingClientRect();
                    if (r.width === 0 && r.height === 0) return;
                    if (r.height < 43.5 || r.width < 43.5) bad.push({ id: el.id || el.className, w: r.width, h: r.height });
                });
                return bad;
            }"""
        )
        page.keyboard.press("Escape")
        page.wait_for_timeout(80)

    extra_controls_bad = page.evaluate(
        """() => {
            const bad = [];
            const checkEl = (el, tag, needW) => {
                if (!el) return;
                const cs = getComputedStyle(el);
                if (cs.display === 'none' || cs.visibility === 'hidden') return;
                const r = el.getBoundingClientRect();
                if (r.width === 0 && r.height === 0) return;
                if (r.height < 43.5 || (needW && r.width < 43.5)) bad.push({ id: tag, w: r.width, h: r.height });
            };
            const now = Date.now();
            // 1. #learnBtns button
            const prevMode = S.mode, prevLine = S.line, prevPly = S.ply, prevDone = S.done, prevLf = S.lastFinish;
            const prevTab = S.tab, prevBypass = DAILY_STAT.bypassDay, prevDay = DAILY_STAT.day, prevDoneCnt = DAILY_STAT.done, prevSnap = DAILY_STAT.snap;
            const l0 = ALL.find(l => isQueueLine(l) && l.k !== 'p') || ALL.find(l => isActiveLine(l) && l.k !== 'p') || ALL[0];
            if (l0) {
                S.mode = 'learn'; S.line = l0; S.ply = Math.min(2, l0.moves.length); S.done = false; S.workout = null; S.sandbox = false;
                render();
                document.querySelectorAll('#learnBtns button').forEach((b, i) => checkEl(b, 'learnBtn:' + (b.id || i), false));
                // 2. .fc-act
                const prevSt = ST[l0.id];
                ST[l0.id] = { state:'review', reps:4, ivl:5, S:5, D:7.0, lapses:4, leech:1, s:0, due:now - DAY, lastRev:now - 2*DAY, seen:1 };
                S.mode = 'drill'; S.done = true; S.graded = true;
                S.lastFinish = { mode:'drill', line:l0, before:{ state:'review', ivl:5, S:5, D:7.0, lapses:3, s:0, reps:3 }, res:{ ...ST[l0.id] }, elapsedSec:12, cleanCnt:2, totalUser:6, q:'again', highlights:[], newAuto:0, isCollapse:true, firstSlipPly:4 };
                render();
                document.querySelectorAll('#idea .fc-act').forEach((b, i) => checkEl(b, 'fc-act:' + (b.id || i), true));
                // 3. #dbRescueBtn
                S.tab = 0; S.done = false; S.graded = false; S.lastFinish = null;
                DAILY_STAT.bypassDay = ''; DAILY_STAT.day = localDayKey(new Date(now)); DAILY_STAT.done = 99;
                DAILY_STAT.snap = { v: 6, day: DAILY_STAT.day, ids: [], revIds: [], learnIds: [], newIds: [], doneIds: [], newAllow: 0 };
                renderDailyBar();
                const rb = document.getElementById('dbRescueBtn');
                if (rb) checkEl(rb, 'dbRescueBtn', true);
                else bad.push({ id: 'missing:dbRescueBtn', w: 0, h: 0 });
                if (prevSt === undefined) delete ST[l0.id]; else ST[l0.id] = prevSt;
            }
            S.mode = prevMode; S.line = prevLine; S.ply = prevPly; S.done = prevDone; S.lastFinish = prevLf;
            S.tab = prevTab; DAILY_STAT.bypassDay = prevBypass; DAILY_STAT.day = prevDay; DAILY_STAT.done = prevDoneCnt; DAILY_STAT.snap = prevSnap;
            render();

            // 4. .pv-chk inside #dr-pgn
            const adv = document.getElementById('tbAdvBtn');
            const pgnTab = document.querySelector('.tb-tabs button[data-dr="pgn"]');
            if (adv && pgnTab && getComputedStyle(pgnTab).display === 'none') adv.click();
            if (pgnTab) {
                if (!document.getElementById('dr-pgn').classList.contains('open')) pgnTab.click();
                const ta = document.getElementById('pgnText');
                const pBtn = document.getElementById('pgnParseBtn');
                if (ta && pBtn) {
                    ta.value = '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 g5 5. Nc3 h6 (5... a6 6. Be3 h6) 6. Be3';
                    pBtn.click();
                    const chk = document.querySelector('#pgnPreview .pv-chk');
                    if (chk) checkEl(chk, 'pv-chk', true);
                    document.querySelectorAll('#pgnPreview .pgn-batch-btn').forEach((b, i) => checkEl(b, 'pgn-batch:' + i, true));
                }
                pgnTab.click();
            }

            // 5. .gm-skip-btn & .gm-prepbar inside #dr-games
            const gmBtn = document.querySelector('.tb-tabs button[data-dr="games"]');
            if (gmBtn) {
                if (!document.getElementById('dr-games').classList.contains('open')) gmBtn.click();
                const gta = document.getElementById('gmText');
                const gaBtn = document.getElementById('gmAnalyzeBtn');
                if (gta && gaBtn) {
                    gta.value = '[Event "G"][White "Nara"][Black "Opp"][Result "1-0"][TimeControl "180+0"]\\n1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 g5 5. Nc3 h6 1-0';
                    gaBtn.click();
                    const sb = document.querySelector('#gmOut .gm-skip-btn');
                    if (sb) checkEl(sb, 'gm-skip-btn', true);
                    document.querySelectorAll('#gmOut .gm-prepbar button').forEach((b, i) => checkEl(b, 'gm-prep:' + (b.id || i), true));
                }
                gmBtn.click();
            }
            return bad;
        }"""
    )

    ok_coarse = (
        res["coarse"]
        and not res["bad"]
        and (not is_wide_coarse or res["woBtnH"] >= 43.5)
        and res["sw"] <= res["iw"] + 1
        and wo_coarse["ovfY"] == "auto"
        and wo_coarse["fitsH"]
        and wo_coarse["bgNoScroll"]
        and wo_coarse["chkCnt"] >= 1
        and wo_coarse["hasWuBtn"]
        and wo_coarse["hasCbBtn"]
        and wo_coarse["cbSrcCnt"] == 4
        and wo_coarse["cbPliesCnt"] == 2
        and wo_coarse["finBtnCoarse44"]
        and not wo_coarse["badWo"]
        and wo_coarse["sw"] <= wo_coarse["iw"] + 1
        and sh_coarse["sbVisible"]
        and sh_coarse["sbNoSelfOvf"]
        and sh_coarse["togH"] >= 43.5
        and sh_coarse["sw"] <= sh_coarse["iw"] + 1
        and fin_btns_coarse["cnt"] >= 1
        and not fin_btns_coarse["badFin"]
        and hz_coarse["cnt"] >= 1
        and not hz_coarse["badHz"]
        and hz_coarse["pbExists"]
        and hz_coarse["pbTiles"] == 8
        and hz_coarse["pbNoBadTxt"]
        and hz_coarse["spOvf"]
        and hz_coarse["sw"] <= hz_coarse["iw"] + 1
        and not tr_coarse["bad"]
        and tr_coarse["ovf"]
        and tr_coarse["sw"] <= tr_coarse["iw"] + 1
        and not rep_coarse["bad"]
        and rep_coarse["ovf"]
        and rep_coarse["sw"] <= rep_coarse["iw"] + 1
        and gm_tab.count() > 0
        and not gm_coarse["bad"]
        and gm_coarse["ovf"]
        and gm_coarse["sw"] <= gm_coarse["iw"] + 1
        and not modal_extra_bad
        and not extra_controls_bad
        and not lichess_api_reqs
        and not errors
        and not bad_http
        and not console_errs
        and not req_failed
    )
    if not ok_coarse:
        msg = f"FAIL [coarse {vp_w}x{vp_h}]: boot={res}, wo={wo_coarse}, sh={sh_coarse}, fin={fin_btns_coarse}, hz={hz_coarse}, tr={tr_coarse}, rep={rep_coarse}, gm={gm_coarse}, extra={modal_extra_bad}, ctrl={extra_controls_bad}, lichess_api={lichess_api_reqs}, errors={errors}, bad_http={bad_http}, console_errs={console_errs}, req_failed={req_failed}"
        if failures is not None:
            print(f"  {msg}")
            failures.append(msg)
        else:
            context.close()
            raise AssertionError(msg)
    else:
        print(f"  PASS: Coarse {vp_w}x{vp_h} >=44px targets (boot/modals/panels/drawers/#workoutSheet/#shadowBar/#stWorkoutPbCard), 0 overflow, 0 errors ({res})")
    context.close()


def run_reps_v4_roundtrip_check(browser, base_url, failures=None):
    print("\n=== Chrome E2E Isolated Synthetic REPS_V4 Round-Trip & Reload ===")
    errors = []
    bad_http = []
    console_errs = []
    req_failed = []
    lichess_api_reqs = []
    context = browser.new_context(viewport={"width": 390, "height": 844})
    page = context.new_page()
    attach_lichess_blocker(page, lichess_api_reqs)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: bad_http.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    page.on("requestfailed", lambda r: req_failed.append(f"{r.url}: {r.failure}") if r.url.startswith(base_url) else None)
    page.on("dialog", lambda d: d.accept())

    page.goto(base_url + "/index.html", wait_until="domcontentloaded")
    page.wait_for_selector("#board .sq", timeout=10000)
    page.wait_for_timeout(300)
    if page.evaluate("() => { const m = document.getElementById('profileModal'); return m && m.style.display !== 'none'; }"):
        page.click('#profList [data-pid="nara"]')
        page.wait_for_timeout(120)

    enc = page.evaluate(
        """() => {
            const now = Date.now();
            const l0 = ALL.find(isQueueLine);
            const dk = localDayKey(new Date(now));
            const peekStamp = now - 25 * 60 * 1000;
            ST = { [l0.id]: { reps: 5, ivl: 14, S: 14.5, D: 4.8, ease: 2.5, due: now + 14*DAY, lastRev: now - 1000, lapses: 0, s: 4, state: 'review', step: 0, seen: 1, m38: 1, depthPly: 6, stageIntroFromPly: 6, partialConfirmRetry: 1, peekTs: peekStamp } };
            setDailyNewCap(11);
            setNewDayCount(dk, 4);
            GAP_SKIP = new Set(['w|syn_gap_key']);
            DAILY_STAT.streak = 7;
            DAILY_STAT.lastGoalDay = dk;
            S.haptics = false;
            if (!S.anki || typeof S.anki !== 'object') S.anki = {};
            S.anki.loadBalance = true;
            GAME_CACHE = { user: 'syn_u', games: [{ id: 'syn_g1', ts: now - 5000, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 1, initSec: 300, incSec: 0, sans: ['e4', 'e5'], clk: null }], newestTs: now - 5000 };
            WORKOUT_REC = sanitizeWorkoutRec({
                v: 1, lastDay: '2026-12-29', totalRuns: 3, totalCleared: 11,
                prBulletBest: 4, prBlitzBest: 7, prRapidBest: 5, prStreakBest: 5, prFastMs: 850,
                crRuns: 2, crClearedBest: 8, crCleanPctBest: 85,
                gaRuns: 1, gaCleanBest: 3, gaHubsCleared: 1,
                trRuns: 2, trStreakBest: 4, trColdBest: 3,
                pqRuns: 1, pqPctBest: 90, pqStreakBest: 5,
                shRuns: 2, sh2Best: 4, sh4Best: 2, shBlindBest: 3,
                cbRuns: 2, cbHeldBest: 3, cbBestCp: -120,
                wuRuns: 4, wuBestSec: 185, wuStreak: 3, wuLastDay: '2026-12-29'
            });
            saveWorkoutRec();
            if (typeof flushDirtyStorageNow === 'function') flushDirtyStorageNow();
            const raw = encodeSave();
            const decoded = JSON.parse(decodeURIComponent(escape(atob(raw.slice('REPS_V4:'.length)))));
            const m3Keys = ['trRuns','trStreakBest','trColdBest','pqRuns','pqPctBest','pqStreakBest','shRuns','sh2Best','sh4Best','shBlindBest'];
            const m4Keys = ['cbRuns','cbHeldBest','cbBestCp','wuRuns','wuBestSec','wuStreak','wuLastDay'];
            return {
                raw,
                l0Id: l0.id,
                peekStamp,
                v: decoded.v,
                woKeyCnt: Object.keys(WORKOUT_REC).length,
                noGameCache: !('gameCache' in decoded),
                noWorkoutRec: !('workoutRec' in decoded) && !('workout' in decoded) && m3Keys.every(k => !(k in decoded)) && m4Keys.every(k => !(k in decoded)),
                hasGapSkip: Array.isArray(decoded.gapSkip) && decoded.gapSkip.includes('w|syn_gap_key'),
                hasDaily: decoded.daily && decoded.daily.streak === 7,
                hasNewMeta: decoded.newCap === 11 && decoded.newDay && decoded.newDay.date === dk && decoded.newDay.count === 4,
                hasPrefs: decoded.prefs && decoded.prefs.haptics === false && decoded.prefs.anki?.loadBalance === true
            };
        }"""
    )

    # Confirm WORKOUT_REC persists locally across page reload BEFORE clearing localStorage
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector("#board .sq", timeout=10000)
    page.wait_for_timeout(300)
    wo_reloaded = page.evaluate(
        """() => ({
            runs: WORKOUT_REC.totalRuns, blitz: WORKOUT_REC.prBlitzBest, fastMs: WORKOUT_REC.prFastMs,
            trRuns: WORKOUT_REC.trRuns, trStreakBest: WORKOUT_REC.trStreakBest, trColdBest: WORKOUT_REC.trColdBest,
            pqRuns: WORKOUT_REC.pqRuns, pqPctBest: WORKOUT_REC.pqPctBest, pqStreakBest: WORKOUT_REC.pqStreakBest,
            shRuns: WORKOUT_REC.shRuns, sh2Best: WORKOUT_REC.sh2Best, sh4Best: WORKOUT_REC.sh4Best, shBlindBest: WORKOUT_REC.shBlindBest,
            cbRuns: WORKOUT_REC.cbRuns, cbHeldBest: WORKOUT_REC.cbHeldBest, cbBestCp: WORKOUT_REC.cbBestCp,
            wuRuns: WORKOUT_REC.wuRuns, wuBestSec: WORKOUT_REC.wuBestSec, wuStreak: WORKOUT_REC.wuStreak, wuLastDay: WORKOUT_REC.wuLastDay
        })"""
    )

    # Clear storage in fresh context via localStorage.clear() and reload cleanly before importing REPS_V4
    page.evaluate("() => { localStorage.clear(); }")
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector("#board .sq", timeout=10000)
    page.wait_for_timeout(300)
    if page.evaluate("() => { const m = document.getElementById('profileModal'); return m && m.style.display !== 'none'; }"):
        page.click('#profList [data-pid="nara"]')
        page.wait_for_timeout(120)

    imp_ok = page.evaluate("(raw) => applySavePayload(raw)", enc["raw"])
    page.wait_for_timeout(200)
    page.evaluate("() => { if (typeof flushDirtyStorageNow === 'function') flushDirtyStorageNow(); }")
    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector("#board .sq", timeout=10000)
    page.wait_for_timeout(300)
    after = page.evaluate(
        """([l0Id, peekStamp]) => ({
            hasRec: !!(ST[l0Id] && ST[l0Id].reps === 5 && ST[l0Id].ivl === 14),
            hasV40Fields: !!(ST[l0Id] && ST[l0Id].m38 === 2 && ST[l0Id].depthPly === 6 && ST[l0Id].stageIntroFromPly === 6 && ST[l0Id].partialConfirmRetry === 1 && ST[l0Id].peekTs === peekStamp),
            newCapAfter: getDailyNewCap(),
            newTodayAfter: getNewToday(),
            hasGap: GAP_SKIP.has('w|syn_gap_key'),
            streak: DAILY_STAT.streak,
            haptics: S.haptics,
            loadBalance: ankiCfg().loadBalance,
            cacheLen: GAME_CACHE.games.length,
            woRunsAfterImp: WORKOUT_REC.totalRuns,
            woM3ZeroAfterImp: WORKOUT_REC.trRuns === 0 && WORKOUT_REC.trColdBest === 0 && WORKOUT_REC.pqRuns === 0 && WORKOUT_REC.pqPctBest === 0 && WORKOUT_REC.shRuns === 0 && WORKOUT_REC.shBlindBest === 0,
            woM4ZeroAfterImp: WORKOUT_REC.cbRuns === 0 && WORKOUT_REC.cbHeldBest === 0 && WORKOUT_REC.cbBestCp === 0 && WORKOUT_REC.wuRuns === 0 && WORKOUT_REC.wuBestSec === 0 && WORKOUT_REC.wuStreak === 0 && WORKOUT_REC.wuLastDay === ''
        })""",
        [enc["l0Id"], enc["peekStamp"]],
    )
    ok = (
        enc["v"] == 4
        and enc["woKeyCnt"] == 32
        and enc["noGameCache"]
        and enc["noWorkoutRec"]
        and enc["hasGapSkip"]
        and enc["hasDaily"]
        and enc["hasNewMeta"]
        and enc["hasPrefs"]
        and wo_reloaded["runs"] == 3
        and wo_reloaded["blitz"] == 7
        and wo_reloaded["fastMs"] == 850
        and wo_reloaded["trRuns"] == 2
        and wo_reloaded["trStreakBest"] == 4
        and wo_reloaded["trColdBest"] == 3
        and wo_reloaded["pqRuns"] == 1
        and wo_reloaded["pqPctBest"] == 90
        and wo_reloaded["pqStreakBest"] == 5
        and wo_reloaded["shRuns"] == 2
        and wo_reloaded["sh2Best"] == 4
        and wo_reloaded["sh4Best"] == 2
        and wo_reloaded["shBlindBest"] == 3
        and wo_reloaded["cbRuns"] == 2
        and wo_reloaded["cbHeldBest"] == 3
        and wo_reloaded["cbBestCp"] == -120
        and wo_reloaded["wuRuns"] == 4
        and wo_reloaded["wuBestSec"] == 185
        and wo_reloaded["wuStreak"] == 3
        and wo_reloaded["wuLastDay"] == "2026-12-29"
        and imp_ok is True
        and after["hasRec"]
        and after["hasV40Fields"]
        and after["newCapAfter"] == 11
        and after["newTodayAfter"] == 4
        and after["hasGap"]
        and after["streak"] == 7
        and after["haptics"] is False
        and after["loadBalance"] is True
        and after["cacheLen"] == 0
        and after["woRunsAfterImp"] == 0
        and after["woM3ZeroAfterImp"] is True
        and after["woM4ZeroAfterImp"] is True
        and not lichess_api_reqs
        and not errors
        and not bad_http
        and not console_errs
        and not req_failed
    )
    if not ok:
        msg = f"FAIL [REPS_V4 round-trip]: enc_meta={{v:{enc['v']},woK:{enc['woKeyCnt']},noGC:{enc['noGameCache']},noWR:{enc['noWorkoutRec']},gs:{enc['hasGapSkip']},d:{enc['hasDaily']},nm:{enc['hasNewMeta']},p:{enc['hasPrefs']}}} wo_reloaded={wo_reloaded} imp={imp_ok} after={after} lichess_api={lichess_api_reqs} errors={errors} bad_http={bad_http} console_errs={console_errs} req_failed={req_failed}"
        if failures is not None:
            print(f"  {msg}")
            failures.append(msg)
        else:
            context.close()
            raise AssertionError(msg)
    else:
        print(f"  PASS: Isolated synthetic REPS_V4 round-trip & reload persisted ST/v40 fields/newCap/newDay/gapSkip/daily/prefs, persisted WORKOUT_REC (all 32 keys incl. M3+M4 PBs & negative cbBestCp) locally across reload, and excluded gameCache/workoutRec ({after}, wo_reloaded={wo_reloaded})")
    context.close()


def run_yatta_coldstart_and_cross_profile_check(browser, base_url, failures=None):
    print("\n=== Chrome E2E Yatta Cold-Start, p-less/c-less UI & Cross-Profile REPS_V4 ===")
    errors = []
    bad_http = []
    console_errs = []
    req_failed = []
    lichess_api_reqs = []
    dialog_mode = ["accept"]
    context = browser.new_context(viewport={"width": 360, "height": 800}, has_touch=True, is_mobile=True)
    page = context.new_page()
    attach_lichess_blocker(page, lichess_api_reqs)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: bad_http.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    page.on("requestfailed", lambda r: req_failed.append(f"{r.url}: {r.failure}") if r.url.startswith(base_url) else None)
    page.on("dialog", lambda d: d.accept() if dialog_mode[0] == "accept" else d.dismiss())

    def check(name, cond, detail=""):
        if cond:
            print(f"  PASS: {name}" + (f" ({detail})" if detail else ""))
        else:
            msg = f"FAIL [yatta-coldstart] {name}: {detail}"
            if failures is not None:
                print(f"  {msg}")
                failures.append(msg)
            else:
                context.close()
                raise AssertionError(msg)

    page.goto(base_url + "/index.html", wait_until="domcontentloaded")
    page.wait_for_selector("#board .sq", timeout=10000)
    page.wait_for_timeout(300)

    before_pick = page.evaluate(
        """() => {
            const m = document.getElementById('profileModal');
            const yCard = document.querySelector('#profList [data-pid="yatta"]');
            return {
                modalVisible: !!(m && m.style.display !== 'none'),
                naraKeys: Object.keys(localStorage).filter(k => k.startsWith('reps.p.nara.')),
                yattaDesc: yCard ? (yCard.textContent || '') : ''
            };
        }"""
    )
    check(
        "Cold-start before Yatta pick has 0 reps.p.nara.* keys and unified Yatta desc",
        before_pick["modalVisible"]
        and len(before_pick["naraKeys"]) == 0
        and "Italian + Dragon + QGD + Alapin + Scandi/French/vs Caro" in before_pick["yattaDesc"],
        str(before_pick),
    )

    page.click('#profList [data-pid="yatta"]')
    page.wait_for_timeout(200)
    after_pick = page.evaluate(
        """() => {
            const bakBtn = document.querySelector('.tb-tabs button[data-dr="bak"]');
            const pgnBtn = document.querySelector('.tb-tabs button[data-dr="pgn"]');
            const bakCs = bakBtn ? getComputedStyle(bakBtn) : null;
            const pgnCs = pgnBtn ? getComputedStyle(pgnBtn) : null;
            const bakH = bakBtn ? bakBtn.getBoundingClientRect().height : 0;
            const bakDue = !!(bakBtn && bakBtn.classList.contains('bak-due'));
            return {
                pid: PROFILE_ID,
                naraKeys: Object.keys(localStorage).filter(k => k.startsWith('reps.p.nara.')),
                advTools: S.advTools,
                focusGids: S.focusGids,
                bakVisible: !!(bakCs && bakCs.display !== 'none' && bakCs.visibility !== 'hidden'),
                bakH,
                bakDue,
                pgnHidden: !!(pgnCs && pgnCs.display === 'none'),
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    check(
        "Cold-start Yatta pick leaves 0 reps.p.nara.* keys, advTools=false, focusGids=[], bak visible >=44px with .bak-due, pgn hidden",
        after_pick["pid"] == "yatta"
        and len(after_pick["naraKeys"]) == 0
        and after_pick["advTools"] is False
        and after_pick["focusGids"] == []
        and after_pick["bakVisible"]
        and after_pick["bakH"] >= 43.5
        and after_pick["bakDue"] is True
        and after_pick["pgnHidden"]
        and after_pick["sw"] <= after_pick["iw"] + 1,
        str(after_pick),
    )

    page.click('.tb-tabs button[data-dr="bak"]')
    page.wait_for_timeout(120)
    bak_opened = page.evaluate("() => document.getElementById('dr-bak').classList.contains('open')")
    page.click('.tb-tabs button[data-dr="bak"]')
    page.wait_for_timeout(80)
    check("Yatta Share & Backup drawer opens cleanly", bak_opened, f"open={bak_opened}")

    page.reload(wait_until="domcontentloaded")
    page.wait_for_selector("#board .sq", timeout=10000)
    page.wait_for_timeout(300)
    after_reload = page.evaluate(
        """() => {
            const m = document.getElementById('profileModal');
            const bakBtn = document.querySelector('.tb-tabs button[data-dr="bak"]');
            return {
                pid: PROFILE_ID,
                modalHidden: !!(m && m.style.display === 'none'),
                advTools: S.advTools,
                focusGids: S.focusGids,
                bakDueBefore: !!(bakBtn && bakBtn.classList.contains('bak-due')),
                naraKeys: Object.keys(localStorage).filter(k => k.startsWith('reps.p.nara.')),
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    check(
        "Reload after cold-start stays on Yatta with 0 reps.p.nara.* keys, .bak-due active, and 0 overflow",
        after_reload["pid"] == "yatta"
        and after_reload["modalHidden"]
        and after_reload["advTools"] is False
        and after_reload["focusGids"] == []
        and after_reload["bakDueBefore"] is True
        and len(after_reload["naraKeys"]) == 0
        and after_reload["sw"] <= after_reload["iw"] + 1,
        str(after_reload),
    )

    bak_clear_res = page.evaluate(
        """() => {
            markBackupDone();
            const bakBtn = document.querySelector('.tb-tabs button[data-dr="bak"]');
            return {
                bakDueAfter: !!(bakBtn && bakBtn.classList.contains('bak-due')),
                hasBakTs: !!(localStorage.getItem(pKey('lastBak')) || (typeof pendingLastBakByProfile !== 'undefined' && pendingLastBakByProfile.has(PROFILE_ID)))
            };
        }"""
    )
    check(
        "markBackupDone() clears .bak-due dot immediately on Share & Backup tab",
        bak_clear_res["bakDueAfter"] is False and bak_clear_res["hasBakTs"] is True,
        str(bak_clear_res),
    )

    # Capped new-card single-opening tab on fresh Yatta (0 learned lines in 'it')
    new_cap_res = page.evaluate(
        """() => {
            const itTab = TABS.findIndex(t => t.gid === 'it');
            if (itTab < 0) return { ok: false, reason: 'no it tab' };
            const prevNewDay = localStorage.getItem(pKey('newDay'));
            const prevTab = S.tab, prevSel = S.sel, prevFilt = S.filt, prevStruct = S.struct, prevMode = S.mode, prevBudget = S.budgetMin;
            try {
                const cap = Math.max(1, tabLocalNewCap(itTab));
                if (typeof pendingNewDayByProfile !== 'undefined' && pendingNewDayByProfile) pendingNewDayByProfile.delete(PROFILE_ID);
                localStorage.setItem(pKey('newDay'), JSON.stringify({ date: localDayKey(), count: cap }));
                S.budgetMin = 60;
                S.tab = itTab; S.sel = 'random'; S.filt = 'all'; S.struct = 'all';
                S.mode = 'drill'; S.workout = null; S.spotDrill = false; S.sandbox = false; S.lesson = null;
                startLine(true);
                const msgEl = document.getElementById('msg');
                const msgTxt = msgEl ? (msgEl.textContent || '') : (S.msg || '');
                return {
                    ok: msgTxt.includes('Daily new-line cap reached') && !msgTxt.includes('No lines in this tab yet'),
                    msgTxt,
                    cap,
                    newToday: getNewToday()
                };
            } finally {
                if (prevNewDay === null) localStorage.removeItem(pKey('newDay'));
                else localStorage.setItem(pKey('newDay'), prevNewDay);
                if (typeof pendingNewDayByProfile !== 'undefined' && pendingNewDayByProfile) pendingNewDayByProfile.delete(PROFILE_ID);
                S.tab = prevTab; S.sel = prevSel; S.filt = prevFilt; S.struct = prevStruct; S.mode = prevMode; S.budgetMin = prevBudget;
                startLine(true);
            }
        }"""
    )
    check(
        "Capped new-card single-opening tab on fresh Yatta shows 'Daily new-line cap reached'",
        new_cap_res.get("ok") is True,
        str(new_cap_res),
    )

    # #filterPanel <720px coarse touch targets (>=44px), yatta_starter (148 Core / 33 dr), and round_yatta (+pe,ph,ot,ret)
    page.click("#filterTogBtn")
    page.wait_for_timeout(120)
    fp_coarse = page.evaluate(
        """() => {
            const fp = document.getElementById('filterPanel');
            const btns = [...document.querySelectorAll('#filterPanel .act-pre')];
            const badPre = btns.filter(el => {
                const cs = getComputedStyle(el);
                return cs.display !== 'none' && cs.visibility !== 'hidden' && el.getBoundingClientRect().height < 43.5;
            }).map(el => ({ k: el.dataset.pre || el.id || el.textContent.trim(), h: el.getBoundingClientRect().height }));
            return {
                open: !!(fp && fp.style.display !== 'none'),
                preCnt: btns.length,
                hasStarter: !!document.querySelector('#filterPanel [data-pre="yatta_starter"]'),
                hasRound: !!document.querySelector('#filterPanel [data-pre="round_yatta"]'),
                badPre,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    check(
        "#filterPanel .act-pre buttons reach >=44px on <720px coarse viewport with Starter & + e4/e5 & Reti chips",
        fp_coarse["open"] and fp_coarse["preCnt"] >= 6 and fp_coarse["hasStarter"] and fp_coarse["hasRound"] and len(fp_coarse["badPre"]) == 0 and fp_coarse["sw"] <= fp_coarse["iw"] + 1,
        str(fp_coarse),
    )

    page.click('#filterPanel [data-pre="yatta_starter"]')
    page.wait_for_timeout(160)
    starter_res = page.evaluate(
        """() => {
            const coreLines = ALL.filter(l => isActiveLine(l) && tierOf(l) === 'core' && l.k !== 'p');
            const drCore = ALL.filter(l => l.gid === 'dr' && tierOf(l) === 'core' && l.k !== 'p');
            const drExtra = ALL.filter(l => l.gid === 'dr' && tierOf(l) === 'extra');
            const conflicts = findActiveConflicts().conflicts;
            return {
                coreCnt: coreLines.length,
                drCoreCnt: drCore.length,
                drExtraCnt: drExtra.length,
                focusGids: Array.isArray(S.focusGids) ? S.focusGids.slice() : [],
                conflicts: conflicts.length,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    check(
        "yatta_starter chip sets 148 Core lines (33 dr Core, focusGids ['it','dr'], 0 conflicts, 0 overflow)",
        starter_res["coreCnt"] == 148
        and starter_res["drCoreCnt"] == 33
        and starter_res["drExtraCnt"] == 52
        and starter_res["focusGids"] == ["it", "dr"]
        and starter_res["conflicts"] == 0
        and starter_res["sw"] <= starter_res["iw"] + 1,
        str(starter_res),
    )

    page.click('#filterPanel [data-pre="round_yatta"]')
    page.wait_for_timeout(160)
    round_res = page.evaluate(
        """() => {
            const needed = ['pe', 'ph', 'ot', 'ret'];
            const hasAll = needed.every(g => Array.isArray(S.activeGids) && S.activeGids.includes(g));
            const conflicts = findActiveConflicts().conflicts;
            return {
                hasAll,
                activeGids: Array.isArray(S.activeGids) ? S.activeGids.slice() : [],
                conflicts: conflicts.length,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    page.click("#filterTogBtn")
    page.wait_for_timeout(80)
    check(
        "round_yatta chip adds pe, ph, ot, ret with 0 conflicts and 0 overflow",
        round_res["hasAll"] and round_res["conflicts"] == 0 and round_res["sw"] <= round_res["iw"] + 1,
        str(round_res),
    )

    # Yatta p-less (si) Contrast check (0 false 'Diff struct')
    page.click("#treeTogBtn")
    page.wait_for_timeout(120)
    si_cmp = page.evaluate(
        """() => {
            const siTab = TABS.findIndex(t => t.gid === 'si');
            if (siTab < 0) return { ok: false, reason: 'no si tab' };
            S.tab = siTab; S.filt = 'all'; S.struct = 'all';
            S.treeView = 'tree'; S.treeContrast = null;
            S.treePath = ['e4', 'c5', 'c3', 'Nf6', 'e5', 'Nd5', 'd4', 'cxd4', 'Nf3'];
            window.renderTreePanel();
            const cmpBtn = document.getElementById('trCompareBtn');
            if (!cmpBtn) return { ok: false, reason: 'no #trCompareBtn' };
            cmpBtn.click();
            let p = startPos();
            ['e4', 'c5', 'c3', 'Nf6', 'e5', 'Nd5', 'd4', 'cxd4', 'Nf3'].forEach(s => { p = makeMove(p, parseSAN(p, s)); });
            const nc6Mk = moveKeyOf(parseSAN(p, 'Nc6'));
            const d3Mk = moveKeyOf(parseSAN(p, 'd3'));
            if (!S.treeContrast) return { ok: false, reason: 'no treeContrast' };
            S.treeContrast.moveKeyA = nc6Mk;
            S.treeContrast.moveKeyB = d3Mk;
            window.renderTreePanel();
            const tp = document.getElementById('treePanel');
            const txt = tp ? (tp.textContent || '') : '';
            const hasDiffStruct = txt.includes('Diff struct');
            return {
                ok: !hasDiffStruct && S.treeView === 'contrast' && tp.querySelectorAll('.tr-cmp-card').length === 2,
                hasDiffStruct,
                view: S.treeView,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    page.click("#treeTogBtn")
    page.wait_for_timeout(80)
    check(
        "Yatta p-less (si) Contrast shows 0 false 'Diff struct' badges",
        si_cmp.get("ok") is True and si_cmp.get("sw", 9999) <= si_cmp.get("iw", 0) + 1,
        str(si_cmp),
    )

    # Yatta c-less (it) novice 'Line goal:' fallback & p-less expanded plan notice
    novice_res = page.evaluate(
        """() => {
            const itLine = ALL.find(l => l.gid === 'it' && !l.c && l.i);
            const siNoP = ALL.find(l => l.gid === 'si' && !l.p);
            if (!itLine || !siNoP) return { ok: false };
            S.sandbox = false; S.workout = null; S.lesson = null; S.tacDiff = ''; S.done = false;
            S.mode = 'learn'; S.line = itLine; S.ply = 0; S.pos = startPos(); S.intro = false;
            render();
            const mn = document.getElementById('mvNoteBox');
            const learnVisible = !!(mn && mn.style.display !== 'none');
            const learnTxt = mn ? (mn.textContent || '') : '';
            S.mode = 'drill'; S.intro = true; S.ply = 0; S.pos = startPos();
            render();
            const introVisible = !!(mn && mn.style.display !== 'none');
            const introTxt = mn ? (mn.textContent || '') : '';
            S.mode = 'learn'; S.line = siNoP; S.ply = 0; S.pos = startPos(); S.intro = false; S.planOpen = true;
            render();
            const ideaTxt = document.getElementById('idea') ? (document.getElementById('idea').textContent || '') : '';
            return {
                ok: learnVisible && learnTxt.includes('Line goal: ' + itLine.i)
                    && !introVisible
                    && ideaTxt.includes('No structure blueprint recorded yet - see the recap above.'),
                learnVisible, introVisible,
                learnHasGoal: learnTxt.includes('Line goal:'),
                introHasGoal: introTxt.includes('Line goal:'),
                hasPlanFallback: ideaTxt.includes('No structure blueprint recorded yet - see the recap above.')
            };
        }"""
    )
    check("Novice 'Line goal:' fallback on c-less Italian & p-less plan card notice", novice_res.get("ok") is True, str(novice_res))

    # #statsPanel By Structure & Settings aria-pressed + #setAdvTools subtitle
    page.click("#statsTogBtn")
    page.wait_for_timeout(120)
    st_yatta = page.evaluate(
        """() => {
            const p = document.getElementById('statsPanel');
            const stBtn = p ? p.querySelector('[data-st-gview="struct"]') : null;
            if (stBtn) stBtn.click();
            const structTxt = p ? (p.textContent || '') : '';
            const structBad = /\\b(undefined|NaN|Infinity)\\b/.test(structTxt);
            const structRows = p ? p.querySelectorAll('[data-st-struct]').length : 0;
            const structOvf = p ? (p.scrollWidth <= p.clientWidth + 2) : false;
            const setTab = p ? p.querySelector('[data-stab="settings"]') : null;
            if (setTab) setTab.click();
            const ids = ['setHide', 'setAutoNext', 'stPlans', 'setHesNudge', 'setAdvTools'];
            const ariaOk = ids.every(id => {
                const el = document.getElementById(id);
                return !!(el && el.getAttribute('type') === 'button' && (el.getAttribute('aria-pressed') === 'true' || el.getAttribute('aria-pressed') === 'false'));
            });
            const advSubOk = !!(p && (p.textContent || '').includes('Show or hide PGN Study'));
            return {
                structRows, structBad, structOvf, ariaOk, advSubOk,
                sw: document.documentElement.scrollWidth,
                iw: window.innerWidth
            };
        }"""
    )
    page.click("#statsTogBtn")
    page.wait_for_timeout(80)
    check(
        "Yatta #statsPanel By Structure renders cleanly and Settings toggles expose aria-pressed",
        st_yatta["structRows"] >= 1
        and not st_yatta["structBad"]
        and st_yatta["structOvf"]
        and st_yatta["ariaOk"]
        and st_yatta["advSubOk"]
        and st_yatta["sw"] <= st_yatta["iw"] + 1,
        str(st_yatta),
    )

    # Cross-profile REPS_V4 import: nara -> yatta cancel vs confirm
    xp_setup = page.evaluate(
        """() => {
            const now = Date.now();
            const scL = ALL.find(l => l.gid === 'sc');
            const itL = ALL.find(l => l.gid === 'it');
            ST = { [itL.id]: { reps: 2, ivl: 3, S: 3, D: 5, ease: 2.5, due: now + 3*DAY, lastRev: now - 1000, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 } };
            PROFILE_TIERS = { [itL.id]: 'extra' };
            S.activeGids = ['it','dr','qg','si','sd','fr','cw'];
            S.focusGids = [];
            S.advTools = false;
            S.budgetMin = 42;
            S.anki = Object.assign({}, ANKI_DEFAULTS, { fsrsRet: 0.85 });
            S.hideName = false;
            save(); saveProfileTiers(); savePrefs();
            const naraPayload = {
                v: 4,
                profile: { id: 'nara', name: 'Nara', icon: '♞', preset: 'nara' },
                ts: now,
                st: { [scL.id]: { reps: 6, ivl: 20, S: 20, D: 4.5, ease: 2.5, due: now + 20*DAY, lastRev: now - 500, lapses: 0, s: 4, state: 'review', step: 0, seen: 1 } },
                tiers: { [scL.id]: 'trap' },
                prefs: { activeGids: ['sc','dr'], focusGids: ['sc','dr'], advTools: true, budgetMin: 15, anki: { fsrsRet: 0.93 }, hideName: true }
            };
            const code = 'REPS_V4:' + btoa(unescape(encodeURIComponent(JSON.stringify(naraPayload))));
            return { code, scId: scL.id, itId: itL.id };
        }"""
    )
    dialog_mode[0] = "dismiss"
    cancel_res = page.evaluate(
        """async ({ code, scId, itId }) => {
            const ok = await applySavePayload(code);
            return {
                ok,
                hasSc: !!(ST && ST[scId]),
                hasIt: !!(ST && ST[itId]),
                activeGids: S.activeGids.slice(),
                focusGids: S.focusGids.slice(),
                advTools: S.advTools,
                budgetMin: S.budgetMin,
                fsrsRet: S.anki ? S.anki.fsrsRet : null,
                hideName: S.hideName,
                tiers: Object.assign({}, PROFILE_TIERS)
            };
        }""",
        xp_setup,
    )
    dialog_mode[0] = "accept"
    confirm_res = page.evaluate(
        """async ({ code, scId, itId }) => {
            const ok = await applySavePayload(code);
            return {
                ok,
                hasSc: !!(ST && ST[scId]),
                hasIt: !!(ST && ST[itId]),
                activeGids: S.activeGids.slice(),
                focusGids: S.focusGids.slice(),
                advTools: S.advTools,
                budgetMin: S.budgetMin,
                fsrsRet: S.anki ? S.anki.fsrsRet : null,
                hideName: S.hideName,
                tiers: Object.assign({}, PROFILE_TIERS)
            };
        }""",
        xp_setup,
    )
    check(
        "Cross-profile REPS_V4 nara->yatta cancel leaves Yatta untouched",
        cancel_res["ok"] is False
        and not cancel_res["hasSc"]
        and cancel_res["hasIt"]
        and cancel_res["activeGids"] == ["it", "dr", "qg", "si", "sd", "fr", "cw"]
        and cancel_res["focusGids"] == []
        and cancel_res["advTools"] is False
        and cancel_res["budgetMin"] == 42
        and cancel_res["fsrsRet"] == 0.85
        and cancel_res["hideName"] is False
        and cancel_res["tiers"].get(xp_setup["itId"]) == "extra",
        str(cancel_res),
    )
    check(
        "Cross-profile REPS_V4 nara->yatta confirm preserves Yatta prefs and PROFILE_TIERS",
        confirm_res["ok"] is True
        and confirm_res["hasSc"]
        and confirm_res["hasIt"]
        and confirm_res["activeGids"] == ["it", "dr", "qg", "si", "sd", "fr", "cw"]
        and confirm_res["focusGids"] == []
        and confirm_res["advTools"] is False
        and confirm_res["budgetMin"] == 42
        and confirm_res["fsrsRet"] == 0.85
        and confirm_res["hideName"] is False
        and confirm_res["tiers"].get(xp_setup["itId"]) == "extra"
        and xp_setup["scId"] not in confirm_res["tiers"],
        str(confirm_res),
    )

    check("Yatta suite zero lichess.org/api requests", len(lichess_api_reqs) == 0, str(lichess_api_reqs))
    check("Yatta suite zero pageerror", len(errors) == 0, str(errors))
    check("Yatta suite zero HTTP >=400", len(bad_http) == 0, str(bad_http))
    check("Yatta suite zero local requestfailed", len(req_failed) == 0, str(req_failed))
    check("Yatta suite zero console.error", len(console_errs) == 0, str(console_errs))
    context.close()


def run_phase3_rivalry_check(browser, base_url, failures=None):
    print("\n=== Chrome E2E Phase 3: 5-Pip Lock-In, Ghost Duel, Daily Bro Seed & Chess.com Sync ===")
    context = browser.new_context(viewport={"width": 360, "height": 800})
    page = context.new_page()
    errors, bad_http, console_errs, req_failed, ext_reqs = [], [], [], [], []

    def check(label, ok, detail=""):
        if ok:
            print(f"  PASS: {label}")
        else:
            msg = f"FAIL [phase3]: {label}" + (f" ({detail})" if detail else "")
            print(f"  {msg}")
            if failures is not None:
                failures.append(msg)
            else:
                context.close()
                raise AssertionError(msg)

    page.on("dialog", lambda d: d.accept() if "Reset all SRS" in d.message else d.dismiss())
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: bad_http.append(f"{r.status} {r.url}") if r.status >= 400 and r.url.startswith(base_url) else None)
    page.on("requestfailed", lambda r: req_failed.append(f"{r.url}: {r.failure}") if r.url.startswith(base_url) else None)

    def _block_ext(route):
        ext_reqs.append(route.request.url)
        route.abort()

    page.route("**/lichess.org/api/**", _block_ext)
    page.route("**/api.chess.com/**", _block_ext)

    page.goto(base_url, wait_until="domcontentloaded")
    page.wait_for_function("() => document.querySelectorAll('#board .sq').length === 64")
    page.evaluate(
        """() => {
            if (typeof SHOW_FIRST_LAUNCH !== 'undefined' && SHOW_FIRST_LAUNCH) {
                const pick = document.querySelector('#profList [data-pid="nara"]');
                if (pick) pick.click();
            }
        }"""
    )
    page.wait_for_timeout(150)

    # 1. Boot fold check at 360x800 with #duelClipBar hidden and 0 external requests
    boot_ok = page.evaluate(
        """() => {
            const clip = document.getElementById('duelClipBar');
            const mv = document.getElementById('moves');
            const r = mv ? mv.getBoundingClientRect() : null;
            return {
                clipHidden: !!(clip && getComputedStyle(clip).display === 'none'),
                mvBot: r ? r.bottom : 9999,
                noOvf: document.documentElement.scrollWidth <= window.innerWidth + 1
            };
        }"""
    )
    check("Phase 3 360x800 boot keeps #duelClipBar hidden, #moves <= 800, 0 overflow", boot_ok["clipHidden"] and boot_ok["mvBot"] <= 800 and boot_ok["noOvf"], str(boot_ok))
    check("Phase 3 boot zero unsolicited external API requests", len(ext_reqs) == 0, str(ext_reqs))

    # 1b. Visible outer-ring check on #boardWrap.combo-ok / .combo-hot / .combo-bad (not hidden inset)
    ring_res = page.evaluate(
        """() => {
            const bw = document.getElementById('boardWrap');
            if (!bw) return { ok: false, reason: 'missing boardWrap' };
            const results = {};
            for (const cls of ['combo-ok', 'combo-hot', 'combo-bad']) {
                bw.classList.remove('combo-ok', 'combo-hot', 'combo-bad');
                bw.classList.add(cls);
                const bs = getComputedStyle(bw).boxShadow || '';
                results[cls] = { bs, visibleOuter: bs !== 'none' && !bs.includes('inset') };
            }
            bw.classList.remove('combo-ok', 'combo-hot', 'combo-bad');
            return { ok: Object.values(results).every(x => x.visibleOuter), results };
        }"""
    )
    check("Phase 3 #boardWrap.combo-ok/hot/bad render visible outer ring (no inset)", ring_res["ok"], str(ring_res))

    # 2. 5-Pip Lock-In deep-link via window.onNativeLaunchFivePipRun() + exit
    lock_res = page.evaluate(
        """() => {
            window.onNativeLaunchFivePipRun();
            const slot = document.querySelector('#dailyBar .or-pips-slot');
            const exitBtn = document.getElementById('dbExitPipBtn');
            const pipCnt = slot ? slot.querySelectorAll('.or-pip').length : 0;
            const role = slot ? slot.getAttribute('role') : '';
            const noOvf = document.documentElement.scrollWidth <= window.innerWidth + 1;
            return { active: !!(S.lockIn && S.lockIn.active), hasSlot: !!slot, pipCnt, role, hasExit: !!exitBtn, noOvf };
        }"""
    )
    check("Phase 3 onNativeLaunchFivePipRun renders .or-pips-slot progressbar with 0 overflow", lock_res["active"] and lock_res["hasSlot"] and 2 <= lock_res["pipCnt"] <= 5 and lock_res["role"] == "progressbar" and lock_res["hasExit"] and lock_res["noOvf"], str(lock_res))
    page.click("#dbExitPipBtn")
    page.wait_for_timeout(80)
    check("Phase 3 #dbExitPipBtn exits 5-Pip Lock-In cleanly", page.evaluate("() => !S.lockIn && !S.sub"))

    # 2b. Full 5-Pip Lock-In run with 1 slip -> amber .or-pip.slip, summary receipt & prevTab restore
    pip_run = page.evaluate(
        """() => {
            S.tab = Math.min(2, Math.max(0, TABS.length - 1));
            const startTab = S.tab;
            if (!startFivePipLockIn()) return { ok: false, reason: 'failed start' };
            const total = S.lockIn.queue.length;
            let sawAmber = false;
            for (let i = 0; i < total; i++) {
                const li = S.lockIn;
                if (!li) break;
                if (i === 0) {
                    // Record 1 slip on pip 1 so amber .or-pip.slip appears
                    completeCurrentLockInPip(false);
                } else {
                    completeCurrentLockInPip(true);
                }
                if (li.timerId) { clearTimeout(li.timerId); li.timerId = 0; }
                renderDailyBar();
                if (i === 0 && document.querySelector('#dailyBar .or-pip.slip')) sawAmber = true;
                advanceLockInPip();
            }
            const lf = S.lastFinish;
            const hasDone = !!document.getElementById('fcFivePipDoneBtn');
            const hasPin = !!document.getElementById('fcFivePipPinBtn');
            const rows = document.querySelectorAll('#idea .fc-pip-row').length;
            const doneBtn = document.getElementById('fcFivePipDoneBtn');
            if (doneBtn) doneBtn.click();
            return {
                ok: sawAmber && lf && lf.mode === 'fivePip' && hasDone && hasPin && rows === total && S.tab === startTab && !S.lockIn,
                sawAmber, mode: lf ? lf.mode : '', hasDone, hasPin, rows, total, restoredTab: S.tab, startTab
            };
        }"""
    )
    check("Phase 3 5-Pip Lock-In slip shows amber .or-pip.slip, emits receipt & restores prevTab", pip_run["ok"], str(pip_run))

    # 2c. lf.rewindClean = false shows 'Repair done' (not 'Repair clean')
    rw_txt_res = page.evaluate(
        """() => {
            const l = ALL.find(x => isQueueLine(x)) || ALL[0];
            S.mode = 'drill'; S.line = l; S.done = true; S.graded = true; S.planRevealed = true; S.planOpen = true;
            const b = recOf(l);
            S.lastFinish = {
                mode: 'drill', line: l, before: b, res: Object.assign({}, b), elapsedSec: 12,
                cleanCnt: 3, totalUser: 4, q: 'partial', gradeReason: 'test', gradeZone: 'mid',
                isHesitation: false, slowestMove: null, firstSlipPly: 4, lastWrong: null,
                highlights: [], newAuto: 0, overridden: null, rewindDone: true, rewindClean: false
            };
            render();
            const txt = (document.getElementById('idea') || {}).textContent || '';
            return { hasDone: txt.includes('Repair done'), hasClean: txt.includes('Repair clean'), txt: txt.slice(0, 240) };
        }"""
    )
    check("Phase 3 lf.rewindClean=false renders 'Repair done' instead of 'Repair clean'", rw_txt_res["hasDone"] and not rw_txt_res["hasClean"], str(rw_txt_res))

    # 3. Toast-free clipboard prompt + OR1 Ghost Duel (played moves -> finish card)
    clip_res = page.evaluate(
        """() => {
            window.onFreshExternalClipAvailable();
            const bar = document.getElementById('duelClipBar');
            const hasCheck = !!document.getElementById('duelClipCheckBtn');
            const line = ALL.find(l => l.gid === 'sc' && l.moves.length >= 6) || ALL[0];
            const code = encodeOr1GhostCode({ line, slips: 0, elapsedMs: 9500 });
            const shown = window.onGhostClipDetected(code);
            return { hasCheck, shown, barVis: !!(bar && getComputedStyle(bar).display !== 'none'), hasPlay: !!document.getElementById('duelClipPlayBtn'), noOvf: document.documentElement.scrollWidth <= window.innerWidth + 1 };
        }"""
    )
    check("Phase 3 toast-free clip bar & OR1 detection render cleanly", clip_res["hasCheck"] and clip_res["shown"] and clip_res["barVis"] and clip_res["hasPlay"] and clip_res["noOvf"], str(clip_res))
    page.click("#duelClipPlayBtn")
    page.wait_for_timeout(120)
    ghost_mid = page.evaluate(
        """() => ({
            active: !!(S.ghostDuel && S.ghostDuel.active),
            titleMasked: (document.getElementById('title').textContent || '').includes('Name Hidden'),
            bannerVis: (document.getElementById('startHintBar').textContent || '').includes('Beat Bro'),
            noOvf: document.documentElement.scrollWidth <= window.innerWidth + 1
        })"""
    )
    check("Phase 3 Ghost Duel masks title and shows Beat Bro banner", ghost_mid["active"] and ghost_mid["titleMasked"] and ghost_mid["bannerVis"] and ghost_mid["noOvf"], str(ghost_mid))
    ghost_fin = page.evaluate(
        """() => {
            let guard = 0;
            while (S.ghostDuel && S.ghostDuel.active && !S.done && guard < 80) {
                guard++;
                const mv = S.line && S.line.moves && S.line.moves[S.ply];
                if (!mv) break;
                if (userTurn()) attemptMove(mv.from, mv.to, mv.promo);
                else play(mv, false);
            }
            const rv = (typeof RIVAL_REC !== 'undefined' && RIVAL_REC) ? RIVAL_REC : {};
            const played = (rv.duelW || 0) + (rv.duelL || 0) + (rv.duelD || 0);
            return {
                guard,
                done: !!(S.done && S.lastFinish && S.lastFinish.mode === 'ghostDuel'),
                hasReply: !!document.getElementById('fcCopyReplyDuelBtn'),
                hasRematch: !!document.getElementById('fcRematchDuelBtn'),
                played,
                noOvf: document.documentElement.scrollWidth <= window.innerWidth + 1
            };
        }"""
    )
    check("Phase 3 played Ghost Duel finishes cleanly via attemptMove & records RIVAL_REC", ghost_fin["done"] and ghost_fin["guard"] > 0 and ghost_fin["hasReply"] and ghost_fin["hasRematch"] and ghost_fin["played"] >= 1 and ghost_fin["noOvf"], str(ghost_fin))

    # 3b. OR2: 3-Line Hub Clash launch, play all 3 lines, verify finish receipt & OR2 clip detection
    clash_res = page.evaluate(
        """() => {
            const started = startHubClash(null);
            if (!started) return { ok: false, reason: 'startHubClash failed' };
            let steps = 0;
            let linesSeen = new Set();
            while (S.ghostDuel && S.ghostDuel.active && steps < 250) {
                steps++;
                if (S.line && S.line.id) linesSeen.add(S.line.id);
                const mv = S.line && S.line.moves && S.line.moves[S.ply];
                if (!mv) break;
                if (userTurn()) attemptMove(mv.from, mv.to, mv.promo);
                else play(mv, false);
            }
            const lf = S.lastFinish;
            const code = lf && lf.replyCode ? lf.replyCode : '';
            const decoded = (typeof decodeOr2ClashCode === 'function' && code) ? decodeOr2ClashCode(code) : null;
            const hasReply = !!document.getElementById('fcCopyReplyDuelBtn');
            const hasRematch = !!document.getElementById('fcRematchDuelBtn');
            const clipOk = decoded && decoded.allMatched && window.onGhostClipDetected(code);
            hideDuelClipBar();
            return {
                ok: !!(lf && lf.isClash && code.startsWith('OR2:') && decoded && decoded.allMatched && hasReply && hasRematch && clipOk && linesSeen.size === 3),
                steps, linesCnt: linesSeen.size, codePrefix: code.slice(0, 6), hasReply, hasRematch, clipOk: !!clipOk
            };
        }"""
    )
    check("Phase 3 OR2 3-Line Hub Clash plays 3 lines, emits OR2 code & renders receipt", clash_res["ok"], str(clash_res))

    # 4. Daily Bro Seed (60s) Blitz HUD & receipt
    daily_res = page.evaluate(
        """() => {
            startDailySeedBlitz({ ymd: '2026-12-31', broScore: 10 });
            const isDaily = !!(S.blitz && S.blitz.isDailySeed && S.blitz.timeLeft === 60);
            const hudTxt = document.getElementById('bhScore').textContent || '';
            endBlitzRun('Time!');
            const hasShare = !!document.getElementById('bhShareSeedBtn');
            const hasRcpt = !!document.querySelector('#blitzOver .bh-rcpt');
            const noOvf = document.documentElement.scrollWidth <= window.innerWidth + 1;
            return { isDaily, hudTxt, hasShare, hasRcpt, noOvf };
        }"""
    )
    check("Phase 3 Daily Bro Seed Blitz renders Bro HUD, receipt & #bhShareSeedBtn with 0 overflow", daily_res["isDaily"] and "Bro:" in daily_res["hudTxt"] and daily_res["hasShare"] and daily_res["hasRcpt"] and daily_res["noOvf"], str(daily_res))
    page.evaluate("() => { cancelBlitzRun(); S.mode = 'drill'; startLine(true); }")

    # 5. Mocked Lichess + Chess.com dual sync -> All | Lichess | Chess.com chips, #gmBountyBox & Revenge launch
    page.unroute("**/api.chess.com/**", _block_ext)
    page.unroute("**/lichess.org/api/**", _block_ext)
    cc_pgn_sample = page.evaluate(
        """() => {
            const sc = ALL.find(l => l.gid === 'sc' && l.side === 'w' && l.sans.length >= 14 && tierOf(l) === 'core');
            ST[sc.id] = { reps: 2, ivl: 5, S: 5, D: 5, ease: 2.5, due: Date.now() - 1000, lastRev: Date.now() - 5 * DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };
            const toPgn = sans => {
                const out = [];
                for (let i = 0; i < sans.length; i += 2) out.push((Math.floor(i / 2) + 1) + '. ' + sans[i] + (sans[i + 1] ? (' ' + sans[i + 1]) : ''));
                return out.join(' ');
            };
            const firstLegal = (pos, ban) => {
                for (let r = 0; r < 64; r++) {
                    const pc = pos.b[r];
                    if (pc && colorOf(pc) === pos.turn) {
                        for (let t = 0; t < 64; t++) {
                            const mv = userMove(pos, r, t);
                            if (mv && !ban.has(moveKeyOf(mv))) return mv;
                        }
                    }
                }
                return null;
            };
            const lSans = sc.sans.slice(0, 6);
            let lp = startPos();
            for (let i = 0; i < lSans.length; i++) lp = makeMove(lp, parseSAN(lp, lSans[i]));
            const lKey = posKey(lp);
            const ban = new Set();
            ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off' && l.side === 'w' && l.keys && l.keys[6] === lKey && l.moves && l.moves[6])
                .forEach(l => ban.add(moveKeyOf(l.moves[6])));
            const dm = firstLegal(lp, ban);
            lSans.push(moveToSAN(lp, dm));
            lp = makeMove(lp, dm);
            while (lSans.length < 12) {
                const nm = firstLegal(lp, new Set());
                if (!nm) break;
                lSans.push(moveToSAN(lp, nm));
                lp = makeMove(lp, nm);
            }
            const kSans = sc.sans.slice(0, 12);
            return {
                lapse: `[Event "Live Chess"]\\n[White "BroE2E"]\\n[Black "Rival1400"]\\n[Result "0-1"]\\n[TimeControl "300"]\\n\\n${toPgn(lSans)} 0-1\\n`,
                kill: `[Event "Live Chess"]\\n[White "BroE2E"]\\n[Black "Victim1100"]\\n[Result "1-0"]\\n[TimeControl "300"]\\n\\n${toPgn(kSans)} 1-0\\n`,
                liLapse: `[Event "Rated Blitz game"]\\n[Site "https://lichess.org/e2eli001"]\\n[UTCDate "2026.12.25"]\\n[UTCTime "12:00:00"]\\n[White "LiE2E"]\\n[Black "LiRival1350"]\\n[Result "0-1"]\\n[TimeControl "300+0"]\\n\\n${toPgn(lSans)} 0-1\\n`
            };
        }"""
    )

    def _mock_cc(route):
        body = {
            "games": [
                {
                    "uuid": "e2e-cc-lapse",
                    "rules": "chess",
                    "end_time": 1798000000,
                    "pgn": cc_pgn_sample["lapse"],
                    "white": {"username": "BroE2E", "rating": 1150, "result": "resigned"},
                    "black": {"username": "Rival1400", "rating": 1400, "result": "win"},
                },
                {
                    "uuid": "e2e-cc-kill",
                    "rules": "chess",
                    "end_time": 1798003600,
                    "pgn": cc_pgn_sample["kill"],
                    "white": {"username": "BroE2E", "rating": 1150, "result": "win"},
                    "black": {"username": "Victim1100", "rating": 1100, "result": "resigned"},
                },
            ]
        }
        route.fulfill(status=200, content_type="application/json", body=json.dumps(body))

    def _mock_li(route):
        route.fulfill(status=200, content_type="application/x-chess-pgn", body=cc_pgn_sample["liLapse"])

    page.route("**/api.chess.com/**", _mock_cc)
    page.route("**/lichess.org/api/**", _mock_li)
    page.click('.tb-tabs button[data-dr="games"]')
    page.fill("#gmUser", "BroE2E")
    page.click("#gmChessComBtn")
    page.wait_for_function("() => !!document.getElementById('gmBountyBox')")
    page.fill("#gmUser", "LiE2E")
    page.click("#gmFetchBtn")
    page.wait_for_function("() => typeof GAME_CACHE !== 'undefined' && GAME_CACHE.games && GAME_CACHE.games.some(g => g.src === 'li') && GAME_CACHE.games.some(g => g.src === 'cc')")

    cc_res = page.evaluate(
        """() => {
            const box = document.getElementById('gmBountyBox');
            const out = document.getElementById('gmOut');
            const nestedSecHd = box ? box.querySelectorAll('.gm-sec-hd').length : -1;
            const headsDirect = out ? [...out.querySelectorAll('.gm-sec-hd')].every(h => h.parentElement === out) : false;
            const bountyBtns = box ? box.querySelectorAll('[data-cc-bounty]').length : 0;
            const killPills = box ? box.querySelectorAll('.gm-kill-pill').length : 0;
            const platChips = document.querySelectorAll('#gmFilterRow [data-gmp]').length;
            const topRowHasPlat = !!document.querySelector('#dr-games .gm-top-row [data-gmp]');
            const noOvf = document.documentElement.scrollWidth <= window.innerWidth + 1 && out.scrollWidth <= out.clientWidth + 2;
            const hasLi = GAME_CACHE.games.some(g => g.src === 'li');
            const hasCc = GAME_CACHE.games.some(g => g.src === 'cc');
            return { nestedSecHd, headsDirect, bountyBtns, killPills, platChips, topRowHasPlat, hasLi, hasCc, noOvf };
        }"""
    )
    check(
        "Phase 3 dual Lichess+Chess.com sync keeps both caches, direct .gm-sec-hd, .gm-plat-chips outside .gm-top-row & 0 overflow",
        cc_res["nestedSecHd"] == 0 and cc_res["headsDirect"] and cc_res["bountyBtns"] >= 1 and cc_res["killPills"] >= 1 and cc_res["platChips"] == 3 and not cc_res["topRowHasPlat"] and cc_res["hasLi"] and cc_res["hasCc"] and cc_res["noOvf"],
        str(cc_res),
    )

    page.click('#gmFilterRow [data-gmp="li"]')
    page.wait_for_timeout(80)
    li_flt_ok = page.evaluate("() => getGmFilter().platform === 'li' && GAME_SCAN && GAME_SCAN.games >= 1 && document.documentElement.scrollWidth <= window.innerWidth + 1")
    check("Phase 3 Lichess platform filter chip works with 0 overflow", li_flt_ok)
    page.click('#gmFilterRow [data-gmp="cc"]')
    page.wait_for_timeout(80)
    cc_flt_ok = page.evaluate("() => getGmFilter().platform === 'cc' && GAME_SCAN && GAME_SCAN.games >= 1 && !!document.getElementById('gmBountyBox')")
    check("Phase 3 Chess.com platform filter chip shows Chess.com bounties", cc_flt_ok)
    page.click('#gmFilterRow [data-gmp="all"]')
    page.wait_for_timeout(80)

    page.click('#gmBountyBox [data-cc-bounty="0"]')
    page.wait_for_timeout(120)
    rev_res = page.evaluate("() => ({ active: !!S.revengeBounty, subKind: S.sub ? S.sub.kind : '', banner: (document.getElementById('startHintBar').textContent || '').includes('Revenge vs') })")
    check("Phase 3 clicking Revenge launches Revenge Bounty banner", rev_res["active"] and rev_res["subKind"] == "revenge" and rev_res["banner"], str(rev_res))

    # 6. Mid-mode switchProfile() and resetAllSrsData() cleanup
    cleanup_res = page.evaluate(
        """() => {
            startFivePipLockIn();
            S.lastOwnSharedCode = 'OR1:TEST_OWN_CODE';
            switchProfile('yatta');
            const afterSwitch = !S.lockIn && !S.ghostDuel && !S.revengeBounty && !S.inRewindPhase && !S.sub && S.lastOwnSharedCode === '';
            startFivePipLockIn();
            resetAllSrsData();
            const afterReset = !S.lockIn && !S.ghostDuel && !S.revengeBounty && !S.inRewindPhase && !S.sub;
            switchProfile('nara');
            return { afterSwitch, afterReset };
        }"""
    )
    check("Phase 3 switchProfile() & resetAllSrsData() clear active sub-runners & S.lastOwnSharedCode", cleanup_res["afterSwitch"] and cleanup_res["afterReset"], str(cleanup_res))

    # 7. Coarse-pointer >=44px target checks across 360x800, 820x1180, 800x360 + single-row .gm-top-row at 820x1180
    for cw, ch in [(360, 800), (820, 1180), (800, 360)]:
        cctx = browser.new_context(viewport={"width": cw, "height": ch}, has_touch=True, is_mobile=True)
        cp = cctx.new_page()
        cp.on("dialog", lambda d: d.dismiss())
        cp.on("pageerror", lambda e: errors.append(f"coarse {cw}x{ch}: {e}"))
        cp.route("**/lichess.org/api/**", lambda r: r.abort())
        cp.route("**/api.chess.com/**", lambda r: r.abort())
        cp.goto(base_url, wait_until="domcontentloaded")
        cp.wait_for_function("() => document.querySelectorAll('#board .sq').length === 64")
        cp.evaluate("() => { if (typeof SHOW_FIRST_LAUNCH !== 'undefined' && SHOW_FIRST_LAUNCH) { const p = document.querySelector('#profList [data-pid=\"nara\"]'); if (p) p.click(); } }")
        cp.wait_for_timeout(120)
        cres = cp.evaluate(
            """() => {
                const hOf = sel => {
                    const el = document.querySelector(sel);
                    return el ? Math.round(el.getBoundingClientRect().height * 10) / 10 : -1;
                };
                // Measure Games drawer controls & .gm-bounty-item button
                const gmBtn = document.querySelector('.tb-tabs button[data-dr="games"]');
                if (gmBtn) gmBtn.click();
                const gmPlatH = [...document.querySelectorAll('#gmFilterRow .gm-chip')].map(b => Math.round(b.getBoundingClientRect().height * 10) / 10);
                const topRow = document.querySelector('#dr-games .gm-top-row');
                const topBtns = topRow ? [...topRow.querySelectorAll('input,button')].filter(e => getComputedStyle(e).display !== 'none') : [];
                const topRowSingleLine = topBtns.length >= 2 && topBtns.every(e => Math.abs(e.getBoundingClientRect().top - topBtns[0].getBoundingClientRect().top) <= 6);
                const prevCc = CC_SYNC.bounties;
                const prevScan = GAME_SCAN;
                GAME_SCAN = null;
                CC_SYNC.bounties = [{ id: 'coarse-b1', opponentName: 'CoarseBot', egoCopy: 'vs CoarseBot', expectedSan: 'Nf3', anchorLineId: ALL[0].id, ply: 2 }];
                renderGameScan();
                const bountyBtnH = hOf('.gm-bounty-item button');
                CC_SYNC.bounties = prevCc;
                GAME_SCAN = prevScan;
                const gmOutEl = document.getElementById('gmOut');
                if (gmOutEl && !GAME_SCAN) { gmOutEl.style.display = 'none'; gmOutEl.innerHTML = ''; }
                if (gmBtn) gmBtn.click();

                // Measure #dbExitPipBtn
                startFivePipLockIn();
                const exitPipH = hOf('#dbExitPipBtn');
                exitFivePipLockIn(true);

                // Measure .duel-clip-bar button
                window.onFreshExternalClipAvailable();
                const clipBtnH = hOf('.duel-clip-bar button');
                hideDuelClipBar();

                // Measure #woDuelInput & #woStartClashBtn inside #workoutSheet
                openWorkoutSheet();
                const woInpH = hOf('#woDuelInput');
                const woClashH = hOf('#woStartClashBtn');
                closeWorkoutSheet();

                const noOvf = document.documentElement.scrollWidth <= window.innerWidth + 1;
                return { gmPlatH, bountyBtnH, topRowSingleLine, exitPipH, clipBtnH, woInpH, woClashH, noOvf };
            }"""
        )
        ok_coarse = (
            all(h >= 43.5 for h in cres["gmPlatH"]) and len(cres["gmPlatH"]) >= 3
            and cres["bountyBtnH"] >= 43.5
            and cres["exitPipH"] >= 43.5
            and cres["clipBtnH"] >= 43.5
            and cres["woInpH"] >= 43.5
            and cres["woClashH"] >= 43.5
            and cres["noOvf"]
            and (cw < 640 or cres["topRowSingleLine"])
        )
        check(f"Phase 3 coarse {cw}x{ch} >=44px targets, 0 overflow" + (" & single-row .gm-top-row" if cw >= 640 else ""), ok_coarse, str(cres))
        cctx.close()

    check("Phase 3 suite zero pageerror", len(errors) == 0, str(errors))
    check("Phase 3 suite zero HTTP >=400", len(bad_http) == 0, str(bad_http))
    check("Phase 3 suite zero local requestfailed", len(req_failed) == 0, str(req_failed))
    check("Phase 3 suite zero console.error", len(console_errs) == 0, str(console_errs))
    context.close()


def run_v40_phase1_e2e_check(browser, base_url, failures=None):
    print("\n=== Chrome E2E v40 Phase 1 (Finish Card CTAs, Due Compare, #trHereBtn, Overlay Close, Coarse >=44px) ===")
    errors = []
    bad_http = []
    console_errs = []
    req_failed = []
    lichess_api_reqs = []

    def check(label, cond, detail=""):
        if cond:
            print(f"  PASS: {label}")
        else:
            msg = f"FAIL [v40 Phase 1]: {label} ({detail})"
            print(f"  {msg}")
            if failures is not None:
                failures.append(msg)
            else:
                raise AssertionError(msg)

    # 1. Phone viewport 390x844
    context = browser.new_context(viewport={"width": 390, "height": 844}, has_touch=True, is_mobile=True)
    page = context.new_page()
    attach_lichess_blocker(page, lichess_api_reqs)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: bad_http.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    page.on("requestfailed", lambda r: req_failed.append(f"{r.url}: {r.failure}") if r.url.startswith(base_url) else None)
    page.on("dialog", lambda d: d.accept())

    page.goto(base_url + "/index.html", wait_until="domcontentloaded")
    page.wait_for_selector("#board .sq", timeout=10000)
    page.wait_for_timeout(300)
    if page.evaluate("() => { const m = document.getElementById('profileModal'); return m && m.style.display !== 'none'; }"):
        page.click('#profList [data-pid="nara"]')
        page.wait_for_timeout(120)

    fc_res = page.evaluate("""() => {
        const now = Date.now();
        const core = ALL.filter(isQueueLine);
        const longCore = core.find(l => l.k !== 'p' && tierOf(l) === 'core' && getUserTurnPlies(l).length >= 10) || core[0];
        // A. Staged badge on Finish Card
        ST[longCore.id] = { state:'review', reps:4, ivl:6, S:6, D:5.0, due:now + 2*DAY, lastRev:now - DAY, seen:1, depthPly:6, stageIntroFromPly:6 };
        S.mode = 'drill'; S.line = longCore; S.done = true; S.graded = true; S.sandbox = false;
        S.lastFinish = { mode:'drill', line:longCore, before:{ state:'review', ivl:6, S:6, D:5.0 }, res:{ ...ST[longCore.id], stageEndPly:6 }, elapsedSec:8, cleanCnt:3, totalUser:3, q:'good', highlights:[], newAuto:0, stageEndPly:6 };
        const stagedHtml = buildFinishCardHtml();
        const hasStagedBadge = stagedHtml.includes('Stage') && stagedHtml.includes('ply ');

        // B. Peek 1d confirm hides #fcEasyBtn
        ST[longCore.id] = { state:'review', reps:5, ivl:10, S:10, D:5.0, lapses:1, due:now - DAY, lastRev:now - 11*DAY, peekTs:now - 30*MIN, learnTs:now - 30*MIN, seen:1 };
        const rPeek = gradeAnki(longCore, 'good', { now, totalUser: 5, acc: 1.0 });
        S.lastFinish = { mode:'drill', line:longCore, before:rPeek.before, res:rPeek, elapsedSec:8, cleanCnt:5, totalUser:5, q:'good', highlights:[], newAuto:0, overridden:null };
        const peekHtml = buildFinishCardHtml();
        const peekHidesEasy = !peekHtml.includes('id="fcEasyBtn"') && peekHtml.includes('1d peek confirm');

        // C. Collapse / stubborn Finish Card shows #fcParkBtn, #fcRepairBtn, #fcWalkthroughBtn, #fcLearnSlipBtn, #fcCompareBtn
        let cmpLine = longCore;
        let confObj = { kind:'sister', hubPk:'', side:longCore.side, moveKeyA:'', moveKeyB:'', sisOpp:'d5' };
        for (const l of core) {
            const up = getUserTurnPlies(l);
            if (!ACTIVE_POS_INDEX || !ACTIVE_POS_INDEX[l.side]) continue;
            for (const p of up) {
                if (p < 1) continue;
                const hub = l.keys[p - 1];
                const ents = ACTIVE_POS_INDEX[l.side].get(hub) || [];
                const oe = ents.find(e => e && e.san !== l.sans[p - 1] && Array.isArray(e.lines) && e.lines.some(x => x && x.l && x.l.id !== l.id && isActiveLine(x.l) && x.l.gid === l.gid));
                if (oe) {
                    cmpLine = l;
                    confObj = { kind:'sister', hubPk:hub, side:l.side, moveKeyA:moveKeyOf(l.moves[p - 1]), moveKeyB:moveKeyOf(oe.move), sisOpp:oe.san };
                    break;
                }
            }
            if (confObj.hubPk) break;
        }
        REVLOG.push({ ts: now - 1000, id: cmpLine.id, gid: cmpLine.gid, q: 'again', st: 'learning', ivl: 0, S: 0, D: 5, sec: 5, mp: 3 });
        REVLOG.push({ ts: now - 500, id: cmpLine.id, gid: cmpLine.gid, q: 'again', st: 'learning', ivl: 0, S: 0, D: 5, sec: 5, mp: 3 });
        S.line = cmpLine;
        ST[cmpLine.id] = { state:'review', reps:4, ivl:5, S:5, D:7.0, lapses:4, s:0, due:now - DAY, lastRev:now - 2*DAY, seen:1 };
        S.lastFinish = { mode:'drill', line:cmpLine, before:{ state:'review', ivl:5, S:5, D:7.0, lapses:3, s:0, reps:3 }, res:{ ...ST[cmpLine.id] }, elapsedSec:12, cleanCnt:2, totalUser:6, q:'again', highlights:[], newAuto:0, isCollapse:true, firstSlipPly:4, confusion:confObj };
        if (typeof render === 'function') render();
        const box = document.getElementById('finishCard') || document.body;
        const fcBtns = ['fcParkBtn', 'fcRepairBtn', 'fcWalkthroughBtn', 'fcLearnSlipBtn', 'fcCompareBtn'].map(id => {
            const el = document.getElementById(id);
            if (!el) return { id, found: false };
            const r = el.getBoundingClientRect();
            return { id, found: true, w: r.width, h: r.height };
        });
        // Check coarse >=44px floor if visible
        const badFc44 = fcBtns.filter(b => b.found && (b.h < 43.5 || b.w < 43.5));

        // D. Click #fcCompareBtn from Due tab (tab 0) -> opens #treePanel in contrast mode
        S.tab = 0;
        const cmpEl = document.getElementById('fcCompareBtn');
        let cmpOpened = false, hasDiffBtn = false;
        if (cmpEl && confObj.hubPk) {
            cmpEl.click();
            const tp = document.getElementById('treePanel');
            cmpOpened = !!(tp && tp.style.display !== 'none' && S.treeView === 'contrast');
            hasDiffBtn = !!document.querySelector('[data-cmp-prev="diff"]');
        }

        // E. #trHereBtn jumps tree to current board position
        S.mode = 'learn'; S.line = longCore; S.ply = Math.min(4, longCore.moves.length); S.done = false;
        S.tab = Math.max(0, TABS.findIndex(t => t.gid === longCore.gid));
        S.treeView = 'tree'; S.treeContrast = null; S.treePath = [];
        const tp2 = document.getElementById('treePanel');
        if (tp2) tp2.style.display = 'block';
        renderTreePanel();
        const hereEl = document.getElementById('trHereBtn');
        let hereOk = false;
        let treeHdBad = [];
        if (hereEl) {
            document.querySelectorAll('.tree-hd button').forEach(btn => {
                const cs = getComputedStyle(btn);
                if (cs.display === 'none' || cs.visibility === 'hidden') return;
                const r = btn.getBoundingClientRect();
                if (r.width > 0 && r.height > 0 && (r.height < 43.5 || r.width < 43.5)) treeHdBad.push({ id: btn.id, w: r.width, h: r.height });
            });
            hereEl.click();
            hereOk = S.treePath.length === S.ply;
        }

        // F. #treePanel auto-closes on Sandbox / Blitz / Workout launch
        const closedOnSb = (() => {
            if (tp2) tp2.style.display = 'block';
            const btn = document.getElementById('sandboxBtn');
            if (btn) btn.click();
            const ok = !tp2 || tp2.style.display === 'none';
            if (typeof exitSandbox === 'function') exitSandbox(true);
            return ok;
        })();
        const closedOnBlitz = (() => {
            if (tp2) tp2.style.display = 'block';
            closeOverlayPanelsForPlay();
            return !tp2 || tp2.style.display === 'none';
        })();

        return {
            hasStagedBadge, peekHidesEasy, fcBtns, badFc44,
            cmpOpened, hasDiffBtn, hereOk, treeHdBad,
            closedOnSb, closedOnBlitz,
            noOv: document.documentElement.scrollWidth <= window.innerWidth + 1
        };
    }""")
    check("Finish Card staged badge", fc_res["hasStagedBadge"], str(fc_res))
    check("Peek 1d confirm hides #fcEasyBtn", fc_res["peekHidesEasy"], str(fc_res))
    check(
        "Finish Card CTAs present (#fcParkBtn/#fcRepairBtn/#fcWalkthroughBtn/#fcLearnSlipBtn/#fcCompareBtn)",
        all(b["found"] for b in fc_res["fcBtns"]),
        str(fc_res["fcBtns"]),
    )
    check("Finish Card CTAs meet coarse >=44px target floor", not fc_res["badFc44"], str(fc_res["badFc44"]))
    check("#fcCompareBtn from Due tab opens contrast view with Diff button", fc_res["cmpOpened"] and fc_res["hasDiffBtn"], str(fc_res))
    check("#trHereBtn jumps tree path & .tree-hd buttons >=44px", fc_res["hereOk"] and not fc_res["treeHdBad"], str(fc_res))
    check("#treePanel auto-closes on Sandbox/overlay play launch", fc_res["closedOnSb"] and fc_res["closedOnBlitz"], str(fc_res))
    check("v40 Phase 1 phone 0px horizontal overflow", fc_res["noOv"], str(fc_res))

    # G. Real click checks: Diff legend, #fcRepairBtn/#fcWalkthroughBtn Done, #fcLearnSlipBtn, #fcParkBtn, Blitz/Workout real clicks, #dbRescueBtn, .pv-chk
    real_clicks = page.evaluate("""() => {
        const now = Date.now();
        const core = ALL.filter(isQueueLine);
        const longCore = core.find(l => l.k !== 'p' && tierOf(l) === 'core' && getUserTurnPlies(l).length >= 10) || core[0];
        const tp = document.getElementById('treePanel');

        // Real Blitz launch closes #treePanel
        if (tp) tp.style.display = 'block';
        const blitzTab = document.querySelector('#modeSeg [data-mode="blitz"]');
        if (blitzTab) blitzTab.click();
        const bhBtn = document.getElementById('bhStartBtn');
        if (bhBtn) bhBtn.click();
        const blitzClosedTree = !tp || tp.style.display === 'none';
        if (typeof cancelBlitzRun === 'function') cancelBlitzRun();
        const drillTab = document.querySelector('#modeSeg [data-mode="drill"]');
        if (drillTab) drillTab.click();

        // Real Workout launch closes #treePanel
        if (tp) tp.style.display = 'block';
        const woBtn = document.getElementById('workoutBtn');
        if (woBtn) woBtn.click();
        const prBtn = document.getElementById('woStartPressureBtn');
        if (prBtn) prBtn.click();
        const woClosedTree = !tp || tp.style.display === 'none';
        if (typeof exitWorkout === 'function') exitWorkout(true);

        // Diff legend check via real [data-cmp-prev="diff"] click
        let diffLegOk = true;
        const scTab = TABS.findIndex(t => t.gid === 'sc');
        if (scTab >= 0) {
            S.tab = scTab; S.filt = 'all'; S.struct = 'all'; S.treeView = 'tree'; S.treeContrast = null;
            S.treePath = ['e4', 'e5', 'Nf3', 'Nc6', 'd4'];
            S.mode = 'learn'; S.done = true; S.showArrows = true;
            if (tp) tp.style.display = 'block';
            renderTreePanel();
            const cmpBtn = document.getElementById('trCompareBtn');
            if (cmpBtn) {
                cmpBtn.click();
                const diffBtn = document.querySelector('[data-cmp-prev="diff"]');
                if (diffBtn && !diffBtn.disabled) {
                    diffBtn.click();
                    diffLegOk = !!document.querySelector('.tr-diff-leg');
                }
            }
            if (window.__closeTree) window.__closeTree();
        }

        // Real Finish Card CTA clicks (#fcRepairBtn, #fcWalkthroughBtn, #fcLearnSlipBtn, #fcParkBtn)
        const setupFc = () => {
            S.mode = 'drill'; S.line = longCore; S.done = true; S.graded = true; S.sandbox = false; S.workout = null;
            ST[longCore.id] = { state:'review', reps:4, ivl:5, S:5, D:7.0, lapses:4, s:0, due:now - DAY, lastRev:now - 2*DAY, seen:1 };
            REVLOG.push({ ts: now - 200, id: longCore.id, gid: longCore.gid, q: 'again', st: 'learning', ivl: 0, S: 0, D: 5, sec: 5, mp: 3 });
            REVLOG.push({ ts: now - 100, id: longCore.id, gid: longCore.gid, q: 'again', st: 'learning', ivl: 0, S: 0, D: 5, sec: 5, mp: 3 });
            S.lastFinish = { mode:'drill', line:longCore, before:{ state:'review', ivl:5, S:5, D:7.0, lapses:3, s:0, reps:3 }, res:{ ...ST[longCore.id] }, elapsedSec:12, cleanCnt:2, totalUser:6, q:'again', highlights:[], newAuto:0, isCollapse:true, firstSlipPly:4 };
            render();
        };
        setupFc();
        let repairOk = false, walkOk = false, learnSlipOk = false, parkOk = false;
        const repEl = document.getElementById('fcRepairBtn');
        if (repEl) {
            repEl.click();
            const sh = document.getElementById('startHintBar');
            repairOk = !!(sh && sh.textContent.includes('Lock It In') && document.getElementById('shExitRewindBtn'));
            if (document.getElementById('shExitRewindBtn')) document.getElementById('shExitRewindBtn').click();
        }
        setupFc();
        const wtEl = document.getElementById('fcWalkthroughBtn');
        if (wtEl) {
            wtEl.click();
            const sh = document.getElementById('startHintBar');
            walkOk = !!(sh && sh.textContent.includes('Guided Walkthrough') && document.getElementById('shExitRewindBtn'));
            if (document.getElementById('shExitRewindBtn')) document.getElementById('shExitRewindBtn').click();
        }
        setupFc();
        const lsEl = document.getElementById('fcLearnSlipBtn');
        if (lsEl) {
            lsEl.click();
            learnSlipOk = S.mode === 'learn';
        }
        setupFc();
        const pkEl = document.getElementById('fcParkBtn');
        const parkLineId = longCore.id;
        if (pkEl) {
            pkEl.click();
            parkOk = PROFILE_TIERS[parkLineId] === 'extra';
            delete PROFILE_TIERS[parkLineId];
            saveProfileTiers();
            rebuildRepertoire();
        }

        // Real #dbRescueBtn click (aligned with mineCramDeck('leech'))
        const leechTarget = ALL.find(l => isQueueLine(l) && l.k !== 'p');
        let rescueOk = false;
        if (leechTarget) {
            ST[leechTarget.id] = { state:'relearning', reps:5, ivl:0, S:1.5, D:8.0, lapses:4, leech:1, due:now - DAY, lastRev:now - DAY, seen:1 };
            S.tab = 0; S.mode = 'drill'; S.sandbox = false; S.workout = null;
            DAILY_STAT.bypassDay = '';
            DAILY_STAT.day = localDayKey(new Date(now));
            DAILY_STAT.done = 99;
            DAILY_STAT.snap = { v: 6, day: DAILY_STAT.day, ids: [], revIds: [], learnIds: [], newIds: [], doneIds: [], newAllow: 0 };
            if (typeof renderDailyBar === 'function') renderDailyBar();
            const rb = document.getElementById('dbRescueBtn');
            if (rb) {
                rb.click();
                rescueOk = !!((S.workout && S.workout.kind === 'cram' && S.workout.sub === 'leech') || S.spotDrill);
                if (typeof exitWorkout === 'function') exitWorkout(true);
                if (typeof toggleSpotDrill === 'function' && S.spotDrill) toggleSpotDrill(false);
            }
        }

        // Real .pv-chk toggle inside #dr-pgn disables #pgnImportBtn at 0 selected
        let pvChkOk = false;
        const adv = document.getElementById('tbAdvBtn');
        const pgnTab = document.querySelector('.tb-tabs button[data-dr="pgn"]');
        if (adv && pgnTab && getComputedStyle(pgnTab).display === 'none') adv.click();
        if (pgnTab) {
            pgnTab.click();
            const ta = document.getElementById('pgnText');
            const pBtn = document.getElementById('pgnParseBtn');
            const iBtn = document.getElementById('pgnImportBtn');
            if (ta && pBtn && iBtn) {
                ta.value = '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 g5 5. Nc3 h6 (5... a6 6. Be3) 6. Be3';
                pBtn.click();
                const chks = [...document.querySelectorAll('#pgnPreview input[data-pi]')];
                if (chks.length >= 1) {
                    chks.forEach(c => { if (c.checked) c.click(); });
                    pvChkOk = iBtn.disabled === true;
                }
            }
            pgnTab.click();
        }
        return { blitzClosedTree, woClosedTree, diffLegOk, repairOk, walkOk, learnSlipOk, parkOk, rescueOk, pvChkOk };
    }""")
    check("Real Blitz/Workout clicks close #treePanel", real_clicks["blitzClosedTree"] and real_clicks["woClosedTree"], str(real_clicks))
    check("Contrast Diff button renders .tr-diff-leg", real_clicks["diffLegOk"], str(real_clicks))
    check("Finish CTAs (#fcRepairBtn/#fcWalkthroughBtn/#fcLearnSlipBtn/#fcParkBtn) execute cleanly", real_clicks["repairOk"] and real_clicks["walkOk"] and real_clicks["learnSlipOk"] and real_clicks["parkOk"], str(real_clicks))
    check("#dbRescueBtn launches leech rescue", real_clicks["rescueOk"], str(real_clicks))
    check(".pv-chk toggles disable #pgnImportBtn at 0 selected", real_clicks["pvChkOk"], str(real_clicks))
    context.close()

    # 2. Compact landscape 800x360 #learnBranchBtn visible & unclipped, #drillBtns bottom <= innerHeight
    lctx = browser.new_context(viewport={"width": 800, "height": 360}, has_touch=True, is_mobile=True)
    lpage = lctx.new_page()
    attach_lichess_blocker(lpage, lichess_api_reqs)
    lpage.on("pageerror", lambda e: errors.append(str(e)))
    lpage.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)
    lpage.on("response", lambda r: bad_http.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    lpage.on("requestfailed", lambda r: req_failed.append(f"{r.url}: {r.failure}") if r.url.startswith(base_url) else None)
    lpage.on("dialog", lambda d: d.accept())
    lpage.goto(base_url + "/index.html", wait_until="domcontentloaded")
    lpage.wait_for_selector("#board .sq", timeout=10000)
    lpage.wait_for_timeout(300)
    if lpage.evaluate("() => { const m = document.getElementById('profileModal'); return m && m.style.display !== 'none'; }"):
        lpage.click('#profList [data-pid="nara"]')
        lpage.wait_for_timeout(120)
    lres = lpage.evaluate("""() => {
        const db = document.getElementById('drillBtns');
        const dbRect = db ? db.getBoundingClientRect() : null;
        const dbOk = !dbRect || (dbRect.right <= window.innerWidth + 1 && db.scrollWidth <= db.clientWidth + 1 && dbRect.height >= 44 && dbRect.height <= 96 && dbRect.bottom <= 440);
        S.mode = 'learn';
        const l0 = ALL.find(l => isActiveLine(l) && l.bp > 0) || ALL.find(isActiveLine) || ALL[0];
        if (l0) { S.line = l0; S.ply = Math.min(2, l0.moves.length); }
        if (typeof render === 'function') render();
        const lb = document.getElementById('learnBtns');
        const br = document.getElementById('learnBranchBtn');
        let lbOk = false, brVisible = false;
        if (lb && br) {
            const brCs = getComputedStyle(br);
            brVisible = brCs.display !== 'none' && brCs.visibility !== 'hidden';
            const lr = lb.getBoundingClientRect(), brr = br.getBoundingClientRect();
            lbOk = brVisible && brr.right <= lr.right + 2 && lb.scrollWidth <= lb.clientWidth + 2;
        }
        return { dbOk, dbH: dbRect ? dbRect.height : 0, dbBottom: dbRect ? dbRect.bottom : 0, ih: window.innerHeight, brVisible, lbOk, sw: document.documentElement.scrollWidth, iw: window.innerWidth };
    }""")
    check("800x360 coarse #drillBtns unclipped & >=44px + visible #learnBranchBtn unclipped", lres["dbOk"] and lres["lbOk"] and lres["sw"] <= lres["iw"] + 1, str(lres))
    lctx.close()

    check("v40 Phase 1 E2E zero pageerror", len(errors) == 0, str(errors))
    check("v40 Phase 1 E2E zero HTTP >=400", len(bad_http) == 0, str(bad_http))
    check("v40 Phase 1 E2E zero local requestfailed", len(req_failed) == 0, str(req_failed))
    check("v40 Phase 1 E2E zero console.error", len(console_errs) == 0, str(console_errs))


def run_v40_phase2_colorprep_e2e_check(browser, base_url, backup_raw, failures=None):
    print("\n=== Chrome E2E v40 Phase 2 (Color Readiness, colorprep 90s, .gm-prepbar, CP1-CP5, 360x800 Fold) ===")
    errors = []
    bad_http = []
    console_errs = []
    req_failed = []
    lichess_api_reqs = []

    def check(label, cond, detail=""):
        if cond:
            print(f"  PASS: {label}")
        else:
            msg = f"FAIL [v40 Phase 2]: {label} ({detail})"
            print(f"  {msg}")
            if failures is not None:
                failures.append(msg)
            else:
                raise AssertionError(msg)

    context = browser.new_context(viewport={"width": 360, "height": 800}, has_touch=True, is_mobile=True)
    page = context.new_page()
    attach_lichess_blocker(page, lichess_api_reqs)
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: console_errs.append(m.text) if m.type == "error" else None)
    page.on("response", lambda r: bad_http.append(f"{r.status} {r.url}") if r.status >= 400 else None)
    page.on("requestfailed", lambda r: req_failed.append(f"{r.url}: {r.failure}") if r.url.startswith(base_url) else None)
    page.on("dialog", lambda d: d.accept())

    page.goto(base_url + "/index.html", wait_until="domcontentloaded")
    page.wait_for_selector("#board .sq", timeout=10000)
    page.wait_for_timeout(300)
    if page.evaluate("() => { const m = document.getElementById('profileModal'); return m && m.style.display !== 'none'; }"):
        page.click('#profList [data-pid="nara"]')
        page.wait_for_timeout(120)

    # 1. Fresh-boot fold check: #moves.bottom <= 800 & 0 overflow (before day2b db-note + startHintBar)
    boot_fold = page.evaluate("""() => {
        const mv = document.getElementById('moves');
        const r = mv ? mv.getBoundingClientRect() : null;
        return { movesBottom: r ? r.bottom : 0, sw: document.documentElement.scrollWidth, iw: window.innerWidth };
    }""")
    check("360x800 boot #moves.bottom <= 800 & 0 overflow", boot_fold["movesBottom"] > 0 and boot_fold["movesBottom"] <= 800 and boot_fold["sw"] <= boot_fold["iw"] + 1, str(boot_fold))

    # Load day2b backup fixture
    imp_ok = page.evaluate("async (raw) => await applySavePayload(raw)", backup_raw)
    page.wait_for_timeout(200)
    check("Load day2b backup fixture in 360x800 context", bool(imp_ok), str(imp_ok))

    # Confirm loaded backup wrapped submeta + db-note + startHintBar stays <= 980 with 0 overflow (0 vertical bloat from Phase 2)
    fold_res = page.evaluate("""() => {
        const mv = document.getElementById('moves');
        const r = mv ? mv.getBoundingClientRect() : null;
        return { movesBottom: r ? r.bottom : 0, sw: document.documentElement.scrollWidth, iw: window.innerWidth };
    }""")
    check("360x800 loaded backup #moves.bottom <= 980 & 0 overflow", fold_res["movesBottom"] > 0 and fold_res["movesBottom"] <= 980 and fold_res["sw"] <= fold_res["iw"] + 1, str(fold_res))

    # 2. #stColorReadinessCard (White > Black on day2b) & #stWorkoutPbCard exact 8 tiles
    page.click("#statsTogBtn")
    page.wait_for_timeout(150)
    st_res = page.evaluate("""() => {
        const cr = document.getElementById('stColorReadinessCard');
        const pb = document.getElementById('stWorkoutPbCard');
        const rd = (typeof computeColorReadiness === 'function') ? computeColorReadiness(Date.now()) : null;
        const txt = cr ? (cr.textContent || '') : '';
        const prepBtns = cr ? [...cr.querySelectorAll('[data-st-prep]')] : [];
        const badPrep44 = prepBtns.filter(b => b.getBoundingClientRect().height < 43.5 || b.getBoundingClientRect().width < 43.5).length;
        return {
            hasCr: !!cr,
            noBadTxt: !!cr && !txt.includes('NaN') && !txt.includes('undefined'),
            wScore: rd && rd.w ? rd.w.score : -1,
            bScore: rd && rd.b ? rd.b.score : -1,
            recSide: rd ? rd.recommendedSide : '',
            pbTiles: pb ? pb.querySelectorAll('.st-wo-tile').length : 0,
            prepCnt: prepBtns.length,
            badPrep44,
            noOv: document.documentElement.scrollWidth <= window.innerWidth + 1
        };
    }""")
    check(
        "#stColorReadinessCard shows White > Black on day2b & #stWorkoutPbCard exact 8 tiles",
        st_res["hasCr"] and st_res["noBadTxt"] and st_res["wScore"] > st_res["bScore"] and st_res["pbTiles"] == 8 and st_res["prepCnt"] == 2 and st_res["badPrep44"] == 0 and st_res["noOv"],
        str(st_res),
    )
    page.click("#statsTogBtn")
    page.wait_for_timeout(100)

    # 3. #woColorPrepSec 90s sprint launch -> play 1 move -> #woRunClock -> finish -> #woFinFlipColorBtn
    page.click("#workoutBtn")
    page.wait_for_timeout(150)
    wo_res = page.evaluate("""() => {
        const sec = document.getElementById('woColorPrepSec');
        const info = document.getElementById('woColorPrepInfo');
        const wBtn = document.getElementById('woStartWhitePrepBtn');
        const bBtn = document.getElementById('woStartBlackPrepBtn');
        return { hasSec: !!sec, hasInfo: !!(info && info.textContent.trim()), hasBtns: !!(wBtn && bBtn) };
    }""")
    check("#woColorPrepSec populated in #workoutSheet", wo_res["hasSec"] and wo_res["hasInfo"] and wo_res["hasBtns"], str(wo_res))

    st_before = page.evaluate("() => JSON.stringify(ST)")
    page.click("#woStartWhitePrepBtn")
    page.wait_for_timeout(220)
    cp_play = page.evaluate("""() => {
        const clk = document.getElementById('woRunClock');
        const active = !!(S.workout && S.workout.kind === 'colorprep' && S.workout.prepSide === 'w' && !S.workout.over);
        let mv = null;
        if (active && S.workout.cur && S.workout.cur.line && S.ply < S.workout.cur.line.moves.length && userTurn()) {
            const m = S.workout.cur.line.moves[S.ply];
            if (m) mv = { from: m.from, to: m.to };
        }
        return { active, hasClk: !!(clk && /\\d+:\\d{2}/.test(clk.textContent || '')), clkTxt: clk ? clk.textContent : '', mv };
    }""")
    if cp_play["mv"]:
        page.click(f'#board .sq[data-i="{cp_play["mv"]["from"]}"]')
        page.click(f'#board .sq[data-i="{cp_play["mv"]["to"]}"]')
        page.wait_for_timeout(200)
    cp_fin = page.evaluate("""() => {
        if (!S.workout) return { ok: false };
        const stSame = JSON.stringify(ST);
        if (typeof handleRunClockExpiry === 'function') handleRunClockExpiry(S.workout);
        else if (typeof completeWorkoutRun === 'function') completeWorkoutRun();
        const over = !!(S.workout && S.workout.over);
        const hidden = (id) => { const el = document.getElementById(id); return !el || getComputedStyle(el).display === 'none'; };
        const drillHidden = hidden('drillBtns');
        const learnHidden = hidden('learnBtns');
        const dailyHidden = hidden('dailyBar');
        const flipBtn = document.getElementById('woFinFlipColorBtn');
        let flippedToBlack = false;
        if (flipBtn) {
            flipBtn.click();
            flippedToBlack = !!(S.workout && S.workout.kind === 'colorprep' && S.workout.prepSide === 'b' && !S.workout.over);
            if (typeof exitWorkout === 'function') exitWorkout(true);
        }
        return { ok: true, over, drillHidden, learnHidden, dailyHidden, hasFlip: !!flipBtn, flippedToBlack, stAfter: stSame };
    }""")
    check("colorprep 90s launch renders #woRunClock", cp_play["active"] and cp_play["hasClk"], str(cp_play))
    check("colorprep finish hides #drillBtns/#learnBtns/#dailyBar, zero SRS delta, #woFinFlipColorBtn flips to Black", cp_fin["ok"] and cp_fin["over"] and cp_fin["drillHidden"] and cp_fin["learnHidden"] and cp_fin["dailyHidden"] and cp_fin["hasFlip"] and cp_fin["flippedToBlack"] and cp_fin["stAfter"] == st_before, str({k: v for k, v in cp_fin.items() if k != "stAfter"}))

    # 4. From Games: .gm-prepbar + CP4 #gmRestoreSkipBtn + CP3 [data-tdrill]
    page.click('.tb-tabs button[data-dr="games"]')
    page.wait_for_timeout(150)
    gm_res = page.evaluate("""() => {
        const ta = document.getElementById('gmText');
        const aBtn = document.getElementById('gmAnalyzeBtn');
        if (ta && aBtn) {
            ta.value = [
                '[Event "Sideline"][White "Nara"][Black "Opp"][Result "1-0"][TimeControl "180+0"]',
                '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 g5 5. Nc3 h6 1-0',
                '',
                '[Event "Transpos"][White "Nara"][Black "Opp"][Result "1-0"][TimeControl "180+0"]',
                '1. e4 e5 2. d4 exd4 3. Nf3 Nc6 4. Nxd4 Bc5 5. Be3 Qf6 6. c3 1-0'
            ].join('\\n');
            aBtn.click();
        }
        const out = document.getElementById('gmOut');
        const prepBar = out ? out.querySelector('.gm-prepbar') : null;
        const prepW = document.getElementById('gmPrepWBtn');
        const prepB = document.getElementById('gmPrepBBtn');
        const topRow = document.querySelector('#dr-games .gm-top-row');
        const prepPeer = !!(prepBar && prepBar.parentElement === out && (!topRow || !topRow.contains(prepBar)));
        const headsDirect = !!(out && [...out.querySelectorAll('.gm-sec-hd')].every(h => h.parentElement === out));
        let skipRestoreOk = false;
        const skipBtn = out ? out.querySelector('[data-gskip]') : null;
        if (skipBtn) {
            skipBtn.click();
            const restBtn = document.getElementById('gmRestoreSkipBtn');
            if (restBtn && restBtn.closest('.gm-sec-hd') && restBtn.closest('.gm-sec-hd').parentElement === out) {
                restBtn.click();
                skipRestoreOk = GAP_SKIP.size === 0;
            }
        }
        let tdrillOk = true;
        const tdBtn = out ? out.querySelector('[data-tdrill]') : null;
        if (tdBtn) {
            tdBtn.click();
            tdrillOk = !!(S.workout && S.workout.kind === 'transpose' && document.querySelectorAll('.drawer.open').length === 0);
            if (typeof exitWorkout === 'function') exitWorkout(true);
        }
        return { prepPeer, hasPrepBtns: !!(prepW && prepB), headsDirect, hasSkipBtn: !!skipBtn, skipRestoreOk, hasTdrill: !!tdBtn, tdrillOk };
    }""")
    check("From Games .gm-prepbar peer + direct .gm-sec-hd + CP4 #gmRestoreSkipBtn + CP3 [data-tdrill]", gm_res["prepPeer"] and gm_res["hasPrepBtns"] and gm_res["headsDirect"] and (not gm_res["hasSkipBtn"] or gm_res["skipRestoreOk"]) and gm_res["tdrillOk"], str(gm_res))

    # 5. CP1/CP2: #dr-pgn auto-detect, manual override #pgnSwitchGrpBtn, All|None|Clean only, disabled-at-0
    pgn_res = page.evaluate("""() => {
        const adv = document.getElementById('tbAdvBtn');
        const pgnTab = document.querySelector('.tb-tabs button[data-dr="pgn"]');
        if (adv && pgnTab && getComputedStyle(pgnTab).display === 'none') adv.click();
        if (!pgnTab) return { ok: false, reason: 'no pgn tab' };
        if (!document.getElementById('dr-pgn').classList.contains('open')) pgnTab.click();
        const grpSel = document.getElementById('pgnGrp');
        const ta = document.getElementById('pgnText');
        const pBtn = document.getElementById('pgnParseBtn');
        const iBtn = document.getElementById('pgnImportBtn');
        ta.value = '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 g5 5. Nc3 h6 (5... a6 6. Be3) 6. Be3';
        pBtn.click();
        const autoGid = grpSel.value;
        const hasDet = !!document.querySelector('.pgn-det-info');
        const hasBatch = !!document.querySelector('.pgn-batch-bar');
        const noneBtn = document.querySelector('[data-pgn-batch="none"]');
        const cleanBtn = document.querySelector('[data-pgn-batch="clean"]');
        const allBtn = document.querySelector('[data-pgn-batch="all"]');
        let disAtZero = false, allEnabled = false, cleanClicked = false;
        if (noneBtn) { noneBtn.click(); disAtZero = iBtn.disabled === true; }
        if (cleanBtn) { cleanBtn.click(); cleanClicked = true; }
        if (allBtn) { allBtn.click(); allEnabled = iBtn.disabled === false; }
        // Manual override -> #pgnSwitchGrpBtn
        grpSel.value = 'dr';
        grpSel.dispatchEvent(new Event('change'));
        pBtn.click();
        const hasSwitch = !!document.getElementById('pgnSwitchGrpBtn');
        pgnTab.click();
        return { ok: true, autoGid, hasDet, hasBatch, disAtZero, cleanClicked, allEnabled, hasSwitch };
    }""")
    check("CP1/CP2 PGN auto-detect + #pgnSwitchGrpBtn + batch bar + disable-at-0", pgn_res["ok"] and pgn_res["autoGid"] == "sc" and pgn_res["hasDet"] and pgn_res["hasBatch"] and pgn_res["disAtZero"] and pgn_res["cleanClicked"] and pgn_res["allEnabled"] and pgn_res["hasSwitch"], str(pgn_res))

    # 6. CP5 Contrast Learn X + synthPlan + Diff legend
    cp5_res = page.evaluate("""() => {
        const scTab = TABS.findIndex(t => t.gid === 'sc');
        if (scTab < 0) return { ok: false };
        S.tab = scTab; S.filt = 'all'; S.struct = 'all'; S.treeView = 'tree'; S.treeContrast = null;
        S.treePath = ['e4', 'e5', 'Nf3', 'Nc6', 'd4'];
        S.mode = 'learn'; S.done = true; S.showArrows = true;
        const tp = document.getElementById('treePanel');
        if (tp) tp.style.display = 'block';
        renderTreePanel();
        const cmpBtn = document.getElementById('trCompareBtn');
        if (!cmpBtn) return { ok: false, reason: 'no cmpBtn' };
        cmpBtn.click();
        const learnBtns = [...document.querySelectorAll('.tr-cmp-learn')];
        const fallbackCnt = document.querySelectorAll('.tr-cmp-fallback').length;
        const synthCnt = document.querySelectorAll('.tr-cmp-synth').length;
        const diffBtn = document.querySelector('[data-cmp-prev="diff"]');
        let diffLeg = true;
        if (diffBtn && !diffBtn.disabled) {
            diffBtn.click();
            diffLeg = !!document.querySelector('.tr-diff-leg');
        }
        let learnClosed = false;
        const lx = document.querySelector('[data-cmp-learn="a"]');
        if (lx) {
            lx.click();
            learnClosed = S.mode === 'learn' && (!tp || tp.style.display === 'none');
        }
        return { ok: true, learnCnt: learnBtns.length, fallbackCnt, synthCnt, synthOk: fallbackCnt === 0 || synthCnt >= 1, diffLeg, learnClosed, noOv: document.documentElement.scrollWidth <= window.innerWidth + 1 };
    }""")
    check("CP5 Contrast Learn X/Y + synthPlan + Diff legend + 0 overflow", cp5_res["ok"] and cp5_res["learnCnt"] >= 2 and cp5_res["synthOk"] and cp5_res["diffLeg"] and cp5_res["learnClosed"] and cp5_res["noOv"], str(cp5_res))

    check("v40 Phase 2 E2E zero pageerror", len(errors) == 0, str(errors))
    check("v40 Phase 2 E2E zero HTTP >=400", len(bad_http) == 0, str(bad_http))
    check("v40 Phase 2 E2E zero local requestfailed", len(req_failed) == 0, str(req_failed))
    check("v40 Phase 2 E2E zero console.error", len(console_errs) == 0, str(console_errs))
    context.close()


def main():
    if not os.path.exists(BACKUP_PATH):
        raise FileNotFoundError(f"E2E backup fixture not found: {BACKUP_PATH}")
    backup_raw = Path(BACKUP_PATH).read_text(encoding="utf-8")
    print(f"Loaded backup ({len(backup_raw)} bytes) from {BACKUP_PATH}")
    httpd, port = start_server()
    base_url = f"http://127.0.0.1:{port}"
    viewports = [
        (360, 800),
        (390, 844),
        (820, 1180),
        (1024, 768),
        (800, 360),
        (844, 390),
    ]
    coarse_viewports = [
        (820, 1180),
        (800, 360),
        (360, 800),
    ]
    failures = []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                executable_path="/usr/bin/google-chrome",
                args=["--no-sandbox", "--disable-dev-shm-usage", "--disable-gpu"],
            )
            try:
                for vp_w, vp_h in viewports:
                    run_viewport_suite(browser, base_url, vp_w, vp_h, backup_raw, failures)
                for cw, ch in coarse_viewports:
                    run_coarse_tablet_check(browser, base_url, cw, ch, failures)
                run_reps_v4_roundtrip_check(browser, base_url, failures)
                run_yatta_coldstart_and_cross_profile_check(browser, base_url, failures)
                run_phase3_rivalry_check(browser, base_url, failures)
                run_v40_phase1_e2e_check(browser, base_url, failures)
                run_v40_phase2_colorprep_e2e_check(browser, base_url, backup_raw, failures)
            finally:
                browser.close()
    finally:
        httpd.shutdown()
    if failures:
        print(f"\nE2E FAILED WITH {len(failures)} FAILURE(S):")
        for f in failures:
            print(f"  - {f}")
        raise AssertionError(f"{len(failures)} Chrome E2E check(s) failed")
    print("\nALL CHROME E2E CHECKS PASSED.")


if __name__ == "__main__":
    main()

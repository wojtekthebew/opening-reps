'use strict';

const fs = require('fs');
const os = require('os');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const { execFileSync } = require('child_process');

const ROOT = process.env.OPENING_REPS_DIR || path.resolve(__dirname, '..');
const WWW = path.join(ROOT, 'assets', 'www');
const SCRIPTS = ['repertoire.js', 'chess.js', 'storage.js', 'srs.js', 'repertoire_mgr.js', 'engine.js', 'drill.js', 'ui.js'];
const CODE_SCRIPTS = ['chess.js', 'storage.js', 'srs.js', 'repertoire_mgr.js', 'engine.js', 'drill.js', 'ui.js'];

let passed = 0;
const pendingTests = [];
function test(name, fn) {
  try {
    const out = fn();
    if (out && typeof out.then === 'function') {
      pendingTests.push(out.then(() => {
        passed++;
        console.log('  PASS:', name);
      }).catch(err => {
        console.error('  FAIL:', name);
        console.error('   ', err && err.stack ? err.stack : err);
        process.exitCode = 1;
      }));
      return;
    }
    passed++;
    console.log('  PASS:', name);
  } catch (err) {
    console.error('  FAIL:', name);
    console.error('   ', err && err.stack ? err.stack : err);
    process.exitCode = 1;
  }
}

console.log('=== 1. Syntax, javac & Hygiene ===');

test('All 8 JS files pass node --check', () => {
  for (const f of SCRIPTS) {
    execFileSync('node', ['--check', path.join(WWW, f)], { stdio: 'pipe' });
  }
});

let _warnedMissingApi23 = false;
function resolveAndroidJar() {
  const roots = [
    process.env.ANDROID_SDK_ROOT && path.join(process.env.ANDROID_SDK_ROOT, 'platforms'),
    process.env.ANDROID_HOME && path.join(process.env.ANDROID_HOME, 'platforms'),
    '/opt/android-sdk/platforms',
  ].filter(Boolean);
  const candidates = [];
  for (const r of roots) {
    if (!fs.existsSync(r)) continue;
    for (const entry of fs.readdirSync(r)) {
      const m = entry.match(/^android-(\d+)$/);
      if (!m) continue;
      const jar = path.join(r, entry, 'android.jar');
      if (fs.existsSync(jar)) candidates.push({ api: Number(m[1]), jar });
    }
  }
  assert(candidates.length > 0, 'No Android SDK android.jar found under ' + roots.join(', '));
  const api23 = candidates.find(c => c.api === 23);
  if (api23) return api23.jar;
  candidates.sort((a, b) => a.api - b.api);
  if (!_warnedMissingApi23) {
    _warnedMissingApi23 = true;
    console.warn(`  WARN: android-23 SDK jar not found; compiling against android-${candidates[0].api} (${candidates[0].jar})`);
  }
  return candidates[0].jar;
}

let _sharedMainClasses = null;
function cleanupSharedMainClasses() {
  if (_sharedMainClasses && _sharedMainClasses.classesDir) {
    try { fs.rmSync(_sharedMainClasses.classesDir, { recursive: true, force: true }); } catch {}
    _sharedMainClasses = null;
  }
}
process.on('exit', cleanupSharedMainClasses);

function ensureMainActivityCompiled() {
  if (_sharedMainClasses) return _sharedMainClasses;
  const javaDir = path.join(ROOT, 'src', 'com', 'nara', 'openingreps');
  const javaPath = path.join(javaDir, 'MainActivity.java');
  const widgetPath = path.join(javaDir, 'StreakWidgetProvider.java');
  const rPath = path.join(javaDir, 'R.java');
  const androidJar = resolveAndroidJar();
  const classesDir = fs.mkdtempSync(path.join(os.tmpdir(), 'or_main_classes_'));
  try {
    execFileSync('javac', ['-cp', androidJar, '-d', classesDir, javaPath, widgetPath, rPath], { stdio: 'pipe', timeout: 15000 });
  } catch (err) {
    fs.rmSync(classesDir, { recursive: true, force: true });
    throw err;
  }
  _sharedMainClasses = { classesDir, androidJar, javaPath, widgetPath };
  return _sharedMainClasses;
}

test('MainActivity.java & StreakWidgetProvider.java compile cleanly & omit @Override on WebResourceRequest', () => {
  const javaPath = path.join(ROOT, 'src', 'com', 'nara', 'openingreps', 'MainActivity.java');
  const widgetPath = path.join(ROOT, 'src', 'com', 'nara', 'openingreps', 'StreakWidgetProvider.java');
  const javaSrc = fs.readFileSync(javaPath, 'utf8');
  const widgetSrc = fs.readFileSync(widgetPath, 'utf8');
  assert(!/@Override\s+public\s+boolean\s+shouldOverrideUrlLoading\s*\(\s*WebView\s+\w+\s*,\s*WebResourceRequest/.test(javaSrc),
    'must omit @Override above shouldOverrideUrlLoading(WebView, WebResourceRequest) for android-23');
  for (const keep of ['reps_atomic_v29.json', 'origin_migrated_v29.flag', 'legacy_file_origin_v28.json', 'saveFileWithCallback', 'pendingSaveCallbacks']) {
    assert(javaSrc.includes(keep), `MainActivity.java missing ${keep}`);
  }
  const manifest = fs.readFileSync(path.join(ROOT, 'AndroidManifest.xml'), 'utf8');
  assert(manifest.includes('android:allowBackup="true"'), 'AndroidManifest.xml must keep android:allowBackup="true"');
  // Single-pass tokenizer strips comments and string/char literals without corrupting "https://"
  const stripJava = src => src.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,
    m => (m.startsWith('"') ? '""' : (m.startsWith("'") ? "''" : '')));
  const stripped = stripJava(javaSrc);
  const strippedWidget = stripJava(widgetSrc);
  assert(stripped.includes('isAllowedAppPortAndUserInfo'), 'single-pass tokenizer must preserve Java code after "https://"');
  const banned = [
    [/\bFiles\./, 'java.nio.file.Files (API 26+)'],
    [/\bPaths\./, 'java.nio.file.Paths (API 26+)'],
    [/\bPath\.of\s*\(/, 'Path.of (Java 11+)'],
    [/\bList\.of\s*\(/, 'List.of (Java 9+)'],
    [/\bMap\.of\s*\(/, 'Map.of (Java 9+)'],
    [/\bSet\.of\s*\(/, 'Set.of (Java 9+)'],
    [/\.isBlank\s*\(/, 'String.isBlank (Java 11+)'],
    [/\.getOrDefault\s*\(/, 'Map.getOrDefault (API 24+)'],
    [/\bOptional\b/, 'java.util.Optional (API 24+)'],
    [/\bList\.sort\s*\(/, 'List.sort (API 24+)'],
    [/\.removeIf\s*\(/, 'Collection.removeIf (API 24+)'],
    [/\bArrays\.stream\s*\(/, 'Arrays.stream (API 24+)'],
    [/\bString\.join\s*\(/, 'String.join (API 26+)'],
    [/\.getParcelableExtra\s*\([^,)]+,/, 'Intent.getParcelableExtra(String, Class) (API 33+)'],
    [/\bgetOnBackInvokedDispatcher\b/, 'getOnBackInvokedDispatcher (API 33+)'],
    [/\bWindowInsets\b/, 'WindowInsets modern APIs'],
    [/\bvar\s+[A-Za-z_]/, 'Java var local type inference (Java 10+)'],
  ];
  for (const [re, label] of banned) {
    assert(!re.test(stripped), `MainActivity.java uses disallowed post-SDK-23/Java-8 API: ${label}`);
    assert(!re.test(strippedWidget), `StreakWidgetProvider.java uses disallowed post-SDK-23/Java-8 API: ${label}`);
  }
  ensureMainActivityCompiled();
});

test('Hygiene: no keystore, no app.js, version bumps, __v29_origin_migrated, clean HTML/CSS/JS', () => {
  assert(!fs.existsSync(path.join(ROOT, 'nara-release.jks')), 'nara-release.jks must be removed from v31');
  assert(!fs.existsSync(path.join(WWW, 'app.js')), 'app.js must be removed after modular split');

  const manifest = fs.readFileSync(path.join(ROOT, 'AndroidManifest.xml'), 'utf8');
  const vcM = manifest.match(/android:versionCode="(\d+)"/);
  const vnM = manifest.match(/android:versionName="(\d+)\.(\d+)\.(\d+)"/);
  assert(vcM && +vcM[1] >= 48, 'versionCode missing or < 48');
  assert(vnM, 'versionName must match X.Y.Z');
  const verTag = 'v' + vnM[2];

  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
  assert(html.includes('<title>Opening Reps ' + verTag + '</title>'), 'index.html title must match ' + verTag);
  assert(html.includes('<span class="ver">' + verTag + '</span>'), 'index.html badge must match ' + verTag);
  assert(!html.includes('src="app.js"'), 'index.html must not load app.js');
  for (const f of SCRIPTS) {
    assert(html.includes(`src="${f}"`), `index.html missing script ${f}`);
  }
  const order = SCRIPTS.map(f => html.indexOf(`src="${f}"`));
  for (let i = 1; i < order.length; i++) assert(order[i] > order[i - 1], 'script order mismatch in index.html');

  // No duplicate HTML IDs
  const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
  const seen = new Set(), dupIds = [];
  for (const id of ids) { if (seen.has(id)) dupIds.push(id); seen.add(id); }
  assert.strictEqual(dupIds.length, 0, 'duplicate HTML IDs: ' + dupIds.join(', '));

  // Single Spar button (#sparBtn removed, #sparBtn2 kept)
  assert(!html.includes('id="sparBtn"'), 'duplicate #sparBtn must be removed');
  assert(html.includes('id="sparBtn2"'), '#sparBtn2 must exist');

  // Panels placed below pill toolbar row and before blitzHud
  const togRowIdx = html.indexOf('id="statsTogBtn"');
  const blitzIdx = html.indexOf('id="blitzHud"');
  for (const pid of ['filterPanel', 'treePanel', 'statsPanel']) {
    const pIdx = html.indexOf(`id="${pid}"`);
    assert(pIdx > togRowIdx && pIdx < blitzIdx, `${pid} must sit below toolbar buttons and before #blitzHud`);
  }

  // No var(--text) and no curly apostrophes in code JS files
  for (const f of CODE_SCRIPTS) {
    const src = fs.readFileSync(path.join(WWW, f), 'utf8');
    assert(!src.includes('var(--text)'), `${f} contains undefined var(--text)`);
    assert(!/[\u2018\u2019]/.test(src), `${f} contains curly apostrophes`);
  }
  const css = fs.readFileSync(path.join(WWW, 'style.css'), 'utf8');
  assert(!css.includes('var(--text)'), 'style.css contains undefined var(--text)');

  const storageSrc = fs.readFileSync(path.join(WWW, 'storage.js'), 'utf8');
  assert(storageSrc.includes('__v29_origin_migrated'), 'storage.js must keep __v29_origin_migrated');
  assert(storageSrc.includes(verTag + ':1'), 'savePrefs must stamp ' + verTag + ':1');
});

// Minimal DOM mock for loading the full app in Node vm
function makeEl(id = '', tag = 'div') {
  const classes = new Set();
  const listeners = new Map();
  const el = {
    id,
    tagName: tag.toUpperCase(),
    style: { display: '', setProperty() {}, removeProperty() {} },
    dataset: {},
    value: '',
    checked: false,
    disabled: false,
    textContent: '',
    innerHTML: '',
    children: [],
    scrollTop: 0,
    scrollLeft: 0,
    className: '',
    parentNode: null,
    classList: {
      add(...cs) { cs.forEach(c => c && classes.add(c)); },
      remove(...cs) { cs.forEach(c => classes.delete(c)); },
      toggle(c, f) { const on = f === undefined ? !classes.has(c) : !!f; if (on) classes.add(c); else classes.delete(c); return on; },
      contains(c) { return classes.has(c); }
    },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    removeEventListener(type, fn) {
      const a = listeners.get(type); if (!a) return;
      const i = a.indexOf(fn); if (i >= 0) a.splice(i, 1);
    },
    dispatchEvent(ev) {
      const a = listeners.get(ev.type) || [];
      a.forEach(fn => fn.call(el, ev));
    },
    click() { if (el.onclick) el.onclick({ target: el, currentTarget: el, preventDefault() {}, stopPropagation() {} }); el.dispatchEvent({ type: 'click', target: el, currentTarget: el, preventDefault() {}, stopPropagation() {} }); },
    focus() {},
    blur() {},
    select() {},
    setSelectionRange() {},
    remove() {},
    appendChild(c) { if (c) { c.parentNode = el; el.children.push(c); } return c; },
    insertBefore(c) { return el.appendChild(c); },
    setAttribute(k, v) { if (k === 'id') el.id = String(v); else if (k === 'value') el.value = String(v); el['attr_' + k] = String(v); },
    getAttribute(k) { if (k === 'id') return el.id; return el['attr_' + k] || null; },
    getBoundingClientRect() { return { left: 0, top: 0, right: 320, bottom: 320, width: 320, height: 320 }; },
    querySelector(sel) {
      if (sel.startsWith('#')) return null;
      return makeEl();
    },
    querySelectorAll() { return []; },
    closest() { return null; }
  };
  return el;
}

function createAppEnv(opts = {}) {
  let fakeNow = opts.now || new Date(2026, 11, 27, 14, 0, 0).getTime(); // Dec 27 2026 14:00 local
  const RealDate = Date;
  class FakeDate extends RealDate {
    constructor(...args) {
      if (args.length === 0) super(fakeNow);
      else super(...args);
    }
    static now() { return fakeNow; }
  }

  const lsData = new Map(Object.entries(opts.storage || {}));
  const localStorage = {
    getItem(k) { return lsData.has(k) ? lsData.get(k) : null; },
    setItem(k, v) { lsData.set(String(k), String(v)); },
    removeItem(k) { lsData.delete(k); },
    clear() { lsData.clear(); },
    key(i) { return [...lsData.keys()][i] || null; },
    get length() { return lsData.size; }
  };

  const els = new Map();
  const getEl = (id) => {
    if (!els.has(id)) {
      const e = makeEl(id);
      if (id === 'filterPanel' || id === 'treePanel' || id === 'statsPanel' || id === 'repModal' || id === 'profileModal' || id === 'helpModal' || id === 'promoModal' || id === 'workoutSheet' || id === 'syncBox' || id === 'aiOutWrap') {
        e.style.display = 'none';
      }
      if (id === 'aiIncBp' || id === 'aiIncCoach') e.checked = true;
      els.set(id, e);
    }
    return els.get(id);
  };

  const docListeners = new Map();
  const winListeners = new Map();
  const document = {
    hidden: false,
    head: makeEl('head', 'head'),
    body: makeEl('body', 'body'),
    documentElement: makeEl('html', 'html'),
    getElementById(id) { return getEl(id); },
    createElement(tag) { return makeEl('', tag); },
    createDocumentFragment() { return makeEl('', '#fragment'); },
    createElementNS(_ns, tag) { return makeEl('', tag); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(type, fn) { if (!docListeners.has(type)) docListeners.set(type, []); docListeners.get(type).push(fn); },
    removeEventListener() {},
    execCommand() { return true; }
  };

  let timerSeq = 1;
  const timers = new Map();
  const intervals = [];
  const win = {
    localStorage,
    document,
    navigator: { userAgent: 'NodeVM', clipboard: { writeText: async () => {} } },
    location: { protocol: opts.protocol || 'https:', hostname: opts.hostname || 'appassets.androidplatform.net', href: 'https://appassets.androidplatform.net/index.html' },
    confirm: opts.confirm || (() => true),
    alert: () => {},
    scrollTo: () => {},
    addEventListener(type, fn) {
      if (typeof fn !== 'function') return;
      if (!winListeners.has(type)) winListeners.set(type, []);
      const arr = winListeners.get(type);
      if (!arr.includes(fn)) arr.push(fn);
    },
    removeEventListener(type, fn) {
      const arr = winListeners.get(type);
      if (!arr) return;
      const i = arr.indexOf(fn);
      if (i >= 0) arr.splice(i, 1);
    },
    dispatchEvent(ev) {
      const arr = (winListeners.get(ev && ev.type) || []).slice();
      arr.forEach(fn => fn.call(win, ev));
      return true;
    },
    setTimeout(fn, ms) {
      const id = timerSeq++;
      timers.set(id, { fn, at: fakeNow + (ms || 0) });
      return id;
    },
    clearTimeout(id) { timers.delete(id); },
    setInterval(fn, ms) {
      const id = timerSeq++;
      intervals.push({ id, fn, ms });
      return id;
    },
    clearInterval() {},
    URL: { createObjectURL: () => 'blob:mock', revokeObjectURL: () => {} },
    Blob: class { constructor(parts, o) { this.parts = parts; this.type = o && o.type; } },
    File: class { constructor(parts, name, o) { this.parts = parts; this.name = name; this.type = o && o.type; } },
    FileReader: class {},
    fetch: opts.fetch || (async () => ({ ok: false })),
    Math: Object.create(Math),
    Date: FakeDate,
    console,
    btoa: s => Buffer.from(s, 'binary').toString('base64'),
    atob: s => Buffer.from(s, 'base64').toString('binary'),
    JSON,
    Object,
    Array,
    Map,
    Set,
    Promise,
    Number,
    String,
    Boolean,
    RegExp,
    Error,
    parseInt,
    parseFloat,
    isNaN,
    isFinite,
    encodeURIComponent,
    decodeURIComponent,
    escape,
    unescape,
  };
  if (opts.deterministicRandom !== false) {
    let seed = 42;
    win.Math.random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  }
  if (opts.androidBridge) win.AndroidBridge = opts.androidBridge;
  win.window = win;
  win.self = win;

  const ctx = vm.createContext(win);
  for (const f of SCRIPTS) {
    const code = fs.readFileSync(path.join(WWW, f), 'utf8');
    vm.runInContext(code, ctx, { filename: f });
  }

  return {
    win, ctx, els, getEl, lsData, docListeners, winListeners, timers, intervals,
    eval: (expr) => vm.runInContext(expr, ctx),
    getNow: () => fakeNow,
    setNow: (ms) => { fakeNow = ms; },
    advance: (ms) => { fakeNow += ms; },
    flushTimers: () => {
      const pending = [...timers.entries()].filter(([, t]) => t.at <= fakeNow);
      pending.forEach(([id, t]) => { timers.delete(id); t.fn(); });
    },
    flushAllTimers: () => {
      const pending = [...timers.entries()];
      timers.clear();
      pending.forEach(([, t]) => { t.fn(); });
    },
  };
}

console.log('\n=== 2. Repertoire Integrity ===');

test('nara & yatta built-in presets load cleanly with 0 Core conflicts and legal moves', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const badMoves = [];
    const badEnd = [];
    for (const l of ALL) {
      if (!l.moves || !l.moves.length) badMoves.push(l.id);
      const wantSide = l.side;
      const actualEnd = (l.moves.length % 2 === 1) ? 'w' : 'b';
      if (actualEnd !== wantSide) badEnd.push(l.id);
    }
    // Check conflicts per profile preset
    function checkPreset(name) {
      const gids = new Set(PROFILE_PRESETS[name]);
      const conflicts = [];
      for (const g of DATA) {
        if (!gids.has(g.id)) continue;
        const coreLines = g.lines.filter(l => (l.t || (l.k === 'p' ? 'trap' : 'core')) === 'core' && !l.k);
        const byPos = new Map();
        for (const l of coreLines) {
          const parsed = ALL.find(x => x.id === l.id);
          if (!parsed) continue;
          for (let i = (g.side === 'w' ? 0 : 1); i < parsed.moves.length; i += 2) {
            const k = parsed.keys[i], san = parsed.sans[i].replace(/[+#!?]/g, '');
            if (byPos.has(k) && byPos.get(k).san !== san) {
              conflicts.push({ gid: g.id, a: byPos.get(k).id, b: l.id, ply: i, m1: byPos.get(k).san, m2: san });
            } else if (!byPos.has(k)) byPos.set(k, { id: l.id, san });
          }
        }
      }
      return conflicts;
    }
    return {
      total: ALL.length,
      errors: errors.length,
      badMoves,
      badEnd,
      naraConflicts: checkPreset('nara'),
      yattaConflicts: checkPreset('yatta')
    };
  })()`);
  assert.strictEqual(res.errors, 0, 'compile errors in repertoire');
  assert.strictEqual(res.badMoves.length, 0, 'empty moves: ' + res.badMoves.join(','));
  assert.strictEqual(res.badEnd.length, 0, 'lines not ending on user move: ' + res.badEnd.join(','));
  assert.strictEqual(res.naraConflicts.length, 0, 'nara conflicts: ' + JSON.stringify(res.naraConflicts));
  assert.strictEqual(res.yattaConflicts.length, 0, 'yatta conflicts: ' + JSON.stringify(res.yattaConflicts));
  console.log(`    (${res.total} lines, 0 errors, 0 conflicts on nara & yatta)`);
});

console.log('\n=== 3. All v31 Bug Fix Unit Tests ===');

test('XSS: imported pack group names & SANs are escaped in tabs, book, blitz, render', () => {
  const env = createAppEnv();
  const payload = '<img src=x onerror=alert(1)>';
  const out = env.eval(`(() => {
    PATCHES.groups.push({ id: 'xss_t', name: ${JSON.stringify(payload)}, side: 'w', lines: [{ id: 'xss_l1', n: ${JSON.stringify(payload)}, m: '1.e4 e5 2.Nf3', k: '', t: 'core', i: 'test' }] });
    S.activeGids.push('xss_t');
    rebuildRepertoire();
    buildTabs();
    const tabsHtml = $('tabs').innerHTML;

    // Book explorer escape
    S.line = ALL.find(l => l.id === 'xss_l1');
    S.ply = 1; S.pos = startPos(); S.pos = makeMove(S.pos, S.line.moves[0]);
    const fakeL = { id: 'x2', n: ${JSON.stringify(payload)}, gid: 'xss_t', gname: ${JSON.stringify(payload)}, side: 'w', k: '', t: 'core', keys: [posKey(startPos()), posKey(S.pos)], sans: [${JSON.stringify(payload)}, 'e5'], moves: S.line.moves };
    POS_INDEX.w.set(posKey(startPos()), [{ san: ${JSON.stringify(payload)}, k: '', lines: [{ l: fakeL, ply: 0 }] }]);
    S.ply = 0; S.pos = startPos();
    renderBookExplorer();
    const bookHtml = $('bookList') ? $('bookList').innerHTML : '';

    // Blitz missed escape
    S.blitz.active = true; S.blitz.missed = [{ name: ${JSON.stringify(payload)}, gname: ${JSON.stringify(payload)}, id: 'xss_l1', ply: 0, san: ${JSON.stringify(payload)} }];
    endBlitzRun('lives');
    const blitzHtml = $('bhMissed') ? $('bhMissed').innerHTML : ($('idea') ? $('idea').innerHTML : '');

    // Render weak-pill / moves escape
    S.blitz.active = false; S.mode = 'drill'; S.done = true; S.graded = true;
    S.line = ALL.find(l => l.id === 'xss_l1');
    S.ply = S.line.moves.length;
    const origSan = S.line.sans[0];
    S.line.sans[0] = ${JSON.stringify(payload)};
    render();
    const movesHtml = $('moves').innerHTML;
    S.line.sans[0] = origSan;

    return { tabsHtml, bookHtml, blitzHtml, movesHtml };
  })()`);
  for (const [k, html] of Object.entries(out)) {
    assert(!html.includes('<img src=x'), `${k} contained unescaped HTML: ${html}`);
  }
  assert(out.tabsHtml.includes('&lt;img src=x'), 'tabsHtml must contain escaped string');
  assert(out.movesHtml.includes('&lt;img src=x'), 'movesHtml must contain escaped string');
});

test('Audit: excludes auto-Alt lines and opens exact compiled line object', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const g = allGroups().find(x => x.id === 'sc');
    const base = g.lines[0];
    const autoAlt = { id: 'sc_auto_alt_test', n: 'AutoAlt', m: '1.e4 e5 2.Nf3 Nc6 3.Bc4', k: '', t: 'core' };
    PATCHES.added.push({ ...autoAlt, gid: 'sc' });
    PROFILE_TIERS['sc_auto_alt_test'] = 'alt';
    rebuildRepertoire();
    const items = findAuditEntries(getEffectiveData());
    const flaggedAlt = items.some(it => it.line && it.line.id === 'sc_auto_alt_test');
    // Now force a real conflict and check item.line matches compiled ALL entry
    PROFILE_TIERS['sc_auto_alt_test'] = 'core';
    rebuildRepertoire();
    const items2 = findAuditEntries(getEffectiveData());
    const hit = items2.find(it => (it.line && it.line.id === 'sc_auto_alt_test') || (it.text && it.text.includes('AutoAlt')));
    const matchesLive = hit && hit.line === ALL.find(l => l.id === hit.line.id);
    return { flaggedAlt, hasConflict: !!hit, matchesLive: !!matchesLive };
  })()`);
  assert.strictEqual(res.flaggedAlt, false, 'auto-Alt line must not be flagged by Audit');
  assert.strictEqual(res.hasConflict, true, 'real conflict must be flagged by Audit');
  assert.strictEqual(res.matchesLive, true, 'audit entry must reference live compiled line');
});

test('Spot Drill: Restart on last item replays item instead of ending drill', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const l = ALL.find(x => isQueueLine(x));
    S.spotDrill = true;
    S.spotQueue = [];
    S.spotTotal = 1;
    S.spotCleared = 0;
    S.spotCur = { line: l, ply: 2, key: l.keys[2], weight: 1 };
    S.line = l; S.ply = 2; S.mistakes = 0; S.done = false; S.graded = false;
    startLine(false);
    return { stillSpot: S.spotDrill, sameLine: S.line && S.line.id === l.id, curKept: !!(S.spotCur && S.spotCur.line.id === l.id) };
  })()`);
  assert.strictEqual(res.stillSpot, true, 'Spot Drill must stay active when restarting last item');
  assert.strictEqual(res.sameLine, true, 'must stay on same line');
  assert.strictEqual(res.curKept, true, 'S.spotCur must remain populated');
});

test('Opening toggle preserves S.tab identity (Due tab, Mix all, gid)', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    // 1. Due tab stays Due tab
    S.tab = 0;
    const assertDue = TABS[S.tab].isDueTab;
    S.activeGids = S.activeGids.filter(g => g !== 'sc');
    savePrefs(); rebuildRepertoire();
    const duePreserved = !!TABS[S.tab].isDueTab;
    // 2. Specific gid tab stays on same gid when an earlier tab is toggled
    S.activeGids = PROFILE_PRESETS.nara.slice();
    rebuildRepertoire();
    const drTab = tabIndexForGid('dr');
    S.tab = drTab;
    S.activeGids = S.activeGids.filter(g => g !== 'sc');
    rebuildRepertoire();
    const afterGid = TABS[S.tab] && TABS[S.tab].gid;
    return { assertDue, duePreserved, afterGid };
  })()`);
  assert.strictEqual(res.assertDue, true);
  assert.strictEqual(res.duePreserved, true, 'Due tab must be preserved on toggle');
  assert.strictEqual(res.afterGid, 'dr', 'gid tab must remain on dr after removing sc');
});

test('Learn + Sandbox exit resumes Learn mode (and Drill resumes Drill)', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    S.mode = 'learn';
    enterSandbox(false);
    const inSb = S.sandbox;
    exitSandbox(true);
    const afterLearn = S.mode;
    S.mode = 'drill';
    enterSandbox(false);
    exitSandbox(true);
    const afterDrill = S.mode;
    return { inSb, afterLearn, afterDrill };
  })()`);
  assert.strictEqual(res.inSb, true);
  assert.strictEqual(res.afterLearn, 'learn', 'exitSandbox must resume learn mode');
  assert.strictEqual(res.afterDrill, 'drill', 'exitSandbox must resume drill mode');
});

test('chess.js parseSAN defaults bare pawn promotion to Queen', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const pw = parseFEN('8/4P3/8/8/8/8/8/4k2K w - - 0 1');
    const mw = parseSAN(pw, 'e8');
    const pb = parseFEN('4k2K/8/8/8/8/8/p7/8 b - - 0 1');
    const mb = parseSAN(pb, 'a1');
    const mn = parseSAN(pw, 'e8=N');
    return { wp: mw && mw.promo, bp: mb && mb.promo, np: mn && mn.promo };
  })()`);
  assert.strictEqual(res.wp, 'Q', 'white promotion without =Q must default to Q');
  assert.strictEqual(res.bp, 'Q', 'black promotion without =Q must default to Q');
  assert.strictEqual(res.np, 'N', 'explicit =N promotion must be preserved');
});

test('Native saveFileWithCallback only calls markBackupDone when ok===true', async () => {
  let lastCb = null;
  const env = createAppEnv({
    androidBridge: {
      saveFileWithCallback(_fn, _c, _m, cbId) { lastCb = cbId; },
      writeAtomicSnapshot() {}
    }
  });
  const before = env.lsData.get('reps.p.nara.lastBak') || null;
  const pCancel = env.eval(`downloadFile('bak.json', '{}', 'application/json').then(ok => { if(ok) markBackupDone(); return ok; })`);
  assert(lastCb, 'native callback id must be registered');
  env.eval(`window.__onNativeSaveResult(${JSON.stringify(lastCb)}, false)`);
  const rCancel = await pCancel;
  assert.strictEqual(rCancel, false);
  assert.strictEqual(env.lsData.get('reps.p.nara.lastBak') || null, before, 'cancelled save must NOT update lastBak');

  const pOk = env.eval(`downloadFile('bak.json', '{}', 'application/json').then(ok => { if(ok) markBackupDone(); return ok; })`);
  env.eval(`window.__onNativeSaveResult(${JSON.stringify(lastCb)}, true)`);
  const rOk = await pOk;
  assert.strictEqual(rOk, true);
  assert(env.lsData.get('reps.p.nara.lastBak'), 'confirmed save MUST update lastBak');
});

test('formatLinePreview shows distinguishing branch-point moves instead of identical openings', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const sc = ALL.filter(l => l.gid === 'sc' && l.bp >= 6);
    const p1 = formatLinePreview(sc[0]);
    const p2 = formatLinePreview(sc.find(l => l.sans[l.bp] !== sc[0].sans[sc[0].bp] || l.bp !== sc[0].bp));
    return { p1, p2, bp1: sc[0].bp };
  })()`);
  assert(res.p1 && res.p2 && res.p1 !== res.p2, `previews should differ: "${res.p1}" vs "${res.p2}"`);
});

test('Extended learning line clears extPending; extended review keeps extPending until check', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const t0 = Date.now();
    const l = ALL.find(x => isQueueLine(x));
    const oldM = l.m;
    const newM = l.m + ' ...';
    // Case A: learning line extended -> no extPending on graduation
    ST[l.id] = { reps: 1, ivl: 10/1440, ease: 2.5, due: t0 + 10*MIN, lapses: 0, s: 0, state: 'learning', step: 0, seen: 1, S: 0, D: 5, learnTs: t0 - 10*MIN };
    syncSrsOnLineMoveChange(l.id, l.m, l.m + ' Nh5 Kh1', false);
    const learnHasExt = !!ST[l.id].extPending;
    gradeAnki(l, 'good', { now: t0 + 10*MIN });
    const afterGradExt = !!ST[l.id].extPending;
    const afterGradState = ST[l.id].state;

    // Case B: review line extended -> sets extPending, survives warm-up, clears on post-warmup good, preserves S
    const l2 = ALL.filter(x => isQueueLine(x))[1];
    ST[l2.id] = { reps: 4, ivl: 14, ease: 2.5, due: t0 - DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, S: 14.5, D: 5, lastRev: t0 - 15*DAY };
    syncSrsOnLineMoveChange(l2.id, l2.m, l2.m + ' Nh5 Kh1', false);
    const revHasExt = !!ST[l2.id].extPending;
    const sBefore = ST[l2.id].S;
    // Warm-up check 1 min after intro
    ST[l2.id].learnTs = t0; ST[l2.id].warmupPending = 1;
    const rWarm = gradeAnki(l2, 'good', { now: t0 + 60*1000 });
    const stillExtAfterWarm = !!ST[l2.id].extPending;
    // Post-warmup check 10 min later
    const rDone = gradeAnki(l2, 'good', { now: t0 + 11*MIN });
    const extCleared = !ST[l2.id].extPending;
    const sAfter = ST[l2.id].S;
    return { learnHasExt, afterGradExt, afterGradState, revHasExt, rWarm: rWarm.warmup, stillExtAfterWarm, extCleared, sBefore, sAfter };
  })()`);
  assert.strictEqual(res.learnHasExt, false, 'learning line must not set extPending');
  assert.strictEqual(res.afterGradExt, false, 'graduated learning line must not have extPending');
  assert.strictEqual(res.afterGradState, 'review');
  assert.strictEqual(res.revHasExt, true, 'review line must set extPending');
  assert.strictEqual(res.rWarm, true, 'immediate check must be warm-up');
  assert.strictEqual(res.stillExtAfterWarm, true, 'extPending must remain after warm-up');
  assert.strictEqual(res.extCleared, true, 'extPending must clear after real check');
  assert.strictEqual(res.sAfter, res.sBefore, 'extended check must not inflate stability');
});

test('penalizeIfDirty runs on switchProfile, closeRepCustomizer, mix toggle, and stats gid click', () => {
  const repMgrSrc = fs.readFileSync(path.join(WWW, 'repertoire_mgr.js'), 'utf8');
  const uiSrc = fs.readFileSync(path.join(WWW, 'ui.js'), 'utf8');
  assert(/function closeRepCustomizer\(\)\{[\s\S]{0,160}penalizeIfDirty\(\)/.test(repMgrSrc), 'closeRepCustomizer must call penalizeIfDirty');
  assert(/function switchProfile\(pid\)\{[\s\S]{0,700}penalizeIfDirty\(\)/.test(uiSrc), 'switchProfile must call penalizeIfDirty');
  assert(/applyChange[\s\S]{0,200}penalizeIfDirty\(\)/.test(uiSrc), 'renderActiveMixChips applyChange must call penalizeIfDirty');
  assert(/querySelectorAll\('\[data-st-gid\]'\)[\s\S]{0,500}el\.onclick\s*=\s*\(\)\s*=>\s*\{\s*penalizeIfDirty\(\)/.test(uiSrc), 'statsPanel gid click must call penalizeIfDirty');

  // Behavioral test: miss a move on a review card, then closeRepCustomizer() -> lapse recorded!
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const l = ALL.find(x => isQueueLine(x));
    const t0 = Date.now();
    ST[l.id] = { reps: 3, ivl: 10, ease: 2.5, due: t0 - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 5, lastRev: t0 - 11*DAY };
    S.mode = 'drill'; S.line = l; S.done = false; S.graded = false; S.intro = false; S.extIntro = false;
    S.mistakes = 1; S.plyMissed = new Set([0]); S.ply = 2; S.plyHinted = new Set(); S.moveTimes = [];
    closeRepCustomizer();
    return { lapses: ST[l.id].lapses, state: ST[l.id].state };
  })()`);
  assert.strictEqual(res.lapses, 1, 'exiting dirty review via closeRepCustomizer must record lapse');
  assert.strictEqual(res.state, 'relearning');
});

test('Max Reviews cap ignores graduated learning lines', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const q = ALL.filter(isQueueLine);
    const t0 = Date.now();
    S.maxRevDay = 15;
    // 15 learning lines already due + 10 review lines due
    const learns = q.slice(0, 15);
    const revs = q.slice(15, 25);
    learns.forEach(l => { ST[l.id] = { reps: 1, ivl: 10/1440, due: t0 - MIN, lapses: 0, s: 0, state: 'learning', step: 0, seen: 1, S: 0, D: 5 }; });
    revs.forEach(l => { ST[l.id] = { reps: 3, ivl: 10, due: t0 - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 5, lastRev: t0 - 11*DAY }; });
    DAILY_STAT.snap = null;
    ensureDailySnap();
    const initialRevIds = DAILY_STAT.snap.revIds.length;
    // Graduate all 15 learning lines
    learns.forEach(l => gradeAnki(l, 'good', { now: t0 }));
    refreshDailySnap();
    const afterRevIds = DAILY_STAT.snap.revIds.length;
    const missingRevs = revs.filter(l => !DAILY_STAT.snap.ids.includes(l.id)).length;
    return { initialRevIds, afterRevIds, missingRevs };
  })()`);
  assert.strictEqual(res.initialRevIds, 10);
  assert.strictEqual(res.afterRevIds, 10);
  assert.strictEqual(res.missingRevs, 0, 'graduating 15 learning lines must not push due reviews out of snap');
});

test('All filter excludes Skipped (tier off) lines', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const l = ALL.find(x => isQueueLine(x));
    PROFILE_TIERS[l.id] = 'off';
    S.filt = 'all';
    const included = passType(l);
    return { included };
  })()`);
  assert.strictEqual(res.included, false, 'Skipped line must be excluded even under All filter');
});

test('Priority draw serves overdue relearn before routine reviews 100% of the time', () => {
  const env = createAppEnv({ deterministicRandom: false });
  const res = env.eval(`(() => {
    const q = ALL.filter(isQueueLine).slice(0, 4);
    const t0 = Date.now();
    ST = {};
    ST[q[0].id] = { reps: 3, ivl: 10/1440, due: t0 - 30*MIN, lapses: 2, s: 0, state: 'relearning', step: 0, seen: 1, S: 2, D: 7, prevIvl: 10, postRelearnS: 2, lastRev: t0 - 30*MIN };
    for (let i = 1; i < 4; i++) {
      ST[q[i].id] = { reps: 4, ivl: 10, due: t0 - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 5, lastRev: t0 - 11*DAY };
    }
    DAILY_STAT.snap = null; S.tab = 0; S.lastId = null; S.recentGids = [];
    ensureDailySnap();
    let hits = 0;
    for (let k = 0; k < 20; k++) {
      const p = pickLine(t0);
      if (p && p.id === q[0].id) hits++;
    }
    return { hits };
  })()`);
  assert.strictEqual(res.hits, 20, `expected overdue relearn picked 20/20, got ${res.hits}`);
});

test('Warm-up timers #5 (9m graduates on 10m step) and #6 (review warm-up defers 5m)', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const [l1, l2, l3] = ALL.filter(isQueueLine);
    const t0 = Date.now();
    // #5a: 2m after Learn -> warm-up
    ST[l1.id] = { reps: 1, ivl: 10/1440, due: t0 + 10*MIN, lapses: 0, s: 0, state: 'learning', step: 0, seen: 1, S: 0, D: 5, learnTs: t0, warmupPending: 1 };
    const r2m = gradeAnki(l1, 'good', { now: t0 + 2*MIN });
    // #5b: 9m after Learn -> graduates!
    ST[l2.id] = { reps: 1, ivl: 10/1440, due: t0 + 10*MIN, lapses: 0, s: 0, state: 'learning', step: 0, seen: 1, S: 0, D: 5, learnTs: t0, warmupPending: 1 };
    const r9m = gradeAnki(l2, 'good', { now: t0 + 9*MIN });
    // #6: due review peeked in Learn 2m ago -> warm-up defers due by +5m
    ST[l3.id] = { reps: 3, ivl: 10, due: t0 - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 5, lastRev: t0 - 11*DAY, learnTs: t0 };
    const rRev = gradeAnki(l3, 'good', { now: t0 + 2*MIN });
    return {
      w2: r2m.warmup, st2: ST[l1.id].state,
      w9: r9m.warmup, st9: ST[l2.id].state,
      wRev: rRev.warmup, revDueDelta: ST[l3.id].due - (t0 + 2*MIN)
    };
  })()`);
  assert.strictEqual(res.w2, true, '2m check should be warm-up');
  assert.strictEqual(res.st2, 'learning');
  assert.strictEqual(res.w9, false, '9m check on 10m step should graduate');
  assert.strictEqual(res.st9, 'review');
  assert.strictEqual(res.wRev, true, 'review within 5m of Learn should be warm-up');
  assert(res.revDueDelta >= 5 * 60000, 'due review warm-up must defer due by 5m, got ' + res.revDueDelta);
});

test('snapToStudyDay handles 18:00, 23:00, 02:30 correctly & activeStreak resets after missed days', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const t18 = new Date(2026, 11, 27, 18, 0, 0).getTime();
    const t23 = new Date(2026, 11, 27, 23, 0, 0).getTime();
    const t02 = new Date(2026, 11, 28, 2, 30, 0).getTime(); // before 4 AM -> Dec 27 study day, next 4 AM is only 1.5h away!
    const d18 = snapToStudyDay(t18, 1);
    const d23 = snapToStudyDay(t23, 1);
    const d02 = snapToStudyDay(t02, 1);
    const d18_3 = snapToStudyDay(t18, 3);
    const d18_12 = snapToStudyDay(t18, 1.2);

    const dk = localDayKey(new Date(t18));
    const yk = localDayKey(new Date(t18 - DAY));
    const oldk = localDayKey(new Date(t18 - 10*DAY));
    DAILY_STAT.streak = 12;
    DAILY_STAT.lastGoalDay = oldk;
    const stale = activeStreak(t18);
    DAILY_STAT.lastGoalDay = yk;
    const yest = activeStreak(t18);
    DAILY_STAT.lastGoalDay = dk;
    const today = activeStreak(t18);

    const newRec = { reps: 0, ivl: 0, ease: 2.5, due: 0, lapses: 0, s: 0 };
    return {
      h18: new Date(d18).getHours(), dt18: Math.round((d18 - t18)/3600000),
      h23: new Date(d23).getHours(), dt23: Math.round((d23 - t23)/3600000),
      h02: new Date(d02).getHours(), dt02: (d02 - t02)/3600000,
      day18_3: new Date(d18_3).getDate(),
      day18_12: new Date(d18_12).getDate(),
      stale, yest, today,
      isLearnNew: isLearning(newRec),
      isNewLearnNew: isNewLearning(newRec)
    };
  })()`);
  assert.strictEqual(res.h18, 4); assert.strictEqual(res.dt18, 10);
  assert.strictEqual(res.h23, 4); assert.strictEqual(res.dt23, 5);
  assert.strictEqual(res.h02, 4); assert(res.dt02 > 25 && res.dt02 < 26, '02:30 +1d must skip <3h rollover to next 4 AM, got ' + res.dt02);
  assert.strictEqual(res.day18_3, 30);
  assert.strictEqual(res.day18_12, 28);
  assert.strictEqual(res.stale, 0, 'streak must be 0 after 10 missed days');
  assert.strictEqual(res.yest, 12);
  assert.strictEqual(res.today, 12);
  assert.strictEqual(res.isLearnNew, false, 'legacy New record must not be classified as learning');
  assert.strictEqual(res.isNewLearnNew, false);
});

test('Minor #1: extended review line stays in Due Now snap after refreshDailySnap()', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const l = ALL.find(isQueueLine);
    const t0 = Date.now();
    ST[l.id] = { reps: 3, ivl: 10, ease: 2.5, due: t0 + 10*MIN, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 5, lastRev: t0 - 11*DAY, extPending: 1 };
    DAILY_STAT.snap = null; ensureDailySnap();
    refreshDailySnap();
    return { kept: DAILY_STAT.snap.ids.includes(l.id) };
  })()`);
  assert.strictEqual(res.kept, true, 'extPending line waiting on 10m timer must remain in DAILY_STAT.snap.ids');
});

test('evaluateDrillGrade boundaries, partialTs clearing, backup round-trip, early ivl sync, undo', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const longLine = ALL.find(l => isQueueLine(l) && getUserTurnPlies(l).length >= 10);
    const up = getUserTurnPlies(longLine);
    const cfg = ankiCfg();
    const rec = { state: 'review', reps: 4, ivl: 12, S: 12, D: 5, lapses: 0 };
    // Find non-trunk, non-branch plies for mid & tail
    const zones = up.map(p => ({ p, z: classifyErrorZone(longLine, p, up) }));
    const tailPly = zones.filter(x => x.z === 'tail').map(x => x.p)[0];
    const tailPly2 = zones.filter(x => x.z === 'tail').map(x => x.p)[1];
    const midPly = zones.filter(x => x.z === 'mid').map(x => x.p)[0];
    const critPly = zones.filter(x => x.z === 'trunk' || x.z === 'branch').map(x => x.p)[0];
    const gGood = evaluateDrillGrade(longLine, new Set(), new Set(), { ply: up[0], sec: 2 }, rec, cfg, { attemptedCount: up.length }).q;
    const gHardRes = evaluateDrillGrade(longLine, new Set(), new Set(), { ply: up[0], sec: 15 }, rec, cfg, { attemptedCount: up.length });
    const gHard = gHardRes.q;
    const gHardHes = !!gHardRes.isHesitation;
    const gOneMid = midPly !== undefined ? evaluateDrillGrade(longLine, new Set([midPly]), new Set(), null, rec, cfg, { attemptedCount: up.length }).q : 'partial';
    const gOneTail = tailPly !== undefined ? evaluateDrillGrade(longLine, new Set([tailPly]), new Set(), null, rec, cfg, { attemptedCount: up.length }).q : 'partial';
    const gTwoTail = (tailPly !== undefined && tailPly2 !== undefined) ? evaluateDrillGrade(longLine, new Set([tailPly, tailPly2]), new Set(), null, rec, cfg, { attemptedCount: up.length }).q : 'again';
    const gTwoTailTested = (tailPly !== undefined && tailPly2 !== undefined) ? evaluateDrillGrade(longLine, new Set([tailPly, tailPly2]), new Set(), null, rec, cfg, { attemptedCount: up.length, testedUserMoves: up.length }).q : 'partial';
    const gMidTail = (midPly !== undefined && tailPly !== undefined) ? evaluateDrillGrade(longLine, new Set([midPly, tailPly]), new Set(), null, rec, cfg, { attemptedCount: up.length }).q : 'again';
    const gCrit = critPly !== undefined ? evaluateDrillGrade(longLine, new Set([critPly]), new Set(), null, rec, cfg, { attemptedCount: up.length }).q : 'partial';
    const gCrit2 = critPly !== undefined ? evaluateDrillGrade(longLine, new Set([critPly]), new Set(), null, rec, cfg, { attemptedCount: up.length, plyFailCnt: { [critPly]: 2 } }).q : 'again';
    const shortLine = ALL.find(l => isQueueLine(l) && getUserTurnPlies(l).length >= 5 && getUserTurnPlies(l).length < 10);
    const shortUp = shortLine ? getUserTurnPlies(shortLine) : [];
    const shortCrit = shortUp.find(p => { const z = classifyErrorZone(shortLine, p, shortUp).zone; return z === 'trunk' || z === 'branch'; });
    const gShortCrit = (shortLine && shortCrit !== undefined) ? evaluateDrillGrade(shortLine, new Set([shortCrit]), new Set(), null, rec, cfg, { attemptedCount: shortUp.length }).q : 'again';

    // partialTs cleared on Good, Hard, Again
    const t0 = Date.now();
    const [a, b, c, d] = ALL.filter(isQueueLine);
    const makeDueRev = () => ({ reps: 3, ivl: 10, ease: 2.5, due: t0 - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 5, lastRev: t0 - 11*DAY });
    ST[a.id] = makeDueRev(); gradeAnki(a, 'partial', { now: t0 });
    const pSet = !!ST[a.id].partialTs;
    const origIvlA = ST[a.id].ivl;
    gradeAnki(a, 'good', { now: t0 + DAY });
    const pClearedGood = !ST[a.id].partialTs;

    ST[b.id] = makeDueRev(); gradeAnki(b, 'partial', { now: t0 });
    gradeAnki(b, 'hard', { now: t0 + DAY });
    const pClearedHard = !ST[b.id].partialTs;

    ST[c.id] = makeDueRev(); gradeAnki(c, 'partial', { now: t0 });
    gradeAnki(c, 'again', { now: t0 + DAY });
    const pClearedAgain = !ST[c.id].partialTs;

    // Early Good/Hard keep ivl consistent with clamped due
    ST[d.id] = { reps: 5, ivl: 30, ease: 2.5, due: t0 + 25*DAY, lapses: 0, s: 4, state: 'review', step: 0, seen: 1, S: 30, D: 5, lastRev: t0 - 5*DAY };
    const prevDueD = ST[d.id].due;
    gradeAnki(d, 'hard', { now: t0 });
    const dueMatchesIvlHard = ST[d.id].due >= prevDueD && ST[d.id].ivl >= 24;
    // Backup round-trip keeps partialTs
    ST[a.id] = makeDueRev(); gradeAnki(a, 'partial', { now: t0 });
    const ptBefore = ST[a.id].partialTs;
    const encoded = encodeSave();
    const parsed = JSON.parse(decodeURIComponent(escape(atob(encoded.slice('REPS_V4:'.length)))));
    const ptAfter = parsed.st[a.id].partialTs;

    return { gGood, gHard, gHardHes, gOneMid, gOneTail, gTwoTail, gTwoTailTested, gMidTail, gCrit, gCrit2, gShortCrit, pSet, origIvlA, pClearedGood, pClearedHard, pClearedAgain, dueMatchesIvlHard, ptBefore, ptAfter };
  })()`);
  assert.strictEqual(res.gGood, 'good');
  assert.strictEqual(res.gHard, 'good', 'hesitationNudge must stay coaching-only (q=good)');
  assert.strictEqual(res.gHardHes, true, 'hesitationNudge must flag isHesitation=true');
  assert.strictEqual(res.gOneMid, 'partial');
  assert.strictEqual(res.gOneTail, 'partial');
  assert.strictEqual(res.gTwoTail, 'again', '2 tail slips without testedUserMoves>=9 must stay again');
  assert.strictEqual(res.gTwoTailTested, 'partial', '2 tail slips on 10+ move review with testedUserMoves>=9 must grade partial');
  assert.strictEqual(res.gMidTail, 'again');
  assert.strictEqual(res.gCrit, 'partial', 'single 1-try trunk/branch order slip on 10+ review line must grade partial');
  assert.strictEqual(res.gCrit2, 'again', '2-try trunk/branch miss must stay again');
  assert.strictEqual(res.gShortCrit, 'again', 'trunk/branch miss on <10-move review line must stay again');
  assert.strictEqual(res.pSet, true);
  assert.strictEqual(res.origIvlA, 10, 'due Partial must not overwrite original ivl with 1');
  assert.strictEqual(res.pClearedGood, true);
  assert.strictEqual(res.pClearedHard, true);
  assert.strictEqual(res.pClearedAgain, true);
  assert.strictEqual(res.dueMatchesIvlHard, true, 'early Hard ivl must stay consistent with clamped due');
  assert.strictEqual(res.ptAfter, res.ptBefore, 'backup round-trip must preserve partialTs');
});

test('PGN tree export includes all 21 groups with () variations and no truncation', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const sc = getEffectiveData().find(g => g.id === 'sc');
    const allGroupsCount = getEffectiveData().length;
    // Trigger full tree export via buildTreePgn if exposed or expPgnAllBtn
    let savedTxt = '';
    const origDl = downloadFile;
    window.downloadFile = async (_fn, content) => { savedTxt = content; return true; };
    const fmt = $('pgnExpFmt'); fmt.value = 'tree'; S.pgnFmt = 'tree';
    $('expPgnAllBtn').click();
    window.downloadFile = origDl;
    const events = (savedTxt.match(/\\[Event /g) || []).length;
    const hasParens = savedTxt.includes('(') && savedTxt.includes(')');
    return { allGroupsCount, events, hasParens, bytes: savedTxt.length };
  })()`);
  assert.strictEqual(res.events, res.allGroupsCount, `expected ${res.allGroupsCount} PGN chapters, got ${res.events}`);
  assert.strictEqual(res.hasParens, true, 'tree PGN export must contain () variations');
  console.log(`    (${res.events} chapters, ${res.bytes} bytes)`);
});

console.log('\n=== 4. 10-Day / 250-Rep Simulation ===');

test('10-day real lifecycle sim for nara & yatta (03:55->04:05 rollover, DST, cap-6, newCap=0 practice-ahead) has 0 issues', () => {
  const runTenDaySim = (profileId, day0) => {
    const issues = [];
    let totalReps = 0, lockedNew = 0;
    const env = createAppEnv({
      now: day0,
      storage: {
        'reps.profiles.v1': JSON.stringify({
          active: profileId,
          list: [
            { id: 'nara', name: 'Nara', icon: '♞', preset: 'nara' },
            { id: 'yatta', name: 'Yatta', icon: '🐉', preset: 'yatta' }
          ]
        })
      }
    });
    env.eval(`(() => {
      const q = ALL.filter(isQueueLine);
      q.slice(0, 15).forEach((l, i) => {
        ST[l.id] = {
          reps: 3, ivl: 2 + (i % 4), ease: 2.5,
          due: snapToStudyDay(Date.now() - (i < 5 ? 1 : 0) * DAY, Math.max(0, i % 4)),
          lapses: 0, s: 2, state: 'review', step: 0, seen: 1,
          S: 2 + (i % 4), D: 5, lastRev: Date.now() - (3 + (i % 4)) * DAY
        };
      });
      DAILY_STAT.snap = null;
    })()`);

    for (let day = 0; day < 10; day++) {
      const dayStart = day0 + day * 86400000;
      env.setNow(dayStart);
      env.eval(`DAILY_STAT.snap = null; S.tab = 0; ensureDailySnap();`);
      for (let rep = 0; rep < 28; rep++) {
        const now = dayStart + rep * 15 * 60000;
        env.setNow(now);
        const stepRes = env.eval(`(() => {
          const errs = [];
          const now = Date.now();
          const dp = dailyProgress(now);
          if (dp.done > dp.target) errs.push('done ' + dp.done + ' > target ' + dp.target);
          if (dp.left < 0) errs.push('left ' + dp.left + ' < 0');
          const sn0 = DAILY_STAT.snap;
          if (sn0) {
            const idSet = new Set(sn0.ids || []);
            if ((sn0.newIds || []).some(id => idSet.has(id))) errs.push('newIds overlaps ids');
          }
          const picked = pickLine(now);
          if (!picked) return { done: true, errs };
          const wasNew = isNew(picked);
          let grad = false;
          if (wasNew) {
            bumpNewToday(picked.id, now);
            const sn = DAILY_STAT.snap;
            if (!sn || (!(sn.newIds||[]).includes(picked.id) && !(sn.ids||[]).includes(picked.id))) {
              errs.push('new line ' + picked.id + ' missing from snap right after bumpNewToday');
            }
            ST[picked.id] = { reps: 1, ivl: 10/1440, ease: 2.5, due: now + 10*MIN, lapses: 0, s: 0, state: 'learning', step: 0, seen: 1, S: 0, D: 5, learnTs: now, warmupPending: 1 };
            gradeAnki(picked, 'good', { now: now + MIN });
            refreshDailySnap(now + MIN);
            const sn2 = DAILY_STAT.snap;
            if (!sn2 || (!(sn2.newIds||[]).includes(picked.id) && !(sn2.ids||[]).includes(picked.id))) {
              errs.push('new line ' + picked.id + ' lost during refreshDailySnap');
            }
            const gRes = gradeAnki(picked, 'good', { now: now + 12*MIN });
            if (ST[picked.id].state !== 'review' || gRes.warmup) errs.push('new line failed lock-in at +12m');
            else grad = true;
          } else if (isLearning(recOf(picked))) {
            gradeAnki(picked, (Math.random() < 0.15) ? 'again' : 'good', { now });
          } else {
            const r = Math.random();
            gradeAnki(picked, r < 0.12 ? 'again' : (r < 0.25 ? 'partial' : (r < 0.4 ? 'hard' : 'good')), { now });
          }
          const rec = ST[picked.id];
          for (const f of ['S', 'D', 'ivl', 'due']) {
            if (rec[f] !== undefined && !isFinite(rec[f])) errs.push('non-finite ' + f + ' on ' + picked.id);
          }
          if (rep_mod) refreshDailySnap(now);
          return { done: false, errs, wasNew, grad };
        })()`.replace('rep_mod', String(rep % 5 === 4)));
        if (stepRes.errs.length) stepRes.errs.forEach(e => issues.push(`${profileId} D${day} R${rep}: ${e}`));
        if (stepRes.done) break;
        totalReps++;
        if (stepRes.grad) lockedNew++;
      }

      // 03:55 -> 04:05 rollover & warm-deferral check
      const t355 = new Date(dayStart); t355.setHours(3, 55, 0, 0);
      const t405 = new Date(dayStart); t405.setHours(4, 5, 0, 0);
      const ms355 = t355.getTime(), ms405 = t405.getTime();
      const rollRes = env.eval(`(() => {
        const s355 = studyDayStart(${ms355});
        const s405 = studyDayStart(${ms405});
        const n355 = nextStudyDayStart(${ms355});
        return s355 < s405 && n355 === s405 && Number.isFinite(snapToStudyDay(${ms355}, 1));
      })()`);
      if (!rollRes) issues.push(`${profileId} D${day}: 03:55->04:05 study-day rollover invariant failed`);

      const endCheck = env.eval(`(() => { const d = dailyProgress(Date.now()); return { done: d.done, target: d.target, left: d.left }; })()`);
      if (endCheck.done > endCheck.target) issues.push(`${profileId} D${day} end: done ${endCheck.done} > target ${endCheck.target}`);
      if (endCheck.left < 0) issues.push(`${profileId} D${day} end: left ${endCheck.left} < 0`);
    }

    // Cap-6 check (pending learning subtracts from cap 6) + newCap=0 practice-ahead check (no unseen isNew leaks) + DST span sanity
    const extraRes = env.eval(`(() => {
      const now = new Date(2026, 10, 1, 10, 0, 0).getTime();
      const q = ALL.filter(isQueueLine);
      ST = {};
      for (let i = 0; i < 4; i++) {
        ST[q[i].id] = { state: 'learning', step: 0, reps: 1, ivl: 10/1440, due: now + 8*MIN, lastRev: 0, learnTs: now, lapses: 0, s: 0, S: 0, D: 5, seen: 1 };
      }
      for (let i = 4; i < 10; i++) {
        ST[q[i].id] = { state: 'learning', step: 0, reps: 1, ivl: 10/1440, due: now - 5*MIN, lastRev: 0, learnTs: now - 20*MIN, lapses: 0, s: 0, S: 0, D: 5, seen: 1 };
      }
      DAILY_STAT.day = localDayKey(new Date(now));
      DAILY_STAT.snap = { v: 6, ids: q.slice(0, 4).map(l => l.id), revIds: [], newIds: [], newAllow: 0, rolled: 0, rolledRev: 0, rolledLearn: 0 };
      refreshDailySnap(now);
      const learnInSnap = (DAILY_STAT.snap.ids || []).filter(id => {
        const l = ALL.find(x => x.id === id);
        return l && isNewLearning(recOf(l));
      }).length;
      const cap6Ok = learnInSnap <= 6;

      // newCap=0 practice-ahead (all learned cards on cooldown): must NOT pick unseen isNew line
      ST = {};
      ST[q[0].id] = { state: 'learning', step: 0, reps: 1, ivl: 10/1440, due: now + 9*MIN, lastRev: 0, learnTs: now, lapses: 0, s: 0, S: 0, D: 5, seen: 1 };
      setDailyNewCap(5);
      DAILY_STAT.day = localDayKey(new Date(now));
      DAILY_STAT.snap = { v: 6, ids: [], revIds: [], newIds: [], newAllow: 0, rolled: 0, rolledRev: 0, rolledLearn: 0 };
      localStorage.setItem(pKey('newDay'), JSON.stringify({ date: localDayKey(new Date(now)), count: 5 }));
      S.tab = 0; S.sel = 'random'; S.lastId = null;
      const paPicked = pickLine(now);
      const paOk = !paPicked || !isNew(paPicked);

      // DST span sanity (March 2026 & Nov 2026 snapToStudyDay finite and >= 3h ahead)
      const tSpr = new Date(2026, 2, 8, 1, 30, 0).getTime();
      const tFal = new Date(2026, 10, 1, 1, 30, 0).getTime();
      const dstOk = snapToStudyDay(tSpr, 1) - tSpr >= 3 * 3600000 && snapToStudyDay(tFal, 1) - tFal >= 3 * 3600000;
      return { cap6Ok, paOk, dstOk, learnInSnap };
    })()`);
    if (!extraRes.cap6Ok) issues.push(`${profileId}: cap-6 exceeded (learnInSnap=${extraRes.learnInSnap})`);
    if (!extraRes.paOk) issues.push(`${profileId}: newCap=0 practice-ahead leaked unseen isNew line`);
    if (!extraRes.dstOk) issues.push(`${profileId}: DST snapToStudyDay failed`);

    return { totalReps, lockedNew, issues };
  };

  const day0 = new Date(2026, 11, 1, 10, 0, 0).getTime();
  const rNara = runTenDaySim('nara', day0);
  const rYatta = runTenDaySim('yatta', day0);
  const allIssues = rNara.issues.concat(rYatta.issues);
  assert.strictEqual(allIssues.length, 0, 'Simulation issues:\n  ' + allIssues.join('\n  '));
  assert(rNara.totalReps >= 40 && rNara.lockedNew >= 10, `nara sim activity low: reps=${rNara.totalReps}, lockedNew=${rNara.lockedNew}`);
  assert(rYatta.totalReps >= 40 && rYatta.lockedNew >= 10, `yatta sim activity low: reps=${rYatta.totalReps}, lockedNew=${rYatta.lockedNew}`);
  console.log(`    (nara: ${rNara.totalReps} reps/${rNara.lockedNew} new; yatta: ${rYatta.totalReps} reps/${rYatta.lockedNew} new; 0 issues)`);
});

test('Snap disjointness: new Core line stays in newIds (never inflates target or double-counts)', () => {
  const t0 = new Date(2026, 11, 27, 14, 0, 0).getTime();
  const env = createAppEnv({ now: t0 });
  const res = env.eval(`(() => {
    ST = {};
    DAILY_STAT.snap = null;
    ensureDailySnap();
    const tgtBefore = dailyProgress(Date.now()).target;
    const l = ALL.find(isQueueLine);
    // Introduce new Core line
    bumpNewToday(l.id);
    ST[l.id] = { reps: 1, ivl: 10/1440, ease: 2.5, due: Date.now() + 10*MIN, lapses: 0, s: 0, state: 'learning', step: 0, seen: 1, S: 0, D: 5, learnTs: Date.now() };
    return { id: l.id, tgtBefore };
  })()`);
  // Advance past 10m so the line is due
  env.setNow(t0 + 12 * 60000);
  const mid = env.eval(`(() => {
    refreshDailySnap();
    const dp = dailyProgress(Date.now());
    const sn = DAILY_STAT.snap;
    return {
      tgtMid: dp.target, doneMid: dp.done,
      inNewIds: sn.newIds.includes(${JSON.stringify(res.id)}),
      inIds: sn.ids.includes(${JSON.stringify(res.id)})
    };
  })()`);
  // Graduate the new line
  const after = env.eval(`(() => {
    const l = ALL.find(x => x.id === ${JSON.stringify(res.id)});
    gradeAnki(l, 'good', { now: Date.now() });
    refreshDailySnap();
    const dp = dailyProgress(Date.now());
    return { doneAfter: dp.done, tgtAfter: dp.target, state: ST[l.id].state };
  })()`);
  assert.strictEqual(mid.inNewIds, true, 'introduced Core line must stay in snap.newIds when due');
  assert.strictEqual(mid.inIds, false, 'introduced Core line must NOT migrate into snap.ids');
  assert.strictEqual(mid.tgtMid, res.tgtBefore, 'target must not inflate when new line becomes due');
  assert.strictEqual(mid.doneMid, 0, 'done must remain 0 before graduation');
  assert.strictEqual(after.state, 'review');
  assert.strictEqual(after.doneAfter, 1, 'done must be 1 after graduation');
  assert.strictEqual(after.tgtAfter, res.tgtBefore, 'target must stay unchanged after graduation');
});

test('bumpNewToday ignores non-Core Sideline/Trap lines for snap.newIds', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    ST = {};
    DAILY_STAT.snap = null;
    ensureDailySnap();
    const extra = ALL.find(l => isActiveLine(l) && tierOf(l) !== 'core');
    bumpNewToday(extra.id);
    ST[extra.id] = { reps: 1, ivl: 10/1440, ease: 2.5, due: Date.now() + 10*MIN, lapses: 0, s: 0, state: 'learning', step: 0, seen: 1, S: 0, D: 5 };
    refreshDailySnap();
    const sn = DAILY_STAT.snap;
    const dp = dailyProgress(Date.now());
    return {
      extraId: extra.id,
      inNewIds: sn.newIds.includes(extra.id),
      inIds: sn.ids.includes(extra.id),
      trackedHasExtra: sn.newIds.includes(extra.id),
      done: dp.done, target: dp.target
    };
  })()`);
  assert.strictEqual(res.inNewIds, false, 'non-Core line must NOT enter snap.newIds');
  assert.strictEqual(res.inIds, false, 'non-Core line must NOT enter snap.ids');
  assert(res.done <= res.target);
});

test('extPending review waiting across 4 AM rollover is NOT marked done', () => {
  const t355 = new Date(2026, 11, 28, 3, 55, 0).getTime(); // 3:55 AM (still Dec 27 study day)
  const env = createAppEnv({ now: t355 });
  const res = env.eval(`(() => {
    ST = {};
    const l = ALL.find(isQueueLine);
    const now = Date.now();
    // Extended review line waiting 10m -> due at 4:05 AM (>= rollover at 4:00 AM!)
    ST[l.id] = { reps: 4, ivl: 14, ease: 2.5, due: now + 10*MIN, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, S: 14, D: 5, lastRev: now - 15*DAY, extPending: 1 };
    DAILY_STAT.day = localDayKey(new Date(now));
    DAILY_STAT.snap = { v: 6, ids: [l.id], revIds: [l.id], newIds: [], newAllow: 0, rolled: 0, rolledRev: 0, rolledLearn: 0 };
    refreshDailySnap();
    const dp = dailyProgress(now);
    const sn = DAILY_STAT.snap;
    return {
      done: dp.done, target: dp.target, left: dp.left,
      newAllow: sn.newAllow,
      keptInIds: sn.ids.includes(l.id),
      dueGeRollover: ST[l.id].due >= nextStudyDayStart(now)
    };
  })()`);
  assert.strictEqual(res.dueGeRollover, true, 'setup check: due must be >= 4 AM rollover');
  assert.strictEqual(res.keptInIds, true, 'extPending line must stay in snap.ids');
  assert.strictEqual(res.done, 0, 'extPending line must NOT be counted as done across rollover');
  assert.strictEqual(res.left, 1 + res.newAllow, 'extPending line must remain incomplete until check completes');
});


test('v32 A1 (+0.20 soft nudge): 1x slip, 2x soft nudge, 3x blanked, hint levels, miss+hint+miss', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const longLine = ALL.find(l => isQueueLine(l) && getUserTurnPlies(l).length >= 10);
    const up = getUserTurnPlies(longLine);
    const cfg = ankiCfg();
    const rec = { state: 'review', reps: 4, ivl: 12, S: 12, D: 5, lapses: 0 };
    const zones = up.map(p => ({ p, z: classifyErrorZone(longLine, p, up) }));
    const tailPly = zones.find(x => x.z.zone === 'tail').p;
    const midPly = zones.find(x => x.z.zone === 'mid').p;

    // 1 miss on mid/tail -> partial
    const m1 = evaluateDrillGrade(longLine, new Set([midPly]), new Set(), null, rec, cfg, { attemptedCount: 6, plyFailCnt: { [midPly]: 1 }, plyHintLevel: {} });
    // 2 misses on mid, 6 attempted -> 1.20/6 = 0.20 <= 0.22 -> stays partial (with +0.20 nudge!)
    const m2_6 = evaluateDrillGrade(longLine, new Set([midPly]), new Set(), null, rec, cfg, { attemptedCount: 6, plyFailCnt: { [midPly]: 2 }, plyHintLevel: { [midPly]: 1 } });
    // 2 misses on mid, 5 attempted -> 1.20/5 = 0.24 > 0.22 -> flips to again!
    const m2_5 = evaluateDrillGrade(longLine, new Set([midPly]), new Set(), null, rec, cfg, { attemptedCount: 5, plyFailCnt: { [midPly]: 2 }, plyHintLevel: { [midPly]: 1 } });
    // 2 misses on tail, 4 attempted -> 0.85/4 = 0.2125 <= 0.22 -> stays partial (softer than 0.35 which forced again!)
    const t2_4 = evaluateDrillGrade(longLine, new Set([tailPly]), new Set(), null, rec, cfg, { attemptedCount: 4, plyFailCnt: { [tailPly]: 2 }, plyHintLevel: { [tailPly]: 1 } });
    // 3 misses on tail, full 10+ moves -> Blanked, 1d confirm (partial) on >=10-move review line!
    const t3 = evaluateDrillGrade(longLine, new Set([tailPly]), new Set(), null, rec, cfg, { attemptedCount: up.length, plyFailCnt: { [tailPly]: 3 }, plyHintLevel: { [tailPly]: 2 } });
    // Manual hint=1 (piece nudge) -> partial
    const h1 = evaluateDrillGrade(longLine, new Set(), new Set([tailPly]), null, rec, cfg, { attemptedCount: up.length, plyFailCnt: {}, plyHintLevel: { [tailPly]: 1 } });
    // Manual hint=2 (move revealed) -> 1d confirm (partial) on >=10-move review line!
    const h2 = evaluateDrillGrade(longLine, new Set(), new Set([tailPly]), null, rec, cfg, { attemptedCount: up.length, plyFailCnt: {}, plyHintLevel: { [tailPly]: 2 } });
    // 1 miss + piece hint + 2nd miss (escalated hintLvl=2 at failCnt=2) -> 1d confirm (partial) on >=10-move review line!
    const mhm = evaluateDrillGrade(longLine, new Set([tailPly]), new Set([tailPly]), null, rec, cfg, { attemptedCount: up.length, plyFailCnt: { [tailPly]: 2 }, plyHintLevel: { [tailPly]: 2 } });
    // <10-move review line and trunk ply (<6) MUST still force again on 3-miss blank / hintLvl=2
    const shortLine = ALL.find(l => isQueueLine(l) && getUserTurnPlies(l).length >= 5 && getUserTurnPlies(l).length <= 9);
    const shortUp = shortLine ? getUserTurnPlies(shortLine) : [];
    const shortTail = shortUp[shortUp.length - 1];
    const s3 = shortLine ? evaluateDrillGrade(shortLine, new Set([shortTail]), new Set(), null, rec, cfg, { attemptedCount: shortUp.length, plyFailCnt: { [shortTail]: 3 }, plyHintLevel: { [shortTail]: 2 } }) : { q: 'again' };
    const sh2 = shortLine ? evaluateDrillGrade(shortLine, new Set(), new Set([shortTail]), null, rec, cfg, { attemptedCount: shortUp.length, plyFailCnt: {}, plyHintLevel: { [shortTail]: 2 } }) : { q: 'again' };
    const trunkPly = up.find(p => p < 6 && classifyErrorZone(longLine, p, up).zone === 'trunk');
    const tr3 = trunkPly !== undefined ? evaluateDrillGrade(longLine, new Set([trunkPly]), new Set(), null, rec, cfg, { attemptedCount: up.length, plyFailCnt: { [trunkPly]: 3 }, plyHintLevel: { [trunkPly]: 2 } }) : { q: 'again' };
    // Legacy caller omitting plyFailCnt/plyHintLevel -> preserves v31 partial behavior
    const leg = evaluateDrillGrade(longLine, new Set([tailPly]), new Set(), null, rec, cfg, { attemptedCount: up.length });

    return {
      m1q: m1.q, m1s: m1.score,
      m2_6q: m2_6.q, m2_6s: m2_6.score, m2_6r: m2_6.reason,
      m2_5q: m2_5.q, m2_5s: m2_5.score,
      t2_4q: t2_4.q, t2_4s: t2_4.score,
      t3q: t3.q, t3r: t3.reason, t3gf: t3.maxFail,
      h1q: h1.q,
      h2q: h2.q, h2r: h2.reason,
      mhmq: mhm.q, mhmr: mhm.reason,
      s3q: s3.q, sh2q: sh2.q, tr3q: tr3.q,
      legq: leg.q
    };
  })()`);
  assert.strictEqual(res.m1q, 'partial');
  assert.strictEqual(res.m2_6q, 'partial', '2 misses on 6-move mid line must stay partial with +0.20 nudge');
  assert.strictEqual(res.m2_6s, 1.2, 'mid 1.00 + 0.20 soft nudge must equal 1.20');
  assert(res.m2_6r.includes('(2 tries)'), 'reason should mention (2 tries): ' + res.m2_6r);
  assert.strictEqual(res.m2_5q, 'again', '2 misses on 5-move mid line (1.20/5=0.24) must flip to again');
  assert.strictEqual(res.t2_4q, 'partial', '2 misses on 4-move tail line (0.85/4=0.2125) must stay partial with +0.20');
  assert.strictEqual(res.t2_4s, 0.85);
  assert.strictEqual(res.t3q, 'partial', 'single 3-miss tail blank on >=10-move review line must get 1d confirm partial');
  assert(res.t3r.startsWith('Blanked at ') && res.t3r.includes('(1d confirm)'), '3-miss long reason should say Blanked at ... (1d confirm): ' + res.t3r);
  assert.strictEqual(res.t3gf, 3);
  assert.strictEqual(res.h1q, 'partial', 'manual piece nudge (hint=1) must stay partial');
  assert.strictEqual(res.h2q, 'partial', 'single hint=2 on >=10-move review tail must get 1d confirm partial');
  assert(res.h2r.startsWith('Move revealed at ') && res.h2r.includes('(1d confirm)'), 'hint=2 long reason should say Move revealed at ... (1d confirm): ' + res.h2r);
  assert.strictEqual(res.mhmq, 'partial', 'single miss+hint+miss on >=10-move review tail must get 1d confirm partial');
  assert(res.mhmr.startsWith('Move revealed at ') && res.mhmr.includes('(1d confirm)'), 'mhm long reason: ' + res.mhmr);
  assert.strictEqual(res.s3q, 'again', '3-miss tail blank on <10-move review line must still force again');
  assert.strictEqual(res.sh2q, 'again', 'hint=2 on <10-move review line must still force again');
  assert.strictEqual(res.tr3q, 'again', '3-miss blank on trunk ply (<6) must still force again');
  assert.strictEqual(res.legq, 'partial', 'omitting opts maps must preserve partial fallback');
});

test('v32: altLine switch & switchBranchBtn reset/filter plyFailCnt and plyHintLevel + finish logs gf', () => {
  const fsMod = require('fs');
  const drillSrc = fsMod.readFileSync(path.join(WWW, 'drill.js'), 'utf8');
  const uiSrc = fsMod.readFileSync(path.join(WWW, 'ui.js'), 'utf8');
  assert(drillSrc.includes('S.plyFailCnt={}; S.plyHintLevel={};'), 'altLine transposed reset must clear plyFailCnt & plyHintLevel');
  assert(drillSrc.includes('Object.keys(S.plyFailCnt||{})'), 'altLine sibling switch must filter plyFailCnt');
  assert(uiSrc.includes('Object.keys(S.plyFailCnt||{})'), 'switchBranchBtn must filter plyFailCnt');
  assert(uiSrc.includes('S.plyHintLevel[S.ply] = Math.max'), 'hintBtn must record plyHintLevel');
  assert(drillSrc.includes('...(gr.maxFail >= 2 ? {gf: gr.maxFail} : {})'), 'finish() must log gf when maxFail >= 2');

  const env = createAppEnv();
  const res = env.eval(`(() => {
    const l = ALL.find(x => isQueueLine(x) && getUserTurnPlies(x).length >= 6 && getUserTurnPlies(x).length <= 9);
    const up = getUserTurnPlies(l);
    const tailPly = up.find(p => classifyErrorZone(l, p, up).zone === 'tail') ?? up[up.length - 1];
    ST[l.id] = { reps: 4, ivl: 12, ease: 2.5, due: Date.now() - DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, S: 12, D: 5, lastRev: Date.now() - 13*DAY };
    S.mode = 'drill'; S.line = l; S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.spotDrill = false; S.autoTo = 0;
    S.plyMissed = new Set([tailPly]); S.plyHinted = new Set(); S.plyFailCnt = { [tailPly]: 3 }; S.plyHintLevel = { [tailPly]: 2 };
    S.mistakes = 3; S.ply = l.moves.length; S.moveTimes = [];
    const rlLenBefore = REVLOG.length;
    finish();
    const rl = REVLOG[REVLOG.length - 1];
    // Parallel check: >=10-move review line tail 3-miss blank grades partial and still logs gf: 3
    const longL = ALL.find(x => isQueueLine(x) && getUserTurnPlies(x).length >= 10);
    const longUp = getUserTurnPlies(longL);
    const longTail = longUp.find(p => classifyErrorZone(longL, p, longUp).zone === 'tail') ?? longUp[longUp.length - 1];
    ST[longL.id] = { reps: 4, ivl: 12, ease: 2.5, due: Date.now() - DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, S: 12, D: 5, lastRev: Date.now() - 13*DAY };
    S.mode = 'drill'; S.line = longL; S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.spotDrill = false; S.autoTo = 0;
    S.plyMissed = new Set([longTail]); S.plyHinted = new Set(); S.plyFailCnt = { [longTail]: 3 }; S.plyHintLevel = { [longTail]: 2 };
    S.mistakes = 3; S.ply = longL.moves.length; S.moveTimes = [];
    finish();
    const rlLong = REVLOG[REVLOG.length - 1];
    return {
      q: S.lastFinish.q, shortQ: rl.q, gf: rl.gf, newEntry: rlLenBefore + 2 === REVLOG.length,
      state: ST[l.id].state, lapses: ST[l.id].lapses,
      longQ: rlLong.q, longGf: rlLong.gf, longPartialTs: !!ST[longL.id].partialTs
    };
  })()`);
  assert.strictEqual(res.newEntry, true);
  assert.strictEqual(res.shortQ, 'again', '3-miss blanked finish() on <=9-move review line must grade again');
  assert.strictEqual(res.gf, 3, 'revlog must store gf: 3');
  assert.strictEqual(res.state, 'relearning');
  assert.strictEqual(res.lapses, 1);
  assert.strictEqual(res.longQ, 'partial', '3-miss tail blanked finish() on >=10-move review line must grade partial');
  assert.strictEqual(res.longGf, 3, 'long line revlog must still store gf: 3');
  assert.strictEqual(res.longPartialTs, true, 'long line partial confirm must stamp partialTs');
});

test('Unified Scotch (211 lines): 0 conflicts, 11...Kf8 unified, comment fixes, all blueprints valid', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const sc = DATA.find(g => g.id === 'sc');
    const scCompiled = ALL.filter(l => l.gid === 'sc');
    const kf8 = scCompiled.filter(l => l.m.includes('11.Qxc6+ Kf8'));
    const kf8Moves = kf8.map(l => l.sans.slice(22).join(' '));
    const pa5 = scCompiled.find(l => l.id === 'sc_potter_a5');
    const nc6 = scCompiled.find(l => l.id === 'sc_qg6_nc3_ne7_nc6');
    const traps = scCompiled.filter(l => l.t === 'trap' || l.k === 'p').map(l => l.id).sort();
    const alts = scCompiled.filter(l => l.t === 'alt');
    const missingP = scCompiled.filter(l => !l.p || !l.p.st);
    const arrowRe = /^([gbr]:[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/;
    const badArrows = [];
    scCompiled.forEach(l => (l.p && l.p.a || []).forEach(a => { if (!arrowRe.test(a)) badArrows.push(l.id + ':' + a); }));
    return {
      count: sc.lines.length,
      compiledCount: scCompiled.length,
      kf8Count: kf8.length,
      kf8Moves,
      pa5NoPin: !!(pa5 && !/double pin/i.test(pa5.p.g)),
      nc6Fixed: !!(nc6 && /Kd8 guards c7/i.test(nc6.p.w) && !nc6.p.a.includes('b:b5-c7')),
      traps,
      altsCount: alts.length,
      missingPCount: missingP.length,
      badArrows
    };
  })()`);
  assert.strictEqual(res.count, 211);
  assert.strictEqual(res.compiledCount, 211);
  assert.strictEqual(res.kf8Count, 2, 'both move orders reaching 11...Kf8 must be present');
  assert(res.kf8Moves.every(m => m.startsWith('Be3 Rb8 Rd1 Bd6 Bc5')), '11...Kf8 must unify on 12.Be3: ' + JSON.stringify(res.kf8Moves));
  assert.strictEqual(res.pa5NoPin, true, 'sc_potter_a5 must remove nonexistent double-pin wording');
  assert.strictEqual(res.nc6Fixed, true, 'sc_qg6_nc3_ne7_nc6 must note Kd8 guards c7 and drop b:b5-c7');
  assert.deepStrictEqual(Array.from(res.traps), ['sc_qb6_d6_nf6_mate', 'sc_qg6_nc3_bb4']);
  assert.strictEqual(res.altsCount, 0);
  assert.strictEqual(res.missingPCount, 0);
  assert.strictEqual(res.badArrows.length, 0, 'bad arrows: ' + res.badArrows.join(','));
});

test('SRS integrity: Smart auto-skip denominator credits POS_M-verified skipped moves', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const l = ALL.find(x => isQueueLine(x) && getUserTurnPlies(x).length >= 10);
    const up = getUserTurnPlies(l);
    const now = Date.now();
    // Mark first (up.length - 4) user moves Automatic in POS_M with matching .mv
    const skipUserPlies = up.slice(0, up.length - 4);
    skipUserPlies.forEach(p => {
      POS_M[l.keys[p]] = { ok: 4, last: now - DAY, bad: 0, S: 25, mv: moveKeyOf(l.moves[p]) };
    });
    const lastSkippedPly = skipUserPlies[skipUserPlies.length - 1];
    const autoTo = lastSkippedPly + 1;
    const midPly = up.find(p => p >= autoTo && classifyErrorZone(l, p, up).zone === 'mid');
    const targetPly = midPly !== undefined ? midPly : up[up.length - 2];

    ST[l.id] = { reps: 4, ivl: 12, ease: 2.5, due: now - DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, S: 12, D: 5, lastRev: now - 13*DAY };
    S.mode = 'drill'; S.line = l; S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.spotDrill = false;
    S.autoTo = autoTo; S.ply = l.moves.length; S.mistakes = 1; S.usedHint = false;
    S.plyMissed = new Set([targetPly]); S.plyHinted = new Set(); S.plyFailCnt = { [targetPly]: 1 }; S.plyHintLevel = {}; S.moveTimes = [];
    finish();
    const qAutoSkip = S.lastFinish.q;

    // Contrast: unverified manual skip (empty POS_M) on 4 remaining moves gives again for mid slip (1.00 / 4 = 0.25 > 0.22)
    skipUserPlies.forEach(p => delete POS_M[l.keys[p]]);
    const grManual = evaluateDrillGrade(l, new Set([targetPly]), new Set(), null, { state: 'review', reps: 4, ivl: 12, S: 12, D: 5 }, ankiCfg(), { attemptedCount: 4, plyFailCnt: { [targetPly]: 1 }, plyHintLevel: {} });
    return { qAutoSkip, qManual: grManual.q, targetZone: classifyErrorZone(l, targetPly, up).zone, autoCount: skipUserPlies.length };
  })()`);
  assert.strictEqual(res.qAutoSkip, 'partial', `Smart auto-skip with ${res.autoCount} POS_M moves should grade partial on 1x ${res.targetZone} slip`);
  if (res.targetZone === 'mid') assert.strictEqual(res.qManual, 'again', 'unverified 4-move mid slip must still grade again');
});

test('SRS integrity: deep bp >= 18 preserves tail zone (0.65) and late hub does not force trunk', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const deep = ALL.find(l => tierOf(l) === 'core' && !l.k && getUserTurnPlies(l).length >= 10 && l.bp >= 18);
    const up = getUserTurnPlies(deep);
    const lastU = up[up.length - 1];
    const zLast = classifyErrorZone(deep, lastU, up);
    const earlyTail = up.find(p => (up.indexOf(p) / up.length) >= 0.72 && p < deep.bp);
    const zEarlyTail = earlyTail !== undefined ? classifyErrorZone(deep, earlyTail, up) : null;
    // Also check a line with >= 9 user moves and ply >= 10 with high fanout isn't forced trunk
    const nonTrunkAt12 = ALL.filter(l => tierOf(l) === 'core' && !l.k && l.moves.length > 12).every(l => {
      const z = classifyErrorZone(l, 12, getUserTurnPlies(l));
      return z.zone !== 'trunk';
    });
    return { id: deep.id, bp: deep.bp, zLast, zEarlyTail, nonTrunkAt12 };
  })()`);
  assert.strictEqual(res.zLast.zone, 'tail', `${res.id} (bp=${res.bp}) last move must be tail`);
  assert.strictEqual(res.zLast.weight, 0.65);
  assert.strictEqual(res.zLast.forceAgain, false);
  if (res.zEarlyTail) assert.strictEqual(res.zEarlyTail.zone, 'tail', 'plies >= 72% before late bp must still be tail');
  assert.strictEqual(res.nonTrunkAt12, true, 'ply >= 10 must never be classified as trunk');
});

test('POS_M.mv check, move-change invalidation, legacy Scotch cleanup, shaky override, reviewPriority errBoost', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    // 1. isAutoPos rejects mismatched .mv
    const l = ALL.find(isQueueLine);
    const pk = l.keys[0];
    POS_M[pk] = { ok: 4, last: now - DAY, bad: 0, S: 20, mv: 'a2-a3' };
    const autoMismatch = isAutoPos(pk, now, l.moves[0]);
    POS_M[pk].mv = moveKeyOf(l.moves[0]);
    const autoMatch = isAutoPos(pk, now, l.moves[0]);

    // 2. syncSrsOnLineMoveChange clears POS_M at diverging move
    const oldM = '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.O-O-O';
    const newM = '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 d6 7.Qe2 Nf6 8.Be3 O-O 9.f3';
    const oldC = compile({ id: 'o', n: 'o', m: oldM });
    const divPk = oldC.keys[16];
    POS_M[divPk] = { ok: 5, last: now - DAY, bad: 0, S: 25 };
    POS_ERR[divPk] = { streak: 0, lastOk: 0, moves: { f3: { cnt: 2, last: now, first: now } } };
    syncSrsOnLineMoveChange('tmp_move_chg', oldM, newM, false);
    const divPosMCleared = !POS_M[divPk];
    const divErrCleared = !(POS_ERR[divPk] && POS_ERR[divPk].moves && POS_ERR[divPk].moves.f3);

    // 3. seedPosM clears keyless legacy Scotch diverged posKeys when ST has sc_ record
    delete POS_M._m33ScReconciled;
    ST['sc_potter_a5'] = { reps: 2, ivl: 2, due: now + DAY, state: 'review', seen: 1, S: 2, D: 5 };
    const scKey = LEGACY_SC_DIVERGED_KEYS[0];
    POS_M[scKey] = { ok: 4, last: now - DAY, bad: 0, S: 15 };
    seedPosM();
    const legacyCleared = !POS_M[scKey] && POS_M._m33ScReconciled === 1;

    // 4. overrideLastGrade('shaky') clears retryQ & spotOnly
    S.retryQ = [l.id]; S.retryPly[l.id] = 2; S.retryLeft[l.id] = 1; S.spotOnly.add(l.id);
    S.lastFinish = { mode: 'drill', line: l, before: { state: 'review', ivl: 5, S: 5, D: 5, ease: 2.5, lastRev: now - 6*DAY, reps: 3, lapses: 0, prevIvl: 0, step: 0, due: now - DAY, s: 2, leech: 0 }, revlogIdx: null };
    overrideLastGrade('shaky', { now });
    const shakyCleared = !S.retryQ.includes(l.id) && !S.spotOnly.has(l.id) && S.retryPly[l.id] === undefined && S.retryLeft[l.id] === undefined;

    // 5. reviewPriority boosts lines with fresh POS_ERR
    const l2 = ALL.filter(isQueueLine)[1];
    ST[l2.id] = { reps: 3, ivl: 5, due: now - DAY, lastRev: now - 6*DAY, state: 'review', S: 5, D: 5, lapses: 0, seen: 1 };
    const priClean = reviewPriority(l2, now);
    POS_ERR[l2.keys[2]] = { streak: 0, lastOk: 0, moves: { a3: { cnt: 1, last: now - 1000, first: now - 1000 } } };
    const priErr = reviewPriority(l2, now);
    return { autoMismatch, autoMatch, divPosMCleared, divErrCleared, legacyCleared, shakyCleared, priBoosted: priErr > priClean + 0.5 };
  })()`);
  assert.strictEqual(res.autoMismatch, false);
  assert.strictEqual(res.autoMatch, true);
  assert.strictEqual(res.divPosMCleared, true);
  assert.strictEqual(res.divErrCleared, true);
  assert.strictEqual(res.legacyCleared, true);
  assert.strictEqual(res.shakyCleared, true);
  assert.strictEqual(res.priBoosted, true);
});

test('Drill Subtree scopes tabLines/pickLine/retryScopeLines & Core-only PGN + clean repertoire.js export', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    S.tab = tabIndexForGid('sc');
    S.subtreeFilter = { path: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Bc5'], label: '4.Nxd4 Bc5', side: 'w' };
    const subLines = tabLines(S.tab);
    const allMatch = subLines.length >= 10 && subLines.every(l => l.sans[7] === 'Bc5' && l.gid === 'sc');
    const pickedOk = [];
    for (let i = 0; i < 10; i++) { const p = pickLine(Date.now()); pickedOk.push(!!p && passSubtree(p)); }
    const retryOk = retryScopeLines(S.tab).every(passSubtree);
    clearSubtreeFilter();

    // Core-only PGN excludes traps & alts
    const scGrp = getEffectiveData().find(g => g.id === 'sc');
    const pgnFull = exportToPGN([scGrp], 'tree', { coreOnly: false });
    const pgnCore = exportToPGN([scGrp], 'tree', { coreOnly: true });
    const hasTrapFull = pgnFull.includes('Trap 6...Qg6');
    const hasTrapCore = pgnCore.includes('Trap 6...Qg6');

    // #dlRepJsBtn outputs pure window.DATA = [...];\n
    let repJs = '';
    const origDl = downloadFile;
    window.downloadFile = async (_fn, content) => { repJs = content; return true; };
    $('dlRepJsBtn').click();
    window.downloadFile = origDl;
    const cleanHeader = repJs.startsWith('window.DATA = [') && !repJs.includes('LEGACY_MAP') && !repJs.includes('__DATA_START__');
    const parses = JSON.parse(repJs.slice('window.DATA = '.length).replace(/;\\s*$/, '')).length === DATA.length;

    return { subCount: subLines.length, allMatch, allPickedOk: pickedOk.every(Boolean), retryOk, hasTrapFull, hasTrapCore, cleanHeader, parses };
  })()`);
  assert.strictEqual(res.allMatch, true, 'expected >=10 Potter lines matching subtree, got ' + res.subCount);
  assert.strictEqual(res.allPickedOk, true);
  assert.strictEqual(res.retryOk, true);
  assert.strictEqual(res.hasTrapFull, true);
  assert.strictEqual(res.hasTrapCore, false, 'coreOnly PGN export must exclude trap lines');
  assert.strictEqual(res.cleanHeader, true, '#dlRepJsBtn must output clean pure window.DATA');
  assert.strictEqual(res.parses, true);
});

console.log('\n=== 5. Feature 3 New-Line Pacing & Lichess GAME_SCAN Upgrade ===');

test('Feature 3 newPool: 50/50 W/B balance, 2:1 Focus (sc/dr) vs non-focused LRS rotation, prefs & restart guard', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const defNaraFocus = S.focusGids.slice();
    ST = {}; POS_M = {}; GAME_SCAN = null; S.tab = 0; S.sel = 'random';
    S.newRot = { lastSide: '', focusStreak: { w: 0, b: 0 }, recentNewGids: [], lastLineId: '' };
    DAILY_STAT.snap = null; S.maxRevDay = 0;
    const picks = [];
    for (let i = 0; i < 12; i++) {
      const pool = tabLines(0).filter(isNew);
      const l = pickNewLine(pool, true, Date.now());
      picks.push({ id: l.id, gid: l.gid, side: l.side, focused: S.focusGids.includes(l.gid) });
      noteNewLineRotation(l);
      ST[l.id] = { reps: 1, ivl: 1, due: Date.now() + DAY, state: 'review', seen: 1, S: 1, D: 5 };
    }
    const wPicks = picks.filter(p => p.side === 'w');
    const bPicks = picks.filter(p => p.side === 'b');
    const alternating = picks.every((p, i) => p.side === (i % 2 === 0 ? 'w' : 'b'));
    const wFocusPattern = wPicks.map(p => p.focused); // [T, T, F, T, T, F]
    const bFocusPattern = bPicks.map(p => p.focused); // [T, T, F, T, T, F]
    const wOtherGids = wPicks.filter(p => !p.focused).map(p => p.gid);

    // Restart of same line does NOT skew focusStreak or lastSide
    const beforeRot = JSON.stringify(S.newRot);
    const sameL = ALL.find(l => l.id === S.newRot.lastLineId);
    S.sel = 'random'; S.mode = 'drill'; S.line = sameL;
    delete ST[sameL.id];
    startLine(false);
    const rotAfterSameRestart = JSON.stringify(S.newRot);

    // Explicit empty focusGids persists across savePrefs/loadPrefsForProfile
    S.focusGids = [];
    savePrefs();
    loadPrefsForProfile();
    const emptyFocusPersisted = Array.isArray(S.focusGids) && S.focusGids.length === 0;

    // yatta profile defaults to empty focusGids
    switchProfile('yatta');
    const yattaFocus = S.focusGids.slice();
    switchProfile('nara');

    return {
      defNaraFocus, alternating,
      wCount: wPicks.length, bCount: bPicks.length,
      wFocusPattern, bFocusPattern, wOtherGids,
      restartNoSkew: beforeRot === rotAfterSameRestart,
      emptyFocusPersisted, yattaFocus
    };
  })()`);
  assert.deepStrictEqual(Array.from(res.defNaraFocus), ['sc', 'dr'], 'nara default focusGids must be [sc, dr]');
  assert.strictEqual(res.alternating, true, '12 mixed draws must alternate W/B strictly');
  assert.strictEqual(res.wCount, 6);
  assert.strictEqual(res.bCount, 6);
  assert.deepStrictEqual(Array.from(res.wFocusPattern), [true, true, false, true, true, false], 'White must follow 2:1 Focus:Other');
  assert.deepStrictEqual(Array.from(res.bFocusPattern), [true, true, false, true, true, false], 'Black must follow 2:1 Focus:Other');
  assert.notStrictEqual(res.wOtherGids[0], res.wOtherGids[1], 'Non-focused White gids must rotate LRS');
  assert.strictEqual(res.restartNoSkew, true, 'Restarting same intro line must not double-count rotation');
  assert.strictEqual(res.emptyFocusPersisted, true, 'Explicit empty focusGids [] must persist');
  assert.deepStrictEqual(Array.from(res.yattaFocus), [], 'yatta default focusGids must be []');
});

test('Feature 3 newPool: blended Unseen Book Hit urgency vs trunk-first (firstUnmasteredPly + hubFanout) + short tie-break', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    ST = {}; POS_M = {}; GAME_SCAN = null;
    const scLines = ALL.filter(l => l.gid === 'sc' && isQueueLine(l));
    // 1. Trunk-first + short tie-break without GAME_SCAN
    const baseSorted = scLines.slice().sort((a, b) => compareNewLines(a, b, now));
    const topBase = baseSorted[0];
    const topScore = scoreNewLineInGid(topBase, now);

    // 2. Mastering early user plies on topBase pushes its firstUnmasteredPly deeper so an earlier-unmastered line wins
    const otherLine = scLines.find(l => l.id !== topBase.id && l.keys[0] === topBase.keys[0] && l.moves[0].to === topBase.moves[0].to && l.keys[6] !== topBase.keys[6]);
    // Mark ONLY topBase's unique user plies (0, 2, 4, 6) mastered with matching mv where otherLine differs at ply 6
    [0, 2, 4].forEach(p => { POS_M[topBase.keys[p]] = { ok: 5, last: now - DAY, bad: 0, S: 25, mv: moveKeyOf(topBase.moves[p]) }; });
    const sTop0 = scoreNewLineInGid(topBase, now);
    // Also master ply 6 of topBase only -> topBase.firstUnmasteredPly becomes >= 8 while otherLine stays 6
    POS_M[topBase.keys[6]] = { ok: 5, last: now - DAY, bad: 0, S: 25, mv: moveKeyOf(topBase.moves[6]) };
    const sTopAfter = scoreNewLineInGid(topBase, now);
    const sOtherAfter = scoreNewLineInGid(otherLine, now);
    const earlierPlyWins = compareNewLines(otherLine, topBase, now) < 0;

    // 3. Urgent Unseen Book Hit beats non-urgent lines (even shorter/earlier-ply ones), and higher score wins among urgents
    POS_M = {};
    const deepA = scLines.find(l => l.moves.length >= 19);
    const deepB = scLines.find(l => l.moves.length >= 19 && l.id !== deepA.id);
    const shortLine = scLines.find(l => l.moves.length <= 9);
    GAME_SCAN = {
      unseenByLineId: new Map([
        [deepA.id, { count: 2, urgent: true, score: 2.1, lastTs: now, dev: 16, pk: deepA.keys[16] }],
        [deepB.id, { count: 3, urgent: true, score: 3.4, lastTs: now, dev: 16, pk: deepB.keys[16] }]
      ])
    };
    const urgentPick = pickNewLine([shortLine, deepA, deepB], false, now);

    // 4. Non-urgent 1-off unseen hit does NOT jump ahead of higher-fanout trunk, only breaks ties
    const narrowLine = scLines.find(l => scoreNewLineInGid(l, now).hubFanout < topScore.hubFanout);
    GAME_SCAN = {
      unseenByLineId: new Map([
        [narrowLine.id, { count: 1, urgent: false, score: 0.2, lastTs: now, dev: 18, pk: narrowLine.keys[narrowLine.keys.length - 1] }]
      ])
    };
    const nonUrgentBeatsTrunk = compareNewLines(narrowLine, topBase, now) < 0;

    // 5. Same firstUnmasteredPly & same hubFanout -> non-urgent hit wins over non-hit; otherwise shorter wins
    const scoreTie = new Map([
      ['x_long',  { hit: null, urgent: false, hitScore: 0, firstUnmasteredPly: 6, hubFanout: 10, len: 18 }],
      ['x_short', { hit: null, urgent: false, hitScore: 0, firstUnmasteredPly: 6, hubFanout: 10, len: 11 }],
      ['x_hit',   { hit: { urgent: false }, urgent: false, hitScore: 0.2, firstUnmasteredPly: 6, hubFanout: 10, len: 18 }]
    ]);
    const shortWinsTie = compareNewLines({ id: 'x_short' }, { id: 'x_long' }, now, scoreTie) < 0;
    const hitWinsTie = compareNewLines({ id: 'x_hit' }, { id: 'x_short' }, now, scoreTie) < 0;

    return {
      topBaseId: topBase.id, topBaseFan: topScore.hubFanout,
      sTopAfterPly: sTopAfter.firstUnmasteredPly, sOtherAfterPly: sOtherAfter.firstUnmasteredPly,
      earlierPlyWins,
      urgentPickId: urgentPick.id, deepBId: deepB.id,
      nonUrgentBeatsTrunk, shortWinsTie, hitWinsTie
    };
  })()`);
  assert(res.topBaseFan > 0, 'top Scotch line must have positive shared hubFanout');
  assert(res.sTopAfterPly > res.sOtherAfterPly, 'mastering ply 6 must push firstUnmasteredPly deeper');
  assert.strictEqual(res.earlierPlyWins, true, 'earlier firstUnmasteredPly must beat deeper unmastered line');
  assert.strictEqual(res.urgentPickId, res.deepBId, 'higher-score urgent Unseen Book Hit must win over shorter non-urgent and lower-score urgent');
  assert.strictEqual(res.nonUrgentBeatsTrunk, false, 'non-urgent 1-off unseen hit must NOT jump ahead of broader trunk');
  assert.strictEqual(res.shortWinsTie, true, 'shorter line must win tie-break at equal ply & fanout');
  assert.strictEqual(res.hitWinsTie, true, 'non-urgent 1-off unseen hit must beat non-hit at equal ply & fanout');
});

test('Compact GAME_CACHE: parsePgnToCompactGames, 150-game cap, dedup by id, user switch, excluded from encodeSave(), offline rebuildRepertoire()', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const pgn = [
      '[Event "Rated Blitz game"]',
      '[Site "https://lichess.org/AbCd1234"]',
      '[UTCDate "2026.12.26"]',
      '[UTCTime "12:00:00"]',
      '[White "NaraPlayer"]',
      '[Black "OppOne"]',
      '[Result "1-0"]',
      '[BlackElo "1250"]',
      '[TimeControl "300+0"]',
      '',
      '1. e4 { [%clk 0:05:00] } 1... e5 { [%clk 0:05:00] } 2. Nf3 { [%clk 0:04:55.5] } 2... Nc6 { [%clk 0:04:54] } 3. d4 { [%clk 0:04:50] } 1-0',
      '',
      '[Event "Rated Chess960 game"]',
      '[Variant "Chess960"]',
      '[Site "https://lichess.org/Skip960x"]',
      '[White "NaraPlayer"]',
      '[Black "OppTwo"]',
      '[Result "1-0"]',
      '[TimeControl "300+0"]',
      '',
      '1. e4 e5 1-0',
      '',
      '[Event "Casual Rapid game"]',
      '[Site "https://lichess.org/Casual99"]',
      '[UTCDate "2026.12.25"]',
      '[UTCTime "08:30:00"]',
      '[White "OppThree"]',
      '[Black "NaraPlayer"]',
      '[Result "0-1"]',
      '[WhiteElo "1310"]',
      '[TimeControl "600+5"]',
      '',
      '1. e4 c5 2. Nf3 d6 3. d4 cxd4 0-1'
    ].join('\\n');

    const parsed = parsePgnToCompactGames(pgn, 'naraplayer');
    // Build 165 synthetic games with duplicate IDs to verify 150 cap + dedup + clk preference
    const bulk = [];
    const baseTs = Date.UTC(2026, 11, 1, 0, 0, 0);
    for (let i = 0; i < 165; i++) {
      bulk.push({
        id: 'gm_' + i, ts: baseTs + i * 60000, side: 'w', speed: 'blitz', rated: true,
        oppElo: 1200, score: 1, initSec: 300, incSec: 0,
        sans: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'h5', 'Nc3', 'h4'], clk: null
      });
    }
    const m1 = mergeGamesIntoCache(bulk, 'NaraPlayer');
    // Re-merge existing gm_164 WITH clock data + 1 brand-new gm_200
    const m2 = mergeGamesIntoCache([
      { id: 'gm_164', ts: baseTs + 164 * 60000, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 1, initSec: 300, incSec: 0, sans: ['e4', 'e5', 'Nf3', 'Nc6', 'd4'], clk: [300, 300, 290, 290, 250] },
      { id: 'gm_200', ts: baseTs + 200 * 60000, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0, sans: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'h5', 'Nc3', 'h4'], clk: null }
    ], 'naraplayer');
    const keptClkOnDup = !!(GAME_CACHE.games.find(g => g.id === 'gm_164') || {}).clk;
    const newestId = GAME_CACHE.games[0] && GAME_CACHE.games[0].id;
    const oldestId = GAME_CACHE.games[GAME_CACHE.games.length - 1] && GAME_CACHE.games[GAME_CACHE.games.length - 1].id;

    // Flush to localStorage & reload via loadStorage()
    flushDirtyStorageNow();
    const lsRaw = localStorage.getItem(pKey('gameCache'));
    GAME_CACHE = { user: '', games: [], newestTs: 0 };
    loadStorage();
    const reloadedCount = GAME_CACHE.games.length;

    // encodeSave() MUST exclude gameCache
    const enc = encodeSave();
    const decoded = JSON.parse(decodeURIComponent(escape(atob(enc.slice('REPS_V4:'.length)))));
    const hasGameCacheInBackup = Object.prototype.hasOwnProperty.call(decoded, 'gameCache');

    // rebuildRepertoire() auto-reindexes GAME_SCAN offline from GAME_CACHE
    GAME_SCAN = null;
    rebuildRepertoire();
    const autoReindexed = !!(GAME_SCAN && GAME_SCAN.games === 150 && GAME_SCAN.gaps.size >= 1);

    // Switching username replaces cache
    const mSwitch = mergeGamesIntoCache([parsed[0]], 'OtherUser');
    const afterSwitchTotal = GAME_CACHE.games.length;
    const afterSwitchUser = GAME_CACHE.user;

    clearGameCache();
    const clearedOk = GAME_CACHE.games.length === 0 && GAME_SCAN === null;

    return {
      parsedCount: parsed.length,
      p0: { id: parsed[0].id, side: parsed[0].side, speed: parsed[0].speed, rated: parsed[0].rated, oppElo: parsed[0].oppElo, score: parsed[0].score, clkLen: parsed[0].clk && parsed[0].clk.length, clk2: parsed[0].clk && parsed[0].clk[2] },
      p1: { id: parsed[1].id, side: parsed[1].side, speed: parsed[1].speed, rated: parsed[1].rated, oppElo: parsed[1].oppElo, score: parsed[1].score, clkNull: parsed[1].clk === null },
      m1, m2, keptClkOnDup, newestId, oldestId,
      lsSaved: !!lsRaw, reloadedCount, hasGameCacheInBackup, autoReindexed,
      mSwitch, afterSwitchTotal, afterSwitchUser, clearedOk
    };
  })()`);
  assert.strictEqual(res.parsedCount, 2, 'Chess960 game must be skipped, leaving 2 valid games');
  assert.strictEqual(res.p0.id, 'AbCd1234');
  assert.strictEqual(res.p0.side, 'w');
  assert.strictEqual(res.p0.speed, 'blitz');
  assert.strictEqual(res.p0.rated, true);
  assert.strictEqual(res.p0.oppElo, 1250);
  assert.strictEqual(res.p0.score, 1);
  assert.strictEqual(res.p0.clkLen, 5);
  assert.strictEqual(res.p0.clk2, 295.5);
  assert.strictEqual(res.p1.side, 'b');
  assert.strictEqual(res.p1.speed, 'rapid');
  assert.strictEqual(res.p1.rated, false);
  assert.strictEqual(res.p1.clkNull, true);
  assert.strictEqual(res.m1.total, 150, 'cache must cap at 150 games');
  assert.strictEqual(res.m1.added, 150);
  assert.strictEqual(res.m2.total, 150);
  assert.strictEqual(res.m2.added, 1, 'deduping gm_164 must count only 1 added game');
  assert.strictEqual(res.keptClkOnDup, true, 'dedup must prefer entry with clk data');
  assert.strictEqual(res.newestId, 'gm_200');
  assert.strictEqual(res.oldestId, 'gm_16', 'oldest 16 games (gm_0..gm_15) must be evicted');
  assert.strictEqual(res.lsSaved, true);
  assert.strictEqual(res.reloadedCount, 150);
  assert.strictEqual(res.hasGameCacheInBackup, false, 'encodeSave() MUST exclude gameCache');
  assert.strictEqual(res.autoReindexed, true, 'rebuildRepertoire() must offline-reindex GAME_SCAN from GAME_CACHE');
  assert.strictEqual(res.afterSwitchTotal, 1, 'switching username must replace old user cache');
  assert.strictEqual(res.afterSwitchUser, 'OtherUser');
  assert.strictEqual(res.clearedOk, true);
});

test('GAME_SCAN 4-way taxonomy: unseenHits (urgency + score), lapses (+errs), gaps (hubPk + Pain), horizons + strugglingHorizons', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    ST = {}; POS_M = {}; GAP_SKIP = new Set();
    // Mark sc_potter_bb4 studied so ply 8 (5.Nb3) or ply 12 (7.Bb5) becomes a Live Recall Lapse!
    // Line: sc_potter_bb4 = 1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb4+ 6.c3 Be7 7.Bb5
    // Mark ONLY sc_potter_bb4 studied; leave sc_potter_qf6_oo (1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.Nb3 Bb6 6.Nc3 Qf6 7.Qe2 Nge7 8.Be3 O-O 9.O-O-O d6 10.f3) NEW!
    ST['sc_potter_bb4'] = { reps: 3, ivl: 5, ease: 2.5, due: now + 3*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 5, D: 5, lastRev: now - 2*DAY };

    const games = [
      // 1. Live Recall Lapse on studied sc_potter_bb4 at ply 12 (7.Bb5 -> played 7.Bd3), lost
      { id: 'lap1', ts: now - DAY, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0,
        sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb4+','c3','Be7','Bd3','Nf6'], clk: null },
      // 2. Non-urgent Unseen Book Hit on sc_potter_qf6_oo at ply 18 (>14!), count=1, winRate=1.0 (>0.5)
      { id: 'un_nonurg', ts: now - DAY, side: 'w', speed: 'rapid', rated: true, oppElo: 1200, score: 1, initSec: 600, incSec: 0,
        sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb6','Nc3','Qf6','Qe2','Nge7','Be3','O-O','O-O-O','d6','h3','Be6'], clk: null },
      // 3. Urgent Unseen Book Hit by early dev <= 14 (ply 10 on sc_d6_4d6: 1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 d6 5.Nc3 Nf6 6.Bb5 -> played 6.Be2, won)
      { id: 'un_early', ts: now - DAY, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 1, initSec: 300, incSec: 0,
        sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','d6','Nc3','Nf6','Be2','Be7'], clk: null },
      // 4. True Opponent Sideline: 4...h5 (dev=7, gapPly=8), lost twice -> high Pain Score
      { id: 'gap1', ts: now - DAY, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0,
        sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','h5','Nc3','h4'], clk: null },
      { id: 'gap2', ts: now - DAY, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0,
        sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','h5','Nc3','d6'], clk: null },
      // 5. Book Horizon -> Struggling Horizon on sc_3d5 (13 plies, true terminal leaf) lost twice (0/2 = 0% <= 40%)
      { id: 'hor1', ts: now - DAY, side: 'w', speed: 'rapid', rated: true, oppElo: 1200, score: 0, initSec: 600, incSec: 0,
        sans: ['e4','e5','Nf3','Nc6','d4','d5','exd5','Qxd5','Nc3','Bb4','Bd2','Bxc3','Bxc3','exd4','Nxd4'], clk: null },
      { id: 'hor2', ts: now - DAY, side: 'w', speed: 'rapid', rated: true, oppElo: 1200, score: 0, initSec: 600, incSec: 0,
        sans: ['e4','e5','Nf3','Nc6','d4','d5','exd5','Qxd5','Nc3','Bb4','Bd2','Bxc3','Bxc3','Nge7','Be2'], clk: null },
      // 6. Book Horizon -> Healthy (won twice on sc_3qe7_4nc3: 1.e4 e5 2.Nf3 Nc6 3.d4 Qe7 4.Nc3), NOT struggling
      { id: 'hor_ok1', ts: now - DAY, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 1, initSec: 300, incSec: 0,
        sans: ['e4','e5','Nf3','Nc6','d4','Qe7','Nc3','d6','Bb5'], clk: null },
      { id: 'hor_ok2', ts: now - DAY, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 1, initSec: 300, incSec: 0,
        sans: ['e4','e5','Nf3','Nc6','d4','Qe7','Nc3','Nf6','Bb5'], clk: null }
    ];

    const scan = analyzeGames(games, 'nara', { speeds: ['blitz','rapid','classical'], ratedOnly: false });
    // Also test urgent trigger by count>=2 and winRate<=0.5 at ply 18 (>14)
    const scanUrgLoss = analyzeGames([{
      id: 'un_loss', ts: now - DAY, side: 'w', speed: 'rapid', rated: true, oppElo: 1200, score: 0, initSec: 600, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb6','Nc3','Qf6','Qe2','Nge7','Be3','O-O','O-O-O','d6','h3','Be6'], clk: null
    }], 'nara', { speeds: ['blitz','rapid','classical'], ratedOnly: false });
    const scanUrgCnt2 = analyzeGames([
      games[1],
      { ...games[1], id: 'un_nonurg_2' }
    ], 'nara', { speeds: ['blitz','rapid','classical'], ratedOnly: false });

    const lapseEntry = [...scan.lapses.values()][0];
    const unseenArr = [...scan.unseenHits.values()];
    const nonUrg = unseenArr.find(u => u.k === 18);
    const earlyUrg = unseenArr.find(u => u.k === 10);
    const gapEntry = [...scan.gaps.values()][0];
    const scLine = ALL.find(l => l.id === 'sc_potter_bb4');
    const expectedHubPk = scLine.keys[7]; // position after 4.Nxd4 (before opponent's 4...h5)

    return {
      errsAlias: scan.errs === scan.lapses,
      lapseCount: scan.lapses.size,
      lapseLineId: lapseEntry && lapseEntry.line && lapseEntry.line.id,
      lapseInPks: !!(lapseEntry && scan.lapsePks.has(lapseEntry.pk)),
      lapseInByLine: !!(lapseEntry && scan.lapseByLineId.has('sc_potter_bb4')),
      nonUrgFlag: nonUrg && nonUrg.urgent,
      earlyUrgFlag: earlyUrg && earlyUrg.urgent,
      urgByLoss: [...scanUrgLoss.unseenHits.values()][0].urgent,
      urgByCnt2: [...scanUrgCnt2.unseenHits.values()][0].urgent,
      unseenByLineHasQf6: scan.unseenByLineId.has('sc_potter_qf6_oo'),
      gapCount: scan.gaps.size,
      gapOppMove: gapEntry && gapEntry.oppMove,
      gapHubMatches: !!(gapEntry && gapEntry.hubPk === expectedHubPk),
      gapPainPos: !!(gapEntry && gapEntry.pain > 1.5),
      hubGapHasHub: !!(gapEntry && scan.hubGapPks.has(expectedHubPk)),
      horizonsCount: scan.horizons.size,
      strugglingIds: scan.strugglingHorizons.map(h => h.lineId),
      fullyCount: scan.fully
    };
  })()`);
  assert.strictEqual(res.errsAlias, true, 'res.errs must alias res.lapses');
  assert.strictEqual(res.lapseCount, 1);
  assert.strictEqual(res.lapseLineId, 'sc_potter_bb4');
  assert.strictEqual(res.lapseInPks, true);
  assert.strictEqual(res.lapseInByLine, true);
  assert.strictEqual(res.nonUrgFlag, false, 'ply 18, count=1, winRate=1.0 must NOT be urgent');
  assert.strictEqual(res.earlyUrgFlag, true, 'dev <= 14 must be urgent');
  assert.strictEqual(res.urgByLoss, true, 'winRate <= 0.50 at ply 18 must be urgent');
  assert.strictEqual(res.urgByCnt2, true, 'count >= 2 at ply 18 must be urgent');
  assert.strictEqual(res.unseenByLineHasQf6, true);
  assert.strictEqual(res.gapCount, 1);
  assert.strictEqual(res.gapOppMove, 'h5');
  assert.strictEqual(res.gapHubMatches, true, 'gap.hubPk must equal in-book keys[dev]');
  assert.strictEqual(res.gapPainPos, true, '2 losses must yield Pain > 1.5');
  assert.strictEqual(res.hubGapHasHub, true);
  assert.strictEqual(res.horizonsCount, 2);
  assert.deepStrictEqual(Array.from(res.strugglingIds), ['sc_3d5'], 'only <=40% over 2+ games belongs in strugglingHorizons');
  assert.strictEqual(res.fullyCount, 4, 'all 4 horizon games stayed cleanly to Core leaf');
});

test('GAME_SCAN: Transposition Recovery, Clock Hesitation thresholds (Blitz/Rapid/Classical/Bullet/ply>12), Blind Spots, Speed/Rated filters', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    ST = {}; POS_M = {}; GAP_SKIP = new Set();

    // 1. Transposition Recovery: 8...d6 (not in Core) -> 9.O-O-O O-O -> returns to sc_potter_qf6_oo at ply 18 (10.f3)!
    const trGame = {
      id: 'tr1', ts: now - DAY, side: 'w', speed: 'rapid', rated: true, oppElo: 1200, score: 1, initSec: 600, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb6','Nc3','Qf6','Qe2','Nge7','Be3','d6','O-O-O','O-O','f3','Be6'],
      clk: null
    };
    const scanTr = analyzeGames([trGame], 'nara', { speeds: ['rapid'], ratedOnly: false });
    const trEntry = [...scanTr.transpositions.values()][0];

    // 2. Clock Hesitations
    // Blitz 300+0 -> thresh = max(36, 12) = 36s: ply 4 thinks 36s (FLAG), ply 6 thinks 35s (NO)
    const blitz300 = {
      id: 'hb300', ts: now, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 1, initSec: 300, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','d6','Nc3','Nf6','Bb5'],
      clk:  [300, 300, 296, 295, 260, 290, 225, 285, 220, 280, 215]
      // ply 2: 300-296=4s; ply 4: 296-260=36s (>=36 FLAG); ply 6: 260-225=35s (<36 NO)
    };
    // Blitz 60+3 (est=180 -> blitz, thresh = max(7.2, 12) = 12s): ply 4 thinks 12s (FLAG), ply 6 thinks 11s (NO)
    const blitzFloor = {
      id: 'hb60', ts: now, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 1, initSec: 60, incSec: 3,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','d6','Nc3','Nf6','Bb5'],
      clk:  [60,  60,  61,  60,  52,  60,  44,  60,  45,  60,  46]
      // ply 4: 61-52+3 = 12s (>=12 FLAG); ply 6: 52-44+3 = 11s (<12 NO)
    };
    // Rapid 600+0 -> thresh = max(90, 45) = 90s: ply 4 thinks 90s (FLAG), ply 6 thinks 89s (NO)
    const rapid600 = {
      id: 'hr600', ts: now, side: 'w', speed: 'rapid', rated: true, oppElo: 1200, score: 1, initSec: 600, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','d6','Nc3','Nf6','Bb5'],
      clk:  [600, 600, 595, 595, 505, 590, 416, 585, 410, 580, 405]
      // ply 4: 595-505=90s (>=90 FLAG); ply 6: 505-416=89s (<90 NO)
    };
    // Rapid 300+5 (est=500 -> rapid, thresh = max(45, 45) = 45s): ply 4 thinks 45s (FLAG), ply 6 thinks 44s (NO)
    const rapidFloor = {
      id: 'hr300', ts: now, side: 'w', speed: 'rapid', rated: true, oppElo: 1200, score: 1, initSec: 300, incSec: 5,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','d6','Nc3','Nf6','Bb5'],
      clk:  [300, 300, 300, 300, 260, 300, 221, 300, 220, 300, 220]
      // ply 4: 300-260+5 = 45s (>=45 FLAG); ply 6: 260-221+5 = 44s (<45 NO)
    };
    // Classical 1800+0 (300s think) & Bullet 60+0 (25s think) -> NEVER flagged!
    const classical30 = {
      id: 'hclass', ts: now, side: 'w', speed: 'classical', rated: true, oppElo: 1200, score: 1, initSec: 1800, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','d6','Nc3','Nf6','Bb5'],
      clk:  [1800, 1800, 1790, 1790, 1490, 1780, 1190, 1770, 1180, 1760, 1170]
    };
    const bullet60 = {
      id: 'hbul', ts: now, side: 'w', speed: 'bullet', rated: true, oppElo: 1200, score: 1, initSec: 60, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','d6','Nc3','Nf6','Bb5'],
      clk:  [60, 60, 58, 58, 30, 55, 10, 50, 8, 45, 5]
    };

    const sB300 = analyzeGames([blitz300], 'nara', { speeds: ['blitz'], ratedOnly: false });
    const sBFloor = analyzeGames([blitzFloor], 'nara', { speeds: ['blitz'], ratedOnly: false });
    const sR600 = analyzeGames([rapid600], 'nara', { speeds: ['rapid'], ratedOnly: false });
    const sRFloor = analyzeGames([rapidFloor], 'nara', { speeds: ['rapid'], ratedOnly: false });
    const sClass = analyzeGames([classical30], 'nara', { speeds: ['classical'], ratedOnly: false });
    const sBul = analyzeGames([bullet60], 'nara', { speeds: ['bullet'], ratedOnly: false });

    // Ply > 12 eligibility: ply 14 (8.Be3 on sc_potter_qf6_oo) thinks 50s in blitz 300+0 -> NOT flagged until isAutoPos!
    const deepLine = ALL.find(l => l.id === 'sc_potter_qf6_oo');
    const deepHesGame = {
      id: 'hdeep', ts: now, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 1, initSec: 300, incSec: 0,
      sans: deepLine.sans.slice(),
      clk:  [300,300,298,298,296,296,294,294,292,292,290,290,288,288,238,286,236,284,234]
      // ply 14: 288 - 238 = 50s (>= 36s), all earlier plies 2s
    };
    const sDeepUnmastered = analyzeGames([deepHesGame], 'nara', { speeds: ['blitz'], ratedOnly: false });
    POS_M[deepLine.keys[14]] = { ok: 5, last: now - DAY, bad: 0, S: 25, mv: moveKeyOf(deepLine.moves[14]) };
    const sDeepAuto = analyzeGames([deepHesGame], 'nara', { speeds: ['blitz'], ratedOnly: false });

    // 3. Mix Blind Spots: inactive Caro-Kann ('ck') + active 'alt' line
    const ckGame = {
      id: 'bs_ck', ts: now, side: 'b', speed: 'blitz', rated: true, oppElo: 1200, score: 0.5, initSec: 300, incSec: 0,
      sans: ['e4','c6','d4','d5','e5','Bf5','Nf3','e6'], clk: null
    };
    const sBsInact = analyzeGames([ckGame], 'nara', { speeds: ['blitz'], ratedOnly: false });
    const ckBs = sBsInact.blindSpots.get('ck');

    // Add an active 'alt' line diverging at ply 2 (1.e4 e5 2.Bc4 Nf6 3.d3 Bc5)
    PATCHES.added.push({ gid: 'sc', id: 'sc_alt_bs_test', n: 'Alt Bishop', m: '1.e4 e5 2.Bc4 Nf6 3.d3 Bc5', k: '', t: 'alt' });
    rebuildRepertoire();
    const altGame = {
      id: 'bs_alt', ts: now, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 1, initSec: 300, incSec: 0,
      sans: ['e4','e5','Bc4','Nf6','d3','Bc5'], clk: null
    };
    const sBsAlt = analyzeGames([altGame], 'nara', { speeds: ['blitz'], ratedOnly: false });
    const altBs = sBsAlt.blindSpots.get('sc');
    PATCHES.added = PATCHES.added.filter(x => x.id !== 'sc_alt_bs_test');
    rebuildRepertoire();

    // 4. Speed & Rated filtering
    const mixGames = [
      { ...blitz300, id: 'f1', speed: 'bullet', rated: true },
      { ...blitz300, id: 'f2', speed: 'blitz', rated: false },
      { ...blitz300, id: 'f3', speed: 'rapid', rated: true },
      { ...blitz300, id: 'f4', speed: '', rated: true } // headerless unknown speed kept
    ];
    const sFilt = analyzeGames(mixGames, 'nara', { speeds: ['blitz', 'rapid'], ratedOnly: true });

    return {
      trGapsCount: scanTr.gaps.size,
      trCount: scanTr.transpositions.size,
      trMovesToReturn: trEntry && trEntry.movesToReturn,
      trReturnPly: trEntry && trEntry.returnPly,
      trReturnSan: trEntry && trEntry.returnSan,
      trLineId: trEntry && trEntry.line && trEntry.line.id,
      b300Plies: [...sB300.hesitations.values()].map(h => h.k),
      bFloorPlies: [...sBFloor.hesitations.values()].map(h => h.k),
      r600Plies: [...sR600.hesitations.values()].map(h => h.k),
      rFloorPlies: [...sRFloor.hesitations.values()].map(h => h.k),
      classHes: sClass.hesitations.size,
      bulHes: sBul.hesitations.size,
      deepUnmasteredHes: sDeepUnmastered.hesitations.size,
      deepAutoHes: [...sDeepAuto.hesitations.values()].map(h => h.k),
      ckBsReason: ckBs && ckBs.reason,
      ckBsDepth: ckBs && ckBs.maxDepth,
      ckBsNoLapse: sBsInact.lapses.size === 0,
      altBsReason: altBs && altBs.reason,
      filtMatched: sFilt.games,
      filtOut: sFilt.filteredOut
    };
  })()`);
  assert.strictEqual(res.trGapsCount, 0, 'Transposition must NOT be classified as a True Opponent Sideline gap');
  assert.strictEqual(res.trCount, 1);
  assert.strictEqual(res.trMovesToReturn, 2);
  assert.strictEqual(res.trReturnPly, 18);
  assert.strictEqual(res.trReturnSan, 'f3');
  assert.strictEqual(res.trLineId, 'sc_potter_qf6_oo');
  assert.deepStrictEqual(Array.from(res.b300Plies), [4], 'Blitz 300+0 must flag 36s (ply 4) and ignore 35s (ply 6)');
  assert.deepStrictEqual(Array.from(res.bFloorPlies), [4], 'Blitz 12s floor must flag 12s and ignore 11s');
  assert.deepStrictEqual(Array.from(res.r600Plies), [4], 'Rapid 600+0 must flag 90s and ignore 89s');
  assert.deepStrictEqual(Array.from(res.rFloorPlies), [4], 'Rapid 45s floor must flag 45s and ignore 44s');
  assert.strictEqual(res.classHes, 0, 'Classical (>=30m) must NEVER be flagged in hesitations');
  assert.strictEqual(res.bulHes, 0, 'Bullet must NEVER be flagged in hesitations');
  assert.strictEqual(res.deepUnmasteredHes, 0, 'ply > 12 unmastered must NOT be flagged');
  assert.deepStrictEqual(Array.from(res.deepAutoHes), [14], 'ply > 12 with isAutoPos MUST be flagged');
  assert.strictEqual(res.ckBsReason, 'inactive');
  assert(res.ckBsDepth >= 6);
  assert.strictEqual(res.ckBsNoLapse, true, 'Blind spot must not pollute Dragon lapses');
  assert.strictEqual(res.altBsReason, 'alt');
  assert.strictEqual(res.filtMatched, 2, 'rapid rated + unknown-speed rated should pass filter');
  assert.strictEqual(res.filtOut, 2, 'bullet + casual blitz must be filtered out');
});

test('Soft SRS coupling: reviewPriority boosts, Smart auto-skip suppression, zero ST/POS_M mutation, Live Spot Drill, XSS', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    ST = {}; POS_M = {}; POS_ERR = {}; GAP_SKIP = new Set();
    const lLap = ALL.find(l => l.id === 'sc_potter_bb4');
    const lGap = ALL.find(l => l.id === 'sc_d6_4d6');
    const lPlain = ALL.find(l => l.gid === 'dr' && isQueueLine(l));
    const lRelearn = ALL.find(l => l.gid === 'qg' && isQueueLine(l));

    const makeDue = () => ({ reps: 3, ivl: 8, ease: 2.5, due: now - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 8, D: 5, lastRev: now - 9*DAY });
    ST[lLap.id] = makeDue();
    ST[lGap.id] = makeDue();
    ST[lPlain.id] = makeDue();
    ST[lRelearn.id] = { reps: 3, ivl: 10/1440, ease: 2.5, due: now - 5*MIN, lapses: 1, s: 0, state: 'relearning', step: 0, seen: 1, S: 2, D: 6, lastRev: now - 15*MIN };

    // Master all user plies of lLap in POS_M (up to penultimate user ply)
    const upLap = getUserTurnPlies(lLap);
    upLap.slice(0, -1).forEach(p => {
      POS_M[lLap.keys[p]] = { ok: 5, last: now - DAY, bad: 0, S: 25, mv: moveKeyOf(lLap.moves[p]) };
    });

    const stSnapBefore = JSON.stringify(ST);
    const posMSnapBefore = JSON.stringify(POS_M);

    GAME_SCAN = null;
    const priLapBase = reviewPriority(lLap, now);
    const priGapBase = reviewPriority(lGap, now);

    // Local opponent gap on lLap (6.c3 a5, fan=1) + broad trunk gap on lGap (4.Nxd4 h5, fan>50)
    const gLapse = { id: 's1', ts: now - DAY, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Be3','Bb6'],
      clk:  [300, 300, 298, 298, 250, 295, 248, 292, 245, 290] }; // ply 4 think=48s (>=36 hes), ply 8 lapse (5.Be3 vs 5.Nb3)
    const gLocalGap = { id: 's2', ts: now - DAY, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb4','c3','a5','cxb4'], clk: null };
    const gBroadGap = { id: 's3', ts: now - DAY, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','h5','Nc3','h4'], clk: null };

    // First verify pure lapse boost without gap hub
    GAME_SCAN = analyzeGames([gLapse], 'nara', { speeds: ['blitz'], ratedOnly: false });
    const priLapOnly = reviewPriority(lLap, now);

    // Verify broad trunk gap tapers to <= 0.55 on lGap
    GAME_SCAN = analyzeGames([gBroadGap], 'nara', { speeds: ['blitz'], ratedOnly: false });
    const priBroadGap = reviewPriority(lGap, now);

    // Now verify combined lapse + local hubGapPks (fan=1 -> full 0.9..1.8 boost)
    GAME_SCAN = analyzeGames([gLapse, gLocalGap], 'nara', { speeds: ['blitz'], ratedOnly: false });
    const priLapAfter = reviewPriority(lLap, now);
    const priGapAfter = reviewPriority(lLap, now) - (priLapOnly - priLapBase);
    const priPlainAfter = reviewPriority(lPlain, now);
    const priRelearnAfter = reviewPriority(lRelearn, now);

    // Smart auto-skip suppression at lapse ply 8 (even though POS_M is Automatic!)
    S.mode = 'drill'; S.startMode = 'smart'; S.sel = lLap.id; S.line = lLap; S.forceFullOnce = false;
    S.gmFilter.pauseSkipOnHes = false;
    startLine(false);
    const autoToLapse = S.autoTo;
    const reasonLapse = S.startReason;

    // Now enable pauseSkipOnHes -> must stop earlier at ply 4 (hesitation)!
    S.gmFilter.pauseSkipOnHes = true;
    startLine(false);
    const autoToHes = S.autoTo;
    const reasonHes = S.startReason;

    // Subtree Smart jump must also NOT skip past blocked ply 4
    S.subtreeFilter = { path: lLap.sans.slice(0, 10), label: 'sub', side: 'w' };
    startLine(false);
    const autoToSubtree = S.autoTo;
    S.subtreeFilter = null;

    // Zero ST / POS_M mutation invariant
    const stUnchanged = JSON.stringify(ST) === stSnapBefore;
    const posMUnchanged = JSON.stringify(POS_M) === posMSnapBefore;

    // toggleSpotDrill(true, 'live') & 'live+hes'
    S.gmFilter.spotIncludeHes = false;
    toggleSpotDrill(true, 'live');
    const liveOnlyCount = S.spotTotal;
    const liveScope = S.spotScopeLabel;
    toggleSpotDrill(false);
    toggleSpotDrill(true, 'live+hes');
    const liveHesCount = S.spotTotal;
    toggleSpotDrill(false);

    // Empty live spot drill friendly message
    const savedScan = GAME_SCAN;
    GAME_SCAN = { lapses: new Map(), hesitations: new Map() };
    toggleSpotDrill(true, 'live');
    const emptySpotActive = S.spotDrill;
    const emptySpotMsg = $('msg').textContent;

    // XSS check in renderGameScan with malicious syncNote & line name
    GAME_SCAN = savedScan;
    const origName = lLap.n;
    lLap.n = '<img src=x onerror=alert(1)>';
    renderGameScan('<img src=x onerror=alert(2)>');
    const gmOutHtml = $('gmOut').innerHTML;
    lLap.n = origName;

    return {
      lapOnlyDelta: priLapOnly - priLapBase,
      lapStackedDelta: priLapAfter - priLapBase,
      gapDelta: priGapAfter - priLapBase,
      broadGapDelta: priBroadGap - priGapBase,
      relearnAboveAll: priRelearnAfter >= 115 && priRelearnAfter > priLapAfter && priRelearnAfter > priGapAfter,
      plainUnboosted: priPlainAfter < priGapAfter,
      autoToLapse, reasonLapse,
      autoToHes, reasonHes,
      autoToSubtree,
      stUnchanged, posMUnchanged,
      liveOnlyCount, liveScope, liveHesCount,
      emptySpotActive, emptySpotMsg,
      gmOutHasRawImg: gmOutHtml.includes('<img src=x'),
      gmOutHasEscaped: gmOutHtml.includes('&lt;img src=x')
    };
  })()`);
  assert(Math.abs(res.lapOnlyDelta - 3.0) < 0.05, 'pure lapse boost (count=1) expected 3.0, got ' + res.lapOnlyDelta);
  assert(res.gapDelta >= 0.9 && res.gapDelta <= 1.85, 'local hubGapPks boost expected in [0.9, 1.8], got ' + res.gapDelta);
  assert(res.broadGapDelta <= 0.55 && res.broadGapDelta >= 0.39, 'broad trunk hubGapPks must taper to <= 0.55, got ' + res.broadGapDelta);
  assert(Math.abs(res.lapStackedDelta - (res.lapOnlyDelta + res.gapDelta)) < 0.05, 'lapse + hubGapPks should stack cleanly');
  assert.strictEqual(res.relearnAboveAll, true, 'overdue relearn tier must remain strictly above boosted reviews');
  assert.strictEqual(res.plainUnboosted, true);
  assert.strictEqual(res.autoToLapse, 7, 'Smart skip must stop right before blocked lapse ply 8 (autoTo=7)');
  assert(res.reasonLapse.includes('live spot (m5)'), 'reason must cite live spot m5: ' + res.reasonLapse);
  assert.strictEqual(res.autoToHes, 3, 'With pauseSkipOnHes=true, Smart skip must stop before hesitation ply 4 (autoTo=3)');
  assert(res.reasonHes.includes('live spot (m3)'), 'reason must cite live spot m3: ' + res.reasonHes);
  assert.strictEqual(res.autoToSubtree, 3, 'Subtree Smart jump must NOT skip past blocked live ply 4');
  assert.strictEqual(res.stUnchanged, true, 'GAME_SCAN coupling MUST NEVER mutate ST');
  assert.strictEqual(res.posMUnchanged, true, 'GAME_SCAN coupling MUST NEVER mutate POS_M');
  assert.strictEqual(res.liveOnlyCount, 1);
  assert.strictEqual(res.liveScope, 'Live Mistakes');
  assert.strictEqual(res.liveHesCount, 2, 'live+hes must queue lapse + hesitation');
  assert.strictEqual(res.emptySpotActive, false);
  assert.strictEqual(res.emptySpotMsg, '🎉 No live-game mistakes to spot drill!');
  assert.strictEqual(res.gmOutHasRawImg, false, 'renderGameScan must escape all dynamic HTML');
  assert.strictEqual(res.gmOutHasEscaped, true);
});

test('Unified Dragon (87 lines: 43 Unified Open + 18 compatible Open + 26 Anti-Sicilians): 0 conflicts, valid blueprints & legacy POS_M cleanup', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const dr = DATA.find(g => g.id === 'dr');
    const drCompiled = ALL.filter(l => l.gid === 'dr');
    const traps = drCompiled.filter(l => l.t === 'trap' || l.k === 'p').map(l => l.id).sort();
    const coreCount = drCompiled.filter(l => (l.t || (l.k === 'p' ? 'trap' : 'core')) === 'core').length;
    const altsCount = drCompiled.filter(l => l.t === 'alt').length;
    const oddPlyCount = drCompiled.filter(l => l.moves.length % 2 !== 0).length;
    const missingPCount = drCompiled.filter(l => !l.i || !l.p || !l.p.st || !l.p.g || !l.p.b || !l.p.r || !l.p.w || !Array.isArray(l.p.a) || !l.p.a.length).length;
    const arrowRe = /^([gbr]:[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/;
    const badArrows = [];
    drCompiled.forEach(l => (l.p && l.p.a || []).forEach(a => { if (!arrowRe.test(a)) badArrows.push(l.id + ':' + a); }));

    const yug9ooo = drCompiled.find(l => l.id === 'dr_yug_9ooo');
    const antiIds = [
      'dr_alapin','dr_alapin_5cxd4','dr_alapin_5qxd4','dr_alapin_4bc4','dr_alapin_3d3','dr_alapin_3d4','dr_alapin_7exd6','dr_delayed_alapin',
      'dr_closed','dr_closed_6f4','dr_closed_3nf3','dr_closed_3bb5','dr_grand_prix','dr_gp_5bb5','dr_2f4','dr_wing_2b4','dr_kia',
      'dr_moscow','dr_moscow_5c4','dr_morra','dr_bowdler','dr_bowdler_3nf3','dr_bowdler_3d3','dr_bowdler_3qe2','dr_3qxd4','dr_3bc4'
    ];
    const allAntiKept = antiIds.every(id => drCompiled.some(l => l.id === id));
    const removedOldIds = [
      'dr_yug_9bc4','dr_yug_12kb1','dr_yug_12bh6','dr_yug_10h4','dr_yug_10h4_bg5','dr_yug_10h4_bh6',
      'dr_yug_9bc4_10bb3','dr_yug_9bc4_12g4','dr_yug_8bc4','dr_yug_9ooo_10nxc6','dr_yug_9ooo_10kb1',
      'dr_yug_9ooo_10qe1','dr_class_be2','dr_class_8nb3','dr_6be3_7be2','dr_levenfish_f4',
      'dr_fianchetto_g3','dr_fian_9nxc6','dr_6bg5','dr_4qxd4'
    ];
    const noneOldPresent = removedOldIds.every(id => !drCompiled.some(l => l.id === id));
    const mustMatchMoves = [
      '11.Bb3 Nxd4 12.Bxd4 b5',
      '12.Qxd4 Ng4',
      '10.h4 Rc8',
      '10.f4 Rc8',
      '14.Be2 Ng4',
      '6.g3 Nc6',
      '6.Bg5 Bg7 7.Qd2 Nc6',
      '4.Qxd4 Nf6'
    ];
    const allKeyBranches = mustMatchMoves.every(frag => drCompiled.some(l => l.m.includes(frag)));

    // Test one-time legacy Dragon POS_M cleanup
    const now = Date.now();
    const divergedKey = '2rq1rk1/pp1bppbp/2np1np1/8/3NP3/1BN1BP2/PPPQ2PP/2KR3R b -';
    const keepKeyWithMv = 'r2q1rk1/pp1bppbp/2np1np1/8/2BNP2P/2N1BP2/PPPQ2P1/R3K2R b KQ';
    const keepMv = (typeof CORE_PK_MV !== 'undefined' && CORE_PK_MV) ? (CORE_PK_MV.get('b|' + keepKeyWithMv) || CORE_PK_MV.get('w|' + keepKeyWithMv) || '') : '';
    const bogusKey = ALL.find(l => l.gid === 'dr' && tierOf(l) === 'core' && l.keys && l.keys[3]).keys[3];
    ST = { dr_yug_9bc4: { reps: 3, ivl: 5, ease: 2.5, due: now + DAY, lapses: 0, state: 'review' } };
    POS_M = {
      [divergedKey]: { ok: 4, last: now - DAY, bad: 0, S: 12 },
      [keepKeyWithMv]: { ok: 4, last: now - DAY, bad: 0, S: 12, mv: keepMv },
      [bogusKey]: { ok: 4, last: now - DAY, bad: 0, S: 12, mv: 'c8c8' }
    };
    seedPosM();
    const divergedCleared = !POS_M[divergedKey];
    const mvPreserved = !!(keepMv && POS_M[keepKeyWithMv] && POS_M[keepKeyWithMv].mv === keepMv);
    const bogusPurged = !POS_M[bogusKey] && POS_M._m38CoreReconciled === 1;
    const flagSet = POS_M._m33DrReconciled === 1;

    return {
      count: dr.lines.length,
      compiledCount: drCompiled.length,
      coreCount,
      traps,
      altsCount,
      oddPlyCount,
      missingPCount,
      badArrows,
      yug9oooOk: !!(yug9ooo && yug9ooo.moves.length === 34 && yug9ooo.m.endsWith('17.g5 h5')),
      allAntiKept,
      noneOldPresent,
      allKeyBranches,
      divergedCleared,
      mvPreserved,
      bogusPurged,
      flagSet
    };
  })()`);
  assert.strictEqual(res.count, 87);
  assert.strictEqual(res.compiledCount, 87);
  assert.strictEqual(res.coreCount, 85);
  assert.deepStrictEqual(Array.from(res.traps), ['dr_alapin_3d4', 'dr_trap_ng4']);
  assert.strictEqual(res.altsCount, 0);
  assert.strictEqual(res.oddPlyCount, 0);
  assert.strictEqual(res.missingPCount, 0);
  assert.strictEqual(res.badArrows.length, 0, 'bad arrows: ' + res.badArrows.join(','));
  assert.strictEqual(res.yug9oooOk, true, 'dr_yug_9ooo must be 34p ending 17.g5 h5');
  assert.strictEqual(res.allAntiKept, true, 'all 26 Anti-Sicilian IDs must be preserved');
  assert.strictEqual(res.noneOldPresent, true, 'all 20 replaced/diverged dr IDs must be removed');
  assert.strictEqual(res.allKeyBranches, true, 'all key Unified Dragon branches must be present');
  assert.strictEqual(res.divergedCleared, true, 'seedPosM must clear keyless diverged Dragon POS_M entry');
  assert.strictEqual(res.mvPreserved, true, 'seedPosM must preserve POS_M entry with matching Core .mv');
  assert.strictEqual(res.bogusPurged, true, 'seedPosM must purge conflicting .mv under _m38CoreReconciled');
  assert.strictEqual(res.flagSet, true, 'seedPosM must set _m33DrReconciled = 1');
});

test('Expanded Italian (55 lines: 49 Core + 4 Traps + 2 Evans Alts): 0 conflicts, 0 stubs, valid blueprints & preserved IDs', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const it = DATA.find(g => g.id === 'it');
    const itCompiled = ALL.filter(l => l.gid === 'it');
    const traps = itCompiled.filter(l => l.t === 'trap' || l.k === 'p').map(l => l.id).sort();
    const alts = itCompiled.filter(l => l.t === 'alt').map(l => l.id).sort();
    const coreCount = itCompiled.filter(l => (l.t || (l.k === 'p' ? 'trap' : 'core')) === 'core').length;
    const errCount = itCompiled.filter(l => l.err).length;
    const evenPlyCount = itCompiled.filter(l => l.moves.length % 2 === 0).length;
    const missingPCount = itCompiled.filter(l => !l.i || !l.p || !l.p.st || !l.p.g || !l.p.b || !l.p.r || !l.p.w || !Array.isArray(l.p.a) || !l.p.a.length).length;
    const hasC = itCompiled.filter(l => l.c !== undefined).length;
    const arrowRe = /^([gbr]:[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/;
    const badArrows = [];
    itCompiled.forEach(l => (l.p && l.p.a || []).forEach(a => { if (!arrowRe.test(a)) badArrows.push(l.id + ':' + a); }));

    const l5oo = itCompiled.find(l => l.id === 'it_5oo_d6');
    const l6oo = itCompiled.find(l => l.id === 'it_pianissimo_6oo');
    const l7f6 = itCompiled.find(l => l.id === 'it_2k_d5_7f6');
    const lRous = itCompiled.find(l => l.id === 'it_rousseau_fxe4_oo');
    const expectedNew = [
      'it_pianissimo_10ne7','it_pianissimo_10be6','it_pianissimo_8ng4','it_pianissimo_8bg4','it_pianissimo_8h6',
      'it_pianissimo_6oo','it_pianissimo_6bg4','it_pianissimo_6na5','it_pianissimo_6be6','it_5d5','it_4f5',
      'it_2k_be7_7bg4','it_2k_d5_7f6','it_2k_d5_7qd6','it_2k_d5_6bg4','it_2k_d6_5g6','it_2k_d6_5na5','it_2k_d6_5bg4',
      'it_hungarian_exd4','it_3d6_bg4_h3','it_3d6_nf6','it_3d6_be6','it_3g6_dxc3','it_rousseau_fxe4_oo',
      'it_rousseau_bc5','it_3nd4_core','it_3h6'
    ];
    const allNewPresent = expectedNew.every(id => itCompiled.some(l => l.id === id));

    const checkMix = (gids) => {
      S.activeGids = gids.slice();
      PROFILE_TIERS = {};
      rebuildRepertoire();
      return findActiveConflicts().conflicts.length;
    };
    const itConflicts = checkMix(['it']);
    const yattaConflicts = checkMix(PROFILE_PRESETS.yatta);
    const roundConflicts = checkMix(PROFILE_PRESETS.yatta.concat(ROUND_YATTA_GIDS));
    applyProfilePreset('yatta_starter', { resetTiers: 'preset' });
    rebuildRepertoire();
    const starterConflicts = findActiveConflicts().conflicts.length;

    return {
      count: it.lines.length,
      compiledCount: itCompiled.length,
      coreCount,
      traps,
      alts,
      errCount,
      evenPlyCount,
      missingPCount,
      hasC,
      badArrows,
      allNewPresent,
      l5ooOk: !!(l5oo && l5oo.m.includes('6.O-O d6 7.a4 a6 8.Re1 Ba7 9.h3')),
      l6ooOk: !!(l6oo && l6oo.m.includes('6.O-O O-O 7.a4 a6 8.Re1 Ba7 9.h3')),
      l7f6Ok: !!(l7f6 && l7f6.moves.length === 21 && l7f6.m.endsWith('10.Nxc6 bxc6 11.Nc3')),
      lRousOk: !!(lRous && lRous.moves.length === 15 && lRous.m.endsWith('7.Nc3 d6 8.Bg5')),
      itConflicts,
      yattaConflicts,
      roundConflicts,
      starterConflicts
    };
  })()`);
  assert.strictEqual(res.count, 55);
  assert.strictEqual(res.compiledCount, 55);
  assert.strictEqual(res.coreCount, 49);
  assert.deepStrictEqual(Array.from(res.traps), ['it_3d6_bg4', 'it_blackburne', 'it_blunder_bg4', 'it_rousseau_fxe4']);
  assert.deepStrictEqual(Array.from(res.alts), ['it_evans_ba5', 'it_evans_be7']);
  assert.strictEqual(res.errCount, 0);
  assert.strictEqual(res.evenPlyCount, 0);
  assert.strictEqual(res.missingPCount, 0);
  assert.strictEqual(res.hasC, 0);
  assert.strictEqual(res.badArrows.length, 0, 'bad arrows: ' + res.badArrows.join(','));
  assert.strictEqual(res.allNewPresent, true, 'all 27 new Italian Core IDs must be present');
  assert.strictEqual(res.l5ooOk, true, 'it_5oo_d6 must preserve 7.a4');
  assert.strictEqual(res.l6ooOk, true, 'it_pianissimo_6oo must unify on 7.a4');
  assert.strictEqual(res.l7f6Ok, true, 'it_2k_d5_7f6 must end on 11.Nc3 (21p)');
  assert.strictEqual(res.lRousOk, true, 'it_rousseau_fxe4_oo must end on 8.Bg5 (15p)');
  assert.strictEqual(res.itConflicts, 0);
  assert.strictEqual(res.yattaConflicts, 0);
  assert.strictEqual(res.roundConflicts, 0);
  assert.strictEqual(res.starterConflicts, 0);
});

test('8 SRS audit fixes: spotOnly scoping, shaky guard, branch switch sync, partialTs prePartialD & delay credit, post-game live resolution, 10m POS_ERR, Smart acc, read-only Learn', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    ST = {}; POS_M = {}; POS_ERR = {}; GAME_SCAN = null; GAP_SKIP = new Set();
    S.retryQ = []; S.retryPly = {}; S.retryLeft = {}; S.spotOnly = new Set();

    // Pick suitable queue lines
    const longL = ALL.find(l => isQueueLine(l) && getUserTurnPlies(l).length >= 10);
    const up = getUserTurnPlies(longL);
    const l2 = ALL.find(l => isQueueLine(l) && l.id !== longL.id);
    const l3 = ALL.find(l => isQueueLine(l) && l.id !== longL.id && l.id !== l2.id);
    const l4 = ALL.find(l => isQueueLine(l) && l.id !== longL.id && l.id !== l2.id && l.id !== l3.id);

    // 1. S.spotOnly omitted on again lapse & learning fail; set on review partialConfirm
    ST[longL.id] = { reps: 4, ivl: 12, ease: 2.5, due: now - DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, S: 12, D: 5, lastRev: now - 13*DAY };
    S.mode = 'drill'; S.line = longL; S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.spotDrill = false; S.autoTo = 0; S.isFromRetry = false;
    S.plyMissed = new Set([up[0], up[1]]); S.plyHinted = new Set(); S.plyFailCnt = { [up[0]]: 1, [up[1]]: 1 }; S.plyHintLevel = {};
    S.mistakes = 2; S.usedHint = false; S.ply = longL.moves.length; S.moveTimes = [];
    finish();
    const againNotSpotOnly = S.retryQ.includes(longL.id) && !S.spotOnly.has(longL.id);
    // Retrying that failed line must hit gradeAnki(fromRetry:true) -> retryCleared and reset due = now+10m
    S.done = false; S.graded = false; S.isFromRetry = true; S.plyMissed = new Set(); S.plyHinted = new Set(); S.plyFailCnt = {}; S.plyHintLevel = {}; S.mistakes = 0; S.ply = longL.moves.length;
    finish();
    const retryHitCleared = !!(S.lastFinish && S.lastFinish.mode === 'drill' && S.lastFinish.res && S.lastFinish.res.retryCleared && ST[longL.id].due >= now + 9*MIN);

    // Learning fail must NOT set spotOnly
    ST[l2.id] = { reps: 1, ivl: 10/1440, ease: 2.5, due: now - MIN, lapses: 0, s: 0, state: 'learning', step: 0, seen: 1, S: 0, D: 5 };
    S.line = l2; S.done = false; S.graded = false; S.isFromRetry = false; S.autoTo = 0; S.plyMissed = new Set([0]); S.plyHinted = new Set(); S.plyFailCnt = { 0: 1 }; S.plyHintLevel = {}; S.mistakes = 1; S.ply = l2.moves.length;
    finish();
    const learnFailNotSpotOnly = S.retryQ.includes(l2.id) && !S.spotOnly.has(l2.id);

    // Review partial (single mid/tail slip) MUST set spotOnly
    const midOrTail = up.find(p => { const z = classifyErrorZone(longL, p, up).zone; return z === 'mid' || z === 'tail'; });
    ST[l3.id] = { reps: 4, ivl: 12, ease: 2.5, due: now - DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, S: 12, D: 5, lastRev: now - 13*DAY };
    const up3 = getUserTurnPlies(l3);
    const p3 = up3.find(p => { const z = classifyErrorZone(l3, p, up3).zone; return z === 'mid' || z === 'tail'; }) || up3[up3.length - 1];
    S.line = l3; S.done = false; S.graded = false; S.isFromRetry = false; S.autoTo = 0; S.plyMissed = new Set([p3]); S.plyHinted = new Set(); S.plyFailCnt = { [p3]: 1 }; S.plyHintLevel = {}; S.mistakes = 1; S.ply = l3.moves.length;
    finish();
    const partialIsSpotOnly = S.lastFinish.q === 'partial' && S.spotOnly.has(l3.id);

    // 2. overrideLastGrade('shaky') blocked on q==='again' + #fcShakyBtn hidden + D nudge + refreshDailySnap
    ST[l4.id] = { reps: 5, ivl: 30, ease: 2.5, due: now - DAY, lapses: 0, s: 4, state: 'review', step: 0, seen: 1, S: 30, D: 5, lastRev: now - 31*DAY };
    const rAgain = gradeAnki(l4, 'again', { now });
    S.line = l4; S.done = true; S.graded = true;
    S.lastFinish = { mode: 'drill', line: l4, before: rAgain.before, res: rAgain, q: 'again', elapsedSec: 12, cleanCnt: 3, totalUser: 5, highlights: [], newAuto: 0, overridden: null, revlogIdx: null };
    const fcAgainHtml = buildFinishCardHtml();
    const shakyBtnHiddenOnAgain = !fcAgainHtml.includes('id="fcShakyBtn"');
    const lapsesBeforeShaky = ST[l4.id].lapses;
    const sBeforeShaky = ST[l4.id].S;
    overrideLastGrade('shaky', { now });
    const shakyBlockedOnAgain = ST[l4.id].lapses === lapsesBeforeShaky && ST[l4.id].S === sBeforeShaky && !S.lastFinish.overridden;

    // Clean review downgrade via shaky nudges D upward and calls refreshDailySnap
    ST[l4.id] = { reps: 5, ivl: 30, ease: 2.5, due: now, lapses: 0, s: 4, state: 'review', step: 0, seen: 1, S: 30, D: 5, lastRev: now - 30*DAY };
    const rGood = gradeAnki(l4, 'good', { now: now + DAY });
    S.lastFinish = { mode: 'drill', line: l4, before: rGood.before, res: rGood, q: 'good', elapsedSec: 10, cleanCnt: 5, totalUser: 5, highlights: [], newAuto: 0, overridden: null, revlogIdx: null };
    DAILY_STAT.snap = { v: 6, ids: [], revIds: [], newIds: [], newAllow: 5, rolled: 0, rolledRev: 0, rolledLearn: 0 };
    DAILY_STAT.day = localDayKey(new Date(now + DAY));
    overrideLastGrade('shaky', { now: now + DAY });
    const shakyNudgedD = ST[l4.id].D > rGood.before.D;

    // 3. penalizeIfDirty() ignores empty touched; #switchBranchBtn preserves S.sel==='random' & sets S.intro=true on isNew
    ST[longL.id] = { reps: 3, ivl: 10, ease: 2.5, due: now - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 5, lastRev: now - 11*DAY };
    const dueBeforeGuard = ST[longL.id].due;
    S.mode = 'drill'; S.line = longL; S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.spotDrill = false;
    S.mistakes = 2; S.usedHint = true; S.plyMissed = new Set(); S.plyHinted = new Set();
    penalizeIfDirty();
    const emptyTouchedIgnored = ST[longL.id].due === dueBeforeGuard && !S.graded && S.mistakes === 0 && !S.usedHint;

    const unseenBranch = ALL.find(l => isQueueLine(l) && isNew(l) && l.id !== longL.id && l.id !== l2.id && l.id !== l3.id && l.id !== l4.id);
    S.sel = 'random'; S.hideName = false; S.mode = 'drill'; S.sandbox = false; S.done = false; S.graded = false; S.intro = false;
    S.altBranch = { line: unseenBranch, nextPly: 1, move: unseenBranch.moves[0], transposed: false };
    S.plyMissed = new Set([0]); S.mistakes = 1; S.plyHinted = new Set([0]); S.usedHint = true;
    render();
    const swBtn = $('switchBranchBtn');
    const hadSwBtn = !!swBtn;
    if(swBtn) swBtn.onclick();
    const swKeptRandom = S.sel === 'random' && S.intro === true && S.mistakes === 0 && !S.usedHint;

    // 4. partialTs prePartialD avoids double D spike & delayed 14d confirm credits elapsed retention
    const pLineA = ALL.filter(isQueueLine)[10];
    const pLineB = ALL.filter(isQueueLine)[11];
    ST[pLineA.id] = { reps: 4, ivl: 10, ease: 2.5, due: now - DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, S: 10, D: 5, lastRev: now - 11*DAY };
    const singleAgainD = fsrsNextD(5, 1);
    gradeAnki(pLineA, 'partial', { now });
    const preSaved = ST[pLineA.id].prePartialD === 5;
    gradeAnki(pLineA, 'partial', { now: now + DAY }); // Day 1 confirm fail
    const noDoubleDSpike = Math.abs(ST[pLineA.id].D - singleAgainD) < 0.001 && ST[pLineA.id].prePartialD === undefined;

    ST[pLineB.id] = { reps: 4, ivl: 10, ease: 2.5, due: now - DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, S: 10, D: 5, lastRev: now - 11*DAY };
    gradeAnki(pLineB, 'partial', { now });
    const frozenPending = ST[pLineB.id].pendingS;
    gradeAnki(pLineB, 'good', { now: now + 14*DAY });
    const delayedCredited = ST[pLineB.id].S > frozenPending;

    // 5. Post-game drill proof marks GAME_SCAN lapse & hesitation resolved & intro clears unseenByLineId
    ST = {}; POS_M = {}; POS_ERR = {};
    const scLap = ALL.find(l => l.id === 'sc_potter_bb4');
    const scUn = ALL.find(l => l.id === 'sc_d6_4d6');
    ST[scLap.id] = { reps: 3, ivl: 5, ease: 2.5, due: now + 3*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 5, D: 5, lastRev: now - 2*DAY };
    const gameTs = now - DAY;
    const gL = { id: 'res1', ts: gameTs, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Be3','Bb6'],
      clk: [300, 300, 298, 298, 250, 295, 248, 292, 245, 290] };
    const gU = { id: 'res2', ts: gameTs, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','d6','Nc3','Nf6','Be2','Be7'], clk: null };
    GAME_SCAN = analyzeGames([gL, gU], 'nara', { speeds: ['blitz'], ratedOnly: false });
    const activeBefore = GAME_SCAN.lapsePks.has(scLap.keys[8]) && GAME_SCAN.hesPks.has(scLap.keys[4]) && GAME_SCAN.unseenByLineId.has(scUn.id);
    // Simulate proving both positions cleanly AFTER gameTs
    POS_M[scLap.keys[8]] = { ok: 1, last: now, bad: 0, S: 1, mv: moveKeyOf(scLap.moves[8]) };
    POS_M[scLap.keys[4]] = { ok: 1, last: now, bad: 0, S: 1, mv: moveKeyOf(scLap.moves[4]) };
    ST[scUn.id] = { reps: 1, ivl: 10/1440, due: now + 10*MIN, lapses: 0, s: 0, state: 'learning', step: 0, seen: 1, S: 0, D: 5 };
    refreshLiveScanResolution(GAME_SCAN);
    const lapEntry = [...GAME_SCAN.lapses.values()][0];
    const hesEntry = [...GAME_SCAN.hesitations.values()][0];
    const resolvedAfter = lapEntry.resolved === true && hesEntry.resolved === true &&
      !isLiveSkipBlocked(scLap.keys[8]) && !GAME_SCAN.hesPks.has(scLap.keys[4]) &&
      buildSpotQueue('live+hes').items.length === 0 && !GAME_SCAN.unseenByLineId.has(scUn.id);

    // 7a. POS_ERR requires >=10m spacing for 2 -> 3 Fixed streak tick
    const spLine = ALL.find(isQueueLine);
    const spPk = spLine.keys[0];
    POS_ERR[spPk] = { streak: 2, lastOk: now - 2*MIN, moves: { d4: { cnt: 2, last: now - DAY, first: now - DAY } } };
    S.mode = 'drill'; S.line = spLine; S.pos = startPos(); S.ply = 0; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.plyMissed = new Set(); S.hint = 0;
    play(spLine.moves[0], true);
    const blockedWithin10m = POS_ERR[spPk].streak === 2;
    POS_ERR[spPk].lastOk = now - 15*MIN;
    S.pos = startPos(); S.ply = 0;
    play(spLine.moves[0], true);
    const clearedAfter10m = POS_ERR[spPk].streak === 3 && posErrStatus(POS_ERR[spPk], now).tier === 'fixed';

    // 7b. Smart auto-skip credits autoSkippedCnt in cleanCnt/totalUser & acc
    const skLine = ALL.find(l => isQueueLine(l) && getUserTurnPlies(l).length >= 10);
    const skUp = getUserTurnPlies(skLine);
    skUp.slice(0, skUp.length - 2).forEach(p => {
      POS_M[skLine.keys[p]] = { ok: 4, last: now - DAY, bad: 0, S: 25, mv: moveKeyOf(skLine.moves[p]) };
    });
    ST[skLine.id] = { reps: 4, ivl: 12, ease: 2.5, due: now - DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, S: 12, D: 5, lastRev: now - 13*DAY };
    S.mode = 'drill'; S.line = skLine; S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.spotDrill = false; S.isFromRetry = false;
    S.autoTo = skUp[skUp.length - 2]; S.ply = skLine.moves.length;
    S.plyMissed = new Set([skUp[skUp.length - 1]]); S.plyHinted = new Set(); S.plyFailCnt = { [skUp[skUp.length - 1]]: 1 }; S.plyHintLevel = {}; S.mistakes = 1; S.usedHint = false; S.moveTimes = [];
    finish();
    const smartAccCredited = S.lastFinish.totalUser === skUp.length && S.lastFinish.cleanCnt === skUp.length - 1;

    // 8. Learn mode completion on unseen line leaves it New & consumes 0 newToday
    const lrnLine = ALL.find(l => isQueueLine(l) && isNew(l) && l.id !== unseenBranch.id);
    try { localStorage.removeItem(pKey('newDay')); } catch(e) {}
    const newBeforeLearn = getNewToday();
    S.mode = 'learn'; S.line = lrnLine; S.done = false; S.graded = false; S.autoTo = 0; S.plyMissed = new Set(); S.plyHinted = new Set(); S.ply = lrnLine.moves.length;
    finish();
    const learnReadOnly = isNew(lrnLine) && getNewToday() === newBeforeLearn && S.lastFinish.mode === 'learn';

    return {
      againNotSpotOnly, retryHitCleared, learnFailNotSpotOnly, partialIsSpotOnly,
      shakyBtnHiddenOnAgain, shakyBlockedOnAgain, shakyNudgedD,
      emptyTouchedIgnored, hadSwBtn, swKeptRandom,
      preSaved, noDoubleDSpike, delayedCredited,
      activeBefore, resolvedAfter,
      blockedWithin10m, clearedAfter10m, smartAccCredited, learnReadOnly
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'SRS audit check failed: ' + k));
});

test('Bug fixes #1 & #2: non-Core bumpNewToday isolation, S.newRot persistence/clamp, unplayed startLine & 3-day 5/day reload pacing', () => {
  // Helper to run one session inside a fresh VM sharing serialized localStorage
  let store = {};
  const baseDay = new Date(2026, 11, 20, 12, 0, 0).getTime();

  // 1. Non-Core bumpNewToday must not consume Core newToday or fake-complete dailyProgress
  {
    const env = createAppEnv({ now: baseDay });
    const res = env.eval(`(() => {
      ST = {}; DAILY_STAT = { day:'', streak:0, lastGoalDay:'', bypassDay:'', bonusDay:'', bonusNew:0, snap:null, avgSec:50 };
      localStorage.removeItem(pKey('newDay'));
      const trapL = ALL.find(l => isActiveLine(l) && tierOf(l) === 'trap');
      const extraL = ALL.find(l => isActiveLine(l) && (tierOf(l) === 'extra' || tierOf(l) === 'alt'));
      const inactiveL = ALL.find(l => !isActiveLine(l) && tierOf(l) === 'core');
      const sn0 = ensureDailySnap();
      const dp0 = dailyProgress();
      if (trapL) bumpNewToday(trapL.id);
      if (extraL) bumpNewToday(extraL.id);
      if (inactiveL) bumpNewToday(inactiveL.id);
      const newAfterNonCore = getNewToday();
      const newIdsAfter = (DAILY_STAT.snap && DAILY_STAT.snap.newIds || []).length;
      const dp1 = dailyProgress();
      // Core line MUST increment normally
      const coreL = ALL.find(isQueueLine);
      bumpNewToday(coreL.id);
      return {
        hasSamples: !!(trapL && extraL && inactiveL && coreL),
        newAfterNonCore,
        newIdsAfter,
        dpUnchanged: dp1.done === dp0.done && dp1.left === dp0.left,
        coreBumped: getNewToday() === 1 && DAILY_STAT.snap.newIds.includes(coreL.id)
      };
    })()`);
    assert.strictEqual(res.hasSamples, true);
    assert.strictEqual(res.newAfterNonCore, 0, 'Trap/Sideline/Inactive must not increment newToday');
    assert.strictEqual(res.newIdsAfter, 0, 'Trap/Sideline/Inactive must not enter snap.newIds');
    assert.strictEqual(res.dpUnchanged, true, 'Non-Core bumpNewToday must not fake-complete dailyProgress');
    assert.strictEqual(res.coreBumped, true, 'Core bumpNewToday must still increment newToday & snap.newIds');
  }

  // 2. Malformed pr.newRot hydration & clamping
  {
    const badPrefs = JSON.stringify({
      activeGids: ['sc', 'dr', 'si', 'qg'],
      focusGids: ['sc', 'dr'],
      newRot: { lastSide: 'z', focusStreak: { w: 99, b: -5 }, recentNewGids: ['sc', '', 42, 'sc', 'dr'], lastLineId: 123 },
      v32: 1
    });
    const env = createAppEnv({ now: baseDay, storage: { 'reps.profiles.v1': JSON.stringify({ active: 'nara', list: [{ id: 'nara', name: 'Nara', icon: '♞', preset: 'nara' }] }), 'reps.p.nara.prefs': badPrefs } });
    const nr = env.eval('S.newRot');
    assert.strictEqual(nr.lastSide, '');
    assert.strictEqual(nr.focusStreak.w, 2);
    assert.strictEqual(nr.focusStreak.b, 0);
    assert.deepStrictEqual(Array.from(nr.recentNewGids), ['sc', 'dr']);
    assert.strictEqual(nr.lastLineId, '');
  }

  // 3. Multi-session 5/day reload simulation: S.newRot persists, unplayed startLine does not burn focusStreak, non-focused W & B are never starved
  const seenGids = [];
  const seenSides = [];
  let skipChecked = false;
  let unplayedReloadOk = true;
  for (let day = 0; day < 3; day++) {
    const dayNow = baseDay + day * 86400000;
    const env = createAppEnv({ now: dayNow, storage: store });
    const r = env.eval(`(() => {
      if (${day} === 0) {
        S.activeGids = ['sc', 'qg', 'dr', 'si'];
        S.focusGids = ['sc', 'dr'];
        S.newRot = { lastSide: '', focusStreak: { w: 0, b: 0 }, recentNewGids: [], lastLineId: '' };
        savePrefs();
      }
      S.tab = 0; S.sel = 'random'; S.mode = 'drill'; S.struct = 'all'; S.subtreeFilter = null;
      // Unplayed startLine(true) reload must NOT mutate S.newRot or burn focusStreak
      const beforeRot = JSON.stringify(S.newRot);
      startLine(true);
      const afterBootRot = JSON.stringify(S.newRot);
      const startLinePure = beforeRot === afterBootRot;

      let skipRotated = true;
      if (${day} === 0) {
        const prevIntro = S.line;
        const rotPreSkip = JSON.stringify(S.newRot);
        advanceNextLine(); // explicit skip of unplayed intro line in random mode
        skipRotated = S.newRot.lastLineId === prevIntro.id && JSON.stringify(S.newRot) !== rotPreSkip;
        // Reset back for clean 3-day 5/day count
        S.newRot = { lastSide: '', focusStreak: { w: 0, b: 0 }, recentNewGids: [], lastLineId: '' };
        savePrefs();
      }

      const dayGids = [], daySides = [];
      for (let i = 0; i < 5; i++) {
        startLine(true);
        const l = S.line;
        dayGids.push(l.gid);
        daySides.push(l.side);
        // Complete the intro run
        S.ply = l.moves.length;
        S.done = false; S.graded = false;
        finish();
        // Push due date forward so next draw is another new line
        ST[l.id].state = 'review';
        ST[l.id].ivl = 30;
        ST[l.id].S = 30;
        ST[l.id].due = Date.now() + 30 * DAY;
        save();
      }
      if (typeof window.__flushStorageNow === 'function') window.__flushStorageNow();
      flushDirtyStorageNow();
      const dump = {};
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        dump[k] = localStorage.getItem(k);
      }
      return { startLinePure, skipRotated, dayGids, daySides, rotAfter: S.newRot, dump };
    })()`);
    if (!r.startLinePure) unplayedReloadOk = false;
    if (day === 0) skipChecked = r.skipRotated;
    seenGids.push(...r.dayGids);
    seenSides.push(...r.daySides);
    store = r.dump;
  }
  assert.strictEqual(unplayedReloadOk, true, 'Unplayed startLine(true) reload must not mutate S.newRot or burn focusStreak');
  assert.strictEqual(skipChecked, true, 'advanceNextLine() skipping an unplayed intro line must advance S.newRot');
  assert.strictEqual(seenGids.length, 15);
  assert(seenGids.includes('qg'), 'Non-focused White opening (qg) must not be starved over 3x5/day reloads: ' + seenGids.join(','));
  assert(seenGids.includes('si'), 'Non-focused Black opening (si) must not be starved over 3x5/day reloads: ' + seenGids.join(','));
  assert(seenGids.includes('sc') && seenGids.includes('dr'), 'Focused openings (sc, dr) must remain prioritized: ' + seenGids.join(','));
  const wCnt = seenSides.filter(s => s === 'w').length;
  const bCnt = seenSides.filter(s => s === 'b').length;
  assert(Math.abs(wCnt - bCnt) <= 1, `50/50 W/B balance broken across reloads: w=${wCnt}, b=${bCnt}`);
  const savedPrefs = JSON.parse(store['reps.p.nara.prefs']);
  assert(savedPrefs.newRot && savedPrefs.newRot.recentNewGids.length >= 4, 'S.newRot must be persisted in pKey(prefs)');
});

test('Bug fixes #3, #4, #5: tabLines struct/off isolation, effectiveNewCap stability, dueRelearnRevIds & DST-safe study-day keys', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    ST = {}; PROFILE_TIERS = {}; DAILY_STAT = { day:'', streak:0, lastGoalDay:'', bypassDay:'', bonusDay:'', bonusNew:0, snap:null, avgSec:50 };
    S.tab = 0; S.subtreeFilter = null; S.maxRevDay = 0;

    // #3a: tabLines respects S.struct on Due Now even when no lines are currently due
    const qLines = ALL.filter(isQueueLine);
    qLines.forEach(l => {
      ST[l.id] = { reps: 3, ivl: 10, ease: 2.5, due: now + 10*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 5, lastRev: now - 2*DAY };
    });
    const sampleStruct = qLines.find(l => l.p && l.p.st).p.st;
    S.struct = sampleStruct;
    const dueTabStructLines = tabLines(0);
    const allMatchStruct = dueTabStructLines.length > 0 && dueTabStructLines.every(l => l.p && l.p.st === sampleStruct);

    // #3b: tabLines never leaks tier === 'off' on empty filter/subtree fallbacks
    const scIdx = tabIndexForGid('sc');
    const scLines = TABS[scIdx].lines;
    scLines.forEach((l, i) => { if (i < 5) PROFILE_TIERS[l.id] = 'off'; });
    S.filt = 'trap'; S.struct = 'all';
    S.subtreeFilter = { path: ['h4'], label: 'h4', side: 'w' }; // empty match on sc
    const fallbackSc = tabLines(scIdx);
    const scNoOff = fallbackSc.length > 0 && fallbackSc.every(l => tierOf(l) !== 'off');
    S.subtreeFilter = null;
    // Empty Due Now when all Core turned off in active group falls back to non-off
    const retryFallback = retryScopeLines(0);
    const retryNoOff = retryFallback.every(l => tierOf(l) !== 'off');
    PROFILE_TIERS = {}; S.filt = 'core';

    // #4a: effectiveNewCap stability: completing 25/35 due reviews must NOT jump 0 -> 5
    ST = {}; DAILY_STAT = { day:'', streak:0, lastGoalDay:'', bypassDay:'', bonusDay:'', bonusNew:0, snap:null, avgSec:50 };
    const thirtyFive = ALL.filter(isQueueLine).slice(0, 35);
    thirtyFive.forEach(l => {
      ST[l.id] = { reps: 3, ivl: 5, ease: 2.5, due: now - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 5, D: 5, lastRev: now - 6*DAY };
    });
    ensureDailySnap();
    const capBefore = effectiveNewCap();
    const localCapBefore = tabLocalNewCap(0, now);
    thirtyFive.slice(0, 25).forEach(l => gradeAnki(l, 'good', { now }));
    refreshDailySnap();
    const capAfter25 = effectiveNewCap();
    const localCapAfter25 = tabLocalNewCap(0, now);
    const snapAllowAfter25 = DAILY_STAT.snap.newAllow;

    // #4b: refreshDailySnap dueRelearnRevIds prevents Max Reviews cap inflation
    ST = {}; DAILY_STAT = { day:'', streak:0, lastGoalDay:'', bypassDay:'', bonusDay:'', bonusNew:0, snap:null, avgSec:50 };
    S.maxRevDay = 15;
    const twenty = ALL.filter(isQueueLine).slice(0, 20);
    twenty.forEach(l => {
      ST[l.id] = { reps: 3, ivl: 5, ease: 2.5, due: now - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 5, D: 5, lastRev: now - 6*DAY };
    });
    const snInit = ensureDailySnap();
    const initRevCnt = snInit.revIds.length;
    const failedId = snInit.revIds[0];
    const failedLine = ALL.find(l => l.id === failedId);
    gradeAnki(failedLine, 'again', { now });
    // Fast-forward relearn timer so it is due again (due <= now)
    ST[failedId].due = now - 1000;
    refreshDailySnap();
    const afterRevIdsLen = DAILY_STAT.snap.revIds.length;
    const afterRolledRev = DAILY_STAT.snap.rolledRev;
    const failedInRevIds = DAILY_STAT.snap.revIds.includes(failedId);

    return {
      allMatchStruct, scNoOff, retryNoOff,
      capBefore, localCapBefore, capAfter25, localCapAfter25, snapAllowAfter25,
      initRevCnt, afterRevIdsLen, afterRolledRev, failedInRevIds
    };
  })()`);
  assert.strictEqual(res.allMatchStruct, true, 'tabLines on Due Now must respect S.struct');
  assert.strictEqual(res.scNoOff, true, 'tabLines empty subtree fallback must never leak tier=off');
  assert.strictEqual(res.retryNoOff, true, 'retryScopeLines fallback must never leak tier=off');
  assert.strictEqual(res.capBefore, 0);
  assert.strictEqual(res.localCapBefore, 0);
  assert.strictEqual(res.capAfter25, 0, 'Completing 25/35 due reviews must not un-throttle effectiveNewCap');
  assert.strictEqual(res.localCapAfter25, 0, 'tabLocalNewCap on Due Now must delegate to effectiveNewCap');
  assert.strictEqual(res.snapAllowAfter25, 0, 'refreshDailySnap newAllow must stay 0');
  assert.strictEqual(res.initRevCnt, 15);
  assert.strictEqual(res.afterRevIdsLen, 15, 'dueRelearnRevIds must keep Max Reviews cap from inflating');
  assert.strictEqual(res.afterRolledRev, 5, 'Must keep 5 rolled reviews instead of pulling a 16th review');
  assert.strictEqual(res.failedInRevIds, true);

  // #5: DST-safe localDayKey / prevStudyDayKey under TZ=America/New_York
  const dstScript = `
    const fs = require('fs'), vm = require('vm');
    const ctx = { console, Math, Date, JSON, Object, Array, Map, Set, Number, String, Boolean, RegExp, localStorage: { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 }, window: {}, addEventListener() {}, removeEventListener() {}, setTimeout() { return 0; }, clearTimeout() {}, document: { getElementById: () => null, addEventListener() {} }, location: { protocol: 'https:', hostname: 'localhost' }, navigator: {}, DATA: [], ALL: [], S: {} };
    ctx.window = ctx; ctx.globalThis = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync('assets/www/chess.js', 'utf8'), ctx);
    vm.runInContext(fs.readFileSync('assets/www/storage.js', 'utf8'), ctx);
    vm.runInContext(fs.readFileSync('assets/www/srs.js', 'utf8'), ctx);
    const out = vm.runInContext(\`(() => {
      // Spring forward: 2026-03-08 (23-hour day in America/New_York)
      const sfBefore4 = new Date(2026, 2, 8, 3, 30, 0);
      const sfAfter4 = new Date(2026, 2, 8, 4, 30, 0);
      const sfNext430 = new Date(2026, 2, 9, 4, 30, 0);
      // Fall back: 2026-11-01 (25-hour day in America/New_York)
      const fbAfter4 = new Date(2026, 10, 1, 4, 30, 0);
      const fbNext430 = new Date(2026, 10, 2, 4, 30, 0);
      DAILY_STAT = { day: '', streak: 5, lastGoalDay: '2026-03-08', bypassDay: '', bonusDay: '', bonusNew: 0, snap: null, avgSec: 50 };
      const sfStreak = activeStreak(sfNext430.getTime());
      DAILY_STAT.lastGoalDay = '2026-11-01';
      const fbStreak = activeStreak(fbNext430.getTime());
      return {
        sfBefore4: localDayKey(sfBefore4),
        sfAfter4: localDayKey(sfAfter4),
        sfPrev: prevStudyDayKey(sfNext430.getTime()),
        fbAfter4: localDayKey(fbAfter4),
        fbPrev: prevStudyDayKey(fbNext430.getTime()),
        sfStreak, fbStreak
      };
    })()\`, ctx);
    console.log(JSON.stringify(out));
  `;
  const dstOut = JSON.parse(execFileSync('node', ['-e', dstScript], { cwd: ROOT, env: { ...process.env, TZ: 'America/New_York' }, encoding: 'utf8' }));
  assert.strictEqual(dstOut.sfBefore4, '2026-03-07', '03:30 on spring-forward belongs to previous study day');
  assert.strictEqual(dstOut.sfAfter4, '2026-03-08', '04:30 on spring-forward belongs to Mar 8 study day');
  assert.strictEqual(dstOut.sfPrev, '2026-03-08', 'prevStudyDayKey on Mar 9 04:30 must be Mar 8 across 23h DST day');
  assert.strictEqual(dstOut.fbAfter4, '2026-11-01', '04:30 on fall-back belongs to Nov 1 study day');
  assert.strictEqual(dstOut.fbPrev, '2026-11-01', 'prevStudyDayKey on Nov 2 04:30 must be Nov 1 across 25h DST day');
  assert.strictEqual(dstOut.sfStreak, 5, 'activeStreak must stay intact across spring-forward');
  assert.strictEqual(dstOut.fbStreak, 5, 'activeStreak must stay intact across fall-back');
});

test('Bug fixes #6 & #7 (+ Phase A extras): chess.js mate/rook/promo, canonicalSubtreePrefix, passSubtree, transposition returnSan/tr.gid, raw scan preservation, applySavePayload per-id merge', async () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    // #6a: moveToSAN emits # on checkmate (Fool's mate)
    let pMate = startPos();
    ['f3', 'e5', 'g4'].forEach(s => { pMate = makeMove(pMate, parseSAN(pMate, s)); });
    const qh4 = parseSAN(pMate, 'Qh4');
    const mateSan = moveToSAN(pMate, qh4);

    // #6b: parseFEN rejects missing rook for castling rights (H5-P2-25) & castleMove rejects missing rook on e+3 / e-4
    const fenNoKRookNull = parseFEN('r3k2r/8/8/8/8/8/8/R3K3 w KQkq - 0 1') === null;
    const fenNoQRookNull = parseFEN('r3k2r/8/8/8/8/8/8/4K2R w KQkq - 0 1') === null;
    const baseCastle = parseFEN('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const noKRook = Object.assign({}, baseCastle, { b: baseCastle.b.slice() });
    noKRook.b[sqi('h1')] = null;
    const noQRook = Object.assign({}, baseCastle, { b: baseCastle.b.slice() });
    noQRook.b[sqi('a1')] = null;
    const kBlocked = fenNoKRookNull && castleMove(noKRook, 'K') === null && castleMove(noKRook, 'Q') !== null;
    const qBlocked = fenNoQRookNull && castleMove(noQRook, 'Q') === null && castleMove(noQRook, 'K') !== null;

    // #6c: parseSAN accepts lowercase promo e8=q and rejects non-back-rank/non-pawn promo
    const pPromo = parseFEN('7k/4P3/8/8/8/8/8/4K3 w - - 0 1');
    const lowPromo = parseSAN(pPromo, 'e8=q');
    const badPawnPromo = parseSAN(startPos(), 'e4=q');
    const badPiecePromo = parseSAN(startPos(), 'Nf3=Q');

    // #7a: passSubtree ignores [+#!?] and canonicalSubtreePrefix resolves transposed/over-disambiguated prefix via pk
    const potterLine = ALL.find(l => l.id === 'sc_potter_bb4');
    S.subtreeFilter = { path: ['e4', 'e5', 'Nf3', 'Nc6', 'd4', 'exd4', 'Nxd4', 'Bc5', 'Nb3', 'Bb4'], label: 'sub', side: 'w' };
    const passIgnoresCheck = passSubtree(potterLine); // potterLine has Bb4+
    S.subtreeFilter = null;
    const pkAt8 = potterLine.keys[8];
    const resolvedFromTrans = canonicalSubtreePrefix(['d4', 'e5', 'e4', 'exd4', 'Nf3', 'Nc6', 'Nxd4', 'Bc5'], null, pkAt8, undefined, 'sc', 'w');
    const resolvedOverDis = canonicalSubtreePrefix(['e4', 'e5', 'Ng1f3', 'Nc6'], null, potterLine.keys[4], undefined, 'sc', 'w');

    // #7b: Move-Order Transposition returnSan uses Core book move instead of OTB blunder (incl. end-of-game) + updates tr.gid
    const now = Date.now();
    const trBlunder = {
      id: 'tr_blunder', ts: now, side: 'w', speed: 'rapid', rated: true, oppElo: 1200, score: 0, initSec: 600, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb6','Nc3','Qf6','Qe2','Nge7','Be3','d6','O-O-O','O-O','h4','Be6'],
      clk: null
    };
    // Compare against the exact core book move at ply 18 in sc_potter_qf6_oo
    const trBook = ALL.find(l => l.id === 'sc_potter_qf6_oo');
    const scanTr = analyzeGames([trBlunder], 'nara', { speeds: ['rapid'], ratedOnly: false });
    const trEnt = [...scanTr.transpositions.values()][0];
    const trBookReturn = trEnt && trEnt.returnSan === trBook.sans[18] && trEnt.returnSan !== 'h4';

    // End-of-game transposition (game stops at trPly)
    const trEnd = {
      id: 'tr_end', ts: now, side: 'w', speed: 'rapid', rated: true, oppElo: 1200, score: 0.5, initSec: 600, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb6','Nc3','Qf6','Qe2','Nge7','Be3','d6','O-O-O','O-O'],
      clk: null
    };
    const scanTrEnd = analyzeGames([trEnd], 'nara', { speeds: ['rapid'], ratedOnly: false });
    const trEndEnt = [...scanTrEnd.transpositions.values()][0];
    const trEndReturnOk = !!(trEndEnt && trEndEnt.returnSan === trBook.sans[18]);

    // findMatchingHorizonLine leafMap skips lines longer than maxPly
    const longCore = ALL.find(l => l.side === 'w' && isActiveLine(l) && tierOf(l) === 'core' && l.moves.length >= 10);
    const leafMap = new Map([[longCore.keys[4], [longCore]]]);
    const horizonSkippedLong = findMatchingHorizonLine('w', longCore.keys, 4, leafMap) === null;

    // #7c: GAME_SCAN.source === 'raw' survives finish() refreshLiveScan() AND refreshGameScanAfterChange() with non-empty GAME_CACHE
    const cachedGame = { id: 'c_only', ts: now - 5000, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 1, initSec: 300, incSec: 0, sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','h5','Nc3','h4'], clk: null };
    mergeGamesIntoCache([cachedGame], 'nara_c');
    const rawPgn = '[Event "Rated Blitz game"]\\n[White "nara_r"]\\n[Black "opp"]\\n[Result "0-1"]\\n[TimeControl "300+0"]\\n\\n1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Be3 Bb6 0-1';
    $('gmText').value = rawPgn;
    $('gmUser').value = 'nara_r';
    ST = {};
    ST[potterLine.id] = { reps: 3, ivl: 5, ease: 2.5, due: now - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 5, D: 5, lastRev: now - 6*DAY };
    GAME_SCAN = analyzeGames(rawPgn, 'nara_r', { speeds: ['blitz','rapid','classical'], ratedOnly: false });
    const srcRawInit = GAME_SCAN.source === 'raw';
    const srcCacheCheck = analyzeGames([cachedGame], 'nara_c', { speeds: ['blitz'], ratedOnly: false }).source === 'cache';
    S.mode = 'drill'; S.line = potterLine; S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.spotDrill = false; S.autoTo = 0; S.plyMissed = new Set(); S.plyHinted = new Set(); S.ply = potterLine.moves.length;
    finish();
    const rawKeptAfterFinish = GAME_SCAN && GAME_SCAN.source === 'raw' && GAME_SCAN.lapses.size === 1;
    refreshGameScanAfterChange();
    const rawKeptAfterRefresh = GAME_SCAN && GAME_SCAN.source === 'raw' && GAME_SCAN.lapses.size === 1;
    clearGameCache();
    $('gmText').value = '';

    return {
      mateSan, kBlocked, qBlocked,
      lowPromoOk: !!(lowPromo && lowPromo.promo === 'Q'),
      badPawnPromoNull: badPawnPromo === null,
      badPiecePromoNull: badPiecePromo === null,
      passIgnoresCheck,
      resolvedFromTrans: Array.from(resolvedFromTrans),
      resolvedOverDis: Array.from(resolvedOverDis),
      trBookReturn, trEndReturnOk, horizonSkippedLong,
      srcRawInit, srcCacheCheck, rawKeptAfterFinish, rawKeptAfterRefresh
    };
  })()`);
  assert.strictEqual(res.mateSan, 'Qh4#', 'moveToSAN must emit # on checkmate');
  assert.strictEqual(res.kBlocked, true, 'castleMove must reject missing kingside rook');
  assert.strictEqual(res.qBlocked, true, 'castleMove must reject missing queenside rook');
  assert.strictEqual(res.lowPromoOk, true, 'parseSAN must accept lowercase promo e8=q and normalize to Q');
  assert.strictEqual(res.badPawnPromoNull, true, 'parseSAN must reject non-back-rank pawn promo');
  assert.strictEqual(res.badPiecePromoNull, true, 'parseSAN must reject piece promo suffix');
  assert.strictEqual(res.passIgnoresCheck, true, 'passSubtree must ignore [+#!?]');
  assert.strictEqual(res.resolvedFromTrans.length, 8, 'canonicalSubtreePrefix must resolve transposed prefix via pk');
  assert.strictEqual(res.resolvedFromTrans[0], 'e4');
  assert.strictEqual(res.resolvedOverDis.length, 4, 'canonicalSubtreePrefix must resolve over-disambiguated SAN via pk');
  assert.strictEqual(res.trBookReturn, true, 'Transposition returnSan must show Core book move instead of OTB blunder');
  assert.strictEqual(res.trEndReturnOk, true, 'End-of-game transposition must still populate Core returnSan');
  assert.strictEqual(res.horizonSkippedLong, true, 'findMatchingHorizonLine must skip lines longer than maxPly');
  assert.strictEqual(res.srcRawInit, true);
  assert.strictEqual(res.srcCacheCheck, true);
  assert.strictEqual(res.rawKeptAfterFinish, true, 'GAME_SCAN.source=raw must survive finish() refreshLiveScan()');
  assert.strictEqual(res.rawKeptAfterRefresh, true, 'GAME_SCAN.source=raw must survive refreshGameScanAfterChange() with cached games');

  // Extra #17.2: applySavePayload merge mode merges PATCHES.updated[id] per-id
  const envMerge = createAppEnv({ confirm: () => true });
  const mergeRes = await envMerge.eval(`(async () => {
    const id = 'sc_potter_bb4';
    PATCHES = { added: [], updated: { [id]: { n: 'Local Name' } }, removed: [], groups: [] };
    ST = { [id]: { reps: 1, ivl: 1, S: 1, D: 5, due: Date.now() + DAY, state: 'review', seen: 1, modTs: 100 } };
    const payload = JSON.stringify({
      v: 4, ts: Date.now(), st: {},
      patches: { added: [], updated: { [id]: { i: 'Backup Recap' } }, removed: [], groups: [] }
    });
    await applySavePayload(payload);
    return PATCHES.updated[id] || {};
  })()`);
  assert.strictEqual(mergeRes.n, 'Local Name', 'applySavePayload merge must preserve local PATCHES.updated[id] fields');
  assert.strictEqual(mergeRes.i, 'Backup Recap', 'applySavePayload merge must merge incoming PATCHES.updated[id] fields');
});

test('Bug fixes #8, #9, #10 (+ Phase A extras): Sandbox hint accounting, openLineInLearn pin, dirty guards, rebuildRepertoire rebind, altLine ID check, mergePosM, panel pause & autoNext guard', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    ST = {}; POS_M = {}; POS_ERR = {}; S.retryQ = []; S.retryPly = {}; S.retryLeft = {}; S.spotOnly = new Set();

    // #8: Mid-drill enterSandbox records hint reveal & play() refuses POS_M / POS_ERR credit
    const q1 = ALL.find(l => isQueueLine(l) && getUserTurnPlies(l).length >= 5);
    ST[q1.id] = { reps: 3, ivl: 5, ease: 2.5, due: now - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 5, D: 5, lastRev: now - 6*DAY };
    S.mode = 'drill'; S.line = q1; S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.spotDrill = false; S.ungradedReplay = false;
    S.autoTo = 0; S.ply = 0; S.pos = startPos(); S.hint = 0; S.usedHint = false; S.plyMissed = new Set(); S.plyHinted = new Set(); S.plyFailCnt = {}; S.plyHintLevel = {};
    if (q1.side === 'b') { S.pos = makeMove(S.pos, q1.moves[0]); S.ply = 1; }
    const peekPly = S.ply;
    const pkPeek = q1.keys[peekPly];
    POS_ERR[pkPeek] = { streak: 1, lastOk: now - DAY, moves: { a3: { cnt: 1, last: now - DAY, first: now - DAY } } };
    enterSandbox(false);
    const sbRecordedHint = S.usedHint === true && S.plyHinted.has(peekPly) && S.plyHintLevel[peekPly] === 2;
    exitSandbox(true);
    S.hint = 0; // simulate hint display reset before playing
    play(q1.moves[peekPly], true);
    const refusedPosM = !POS_M[pkPeek];
    const refusedPosErr = POS_ERR[pkPeek].streak === 1;

    // #9: openLineInLearn preserves S.sel==='random' (_learnPinnedSel) and clears incompatible subtreeFilter without mutating S.filt
    S.filt = 'core'; S.struct = 'all'; S.sel = 'random'; S._learnPinnedSel = false;
    S.subtreeFilter = { path: ['c4'], label: 'c4', side: 'w' };
    const scTarget = ALL.find(l => l.gid === 'sc' && tierOf(l) === 'core');
    openLineInLearn(scTarget, 2);
    const subCleared = S.subtreeFilter === null;
    const filtPreserved = S.filt === 'core';
    const pinnedInLearn = S._learnPinnedSel === true && S.sel === scTarget.id;
    // Simulate #fcDrillBtn click
    S.done = true; S.lastFinish = { mode: 'learn', line: scTarget, elapsedSec: 5, totalUser: 4 };
    render();
    const fcBtn = $('fcDrillBtn');
    const hadFcBtn = !!fcBtn;
    if (fcBtn && fcBtn.onclick) fcBtn.onclick();
    const fcRestoredRandom = S.mode === 'drill' && S.sel === 'random' && S._learnPinnedSel === false && S.line.id === scTarget.id;
    // Also test fcFixWeakBtn sets spotAvail=1 & spotScopeLabel='Weak Move'
    S.spotScopeLabel = 'Live Mistakes'; S.spotAvail = 99;
    S.done = true; S.lastFinish = { mode: 'drill', line: scTarget, before: { state: 'review', ivl: 5, S: 5, D: 5 }, res: { state: 'learning', ivl: 10/1440, S: 1, D: 6, leech: 1, lapses: 4 }, q: 'again', elapsedSec: 8, cleanCnt: 2, totalUser: 4, highlights: [], newAuto: 0, overridden: null, firstSlipPly: 0 };
    render();
    const fwBtn = $('fcFixWeakBtn');
    if (fwBtn && fwBtn.onclick) fwBtn.onclick();
    const fwScopeOk = S.spotDrill === true && S.spotAvail === 1 && S.spotScopeLabel === 'Weak Move';
    toggleSpotDrill(false);

    // #10a: toggleSpotDrill(true) & exploreGap dirty-drill guards
    const dirtyL = ALL.filter(isQueueLine)[3];
    ST[dirtyL.id] = { reps: 3, ivl: 5, ease: 2.5, due: now - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 5, D: 5, lastRev: now - 6*DAY };
    const spotTarget = ALL.filter(isQueueLine)[4];
    POS_ERR[spotTarget.keys[0]] = { streak: 0, lastOk: 0, moves: { a3: { cnt: 2, last: now, first: now } } };
    S.mode = 'drill'; S.line = dirtyL; S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.spotDrill = false; S.ungradedReplay = false;
    S.ply = 2; S.mistakes = 1; S.usedHint = false; S.plyMissed = new Set([0]); S.plyHinted = new Set(); S.plyFailCnt = { 0: 1 }; S.plyHintLevel = {};
    const repsBeforeSpot = ST[dirtyL.id].lapses;
    toggleSpotDrill(true, 'all');
    const spotPenalizedDirty = ST[dirtyL.id].lapses > repsBeforeSpot;
    toggleSpotDrill(false);

    const dirtyL2 = ALL.filter(isQueueLine)[5];
    ST[dirtyL2.id] = { reps: 3, ivl: 5, ease: 2.5, due: now - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 5, D: 5, lastRev: now - 6*DAY };
    S.mode = 'drill'; S.line = dirtyL2; S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.spotDrill = false; S.ungradedReplay = false;
    S.ply = 2; S.mistakes = 1; S.usedHint = false; S.plyMissed = new Set([0]); S.plyHinted = new Set(); S.plyFailCnt = { 0: 1 }; S.plyHintLevel = {};
    S.lastFinish = { mode: 'drill', line: dirtyL2 };
    exploreGap(['e4', 'e5', 'Nf3', 'Nc6'], 'w', 'sc');
    const explorePenalizedDirty = ST[dirtyL2.id].lapses > 0 && S.lastFinish === null && S.sandbox === true;
    exitSandbox(true);

    // #10b: rebuildRepertoire re-binds S.line & S.spotCur.line; altLine compares IDs (not object ref)
    const oldLineRef = ALL.find(l => l.id === 'sc_potter_bb4');
    S.line = oldLineRef;
    S.spotCur = { line: oldLineRef, ply: 0, key: oldLineRef.keys[0], weight: 1 };
    rebuildRepertoire();
    const freshLineRef = ALL.find(l => l.id === 'sc_potter_bb4');
    const reboundOk = S.line === freshLineRef && S.line !== oldLineRef && S.spotCur.line === freshLineRef;
    // If S.line is intentionally set to stale ref, altLine must NOT return the same line ID
    S.line = oldLineRef; S.pos = startPos(); S.ply = 0;
    const altSelf = altLine(oldLineRef.moves[0]);
    const altIdGuardOk = !altSelf || altSelf.line.id !== oldLineRef.id;
    S.line = freshLineRef;

    // Extra #19.5: mergePosM must NOT carry prevS across a changed move (.mv)
    const mvPk = 'merge_mv_pk_test';
    POS_M[mvPk] = { ok: 4, S: 25, last: 1000, bad: 0, mv: '12-28' };
    mergePosM({ [mvPk]: { ok: 4, S: 3.5, last: 2000, bad: 0, mv: '12-29' } });
    const mergeMvNoBleed = POS_M[mvPk].S === 3.5 && POS_M[mvPk].mv === '12-29';
    delete POS_M[mvPk];

    // #10c: isDrillUiPaused & syncDrillPauseState prevent false Hesitation Nudge when panel/drawer is open
    S.sandbox = false;
    $('profileModal').style.display = 'none';
    $('statsPanel').style.display = 'block';
    const pausedStats = isDrillUiPaused();
    S.lineT0 = now - 20000; S.linePausedMs = 0; S.lineHiddenAt = 0;
    S.moveT0 = now - 20000; S.movePausedMs = 0; S.moveHiddenAt = 0;
    syncDrillPauseState();
    const statsHidAt = S.moveHiddenAt > 0 && S.lineHiddenAt > 0;
    // exitSandbox while statsPanel is open must keep paused
    S.sandbox = true;
    exitSandbox(true);
    const keptPausedOnExitSb = S.moveHiddenAt > 0;
    $('statsPanel').style.display = 'none';
    const unpausedClosed = !isDrillUiPaused();
    syncDrillPauseState();
    const clearedOnClose = S.moveHiddenAt === 0 && S.movePausedMs >= 0;

    return {
      sbRecordedHint, refusedPosM, refusedPosErr,
      subCleared, filtPreserved, pinnedInLearn, hadFcBtn, fcRestoredRandom, fwScopeOk,
      spotPenalizedDirty, explorePenalizedDirty,
      reboundOk, altIdGuardOk, mergeMvNoBleed,
      pausedStats, statsHidAt, keptPausedOnExitSb, unpausedClosed, clearedOnClose
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Bug fix check failed: ' + k));
});

test('Milestone 1: pickBreakthroughCue (5 tiers, priority, relearning guard, .fc-hi dedup, overrideLastGrade symmetry, XSS)', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = []; GAME_SCAN = null;
    const line = ALL.find(l => l.gid === 'sc' && tierOf(l) === 'core' && getUserTurnPlies(l).length >= 4);
    const uPlies = getUserTurnPlies(line);
    const pk0 = line.keys[uPlies[0]];
    const pk1 = line.keys[uPlies[1]];
    const k0 = line.side + '|' + pk0;
    const k1 = line.side + '|' + pk1;

    // 1. Tier 1: Live lapse proven (prefers lapse over hesitation, suppressed on shaky/again)
    GAME_SCAN = {
      source: 'raw',
      lapses: new Map([[k0, { key: k0, pk: pk0, side: line.side, lastTs: now - 60000, lines: [line], resolved: true }]]),
      hesitations: new Map([[k1, { key: k1, pk: pk1, side: line.side, lastTs: now - 60000, line, resolved: true }]]),
      lapsePks: new Set(), hesPks: new Set(), lapseByLineId: new Map()
    };
    const baseLf = {
      mode: 'drill', line, q: 'good', elapsedSec: 8, cleanCnt: uPlies.length, totalUser: uPlies.length,
      before: { state: 'review', S: 5, ivl: 5, D: 5, leech: 1, s: 2, reps: 4, lapses: 4 },
      res: { state: 'review', S: 65, ivl: 65, D: 4.8, leech: 0, s: 3, reps: 5, lapses: 4, warmup: false, retryCleared: false, sameDayRepeat: false, partialConfirm: false },
      highlights: [{ type: 'fixed', ply: uPlies[0], mv: fmtPlySan(line, uPlies[0]), text: 'cleared' }],
      newAuto: 2, overridden: null,
      runPreLive: [
        { kind: 'hes', key: k1, pk: pk1, ply: uPlies[1], san: fmtPlySan(line, uPlies[1]) },
        { kind: 'lapse', key: k0, pk: pk0, ply: uPlies[0], san: fmtPlySan(line, uPlies[0]) }
      ],
      newlyAllAuto: true, priorCleanCnt: 3, priorCleanBestSec: 12
    };
    const cAll5 = pickBreakthroughCue(baseLf);
    const t1WinsAll = !!cAll5 && cAll5.tier === 1 && cAll5.kind === 'live' && cAll5.text.includes('Live lapse proven');

    // Tier 1 hesitation when lapse not resolved
    GAME_SCAN.lapses.get(k0).resolved = false;
    const cHes = pickBreakthroughCue(baseLf);
    const t1Hes = !!cHes && cHes.tier === 1 && cHes.kind === 'live' && cHes.text.includes('Live pause proven');

    // Tier 1 suppressed on shaky and again
    const cShaky = pickBreakthroughCue({ ...baseLf, overridden: 'shaky' });
    const cAgainAll = pickBreakthroughCue({ ...baseLf, q: 'again', highlights: [] });
    const t1Suppressed = cShaky === null && cAgainAll === null;

    // 2. Strict priority cascade: 2 > 3 > 4 > 5
    const noLive = { ...baseLf, runPreLive: [] };
    const c2a = pickBreakthroughCue(noLive);
    const t2PosErr = !!c2a && c2a.tier === 2 && c2a.kind === 'leech' && c2a.text.includes('3/3');

    const noPosErr = { ...noLive, highlights: [] };
    const c2b = pickBreakthroughCue(noPosErr);
    const t2LineLeech = !!c2b && c2b.tier === 2 && c2b.kind === 'leech' && c2b.text.includes('3 clean');

    const noLeech = { ...noPosErr, before: { ...noPosErr.before, leech: 0 } };
    const c3Deep60 = pickBreakthroughCue(noLeech);
    const t3Deep60 = !!c3Deep60 && c3Deep60.tier === 3 && c3Deep60.kind === 'deep' && c3Deep60.text.includes('60d+');

    const c3Deep30 = pickBreakthroughCue({ ...noLeech, res: { ...noLeech.res, S: 34, ivl: 34 } });
    const t3Deep30 = !!c3Deep30 && c3Deep30.tier === 3 && c3Deep30.kind === 'deep' && c3Deep30.text.includes('30d+');

    const c3Firm7 = pickBreakthroughCue({ ...noLeech, res: { ...noLeech.res, S: 9.5, ivl: 9 } });
    const t3Firm7 = !!c3Firm7 && c3Firm7.tier === 3 && c3Firm7.kind === 'firm' && c3Firm7.text.includes('7d+');

    // Relearning recovery must NOT spuriously claim Firm/Deep entry
    const c3RelearnGuard = pickBreakthroughCue({
      ...noLeech,
      before: { state: 'relearning', S: 4, postRelearnS: 10, ivl: 10/1440, D: 6, leech: 0 },
      res: { ...noLeech.res, S: 10, ivl: 10 },
      newlyAllAuto: false, priorCleanCnt: 0
    });
    const t3RelearnBlocked = c3RelearnGuard === null;

    // Warmup / sameDayRepeat / retryCleared / partialConfirm block Tier 3
    const t3FlagBlocked =
      pickBreakthroughCue({ ...noLeech, res: { ...noLeech.res, S: 12, warmup: true }, newlyAllAuto: false, priorCleanCnt: 0 }) === null &&
      pickBreakthroughCue({ ...noLeech, res: { ...noLeech.res, S: 12, sameDayRepeat: true }, newlyAllAuto: false, priorCleanCnt: 0 }) === null &&
      pickBreakthroughCue({ ...noLeech, res: { ...noLeech.res, S: 12, retryCleared: true }, newlyAllAuto: false, priorCleanCnt: 0 }) === null &&
      pickBreakthroughCue({ ...noLeech, res: { ...noLeech.res, S: 12, partialConfirm: true }, newlyAllAuto: false, priorCleanCnt: 0 }) === null;

    // Tier 4 > Tier 5
    const noTier3 = { ...noLeech, before: { ...noLeech.before, S: 10, ivl: 10 }, res: { ...noLeech.res, S: 15, ivl: 15 } };
    const c4 = pickBreakthroughCue(noTier3);
    const t4Auto = !!c4 && c4.tier === 4 && c4.kind === 'auto' && c4.text.includes('Whole line automatic');

    // Tier 5 only
    const noTier4 = { ...noTier3, newlyAllAuto: false };
    const c5 = pickBreakthroughCue(noTier4);
    const t5Speed = !!c5 && c5.tier === 5 && c5.kind === 'speed' && c5.text.includes('8s') && c5.text.includes('prev 12s');
    const t5Needs2 = pickBreakthroughCue({ ...noTier4, priorCleanCnt: 1 }) === null;
    const t5NeedsFaster = pickBreakthroughCue({ ...noTier4, elapsedSec: 12 }) === null;

    // 3. buildFinishCardHtml(): at most 1 .fc-cue, dedup fixed & newAuto, preserve #fcFixWeakBtn, XSS escaped
    S.done = true; S.line = line; S.lastFinish = noLive;
    const htmlWithCue = buildFinishCardHtml();
    const cueCount1 = (htmlWithCue.match(/class="fc-cue /g) || []).length === 1;
    const noDupFixed = !htmlWithCue.includes('weak spot cleared (3/3)');
    const noDupNewAuto = !htmlWithCue.includes('now Automatic');

    // When cue === null and newAuto > 0, +N move(s) now Automatic still renders; #fcFixWeakBtn still renders when stubborn
    S.lastFinish = {
      ...noTier4, priorCleanCnt: 0, newAuto: 2,
      res: { ...noTier4.res, leech: 1, lapses: 4 }
    };
    const htmlNoCue = buildFinishCardHtml();
    const zeroCuePills = (htmlNoCue.match(/class="fc-cue /g) || []).length === 0;
    const keepsNewAutoWhenNoCue = htmlNoCue.includes('+2 moves now Automatic');
    const keepsFixWeakBtn = htmlNoCue.includes('id="fcFixWeakBtn"');

    // XSS escaping in .fc-cue
    GAME_SCAN.lapses.get(k0).resolved = true;
    S.lastFinish = {
      ...baseLf,
      runPreLive: [{ kind: 'lapse', key: k0, pk: pk0, ply: uPlies[0], san: '<img src=x onerror=alert(1)>' }]
    };
    const htmlXss = buildFinishCardHtml();
    const xssEscaped = !htmlXss.includes('<img src=x') && htmlXss.includes('&lt;img src=x onerror=alert(1)&gt;');

    // 4. Real finish() + overrideLastGrade('easy' | 'shaky') symmetry (incl. refreshLiveScanResolution)
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
    const target = ALL.find(l => l.gid === 'sc' && tierOf(l) === 'core' && getUserTurnPlies(l).length >= 3);
    const tPlies = getUserTurnPlies(target);
    ST[target.id] = { reps: 3, ivl: 5, S: 5, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 6*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, leech: 0 };
    // Pre-seed 2 prior clean REVLOG entries and an unresolved live lapse on ply 0
    REVLOG.push(
      { ts: now - 10*DAY, id: target.id, gid: target.gid, q: 'good', st: 'review', ivl: 3, S: 3, D: 5, sec: 20, mp: 0 },
      { ts: now - 6*DAY, id: target.id, gid: target.gid, q: 'good', st: 'review', ivl: 5, S: 5, D: 5, sec: 18, mp: 0 }
    );
    const lpk = target.keys[tPlies[0]];
    const lkey = target.side + '|' + lpk;
    GAME_SCAN = {
      source: 'raw',
      lapses: new Map([[lkey, { key: lkey, pk: lpk, side: target.side, lastTs: now - 5000, lines: [target], resolved: false }]]),
      hesitations: new Map(), lapsePks: new Set([lpk]), hesPks: new Set(), lapseByLineId: new Map()
    };
    const origStartMode = S.startMode;
    S.mode = 'drill'; S.sel = target.id; S.line = target; S.startMode = 'full'; S.forceFullOnce = true;
    startLine(false);
    const capturedPreLive = S.runPreLive.length === 1 && S.runPreLive[0].kind === 'lapse';
    // Play through line cleanly
    S.lineT0 = now - 9000;
    while(!S.done){
      if(userTurn()) play(S.line.moves[S.ply], true);
      else play(S.line.moves[S.ply], false);
    }
    const cueAfterFinish = pickBreakthroughCue(S.lastFinish);
    const finishResolvedLive = !!cueAfterFinish && cueAfterFinish.tier === 1 && GAME_SCAN.lapses.get(lkey).resolved === true;
    // Override shaky -> suppresses cue
    overrideLastGrade('shaky');
    const cueAfterShaky = pickBreakthroughCue(S.lastFinish);
    const shakyClearedCue = cueAfterShaky === null && (buildFinishCardHtml().match(/class="fc-cue /g) || []).length === 0;
    // Override easy -> re-enables cue and refreshes live scan resolution
    overrideLastGrade('easy');
    const cueAfterEasy = pickBreakthroughCue(S.lastFinish);
    const easyRestoredCue = !!cueAfterEasy && cueAfterEasy.tier === 1;
    S.startMode = origStartMode;

    // 5. Real whole-line automatic transition (only on first run becoming all auto, not second)
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = []; GAME_SCAN = null;
    ST[target.id] = { reps: 3, ivl: 8, S: 8, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 8*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, leech: 0 };
    tPlies.forEach((p, idx) => {
      POS_M[target.keys[p]] = { ok: idx === tPlies.length - 1 ? 2 : 4, last: now - 2*DAY, bad: 0, S: idx === tPlies.length - 1 ? 3.5 : 15, mv: moveKeyOf(target.moves[p]) };
    });
    S.mode = 'drill'; S.sel = target.id; S.line = target; S.startMode = 'full'; S.forceFullOnce = true;
    startLine(false);
    const preAllAutoFalse = S.runPreAllAuto === false;
    while(!S.done){
      if(userTurn()) play(S.line.moves[S.ply], true);
      else play(S.line.moves[S.ply], false);
    }
    const cueAllAuto = pickBreakthroughCue(S.lastFinish);
    const gotTier4 = !!cueAllAuto && cueAllAuto.tier === 4 && cueAllAuto.kind === 'auto';
    // Re-start same line: now S.runPreAllAuto is true, so Tier 4 will NOT re-trigger
    S.forceFullOnce = true;
    startLine(false);
    const preAllAutoTrue = S.runPreAllAuto === true;

    return {
      t1WinsAll, t1Hes, t1Suppressed,
      t2PosErr, t2LineLeech,
      t3Deep60, t3Deep30, t3Firm7, t3RelearnBlocked, t3FlagBlocked,
      t4Auto, t5Speed, t5Needs2, t5NeedsFaster,
      cueCount1, noDupFixed, noDupNewAuto, zeroCuePills, keepsNewAutoWhenNoCue, keepsFixWeakBtn, xssEscaped,
      capturedPreLive, finishResolvedLive, shakyClearedCue, easyRestoredCue,
      preAllAutoFalse, gotTier4, preAllAutoTrue
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M1 breakthrough cue check failed: ' + k));
});

test('Milestone 1: computeDailyReceipt (live + reload fallback + POS_M ok===3 + override + zero fallback + REPS_V4 + GAME_SCAN read-only)', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    const now = Date.now();
    const dayStart = studyDayStart(now);
    const dk = localDayKey(new Date(now));
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = []; GAME_SCAN = null; GAME_CACHE = { user: '', games: [], newestTs: 0 };
    S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();

    // 1. Zero fallback when nothing done
    const rZero = computeDailyReceipt(now, { done: 0, target: 0, left: 0 });
    const zeroFallbackOk = rZero.linesDone === 0 && rZero.firmPromos === 0 && rZero.deepPromos === 0 && rZero.newAutoCnt === 0 && rZero.avgSec === 0 && rZero.text === "✓ Today's lines done!";

    // 2. Live session receipt: 2 Firm promos, 1 Deep promo, 2 auto moves (1 persisted ok===3 + 1 transient S.todayNewAutoPks), avgSec
    const qLines = ALL.filter(isQueueLine).slice(0, 4);
    const [l1, l2, l3, l4] = qLines;
    ensureTodayTracker(now);
    S.todayBeforeS.set(l1.id, 4.5);
    S.todayBeforeS.set(l2.id, 6.0);
    S.todayBeforeS.set(l3.id, 24.0);
    S.todayBeforeS.set(l4.id, 12.0); // stays in Firm -> NOT a new promo

    ST[l1.id] = { reps: 4, ivl: 9, S: 9.2, D: 5, ease: 2.5, due: now + 9*DAY, lastRev: now, lapses: 0, s: 3, state: 'review', step: 0, seen: 1 };
    ST[l2.id] = { reps: 4, ivl: 11, S: 11.0, D: 5, ease: 2.5, due: now + 11*DAY, lastRev: now, lapses: 0, s: 3, state: 'review', step: 0, seen: 1 };
    ST[l3.id] = { reps: 6, ivl: 35, S: 35.4, D: 4.5, ease: 2.5, due: now + 35*DAY, lastRev: now, lapses: 0, s: 5, state: 'review', step: 0, seen: 1 };
    ST[l4.id] = { reps: 5, ivl: 18, S: 18.0, D: 5, ease: 2.5, due: now + 18*DAY, lastRev: now, lapses: 0, s: 4, state: 'review', step: 0, seen: 1 };

    // Pre-day REVLOG history (for reload fallback test below)
    REVLOG.push(
      { ts: now - 5*DAY, id: l1.id, gid: l1.gid, q: 'good', st: 'review', ivl: 5, S: 4.5, D: 5, sec: 15, mp: 0 },
      { ts: now - 6*DAY, id: l2.id, gid: l2.gid, q: 'good', st: 'review', ivl: 6, S: 6.0, D: 5, sec: 14, mp: 0 },
      { ts: now - 20*DAY, id: l3.id, gid: l3.gid, q: 'good', st: 'review', ivl: 24, S: 24.0, D: 4.6, sec: 16, mp: 0 },
      { ts: now - 10*DAY, id: l4.id, gid: l4.gid, q: 'good', st: 'review', ivl: 12, S: 12.0, D: 5, sec: 13, mp: 0 }
    );
    // Today's REVLOG entries (10s, 14s, 12s, 16s -> mean 13s; abandoned 99s excluded)
    REVLOG.push(
      { ts: dayStart + 1000, id: l1.id, gid: l1.gid, q: 'good', st: 'review', ivl: 9, S: 9.2, D: 5, sec: 10, mp: 0 },
      { ts: dayStart + 2000, id: l2.id, gid: l2.gid, q: 'good', st: 'review', ivl: 11, S: 11.0, D: 5, sec: 14, mp: 0 },
      { ts: dayStart + 3000, id: l3.id, gid: l3.gid, q: 'good', st: 'review', ivl: 35, S: 35.4, D: 4.5, sec: 12, mp: 0 },
      { ts: dayStart + 4000, id: l4.id, gid: l4.gid, q: 'good', st: 'review', ivl: 18, S: 18.0, D: 5, sec: 16, mp: 0 },
      { ts: dayStart + 5000, id: l4.id, gid: l4.gid, q: 'again', st: 'review', ivl: 0, S: 0, D: 6, sec: 99, mp: 2, abandoned: 1 }
    );

    const u1 = getUserTurnPlies(l1), u2 = getUserTurnPlies(l2);
    const p1 = u1[u1.length - 1], p2 = u2[u2.length - 1];
    const pkAuto1 = l1.keys[p1];
    const pkAuto2 = l2.keys[p2];
    POS_M[pkAuto1] = { ok: 3, last: dayStart + 1500, bad: 0, S: 10.0, mv: moveKeyOf(l1.moves[p1]) };
    POS_M[pkAuto2] = { ok: 4, last: dayStart + 2500, bad: 0, S: 18.0, mv: moveKeyOf(l2.moves[p2]) };
    S.todayNewAutoPks.add(pkAuto2);

    const rLive = computeDailyReceipt(now, { done: 4, target: 4, left: 0 });
    const liveOk = pkAuto1 !== pkAuto2 && rLive.linesDone === 4 && rLive.firmPromos === 2 && rLive.deepPromos === 1 &&
      rLive.newAutoCnt === 2 && rLive.avgSec === 13 &&
      rLive.text === '✓ 4 done · 2 Firm, 1 Deep · +2 auto · 13s avg';

    // 2b. overrideLastGrade('shaky') removes promo from receipt; overrideLastGrade('easy') restores it
    const l1RlIdx = REVLOG.findIndex(e => e.id === l1.id && e.ts >= dayStart);
    S.done = true; S.line = l1;
    S.lastFinish = { mode: 'drill', line: l1, q: 'good', before: { ...ST[l1.id], S: 4.5, ivl: 5 }, res: { ...ST[l1.id] }, revlogIdx: l1RlIdx, overridden: null };
    overrideLastGrade('shaky', { now });
    const rAfterShaky = computeDailyReceipt(now, { done: 3, target: 4, left: 1 });
    const shakyDropsPromo = rAfterShaky.firmPromos === 1 && rAfterShaky.deepPromos === 1;
    overrideLastGrade('easy', { now });
    const rAfterEasy = computeDailyReceipt(now, { done: 4, target: 4, left: 0 });
    const easyRestoresPromo = rAfterEasy.firmPromos === 2 && rAfterEasy.deepPromos === 1;

    // 3. Reload fallback: clear transient maps -> REVLOG fallback keeps 2 Firm + 1 Deep, POS_M ok===3 keeps 1 auto
    S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
    const rReload = computeDailyReceipt(now, { done: 4, target: 4, left: 0 });
    const reloadOk = rReload.firmPromos === 2 && rReload.deepPromos === 1 && rReload.newAutoCnt === 1 && rReload.avgSec === 13;

    // 4. renderDailyBar() renders .db-rcpt + #dbKeepBtn when left === 0 on Due tab
    S.tab = 0; S.sandbox = false; S.mode = 'drill';
    DAILY_STAT.day = dk; DAILY_STAT.bypassDay = '';
    DAILY_STAT.snap = { v: 6, ids: [l1.id, l2.id, l3.id, l4.id], revIds: [l1.id, l2.id, l3.id, l4.id], newIds: [], newAllow: 0, rolled: 0, rolledRev: 0, rolledLearn: 0 };
    renderDailyBar();
    const barHtml = $('dailyBar').innerHTML;
    const barRendersReceipt = barHtml.includes('class="db-rcpt"') && barHtml.includes('4 done') && barHtml.includes('2 Firm, 1 Deep') && barHtml.includes('+1 auto') && barHtml.includes('13s avg') && barHtml.includes('id="dbKeepBtn"');

    // 5. Study-day rollover clears transient tracker
    ensureTodayTracker(now);
    S.todayBeforeS.set('x', 5);
    S.todayNewAutoPks.add('y');
    ensureTodayTracker(now + 2*DAY);
    const rolloverCleared = S.todayBeforeS.size === 0 && S.todayNewAutoPks.size === 0;

    // 6. REPS_V4 round-trip unchanged & clears transient daily trackers
    const rawV4 = encodeSave();
    const decodedV4 = JSON.parse(decodeURIComponent(escape(atob(rawV4.slice('REPS_V4:'.length)))));
    const v4KeysOk = decodedV4.v === 4 && !('gameCache' in decodedV4) && !('todayBeforeS' in decodedV4) && !('todayNewAutoPks' in decodedV4);
    S.todayDay = dk; S.todayBeforeS.set('z', 3); S.todayNewAutoPks.add('z');
    await applySavePayload(rawV4);
    const payloadClearedTrackers = S.todayDay === '' && S.todayBeforeS.size === 0 && S.todayNewAutoPks.size === 0;

    // 7. Zero ST / POS_M mutation from GAME_SCAN
    const stSnap = JSON.stringify(ST);
    const pmSnap = JSON.stringify(POS_M);
    mergeGamesIntoCache([{ id: 'm1_g1', ts: now - 10000, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0, sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb6'], clk: null }], 'm1_u');
    recomputeGameScan();
    refreshLiveScanResolution(GAME_SCAN);
    const noGameScanMutation = JSON.stringify(ST) === stSnap && JSON.stringify(POS_M) === pmSnap;

    return { zeroFallbackOk, liveOk, shakyDropsPromo, easyRestoresPromo, reloadOk, barRendersReceipt, rolloverCleared, v4KeysOk, payloadClearedTrackers, noGameScanMutation };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M1 daily receipt check failed: ' + k));
});

test('Milestone 1 Iter 2 regressions: #switchBranchBtn, shared-prefix auto, transposition minPly, relearning prevIvl, override easy symmetry, Tier 5 hint guard, computeDailyReceipt hardening', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    const now = Date.now();
    const dayStart = studyDayStart(now);
    const dk = localDayKey(new Date(now));

    // Find an active non-off branching pair diverging at a user turn >= 2 (e.g. core vs alt/extra)
    const activeQ = ALL.filter(isQueueLine);
    const activeNonOff = ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off');
    let pairA = null, pairB = null, divPly = -1;
    outer: for(let i = 0; i < activeNonOff.length; i++){
      const a = activeNonOff[i];
      const want = a.side === 'w' ? 0 : 1;
      for(let j = 0; j < activeNonOff.length; j++){
        if(i === j) continue;
        const b = activeNonOff[j];
        if(a.side !== b.side || a.gid !== b.gid) continue;
        const minLen = Math.min(a.moves.length, b.moves.length);
        let d = -1;
        for(let p = 0; p < minLen; p++){
          if(moveKeyOf(a.moves[p]) !== moveKeyOf(b.moves[p])){ d = p; break; }
        }
        if(d >= 2 && d % 2 === want && getUserTurnPlies(a).length >= 3 && getUserTurnPlies(b).length >= 3){
          // Ensure b is the exact candidate altLine picks at (a.keys[d], b.moves[d])
          const arr = ACTIVE_POS_INDEX && ACTIVE_POS_INDEX[a.side] && ACTIVE_POS_INDEX[a.side].get(a.keys[d]) || [];
          const ent = arr.find(e => moveKeyOf(e.move) === moveKeyOf(b.moves[d]));
          const cands = ent ? ent.lines.filter(x => x.l && x.l.id !== a.id && tierOf(x.l) !== 'off' && x.nextPly <= x.l.moves.length) : [];
          const pick = cands.find(x => isActiveLine(x.l) && tierOf(x.l) === 'core' && passF(x.l))
            || cands.find(x => isActiveLine(x.l) && tierOf(x.l) === 'core')
            || cands.find(x => isActiveLine(x.l));
          if(pick && pick.l.id === b.id && pick.nextPly - 1 === d){
            pairA = a; pairB = b; divPly = d; break outer;
          }
        }
      }
    }
    const foundBranchPair = !!(pairA && pairB && divPly >= 2);

    // 1. Manual #switchBranchBtn: recaptures runPreAllAuto / runPreLive and filters/clears lineHighlights & lineNewAuto
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = []; GAME_SCAN = null;
    const uA = getUserTurnPlies(pairA), uB = getUserTurnPlies(pairB);
    ST[pairA.id] = { reps: 3, ivl: 8, S: 8, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 8*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, leech: 0 };
    ST[pairB.id] = { reps: 3, ivl: 8, S: 8, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 8*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, leech: 0 };
    // Make pairB 100% automatic before the run, while pairA's suffix is NOT automatic
    uB.forEach(p => { POS_M[pairB.keys[p]] = { ok: 4, last: now - 2*DAY, bad: 0, S: 15, mv: moveKeyOf(pairB.moves[p]) }; });
    const origHideName = S.hideName, origStartMode = S.startMode;
    S.mode = 'drill'; S.sel = pairA.id; S.line = pairA; S.hideName = false; S.startMode = 'full'; S.forceFullOnce = true;
    startLine(false);
    const manualStartPreAllAutoFalse = S.runPreAllAuto === false;
    while(S.ply < divPly){ play(S.line.moves[S.ply], userTurn()); }
    // Seed a highlight before divPly (should stay) and at/after divPly (should be filtered out)
    S.lineHighlights = [
      { type: 'fixed', ply: uA[0], mv: '1.kept', text: 'kept' },
      { type: 'fixed', ply: divPly, mv: 'drop', text: 'drop' }
    ];
    S.altBranch = { line: pairB, move: pairB.moves[divPly], nextPly: divPly + 1, transposed: false };
    render();
    const swBtn1 = $('switchBranchBtn');
    const hasSwitchBtn1 = !!(swBtn1 && typeof swBtn1.onclick === 'function');
    if(swBtn1) swBtn1.onclick();
    const manualSharedAllAutoSync = S.runPreAllAuto === true && S.lineHighlights.length === 1 && S.lineHighlights[0].ply === uA[0];
    while(!S.done){ play(S.line.moves[S.ply], userTurn()); }
    const manualNoFalseTier4 = S.lastFinish.newlyAllAuto === false && (!pickBreakthroughCue(S.lastFinish) || pickBreakthroughCue(S.lastFinish).tier !== 4);

    // 1b. Manual #switchBranchBtn with transposed: true clears highlights/newAuto/runNewAutoPks and applies minPly to runPreLive
    const uB0 = uB[0], uBLast = uB[uB.length - 1];
    const kEarly = pairB.side + '|' + pairB.keys[uB0];
    const kLate = pairB.side + '|' + pairB.keys[uBLast];
    GAME_SCAN = {
      source: 'raw',
      lapses: new Map([
        [kEarly, { key: kEarly, pk: pairB.keys[uB0], side: pairB.side, lastTs: now - 5000, lines: [pairB], resolved: false }],
        [kLate, { key: kLate, pk: pairB.keys[uBLast], side: pairB.side, lastTs: now - 5000, lines: [pairB], resolved: false }]
      ]),
      hesitations: new Map(), lapsePks: new Set([pairB.keys[uB0], pairB.keys[uBLast]]), hesPks: new Set(), lapseByLineId: new Map()
    };
    S.sel = pairA.id; S.line = pairA; S.forceFullOnce = true;
    startLine(false);
    while(S.ply < divPly){ play(S.line.moves[S.ply], userTurn()); }
    S.lineHighlights = [{ type: 'fixed', ply: uA[0], mv: 'old', text: 'old' }];
    S.lineNewAuto = 2;
    S.runNewAutoPks.add('dummy_pk');
    S.altBranch = { line: pairB, move: pairB.moves[divPly], nextPly: divPly + 1, transposed: true };
    render();
    const swBtn2 = $('switchBranchBtn');
    if(swBtn2) swBtn2.onclick();
    const manualTransposedSync =
      S.lineHighlights.length === 0 && S.lineNewAuto === 0 && S.runNewAutoPks.size === 0 &&
      !S.runPreLive.some(x => x.ply < divPly) && S.runPreLive.some(x => x.ply === uBLast);

    // 1c. Manual #switchBranchBtn into a New line clears highlights/newAuto/runNewAutoPks
    GAME_SCAN = null;
    delete ST[pairB.id];
    S.sel = pairA.id; S.line = pairA; S.forceFullOnce = true;
    startLine(false);
    while(S.ply < divPly){ play(S.line.moves[S.ply], userTurn()); }
    S.lineHighlights = [{ type: 'fixed', ply: uA[0], mv: 'old', text: 'old' }];
    S.lineNewAuto = 1;
    S.runNewAutoPks.add('dummy_pk2');
    S.altBranch = { line: pairB, move: pairB.moves[divPly], nextPly: divPly + 1, transposed: false };
    render();
    const swBtn3 = $('switchBranchBtn');
    if(swBtn3) swBtn3.onclick();
    const manualNewLineSync = S.intro === true && S.lineHighlights.length === 0 && S.lineNewAuto === 0 && S.runNewAutoPks.size === 0;

    // 2a. altLine shared-prefix auto-switch preserves Tier 4 when shared ply flipped automatic mid-run (P5.1)
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = []; GAME_SCAN = null;
    ST[pairA.id] = { reps: 3, ivl: 8, S: 8, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 8*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, leech: 0 };
    ST[pairB.id] = { reps: 3, ivl: 8, S: 8, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 8*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, leech: 0 };
    uB.forEach((p, idx) => {
      POS_M[pairB.keys[p]] = { ok: idx === 0 ? 2 : 4, last: now - 2*DAY, bad: 0, S: idx === 0 ? 3.5 : 15, mv: moveKeyOf(pairB.moves[p]) };
    });
    S.tab = TABS.length - 1; S.filt = 'all'; S.sel = 'random'; S.line = pairA; S.hideName = false; S.startMode = 'full'; S.forceFullOnce = true;
    startLine(false);
    while(S.ply < divPly){ play(S.line.moves[S.ply], userTurn()); }
    const sharedPlyAddedToRunSet = S.runNewAutoPks.has(pairB.keys[uB[0]]);
    attemptMove(pairB.moves[divPly].from, pairB.moves[divPly].to, pairB.moves[divPly].promo);
    const switchedToPairB = S.line && S.line.id === pairB.id && S.runPreAllAuto === false;
    while(!S.done){ play(S.line.moves[S.ply], userTurn()); }
    const cueSharedAuto = pickBreakthroughCue(S.lastFinish);
    const altSharedPreservesTier4 = sharedPlyAddedToRunSet && switchedToPairB && S.lastFinish.newlyAllAuto === true && !!cueSharedAuto && cueSharedAuto.tier === 4;
    S.tab = 0; S.filt = 'core';

    // 2b. altLine transposition (transposed=true) does NOT fire Tier 1 for unplayed earlier ply lapse (P5.2)
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = []; GAME_SCAN = null;
    const tr1 = { id: 'm1_tr1', gid: 'sc', k: 'm', n: 'Tr Line 1', m: '1.e4 e5 2.Nf3 Nc6 3.h3 Bc5', t: 'core' };
    const tr2 = { id: 'm1_tr2', gid: 'sc', k: 'm', n: 'Tr Line 2', m: '1.Nf3 Nc6 2.Ng1 Nb8 3.e4 e5 4.Nf3 Nc6 5.a3 a6', t: 'core' };
    PATCHES.added.push(tr1, tr2);
    rebuildRepertoire();
    const lTr1 = ALL.find(l => l.id === 'm1_tr1');
    const lTr2 = ALL.find(l => l.id === 'm1_tr2');
    ST[lTr1.id] = { reps: 3, ivl: 8, S: 8, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 8*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, leech: 0 };
    ST[lTr2.id] = { reps: 3, ivl: 8, S: 8, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 8*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, leech: 0 };
    const trLapsePk = lTr2.keys[2];
    const trLapseKey = 'w|' + trLapsePk;
    GAME_SCAN = {
      source: 'raw',
      lapses: new Map([[trLapseKey, { key: trLapseKey, pk: trLapsePk, side: 'w', lastTs: now - 5000, lines: [lTr2], resolved: false }]]),
      hesitations: new Map(), lapsePks: new Set([trLapsePk]), hesPks: new Set(), lapseByLineId: new Map()
    };
    S.sel = 'random'; S.line = lTr1; S.hideName = true; S.startMode = 'full'; S.forceFullOnce = true;
    startLine(false);
    while(S.ply < 4){ play(S.line.moves[S.ply], userTurn()); }
    attemptMove(lTr2.moves[8].from, lTr2.moves[8].to, lTr2.moves[8].promo);
    const transposedToTr2 = S.line && S.line.id === lTr2.id && S.runPreLive.length === 0;
    while(!S.done){ play(S.line.moves[S.ply], userTurn()); }
    const trCue = pickBreakthroughCue(S.lastFinish);
    const transpositionNoFalseTier1 = transposedToTr2 && (!trCue || trCue.tier !== 1);
    PATCHES.added = PATCHES.added.filter(x => x.id !== 'm1_tr1' && x.id !== 'm1_tr2');
    rebuildRepertoire();
    GAME_SCAN = null;

    // 3. Relearning prevIvl guard in pickBreakthroughCue AND finish() todayBeforeS
    const target = activeQ[0];
    const uT = getUserTurnPlies(target);
    const cLegacyRelearn = pickBreakthroughCue({
      mode: 'drill', line: target, q: 'good', elapsedSec: 10, cleanCnt: uT.length, totalUser: uT.length,
      before: { state: 'relearning', S: 0, postRelearnS: 0, prevIvl: 30, ivl: 10/1440, D: 6, leech: 0 },
      res: { state: 'review', S: 9.0, ivl: 9, D: 5.8, leech: 0, warmup: false, retryCleared: false, sameDayRepeat: false, partialConfirm: false },
      highlights: [], newAuto: 0, overridden: null, runPreLive: [], newlyAllAuto: false, priorCleanCnt: 0, priorCleanBestSec: 0
    });
    const relearnLegacyBlocked = cLegacyRelearn === null;

    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
    S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
    ST[target.id] = { reps: 5, ivl: 10/1440, S: 5.5, postRelearnS: 5.5, prevIvl: 25, D: 5.5, ease: 2.3, due: now - MIN, lastRev: now - 2*DAY, lapses: 1, s: 0, state: 'relearning', step: 0, seen: 1, leech: 0 };
    S.sel = target.id; S.line = target; S.startMode = 'full'; S.forceFullOnce = true;
    startLine(false);
    while(!S.done){ play(S.line.moves[S.ply], userTurn()); }
    overrideLastGrade('easy', { now });
    const cueRelearnEasy = pickBreakthroughCue(S.lastFinish);
    const rcptRelearnEasy = computeDailyReceipt(now, { done: 1, target: 1, left: 0 });
    const relearnEasyBlocked = (S.todayBeforeS.get(target.id) || 0) >= 25 && (!cueRelearnEasy || cueRelearnEasy.tier !== 3) && rcptRelearnEasy.firmPromos === 0;

    // 4a. overrideLastGrade('easy') preserves 3-clean leech clearing and stays symmetrical across easy -> shaky -> easy (P3.3)
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
    S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
    ST[target.id] = { reps: 6, ivl: 12, S: 12, D: 6.5, ease: 2.0, due: now - DAY, lastRev: now - 12*DAY, lapses: 4, s: 2, state: 'review', step: 0, seen: 1, leech: 1 };
    S.sel = target.id; S.line = target; S.startMode = 'full'; S.forceFullOnce = true;
    startLine(false);
    while(!S.done){ play(S.line.moves[S.ply], userTurn()); }
    const leechClearedOnGood = ST[target.id].leech === 0 && ST[target.id].lapses === 3 && pickBreakthroughCue(S.lastFinish).tier === 2;
    overrideLastGrade('easy', { now });
    const leechKeptOnEasy = ST[target.id].leech === 0 && ST[target.id].lapses === 3 && pickBreakthroughCue(S.lastFinish).tier === 2;
    overrideLastGrade('shaky', { now });
    const leechRevertedOnShaky = ST[target.id].leech === 1 && ST[target.id].lapses === 4 && pickBreakthroughCue(S.lastFinish) === null;
    overrideLastGrade('easy', { now });
    const leechSymmetryOnSecondEasy = ST[target.id].leech === 0 && ST[target.id].lapses === 3 && pickBreakthroughCue(S.lastFinish).tier === 2;
    const overrideEasyLeechOk = leechClearedOnGood && leechKeptOnEasy && leechRevertedOnShaky && leechSymmetryOnSecondEasy;

    // 4b. overrideLastGrade('easy') deletes stale REVLOG flag ('sd') and computeDailyReceipt counts Firm promo (P3.6 / 3c / 3d / E3a)
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
    S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
    ST[target.id] = { reps: 3, ivl: 5, S: 5, D: 5, ease: 2.5, due: now + 5*DAY, lastRev: dayStart + 1000, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, leech: 0 };
    S.sel = target.id; S.line = target; S.startMode = 'full'; S.forceFullOnce = true;
    startLine(false);
    while(!S.done){ play(S.line.moves[S.ply], userTurn()); }
    const sdFlagSetInitially = REVLOG[S.lastFinish.revlogIdx].flag === 'sd';
    overrideLastGrade('easy', { now });
    const sdFlagDeleted = !('flag' in REVLOG[S.lastFinish.revlogIdx]);
    const rcptAfterSdEasy = computeDailyReceipt(now, { done: 1, target: 1, left: 0 });
    // Also verify pre-existing saved REVLOG row with leftover flag:'w' + ovr:'easy' still counts
    REVLOG[S.lastFinish.revlogIdx].flag = 'w';
    const rcptWithLegacyFlagOvr = computeDailyReceipt(now, { done: 1, target: 1, left: 0 });
    const overrideEasyFlagOk = sdFlagSetInitially && sdFlagDeleted && ST[target.id].S >= 7 && rcptAfterSdEasy.firmPromos === 1 && rcptWithLegacyFlagOvr.firmPromos === 1;

    // 5. Tier 5 hint & miss guard (P3.4)
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
    ST[target.id] = { reps: 8, ivl: 65, S: 65, D: 4.5, ease: 2.5, due: now - DAY, lastRev: now - 65*DAY, lapses: 0, s: 5, state: 'review', step: 0, seen: 1, leech: 0 };
    REVLOG.push(
      { ts: now - 100*DAY, id: target.id, gid: target.gid, q: 'good', st: 'review', ivl: 30, S: 30, D: 4.5, sec: 30, mp: 0 },
      { ts: now - 65*DAY, id: target.id, gid: target.gid, q: 'good', st: 'review', ivl: 65, S: 65, D: 4.5, sec: 25, mp: 0 }
    );
    S.sel = target.id; S.line = target; S.startMode = 'full'; S.forceFullOnce = true;
    startLine(false);
    S.lineT0 = now - 8000;
    S.plyHinted.add(uT[0]); S.usedHint = true; S.hint = 2; S.plyHintLevel[uT[0]] = 2;
    while(!S.done){ play(S.line.moves[S.ply], userTurn()); }
    overrideLastGrade('easy', { now });
    const hintCueAfterEasy = pickBreakthroughCue(S.lastFinish);
    const partialEasyCue = pickBreakthroughCue({
      mode: 'drill', line: target, q: 'partial', usedHint: false, elapsedSec: 8, cleanCnt: uT.length, totalUser: uT.length,
      before: { state: 'review', S: 65, ivl: 65, D: 4.5, leech: 0 },
      res: { state: 'review', S: 80, ivl: 80, D: 4.5, leech: 0, warmup: false, retryCleared: false, sameDayRepeat: false, partialConfirm: false },
      highlights: [], newAuto: 0, overridden: 'easy', runPreLive: [], newlyAllAuto: false, priorCleanCnt: 2, priorCleanBestSec: 25
    });
    const tier5HintAndMissBlocked = S.lastFinish.usedHint === true && hintCueAfterEasy === null && partialEasyCue === null;

    // 6. computeDailyReceipt hardening: dayEnd bound, pre-day abandoned parity, active-line + .mv +auto check, linesDone consistency
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
    S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
    const lAct = activeQ[0];
    const uAct = getUserTurnPlies(lAct);
    const actPk = lAct.keys[uAct[uAct.length - 1]];
    const actMv = moveKeyOf(lAct.moves[uAct[uAct.length - 1]]);
    const wrongMv = actMv === 'a2-a3' ? 'h2-h3' : 'a2-a3';

    // Pre-day abandoned lapse parity (2b) + linesDone consistency
    ST[lAct.id] = { reps: 4, ivl: 9, S: 9.0, D: 5, ease: 2.5, due: now + 9*DAY, lastRev: now, lapses: 1, s: 1, state: 'review', step: 0, seen: 1 };
    REVLOG.push(
      { ts: dayStart - 3*DAY, id: lAct.id, gid: lAct.gid, q: 'good', st: 'review', ivl: 15, S: 15, D: 5, sec: 12, mp: 0 },
      { ts: dayStart - DAY + 1000, id: lAct.id, gid: lAct.gid, q: 'again', st: 'review', ivl: 4, S: 4, D: 6, sec: 10, mp: 1, abandoned: 1 },
      { ts: dayStart + 2000, id: lAct.id, gid: lAct.gid, q: 'good', st: 'review', ivl: 9, S: 9.0, D: 5, sec: 14, mp: 0 }
    );
    ensureTodayTracker(now);
    S.todayBeforeS.set(lAct.id, 4);
    const rPreAbLive = computeDailyReceipt(now, { done: 0, target: 0, left: 0 });
    S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
    const rPreAbReload = computeDailyReceipt(now, { done: 0, target: 0, left: 0 });
    const abandonedParityAndLinesDone = rPreAbLive.firmPromos === 1 && rPreAbReload.firmPromos === 1 && rPreAbLive.linesDone === 1 && rPreAbLive.text.includes('1 done');

    // Upper dayEnd bound (E3d): yesterday receipt must NOT include today's REVLOG or POS_M
    POS_M[actPk] = { ok: 3, last: dayStart + 1500, bad: 0, S: 10, mv: actMv };
    const rYesterday = computeDailyReceipt(dayStart - 12*60*MIN, { done: 0, target: 0, left: 0 });
    const dayEndBounded = rYesterday.linesDone === 0 && rYesterday.newAutoCnt === 0 && rYesterday.avgSec === 0 && rYesterday.text === "✓ Today's lines done!";

    // Active-line + .mv-verified +auto check (4a, 4a-live, 4d)
    POS_M = {};
    S.todayDay = dk; S.todayNewAutoPks.clear();
    // Mismatched .mv on active pk (both POS_M ok===3 and todayNewAutoPks)
    POS_M[actPk] = { ok: 3, last: dayStart + 1500, bad: 0, S: 10, mv: wrongMv };
    S.todayNewAutoPks.add(actPk);
    // Orphan pk
    const orphanPk = '8/8/8/8/8/8/8/4K2k w -';
    POS_M[orphanPk] = { ok: 3, last: dayStart + 1500, bad: 0, S: 10, mv: 'e1-e2' };
    S.todayNewAutoPks.add(orphanPk);
    // Inactive opening pk (pick a line whose gid is NOT in S.activeGids and whose leaf pk is unique to inactive lines)
    const activePkSet = new Set();
    ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off').forEach(l => getUserTurnPlies(l).forEach(p => activePkSet.add(l.keys[p])));
    const inactLine = ALL.find(l => !isActiveLine(l) && getUserTurnPlies(l).some(p => !activePkSet.has(l.keys[p])));
    const inactPly = inactLine ? getUserTurnPlies(inactLine).find(p => !activePkSet.has(inactLine.keys[p])) : -1;
    const inactPk = inactLine && inactPly >= 0 ? inactLine.keys[inactPly] : '';
    if(inactPk){
      POS_M[inactPk] = { ok: 3, last: dayStart + 1500, bad: 0, S: 10, mv: moveKeyOf(inactLine.moves[inactPly]) };
      S.todayNewAutoPks.add(inactPk);
    }
    const rBadAuto = computeDailyReceipt(now, { done: 0, target: 0, left: 0 });
    // Now fix actPk's .mv to match active line -> should count exactly 1
    POS_M[actPk].mv = actMv;
    const rGoodAuto = computeDailyReceipt(now, { done: 0, target: 0, left: 0 });
    const activeMvAutoCheck = !!inactPk && rBadAuto.newAutoCnt === 0 && rGoodAuto.newAutoCnt === 1;

    S.hideName = origHideName; S.startMode = origStartMode;
    return {
      foundBranchPair, manualStartPreAllAutoFalse, hasSwitchBtn1, manualSharedAllAutoSync, manualNoFalseTier4,
      manualTransposedSync, manualNewLineSync,
      altSharedPreservesTier4, transpositionNoFalseTier1,
      relearnLegacyBlocked, relearnEasyBlocked,
      overrideEasyLeechOk, overrideEasyFlagOk,
      tier5HintAndMissBlocked,
      abandonedParityAndLinesDone, dayEndBounded, activeMvAutoCheck
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M1 Iter 2 regression check failed: ' + k));
});

test('Milestone 1 Iter 3 regressions: startLine auto-skip minPly, real same-ply transposition prefix, cold-reload relearning prevIvl', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    const now = Date.now();
    const dayStart = studyDayStart(now);
    const origRandom = Math.random;
    Math.random = () => 0.5;
    try {
      // 1a. startLine smart auto-skip (default pauseSkipOnHes=false) excludes p < S.autoTo from S.runPreLive and does NOT fire Tier 1
      ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = []; GAME_SCAN = null;
      const lBr = ALL.find(l => l.id === 'sc_potter_qf6_oo');
      const hasPotter = !!(lBr && lBr.bp === 15);
      const uBr = lBr ? getUserTurnPlies(lBr) : [];
      ST[lBr.id] = { reps: 5, ivl: 65, S: 65, D: 4.5, ease: 2.5, due: now - DAY, lastRev: now - 65*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, leech: 0 };
      [0, 2].forEach(p => {
        POS_M[lBr.keys[p]] = { ok: 4, last: now - 2*DAY, bad: 0, S: 15, mv: moveKeyOf(lBr.moves[p]) };
      });
      const hesPk0 = lBr.keys[0];
      const hesKey0 = lBr.side + '|' + hesPk0;
      GAME_SCAN = {
        source: 'raw',
        lapses: new Map(),
        hesitations: new Map([[hesKey0, { key: hesKey0, pk: hesPk0, side: lBr.side, lastTs: now - 5000, lines: [lBr], resolved: false }]]),
        lapsePks: new Set(), hesPks: new Set([hesPk0]), lapseByLineId: new Map()
      };
      S.mode = 'drill'; S.sel = lBr.id; S.line = lBr; S.startMode = 'smart'; S.forceFullOnce = false;
      S.gmFilter.pauseSkipOnHes = false;
      startLine(false);
      const smartSkippedPly0 = S.autoTo > 0 && !S.runPreLive.some(x => x.ply < S.autoTo) && S.runPreAllAuto === false;
      while(!S.done){ play(S.line.moves[S.ply], S.ply >= S.autoTo && userTurn()); }
      const cueSmartHes = pickBreakthroughCue(S.lastFinish);
      const smartAutoSkipNoTier1 = smartSkippedPly0 && (!cueSmartHes || cueSmartHes.tier !== 1);

      // Positive control: hesitation at a PLAYED ply (>= S.autoTo) IS captured and fires Tier 1
      const playedPly = uBr.find(p => p >= 4);
      const hesPkPlayed = lBr.keys[playedPly];
      const hesKeyPlayed = lBr.side + '|' + hesPkPlayed;
      ST[lBr.id] = { reps: 5, ivl: 65, S: 65, D: 4.5, ease: 2.5, due: now - DAY, lastRev: now - 65*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, leech: 0 };
      GAME_SCAN = {
        source: 'raw',
        lapses: new Map(),
        hesitations: new Map([[hesKeyPlayed, { key: hesKeyPlayed, pk: hesPkPlayed, side: lBr.side, lastTs: now - 5000, lines: [lBr], resolved: false }]]),
        lapsePks: new Set(), hesPks: new Set([hesPkPlayed]), lapseByLineId: new Map()
      };
      S.sel = lBr.id; S.line = lBr; S.startMode = 'smart'; S.forceFullOnce = false;
      startLine(false);
      const smartCapturesPlayed = S.autoTo > 0 && S.runPreLive.some(x => x.ply === playedPly);
      while(!S.done){ play(S.line.moves[S.ply], S.ply >= S.autoTo && userTurn()); }
      const cueSmartPlayed = pickBreakthroughCue(S.lastFinish);
      const smartPlayedFiresTier1 = smartCapturesPlayed && !!cueSmartPlayed && cueSmartPlayed.tier === 1;

      // 1b. startLine branch mode (bp=15) excludes auto-skipped ply 0 lapse from S.runPreLive and does NOT fire Tier 1
      ST[lBr.id] = { reps: 5, ivl: 65, S: 65, D: 4.5, ease: 2.5, due: now - DAY, lastRev: now - 65*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, leech: 0 };
      GAME_SCAN = {
        source: 'raw',
        lapses: new Map([[hesKey0, { key: hesKey0, pk: hesPk0, side: lBr.side, lastTs: now - 5000, lines: [lBr], resolved: false }]]),
        hesitations: new Map(),
        lapsePks: new Set([hesPk0]), hesPks: new Set(), lapseByLineId: new Map()
      };
      S.sel = lBr.id; S.line = lBr; S.startMode = 'branch'; S.forceFullOnce = false;
      startLine(false);
      const branchSkipped = S.autoTo === 15 && !S.runPreLive.some(x => x.ply < 15);
      while(!S.done){ play(S.line.moves[S.ply], S.ply >= S.autoTo && userTurn()); }
      const cueBranchLapse = pickBreakthroughCue(S.lastFinish);
      const branchAutoSkipNoTier1 = branchSkipped && (!cueBranchLapse || cueBranchLapse.tier !== 1);

      // 1c. Manual #switchBranchBtn.onclick with !b.transposed and S.autoTo > 0 excludes auto-skipped plies < S.autoTo from S.runPreLive
      ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = []; GAME_SCAN = null;
      const swPool = ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off');
      let swA = null, swB = null, swDiv = -1;
      swOuter: for(let i = 0; i < swPool.length; i++){
        const a = swPool[i];
        const want = a.side === 'w' ? 0 : 1;
        for(let j = i + 1; j < swPool.length; j++){
          const b = swPool[j];
          if(a.side !== b.side) continue;
          const lim = Math.min(a.moves.length, b.moves.length);
          let d = 0;
          while(d < lim && a.keys[d] === b.keys[d] && moveKeyOf(a.moves[d]) === moveKeyOf(b.moves[d])) d++;
          if(d >= want + 2 && d < lim && d % 2 === want && a.keys[d] === b.keys[d] && getUserTurnPlies(a).length >= 3 && getUserTurnPlies(b).length >= 3){
            swA = a; swB = b; swDiv = d; break swOuter;
          }
        }
      }
      let manualSharedAutoSkipNoTier1 = false;
      if(swA && swB && swDiv >= 2){
        const u0 = swA.side === 'w' ? 0 : 1;
        ST[swA.id] = { reps: 5, ivl: 65, S: 65, D: 4.5, ease: 2.5, due: now - DAY, lastRev: now - 65*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, leech: 0 };
        ST[swB.id] = { reps: 5, ivl: 65, S: 65, D: 4.5, ease: 2.5, due: now - DAY, lastRev: now - 65*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, leech: 0 };
        POS_M[swA.keys[u0]] = { ok: 4, last: now - 2*DAY, bad: 0, S: 15, mv: moveKeyOf(swA.moves[u0]) };
        const swHesPk0 = swA.keys[u0];
        const swHesKey0 = swA.side + '|' + swHesPk0;
        GAME_SCAN = {
          source: 'raw',
          lapses: new Map(),
          hesitations: new Map([[swHesKey0, { key: swHesKey0, pk: swHesPk0, side: swA.side, lastTs: now - 5000, lines: [swA, swB], resolved: false }]]),
          lapsePks: new Set(), hesPks: new Set([swHesPk0]), lapseByLineId: new Map()
        };
        const origHide1c = S.hideName;
        S.mode = 'drill'; S.sel = swA.id; S.line = swA; S.hideName = false; S.startMode = 'smart'; S.forceFullOnce = false;
        S.gmFilter.pauseSkipOnHes = false;
        startLine(false);
        const preAutoTo = S.autoTo;
        while(S.ply < swDiv){ play(S.line.moves[S.ply], S.ply >= S.autoTo && userTurn()); }
        S.altBranch = { line: swB, move: swB.moves[swDiv], nextPly: swDiv + 1, transposed: false };
        render();
        const swBtnAuto = $('switchBranchBtn');
        const hasSwBtn = !!(swBtnAuto && typeof swBtnAuto.onclick === 'function');
        if(hasSwBtn) swBtnAuto.onclick();
        const excludedAutoSkipped = hasSwBtn && preAutoTo > u0 && S.autoTo > u0 && S.line && S.line.id === swB.id && !S.runPreLive.some(x => x.ply < S.autoTo);
        while(!S.done){ play(S.line.moves[S.ply], S.ply >= S.autoTo && userTurn()); }
        const cueManualAutoSkip = pickBreakthroughCue(S.lastFinish);
        S.hideName = origHide1c;
        manualSharedAutoSkipNoTier1 = excludedAutoSkipped && (!cueManualAutoSkip || cueManualAutoSkip.tier !== 1);
      }

      // 2. Real built-in same-ply transposition (sc_3d6 -> ph_3nc6 at ply 6) sets transposed=true and does NOT fire Tier 1 for unplayed ply 4
      ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = []; GAME_SCAN = null;
      const origGids = S.activeGids.slice();
      if(!S.activeGids.includes('sc')) S.activeGids.push('sc');
      if(!S.activeGids.includes('ph')) S.activeGids.push('ph');
      rebuildRepertoire(); buildTabs();
      const lSc = ALL.find(l => l.id === 'sc_3d6');
      const lPh = ALL.find(l => l.id === 'ph_3nc6');
      const foundRealSamePlyPair = !!(lSc && lPh && lSc.keys[4] !== lPh.keys[4] && lSc.keys[6] === lPh.keys[6]);
      ST[lSc.id] = { reps: 5, ivl: 65, S: 65, D: 4.5, ease: 2.5, due: now - DAY, lastRev: now - 65*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, leech: 0 };
      ST[lPh.id] = { reps: 5, ivl: 65, S: 65, D: 4.5, ease: 2.5, due: now - DAY, lastRev: now - 65*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, leech: 0 };
      const phPly4Pk = lPh.keys[4];
      const phPly4Key = 'w|' + phPly4Pk;
      GAME_SCAN = {
        source: 'raw',
        lapses: new Map([[phPly4Key, { key: phPly4Key, pk: phPly4Pk, side: 'w', lastTs: now - 5000, lines: [lPh], resolved: false }]]),
        hesitations: new Map(), lapsePks: new Set([phPly4Pk]), hesPks: new Set(), lapseByLineId: new Map()
      };
      S.tab = TABS.length - 1; S.filt = 'all'; S.sel = 'random'; S.line = lSc; S.startMode = 'full'; S.forceFullOnce = true; S.hideName = true;
      startLine(false);
      while(S.ply < 6){ play(S.line.moves[S.ply], userTurn()); }
      const altSamePly = altLine(lPh.moves[6]);
      const altFlagsTransposed = !!(altSamePly && altSamePly.line.id === 'ph_3nc6' && altSamePly.nextPly === 7 && altSamePly.transposed === true);
      attemptMove(lPh.moves[6].from, lPh.moves[6].to, lPh.moves[6].promo);
      const switchedPhCleanPreLive = S.line && S.line.id === 'ph_3nc6' && S.runPreLive.length === 0;
      while(!S.done){ play(S.line.moves[S.ply], userTurn()); }
      const cueRealSamePly = pickBreakthroughCue(S.lastFinish);
      const realSamePlyNoTier1 = foundRealSamePlyPair && altFlagsTransposed && switchedPhCleanPreLive && (!cueRealSamePly || cueRealSamePly.tier !== 1);
      S.tab = 0; S.filt = 'core'; S.activeGids = origGids; rebuildRepertoire(); buildTabs(); GAME_SCAN = null;

      // 3a. Cold-reload computeDailyReceipt after real pre-day penalizeIfDirty() lapse on Deep card (S=45 -> easy S~10.2) matches live (0 Firm / 0 Deep)
      const tLine = ALL.filter(isQueueLine)[0];
      const uT = getUserTurnPlies(tLine);
      ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
      S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
      ST[tLine.id] = { reps: 6, ivl: 45, S: 45, D: 5.0, ease: 2.5, due: dayStart - DAY, lastRev: dayStart - 46*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, leech: 0 };
      S.sel = tLine.id; S.line = tLine; S.startMode = 'full'; S.forceFullOnce = true; S.isFromRetry = false;
      startLine(false);
      // Trigger a real mid-line mistake and abandon via penalizeIfDirty()
      S.plyMissed.add(uT[0]); S.mistakes = 1; S.plyFailCnt[uT[0]] = 1;
      penalizeIfDirty();
      // Shift yesterday's abandoned lapse back before dayStart
      REVLOG[REVLOG.length - 1].ts = dayStart - 3600000;
      ST[tLine.id].lastRev = dayStart - 3600000;
      ST[tLine.id].due = dayStart - 3000000;
      S.retryQ = []; S.retryPly = {}; S.retryLeft = {}; S.spotOnly.clear(); S.isFromRetry = false;
      S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
      // Today: complete relearning line and tap Too easy
      S.sel = tLine.id; S.line = tLine; S.startMode = 'full'; S.forceFullOnce = true;
      startLine(false);
      while(!S.done){ play(S.line.moves[S.ply], userTurn()); }
      overrideLastGrade('easy', { now });
      const liveAbDeep = computeDailyReceipt(now, { done: 1, target: 1, left: 0 });
      S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
      const coldAbDeep = computeDailyReceipt(now, { done: 1, target: 1, left: 0 });
      const coldAbandonDeepOk = ST[tLine.id].S >= 7 && ST[tLine.id].prevIvl === 45 &&
        pickBreakthroughCue(S.lastFinish) === null &&
        liveAbDeep.firmPromos === 0 && liveAbDeep.deepPromos === 0 &&
        coldAbDeep.firmPromos === 0 && coldAbDeep.deepPromos === 0;

      // 3b. Cold-reload computeDailyReceipt after pre-day normal 'again' lapse on Firm card (prevIvl=18 -> easy S~10.6) matches live (0 Firm)
      ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
      S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
      ST[tLine.id] = { reps: 5, ivl: 10/1440, S: 4.5, postRelearnS: 4.5, prevIvl: 18, D: 6.0, ease: 2.2, due: now - MIN, lastRev: dayStart - 3600000, lapses: 1, s: 0, state: 'relearning', step: 0, seen: 1, leech: 0 };
      REVLOG.push({ ts: dayStart - 3600000, id: tLine.id, gid: tLine.gid, q: 'again', st: 'review', ivl: 10/1440, S: 4.5, D: 6.0, sec: 12, mp: 1 });
      S.sel = tLine.id; S.line = tLine; S.startMode = 'full'; S.forceFullOnce = true;
      startLine(false);
      while(!S.done){ play(S.line.moves[S.ply], userTurn()); }
      overrideLastGrade('easy', { now });
      const liveAgainFirm = computeDailyReceipt(now, { done: 1, target: 1, left: 0 });
      S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
      const coldAgainFirm = computeDailyReceipt(now, { done: 1, target: 1, left: 0 });
      const coldAgainFirmOk = ST[tLine.id].S >= 7 && ST[tLine.id].prevIvl === 18 &&
        pickBreakthroughCue(S.lastFinish) === null &&
        liveAgainFirm.firmPromos === 0 && coldAgainFirm.firmPromos === 0;

      // 3c. Cold-reload computeDailyReceipt after pre-day 'shaky' on Deep card (prevIvl=45, postRelearnS=22.5 -> easy S~53.1) matches live (0 Deep)
      ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
      S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
      ST[tLine.id] = { reps: 6, ivl: 45, S: 45, D: 5.0, ease: 2.5, due: dayStart - DAY, lastRev: dayStart - 46*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, leech: 0 };
      S.sel = tLine.id; S.line = tLine; S.startMode = 'full'; S.forceFullOnce = true;
      startLine(false);
      while(!S.done){ play(S.line.moves[S.ply], userTurn()); }
      overrideLastGrade('shaky', { now: dayStart - 3600000 });
      REVLOG[REVLOG.length - 1].ts = dayStart - 3600000;
      ST[tLine.id].lastRev = dayStart - 3600000;
      ST[tLine.id].due = dayStart - 3000000;
      S.retryQ = []; S.retryPly = {}; S.retryLeft = {}; S.spotOnly.clear(); S.isFromRetry = false;
      S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
      S.sel = tLine.id; S.line = tLine; S.startMode = 'full'; S.forceFullOnce = true;
      startLine(false);
      while(!S.done){ play(S.line.moves[S.ply], userTurn()); }
      overrideLastGrade('easy', { now });
      const liveShakyDeep = computeDailyReceipt(now, { done: 1, target: 1, left: 0 });
      S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
      const coldShakyDeep = computeDailyReceipt(now, { done: 1, target: 1, left: 0 });
      const coldShakyDeepOk = ST[tLine.id].S >= 30 && ST[tLine.id].prevIvl === 45 &&
        pickBreakthroughCue(S.lastFinish) === null &&
        liveShakyDeep.deepPromos === 0 && liveShakyDeep.firmPromos === 0 &&
        coldShakyDeep.deepPromos === 0 && coldShakyDeep.firmPromos === 0;

      // 3d. Positive control: non-relearning 'review' card (first.st==='review') with historical prevIvl=20 moving S=5 -> >=7 STILL counts 1 Firm live & reload
      ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
      S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
      ST[tLine.id] = { reps: 4, ivl: 5, S: 5.0, prevIvl: 20, D: 5.0, ease: 2.5, due: now - DAY, lastRev: now - 5*DAY, lapses: 1, s: 2, state: 'review', step: 0, seen: 1, leech: 0 };
      REVLOG.push({ ts: dayStart - 5*DAY, id: tLine.id, gid: tLine.gid, q: 'good', st: 'review', ivl: 5, S: 5.0, D: 5.0, sec: 10, mp: 0 });
      S.sel = tLine.id; S.line = tLine; S.startMode = 'full'; S.forceFullOnce = true;
      startLine(false);
      while(!S.done){ play(S.line.moves[S.ply], userTurn()); }
      const liveHistReview = computeDailyReceipt(now, { done: 1, target: 1, left: 0 });
      S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
      const coldHistReview = computeDailyReceipt(now, { done: 1, target: 1, left: 0 });
      const reviewHistPrevIvlStillPromotes = ST[tLine.id].S >= 7 && ST[tLine.id].S < 30 && ST[tLine.id].prevIvl === 20 &&
        liveHistReview.firmPromos === 1 && coldHistReview.firmPromos === 1;

      return {
        hasPotter, smartAutoSkipNoTier1, smartPlayedFiresTier1, branchAutoSkipNoTier1, manualSharedAutoSkipNoTier1,
        realSamePlyNoTier1, coldAbandonDeepOk, coldAgainFirmOk, coldShakyDeepOk, reviewHistPrevIvlStillPromotes
      };
    } finally {
      Math.random = origRandom;
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M1 Iter 3 regression check failed: ' + k));
});

test('Milestone 2: computeStabilityLadder, computeDueForecast7d, computeRhythm30d, DST/4AM boundaries & #statsPanel HTML + REPS_V4', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    const now = Date.now();
    const core = ALL.filter(isQueueLine);
    const sample = core.slice(0, 12);

    // 1. computeStabilityLadder: empty & all-new states
    ST = {};
    const ladEmpty = computeStabilityLadder([], now);
    const emptyOk = ladEmpty.total === 0 && ladEmpty.avgR === null && ladEmpty.reviewCnt === 0 &&
      ladEmpty.buckets.new === 0 && ladEmpty.buckets.learn === 0 && ladEmpty.buckets.young === 0 &&
      ladEmpty.buckets.firm === 0 && ladEmpty.buckets.deep === 0;

    const ladAllNew = computeStabilityLadder(sample, now);
    const allNewOk = ladAllNew.total === 12 && ladAllNew.buckets.new === 12 &&
      ladAllNew.avgR === null && ladAllNew.reviewCnt === 0;

    // 2. computeStabilityLadder: all 5 buckets, S vs ivl precedence, boundary thresholds, exact Avg R %
    // 0,1: New (2)
    // 2: learning, 3: relearning -> Learn/Rel (2)
    // 4: Young S=2 (lastRev=now-1d), 5: Young boundary S=6.99 (lastRev=now-2d) -> Young (2)
    // 6: Firm boundary S=7.0 (ivl=3, verifies S wins over ivl; lastRev=now-3d), 7: Firm boundary S=29.99 (lastRev=now-10d),
    // 8: Firm legacy (S=0, ivl=14, no lastRev, due=now+4d -> elapsed=10d) -> Firm (3)
    // 9: Deep boundary S=30.0 (lastRev=now-5d), 10: Deep legacy (S=0, ivl=45, lastRev=now-15d), 11: Deep S=60 (lastRev=now-10d) -> Deep (3)
    ST[sample[2].id] = { reps: 1, ivl: 10/1440, S: 1.2, D: 5, due: now + 10*MIN, lastRev: now, lapses: 0, s: 1, state: 'learning', step: 0, seen: 1 };
    ST[sample[3].id] = { reps: 3, ivl: 10/1440, S: 4.0, D: 6, due: now + 10*MIN, lastRev: now, lapses: 1, s: 0, state: 'relearning', step: 0, seen: 1 };
    ST[sample[4].id] = { reps: 2, ivl: 2, S: 2.0, D: 5, due: now + DAY, lastRev: now - 1*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };
    ST[sample[5].id] = { reps: 3, ivl: 7, S: 6.99, D: 5, due: now + 5*DAY, lastRev: now - 2*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1 };
    ST[sample[6].id] = { reps: 3, ivl: 3, S: 7.0, D: 5, due: now + 4*DAY, lastRev: now - 3*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1 };
    ST[sample[7].id] = { reps: 5, ivl: 28, S: 29.99, D: 4.8, due: now + 18*DAY, lastRev: now - 10*DAY, lapses: 0, s: 5, state: 'review', step: 0, seen: 1 };
    ST[sample[8].id] = { reps: 4, ivl: 14, S: 0, D: 5, due: now + 4*DAY, lastRev: 0, lapses: 0, s: 4, state: 'review', step: 0, seen: 1 };
    ST[sample[9].id] = { reps: 6, ivl: 30, S: 30.0, D: 4.5, due: now + 25*DAY, lastRev: now - 5*DAY, lapses: 0, s: 6, state: 'review', step: 0, seen: 1 };
    ST[sample[10].id] = { reps: 7, ivl: 45, S: 0, D: 4.2, due: now + 30*DAY, lastRev: now - 15*DAY, lapses: 0, s: 7, state: 'review', step: 0, seen: 1 };
    ST[sample[11].id] = { reps: 8, ivl: 60, S: 60.0, D: 4.0, due: now + 50*DAY, lastRev: now - 10*DAY, lapses: 0, s: 8, state: 'review', step: 0, seen: 1 };

    const ladMix = computeStabilityLadder(sample, now);
    const expRs = [
      fsrsR(1, 2.0),
      fsrsR(2, 6.99),
      fsrsR(3, 7.0),
      fsrsR(10, 29.99),
      fsrsR(10, 14),
      fsrsR(5, 30.0),
      fsrsR(15, 45),
      fsrsR(10, 60.0)
    ];
    const expAvgR = Math.round((expRs.reduce((a, b) => a + b, 0) / expRs.length) * 100);
    const bucketsSum = ladMix.buckets.new + ladMix.buckets.learn + ladMix.buckets.young + ladMix.buckets.firm + ladMix.buckets.deep;
    const ladMixOk = ladMix.total === 12 && bucketsSum === 12 &&
      ladMix.buckets.new === 2 && ladMix.buckets.learn === 2 &&
      ladMix.buckets.young === 2 && ladMix.buckets.firm === 3 && ladMix.buckets.deep === 3 &&
      ladMix.reviewCnt === 8 && ladMix.avgR === expAvgR && Number.isFinite(ladMix.avgR);

    // 3. computeDueForecast7d: overdue/today/missing/intra-day -> Td, +1..+6, >= +7 excluded, cap vs budget, Lightest tie-break
    ST = {};
    const fLines = core.slice(0, 16);
    const base = new Date(studyDayStart(now));
    const y = base.getFullYear(), m = base.getMonth(), d0 = base.getDate();
    const ds = [];
    for(let i = 0; i <= 7; i++) ds.push(new Date(y, m, d0 + i, 4, 0, 0, 0).getTime());

    // fLines[0]: new (must not be counted)
    // fLines[1]: overdue (ds[0] - 2*DAY) -> Td
    // fLines[2]: missing due (0) -> Td
    // fLines[3]: intra-day learning (now + 10m) -> Td
    // fLines[4]: due just before tomorrow 4am (ds[1] - 1000) -> Td (total Td = 4)
    // fLines[5], [6]: due on day +1 (ds[1], ds[2]-1) -> +1 (2)
    // fLines[7]: due on day +2 (ds[2] + 3600000) -> +2 (1)
    // fLines[8], [9], [10]: due on day +3 -> +3 (3)
    // fLines[11]: due on day +4 -> +4 (1) -- ties with +2, earliest +2 must win Lightest!
    // fLines[12], [13]: due on day +5 -> +5 (2)
    // fLines[14]: due on day +6 (ds[7] - 1) -> +6 (1)
    // fLines[15]: due at exact ds[7] (beyond 7d) -> excluded!
    const mkRev = due => ({ reps: 3, ivl: 5, S: 5, D: 5, due, lastRev: now - 2*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 });
    ST[fLines[1].id] = mkRev(ds[0] - 2*DAY);
    ST[fLines[2].id] = mkRev(0);
    ST[fLines[3].id] = { reps: 1, ivl: 10/1440, S: 1.2, D: 5, due: Math.min(now + 10*MIN, ds[1] - 60000), lastRev: now, lapses: 0, s: 1, state: 'learning', step: 0, seen: 1 };
    ST[fLines[4].id] = mkRev(ds[1] - 1000);
    ST[fLines[5].id] = mkRev(ds[1]);
    ST[fLines[6].id] = mkRev(ds[2] - 1);
    ST[fLines[7].id] = mkRev(ds[2] + 3600000);
    ST[fLines[8].id] = mkRev(ds[3] + 1000);
    ST[fLines[9].id] = mkRev(ds[3] + 2000);
    ST[fLines[10].id] = mkRev(ds[3] + 3000);
    ST[fLines[11].id] = mkRev(ds[4] + 1000);
    ST[fLines[12].id] = mkRev(ds[5] + 1000);
    ST[fLines[13].id] = mkRev(ds[5] + 2000);
    ST[fLines[14].id] = mkRev(ds[7] - 1);
    ST[fLines[15].id] = mkRev(ds[7]);

    const origMaxRev = S.maxRevDay;
    S.maxRevDay = 15;
    const fcCap = computeDueForecast7d(fLines, now);
    const countsCap = fcCap.days.map(d => d.count);
    const fcCapOk = fcCap.days.length === 7 && fcCap.days[0].label === 'Td' &&
      JSON.stringify(countsCap) === JSON.stringify([4, 2, 1, 3, 1, 2, 1]) &&
      fcCap.ceiling === 15 && fcCap.ceilingMode === 'cap' && fcCap.maxCount === 4 &&
      fcCap.lightest.idx === 2 && fcCap.lightest.count === 1 && fcCap.lightest.label === fcCap.days[2].label;

    // Auto budget mode when S.maxRevDay === 0, plus Td=0 must NOT be picked as Lightest
    ST[fLines[1].id] = mkRev(ds[7] + DAY);
    ST[fLines[2].id] = mkRev(ds[7] + DAY);
    ST[fLines[3].id] = mkRev(ds[7] + DAY);
    ST[fLines[4].id] = mkRev(ds[7] + DAY);
    S.maxRevDay = 0;
    const fcAuto = computeDueForecast7d(fLines, now);
    const expBudgetCeil = Math.max(1, effectiveReviewCap(now));
    const fcAutoOk = fcAuto.days[0].count === 0 && fcAuto.ceiling === expBudgetCeil &&
      fcAuto.ceilingMode === 'budget' && fcAuto.lightest.idx === 2 && fcAuto.lightest.count === 1;
    S.maxRevDay = origMaxRev;

    // Early-morning 02:30 AM study-day anchor check
    const earlyAm = new Date(2026, 11, 28, 2, 30, 0).getTime(); // Dec 28 02:30 -> study day Dec 27
    const fcEarly = computeDueForecast7d([], earlyAm);
    const dEarly0 = new Date(fcEarly.days[0].dayStart);
    const dEarly1 = new Date(fcEarly.days[1].dayStart);
    const earlyAmOk = dEarly0.getFullYear() === 2026 && dEarly0.getMonth() === 11 && dEarly0.getDate() === 27 && dEarly0.getHours() === 4 &&
      dEarly1.getFullYear() === 2026 && dEarly1.getMonth() === 11 && dEarly1.getDate() === 28 && dEarly1.getHours() === 4;

    // 4. computeRhythm30d: exact 30-day window oldest->today, threshold boundaries, missing days
    const origDays = STUDY_TIME.days;
    STUDY_TIME.days = null;
    const rhyNull = computeRhythm30d(now);
    const rhyNullOk = rhyNull.length === 30 && rhyNull.every(c => c.sec === 0 && c.level === 0);

    const testDays = {};
    const dkAt = offset => localDayKey(new Date(y, m, d0 - offset, 4, 0, 0, 0));
    testDays[dkAt(29)] = 0;      // oldest: lv 0
    testDays[dkAt(28)] = -50;    // negative clamped -> 0, lv 0
    testDays[dkAt(27)] = 1;      // lv 1 (<10m)
    testDays[dkAt(26)] = 599;    // lv 1 (<10m)
    testDays[dkAt(25)] = 600;    // lv 2 (10-25m)
    testDays[dkAt(24)] = 1499;   // lv 2 (10-25m)
    testDays[dkAt(23)] = 1500;   // lv 3 (25m+)
    testDays[dkAt(0)] = 2100;    // today: lv 3
    STUDY_TIME.days = testDays;
    const rhy = computeRhythm30d(now);
    const uniqueDks = new Set(rhy.map(c => c.dk)).size;
    const rhyOk = rhy.length === 30 && uniqueDks === 30 &&
      rhy[0].dk === dkAt(29) && rhy[0].sec === 0 && rhy[0].level === 0 &&
      rhy[1].dk === dkAt(28) && rhy[1].sec === 0 && rhy[1].level === 0 &&
      rhy[2].dk === dkAt(27) && rhy[2].sec === 1 && rhy[2].level === 1 &&
      rhy[3].dk === dkAt(26) && rhy[3].sec === 599 && rhy[3].level === 1 &&
      rhy[4].dk === dkAt(25) && rhy[4].sec === 600 && rhy[4].level === 2 &&
      rhy[5].dk === dkAt(24) && rhy[5].sec === 1499 && rhy[5].level === 2 &&
      rhy[6].dk === dkAt(23) && rhy[6].sec === 1500 && rhy[6].level === 3 &&
      rhy[29].dk === localDayKey(new Date(now)) && rhy[29].sec === 2100 && rhy[29].level === 3;

    const rhyEarly = computeRhythm30d(earlyAm);
    const rhyEarlyOk = rhyEarly.length === 30 && rhyEarly[29].dk === '2026-12-27' && rhyEarly[0].dk === '2026-11-28';

    // 5. #statsPanel HTML rendering (empty + seeded + empty coreLines) + REPS_V4 round-trip
    ST = {}; STUDY_TIME.days = {};
    $('statsPanel').style.display = 'none';
    $('statsTogBtn').click();
    const htmlEmpty = $('statsPanel').innerHTML;
    const statsEmptyOk = htmlEmpty.includes('id="stM2Card"') &&
      htmlEmpty.includes('Stability Ladder') && htmlEmpty.includes('Avg R <b>--</b>') &&
      htmlEmpty.includes('7-Day Forecast') && htmlEmpty.includes('Lightest:') &&
      htmlEmpty.includes('30-Day Rhythm') &&
      (htmlEmpty.match(/class="st-fc-col/g) || []).length === 7 &&
      (htmlEmpty.match(/class="st-rhy-cell /g) || []).length === 30 &&
      (htmlEmpty.match(/st-rhy-cell [^"]*today/g) || []).length === 1 &&
      !htmlEmpty.includes('NaN') && !htmlEmpty.includes('undefined') && !htmlEmpty.includes('Infinity');

    // Empty coreLines direct check
    const htmlZeroCore = buildStatsM2CardHtml([], now);
    const zeroCoreOk = !htmlZeroCore.includes('class="st-lad-seg') && htmlZeroCore.includes('Avg R <b>--</b>') && !htmlZeroCore.includes('NaN');

    // Seeded #statsPanel check
    ST[sample[2].id] = { reps: 1, ivl: 10/1440, S: 1.2, D: 5, due: Math.min(now + 10*MIN, ds[1] - 60000), lastRev: now, lapses: 0, s: 1, state: 'learning', step: 0, seen: 1 };
    ST[sample[4].id] = { reps: 2, ivl: 3, S: 3.0, D: 5, due: ds[1] + 1000, lastRev: now - 1*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };
    ST[sample[6].id] = { reps: 4, ivl: 14, S: 14.0, D: 5, due: ds[2] + 1000, lastRev: now - 4*DAY, lapses: 0, s: 4, state: 'review', step: 0, seen: 1 };
    ST[sample[9].id] = { reps: 7, ivl: 40, S: 40.0, D: 4.5, due: ds[3] + 1000, lastRev: now - 8*DAY, lapses: 0, s: 6, state: 'review', step: 0, seen: 1 };
    STUDY_TIME.days = testDays;
    S.maxRevDay = 15;
    $('statsPanel').style.display = 'none';
    $('statsTogBtn').click();
    const htmlSeed = $('statsPanel').innerHTML;
    const statsSeedOk = htmlSeed.includes('id="stM2Card"') &&
      (htmlSeed.match(/class="st-lad-seg /g) || []).length === 5 &&
      /Avg R <b>\\d+%<\\/b>/.test(htmlSeed) &&
      htmlSeed.includes('cap 15') &&
      htmlSeed.includes('lv-0') && htmlSeed.includes('lv-1') && htmlSeed.includes('lv-2') && htmlSeed.includes('lv-3') &&
      !htmlSeed.includes('NaN') && !htmlSeed.includes('undefined');
    $('statsPanel').style.display = 'none';
    S.maxRevDay = origMaxRev;

    // REPS_V4 round-trip preserved
    const encoded = encodeSave();
    const decoded = JSON.parse(decodeURIComponent(escape(atob(encoded.slice('REPS_V4:'.length)))));
    ST = {}; STUDY_TIME = { totalSec: 0, days: {} };
    await applySavePayload(encoded);
    const rhyAfter = computeRhythm30d(now);
    const repsV4Ok = encoded.startsWith('REPS_V4:') && decoded.v === 4 &&
      STUDY_TIME.days[dkAt(0)] === 2100 && STUDY_TIME.days[dkAt(23)] === 1500 &&
      STUDY_TIME.days[dkAt(25)] === 600 && rhyAfter[29].level === 3 && rhyAfter[6].level === 3 &&
      Object.keys(ST).length === 4;
    // 6. M2 Iteration 2 regression checks: corrupt/partial ST, negative/non-finite S/ivl/lastRev/due, non-finite ceiling/avgSec/budgetMin, boolean rhythm coercion
    const savedAvgSec = DAILY_STAT.avgSec;
    const savedBudgetMin = S.budgetMin;

    // 6a. stab vs curS consistency on negative/non-finite S, ivl, lastRev
    ST = {};
    ST[sample[0].id] = { reps: 3, seen: 1, state: 'review', S: -5, ivl: 14, lastRev: now - 2*DAY, due: now + 12*DAY };
    const ladNegS = computeStabilityLadder([sample[0]], now);
    const negSOk = ladNegS.buckets.firm === 1 && ladNegS.reviewCnt === 1 && ladNegS.avgR === Math.round(fsrsR(2, 14) * 100);

    ST = {};
    ST[sample[0].id] = { reps: 3, seen: 1, state: 'review', S: 0, ivl: -10, lastRev: now - 1*DAY, due: now };
    const ladNegIvl = computeStabilityLadder([sample[0]], now);
    const negIvlOk = ladNegIvl.buckets.young === 1 && ladNegIvl.reviewCnt === 1 && ladNegIvl.avgR === Math.round(fsrsR(1, 1) * 100);

    ST = {};
    ST[sample[0].id] = { reps: 3, seen: 1, state: 'review', S: Infinity, ivl: 0, lastRev: 0, due: 0 };
    const ladInfS = computeStabilityLadder([sample[0]], now);
    const infSOk = ladInfS.buckets.young === 1 && ladInfS.reviewCnt === 1 && ladInfS.avgR === Math.round(fsrsR(1, 1) * 100);

    ST = {};
    ST[sample[0].id] = { reps: 3, seen: 1, state: 'review', S: 10, ivl: 10, lastRev: 'corrupt', due: now + 5*DAY };
    const ladBadRev = computeStabilityLadder([sample[0]], now);
    const badRevOk = ladBadRev.buckets.firm === 1 && ladBadRev.reviewCnt === 1 && ladBadRev.avgR === Math.round(fsrsR(5, 10) * 100);

    // 6b. Corrupt/partial ST entries & hybrid state:'new' with seen/lapses
    ST = {};
    ST[sample[0].id] = {};
    ST[sample[1].id] = { state: 'new' };
    ST[sample[2].id] = 42;
    ST[sample[3].id] = [];
    ST[sample[4].id] = { reps: 0, ivl: 0, lapses: 0, seen: 1, state: 'new' };
    ST[sample[5].id] = { reps: 0, ivl: 0, lapses: 2, seen: 0, state: 'new' };
    const ladCorrupt = computeStabilityLadder(sample.slice(0, 6), now);
    const fcCorruptNew = computeDueForecast7d(sample.slice(0, 4), now);
    const corruptStOk = ladCorrupt.total === 6 && ladCorrupt.buckets.new === 4 &&
      ladCorrupt.buckets.learn === 2 && ladCorrupt.buckets.young === 0 &&
      ladCorrupt.reviewCnt === 0 && ladCorrupt.avgR === null &&
      fcCorruptNew.days.every(d => d.count === 0);

    // 6c. Forecast due sanitization (Infinity/NaN/'bad' excluded consistently, boolean -> Td)
    ST = {};
    ST[sample[0].id] = { reps: 2, seen: 1, state: 'review', due: Infinity };
    ST[sample[1].id] = { reps: 2, seen: 1, state: 'review', due: NaN };
    ST[sample[2].id] = { reps: 2, seen: 1, state: 'review', due: 'bad' };
    ST[sample[3].id] = { reps: 2, seen: 1, state: 'review', due: true };
    const fcBadDue = computeDueForecast7d(sample.slice(0, 4), now);
    const badDueOk = fcBadDue.days[0].count === 1 && fcBadDue.days.slice(1).every(d => d.count === 0);

    // 6d. Non-finite ceiling / avgSec / budgetMin / boolean maxRevDay + clean HTML
    ST = {};
    ST[sample[0].id] = { reps: 2, seen: 1, state: 'review', S: 5, ivl: 5, due: ds[0] + 1000, lastRev: now - DAY };
    const badCeilChecks = [];
    const checkNoBadHtml = h => !h.includes('NaN') && !h.includes('Infinity') && !h.includes('undefined');

    S.maxRevDay = 0; DAILY_STAT.avgSec = 'bad'; S.budgetMin = 25;
    let fcTmp = computeDueForecast7d([sample[0]], now);
    badCeilChecks.push(Number.isFinite(fcTmp.ceiling) && fcTmp.ceiling === 20 && fcTmp.ceilingMode === 'budget' && checkNoBadHtml(buildStatsM2CardHtml([sample[0]], now)));

    S.maxRevDay = Infinity; DAILY_STAT.avgSec = 50; S.budgetMin = 25;
    fcTmp = computeDueForecast7d([sample[0]], now);
    badCeilChecks.push(Number.isFinite(fcTmp.ceiling) && fcTmp.ceiling > 0 && fcTmp.ceilingMode === 'budget' && checkNoBadHtml(buildStatsM2CardHtml([sample[0]], now)));

    S.maxRevDay = 0; DAILY_STAT.avgSec = 50; S.budgetMin = 'bad';
    fcTmp = computeDueForecast7d([sample[0]], now);
    badCeilChecks.push(Number.isFinite(fcTmp.ceiling) && fcTmp.ceiling === 20 && fcTmp.ceilingMode === 'budget' && checkNoBadHtml(buildStatsM2CardHtml([sample[0]], now)));

    S.maxRevDay = 0; DAILY_STAT.avgSec = 50; S.budgetMin = Infinity;
    fcTmp = computeDueForecast7d([sample[0]], now);
    badCeilChecks.push(Number.isFinite(fcTmp.ceiling) && fcTmp.ceiling === 20 && fcTmp.ceilingMode === 'budget' && checkNoBadHtml(buildStatsM2CardHtml([sample[0]], now)));

    S.maxRevDay = true; DAILY_STAT.avgSec = 50; S.budgetMin = 25;
    fcTmp = computeDueForecast7d([sample[0]], now);
    badCeilChecks.push(fcTmp.ceilingMode === 'budget' && Number.isFinite(fcTmp.ceiling) && fcTmp.ceiling > 0);

    S.maxRevDay = 0.4;
    fcTmp = computeDueForecast7d([sample[0]], now);
    badCeilChecks.push(fcTmp.ceilingMode === 'cap' && fcTmp.ceiling === 1);

    S.maxRevDay = origMaxRev; DAILY_STAT.avgSec = savedAvgSec; S.budgetMin = savedBudgetMin;
    const badCeilOk = badCeilChecks.every(Boolean);

    // 6e. computeRhythm30d rejects boolean true coercion
    STUDY_TIME.days = { [dkAt(0)]: true, [dkAt(1)]: false, [dkAt(2)]: '600' };
    const rhyBool = computeRhythm30d(now);
    const rhyBoolOk = rhyBool[29].sec === 0 && rhyBool[29].level === 0 &&
      rhyBool[28].sec === 0 && rhyBool[28].level === 0 &&
      rhyBool[27].sec === 600 && rhyBool[27].level === 2;
    STUDY_TIME.days = origDays;

    return {
      emptyOk, allNewOk, ladMixOk, fcCapOk, fcAutoOk, earlyAmOk, rhyNullOk, rhyOk, rhyEarlyOk,
      statsEmptyOk, zeroCoreOk, statsSeedOk, repsV4Ok,
      negSOk, negIvlOk, infSOk, badRevOk, corruptStOk, badDueOk, badCeilOk, rhyBoolOk
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M2 check failed: ' + k));

  // DST-safe verification under TZ=America/New_York across spring-forward (Mar 2026) and fall-back (Nov 2026)
  const dstM2Script = `
    const fs = require('fs'), vm = require('vm');
    const ctx = { console, Math, Date, JSON, Object, Array, Map, Set, Number, String, Boolean, RegExp, localStorage: { getItem: () => null, setItem() {}, removeItem() {}, key: () => null, length: 0 }, window: {}, addEventListener() {}, removeEventListener() {}, setTimeout() { return 0; }, clearTimeout() {}, document: { getElementById: () => null, addEventListener() {} }, location: { protocol: 'https:', hostname: 'localhost' }, navigator: {}, DATA: [], ALL: [], S: { maxRevDay: 0, budgetMin: 25 } };
    ctx.window = ctx; ctx.globalThis = ctx;
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync('assets/www/chess.js', 'utf8'), ctx);
    vm.runInContext(fs.readFileSync('assets/www/storage.js', 'utf8'), ctx);
    vm.runInContext(fs.readFileSync('assets/www/srs.js', 'utf8'), ctx);
    const out = vm.runInContext(\`(() => {
      // Spring-forward: 2026-03-08 (23h day). Check forecast starting Mar 6 & rhythm ending Mar 12
      const sfNow = new Date(2026, 2, 6, 10, 0, 0).getTime();
      const sfFc = computeDueForecast7d([], sfNow);
      const sfHours = sfFc.days.map(d => new Date(d.dayStart).getHours());
      const sfDates = sfFc.days.map(d => localDayKey(new Date(d.dayStart)));
      const sfRhyNow = new Date(2026, 2, 12, 10, 0, 0).getTime();
      STUDY_TIME.days = { '2026-03-08': 900, '2026-03-07': 300 };
      const sfRhy = computeRhythm30d(sfRhyNow);
      const sfUniq = new Set(sfRhy.map(x => x.dk)).size;
      const sfMar8 = sfRhy.find(x => x.dk === '2026-03-08');
      const sfMar7 = sfRhy.find(x => x.dk === '2026-03-07');

      // Fall-back: 2026-11-01 (25h day). Check forecast starting Oct 30 & rhythm ending Nov 5
      const fbNow = new Date(2026, 9, 30, 10, 0, 0).getTime();
      const fbFc = computeDueForecast7d([], fbNow);
      const fbHours = fbFc.days.map(d => new Date(d.dayStart).getHours());
      const fbDates = fbFc.days.map(d => localDayKey(new Date(d.dayStart)));
      const fbRhyNow = new Date(2026, 10, 5, 10, 0, 0).getTime();
      STUDY_TIME.days = { '2026-11-01': 1800, '2026-10-31': 600 };
      const fbRhy = computeRhythm30d(fbRhyNow);
      const fbUniq = new Set(fbRhy.map(x => x.dk)).size;
      const fbNov1 = fbRhy.find(x => x.dk === '2026-11-01');
      const fbOct31 = fbRhy.find(x => x.dk === '2026-10-31');

      return {
        sfAll4am: sfHours.every(h => h === 4),
        sfDatesOk: JSON.stringify(sfDates) === JSON.stringify(['2026-03-06','2026-03-07','2026-03-08','2026-03-09','2026-03-10','2026-03-11','2026-03-12']),
        sfRhyOk: sfRhy.length === 30 && sfUniq === 30 && sfMar8 && sfMar8.level === 2 && sfMar7 && sfMar7.level === 1,
        fbAll4am: fbHours.every(h => h === 4),
        fbDatesOk: JSON.stringify(fbDates) === JSON.stringify(['2026-10-30','2026-10-31','2026-11-01','2026-11-02','2026-11-03','2026-11-04','2026-11-05']),
        fbRhyOk: fbRhy.length === 30 && fbUniq === 30 && fbNov1 && fbNov1.level === 3 && fbOct31 && fbOct31.level === 2
      };
    })()\`, ctx);
    console.log(JSON.stringify(out));
  `;
  const dstM2 = JSON.parse(execFileSync('node', ['-e', dstM2Script], { cwd: ROOT, env: { ...process.env, TZ: 'America/New_York' }, encoding: 'utf8' }));
  Object.entries(dstM2).forEach(([k, v]) => assert.strictEqual(v, true, 'M2 DST check failed: ' + k));
});

test('Milestone 3: analyzeGames read-only depths, computeConquestStats, computeReflexStats, #statsPanel SVG/HTML & REPS_V4', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    const now = Date.now();

    // 1. analyzeGames() read-only gameDepths & gidDepths (walk.dev >= 1 guard, blindSpot exclusion, zero ST/POS_M mutation)
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
    clearGameCache();
    const stBeforeScan = JSON.stringify(ST);
    const pmBeforeScan = JSON.stringify(POS_M);
    const scanGames = [
      // Active Scotch (sc): 10 plies in book
      { id: 'm3_sc1', ts: now - 10000, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 1, initSec: 300, incSec: 0,
        sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb6','a4','a6'], clk: null },
      // Off-book move 1 (1.c4 as White -> walk.dev === 0): MUST NOT attribute gid via guessGid fallback!
      { id: 'm3_off', ts: now - 9000, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0,
        sans: ['c4','e5','Nc3','Nf6'], clk: null },
      // Mix Blind Spot (inactive Caro-Kann 'ck' as Black: matches 1.e4 in dr -> walk.dev=1, blindSpot to depth 8): MUST NOT pollute dr gidDepths!
      { id: 'm3_bs', ts: now - 8000, side: 'b', speed: 'blitz', rated: true, oppElo: 1200, score: 0.5, initSec: 300, incSec: 0,
        sans: ['e4','c6','d4','d5','e5','Bf5','Nf3','e6'], clk: null },
      // Unknown ts (0) Scotch game: gameDepths must keep ts === 0
      { id: 'm3_nots', ts: 0, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 1, initSec: 300, incSec: 0,
        sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','h5','Nc3','h4'], clk: null }
    ];
    const scanRes = analyzeGames(scanGames, 'm3_u', { speeds: ['bullet','blitz','rapid','classical'], ratedOnly: false });
    const scGd = scanRes.gidDepths.get('sc');
    const drGd = scanRes.gidDepths.get('dr');
    const scanDepthsOk = Array.isArray(scanRes.gameDepths) && scanRes.gameDepths.length === 4 &&
      scanRes.gidDepths instanceof Map &&
      scanRes.gameDepths[0].gid === 'sc' && scanRes.gameDepths[0].depthPly >= 10 && scanRes.gameDepths[0].ts === now - 10000 &&
      scanRes.gameDepths[1].depthPly === 0 && scanRes.gameDepths[1].gid === null &&
      scanRes.gameDepths[2].gid === null && scanRes.blindSpots.has('ck') &&
      scanRes.gameDepths[3].ts === 0 && scanRes.gameDepths[3].gid === 'sc' &&
      scGd && scGd.count === 2 && scGd.sumPly === scanRes.gameDepths[0].depthPly + scanRes.gameDepths[3].depthPly &&
      !drGd &&
      JSON.stringify(ST) === stBeforeScan && JSON.stringify(POS_M) === pmBeforeScan;

    // 2. computeConquestStats: empty state
    GAME_SCAN = null; GAME_CACHE = { user: '', games: [], newestTs: 0 };
    POS_ERR = { _migrated: 1 }; REVLOG = [];
    const cqEmpty = computeConquestStats(now);
    const cqEmptyOk = cqEmpty.fixed === 0 && cqEmpty.total === 0 && cqEmpty.fresh === 0 && cqEmpty.cooling === 0 &&
      cqEmpty.medianFixDays === null && cqEmpty.otbProven === 0 && cqEmpty.otbTotal === 0 &&
      cqEmpty.zoneTotal === 0 && cqEmpty.blankedCnt === 0 && cqEmpty.depthDelta === null;

    // 3. computeConquestStats: POS_ERR pipeline (old folded into cooling, nested moves[san].first, legacy first:0, skew, corrupt, odd & even median)
    const activePks = [];
    const activePkAllSet = new Set();
    let oppOnlyPk = '';
    for (const l of ALL) {
      if (!isActiveLine(l) || tierOf(l) === 'off' || !Array.isArray(l.keys)) continue;
      const wt = l.side === 'w' ? 0 : 1;
      const lim = Array.isArray(l.moves) ? l.moves.length : Math.max(0, l.keys.length - 1);
      for (let j = wt; j < lim; j += 2) {
        const k = l.keys[j];
        if (k) {
          activePkAllSet.add(k);
          if (activePks.length < 12 && !activePks.includes(k)) activePks.push(k);
        }
      }
    }
    for (const l of ALL) {
      if (!isActiveLine(l) || tierOf(l) === 'off' || !Array.isArray(l.keys)) continue;
      const ot = l.side === 'w' ? 1 : 0;
      const lim = Array.isArray(l.moves) ? l.moves.length : Math.max(0, l.keys.length - 1);
      for (let j = ot; j < lim; j += 2) {
        if (l.keys[j] && !activePkAllSet.has(l.keys[j])) { oppOnlyPk = l.keys[j]; break; }
      }
      if (oppOnlyPk) break;
    }
    const [pk_fresh, pk_cool, pk_old, pk_old_leg, pk_fix1, pk_fix2, pk_fix3, pk_fix_leg, pk_fix_skew, pk_fix4] = activePks;
    POS_ERR = {
      _migrated: 1,
      corruptNull: null,
      corruptArr: [1, 2],
      corruptNoMoves: { streak: 3, lastOk: now, moves: null },
      corruptBadVal: { streak: 0, lastOk: 0, moves: { e4: null } },
      [pk_fresh]: { streak: 0, lastOk: 0, moves: { Nf3: { cnt: 2, last: now - 1*DAY, first: now - 2*DAY } } },
      [pk_cool]: { streak: 1, lastOk: now - 1*DAY, moves: { Bc4: { cnt: 1, last: now - 6*DAY, first: now - 7*DAY } } },
      [pk_old]: { streak: 0, lastOk: 0, moves: { d3: { cnt: 1, last: now - 20*DAY, first: now - 25*DAY } } },
      [pk_old_leg]: { streak: 0, lastOk: 0, moves: { a3: { cnt: 1, last: 0, first: 0 } } },
      // Fixed #1: multiple moves -> min non-zero first is now - 8*DAY, lastOk = now - 6*DAY => 2.0d
      [pk_fix1]: { streak: 3, lastOk: now - 6*DAY, moves: {
        a4: { cnt: 1, last: now - 9*DAY, first: 0 },
        b4: { cnt: 2, last: now - 7*DAY, first: now - 8*DAY },
        c4: { cnt: 1, last: now - 6.5*DAY, first: now - 7*DAY }
      }},
      // Fixed #2: 5.0d
      [pk_fix2]: { streak: 3, lastOk: now - 1*DAY, moves: { h4: { cnt: 1, last: now - 4*DAY, first: now - 6*DAY } } },
      // Fixed #3: 11.0d
      [pk_fix3]: { streak: 4, lastOk: now - 2*DAY, moves: { g4: { cnt: 1, last: now - 10*DAY, first: now - 13*DAY } } },
      // Fixed #4: legacy first:0 -> counted in fixed, excluded from median!
      [pk_fix_leg]: { streak: 3, lastOk: now - 1*DAY, moves: { f4: { cnt: 1, last: 0, first: 0 } } },
      // Fixed #5: clock skew lastOk < minFirst -> counted in fixed, excluded from median!
      [pk_fix_skew]: { streak: 3, lastOk: now - 10*DAY, moves: { g3: { cnt: 1, last: now - 12*DAY, first: now - 5*DAY } } }
    };
    // Odd median: [2, 5, 11] => 5
    const cqOdd = computeConquestStats(now);
    const oddMedOk = cqOdd.total === 9 && cqOdd.fresh === 1 && cqOdd.cooling === 3 && cqOdd.fixed === 5 &&
      (cqOdd.fresh + cqOdd.cooling + cqOdd.fixed === cqOdd.total) && cqOdd.medianFixDays === 5;
    // Even median: add 8.0d -> [2, 5, 8, 11] => 6.5
    POS_ERR[pk_fix4] = { streak: 3, lastOk: now - 1*DAY, moves: { e3: { cnt: 1, last: now - 5*DAY, first: now - 9*DAY } } };
    const cqEven = computeConquestStats(now);
    const evenMedOk = cqEven.total === 10 && cqEven.fixed === 6 &&
      (cqEven.fresh + cqEven.cooling + cqEven.fixed === cqEven.total) && cqEven.medianFixDays === 6.5;
    // 3b. activeOnly excludes orphan, inactive user-turn, opponent-turn, off-tier, inactive REVLOG, and inactive GAME_SCAN entries
    let inactPk = '';
    let inactLineId = '';
    for (const l of ALL) {
      if (isActiveLine(l) || !Array.isArray(l.keys)) continue;
      if (!inactLineId && l.id) inactLineId = l.id;
      const wt = l.side === 'w' ? 0 : 1;
      const lim = Array.isArray(l.moves) ? l.moves.length : Math.max(0, l.keys.length - 1);
      for (let j = wt; j < lim; j += 2) {
        if (l.keys[j] && !activePkAllSet.has(l.keys[j])) { inactPk = l.keys[j]; break; }
      }
      if (inactPk) break;
    }
    if (!inactPk || !oppOnlyPk || !inactLineId) throw new Error('missing activeOnly regression fixture keys');
    let offLine = null, offOnlyPk = '';
    const savedTiersAo = PROFILE_TIERS;
    for (const l of ALL) {
      if (!isActiveLine(l) || tierOf(l) === 'off' || !Array.isArray(l.keys)) continue;
      const wt = l.side === 'w' ? 0 : 1;
      const lim = Array.isArray(l.moves) ? l.moves.length : Math.max(0, l.keys.length - 1);
      const lastPk = (lim - 1 >= wt) ? l.keys[(lim - 1) % 2 === wt ? lim - 1 : lim - 2] : '';
      if (lastPk && !activePks.includes(lastPk) && !ALL.some(o => o.id !== l.id && isActiveLine(o) && tierOf(o) !== 'off' && Array.isArray(o.keys) && o.keys.includes(lastPk))) {
        offLine = l; offOnlyPk = lastPk; break;
      }
    }
    if (!offLine || !offOnlyPk) throw new Error('missing unique off-tier user-turn fixture key');
    PROFILE_TIERS = Object.assign({}, savedTiersAo, { [offLine.id]: 'off' });
    POS_ERR.orphan_only_pk = { streak: 0, lastOk: 0, moves: { a3: { cnt: 1, last: now - 1*DAY, first: now - 2*DAY } } };
    POS_ERR[inactPk] = { streak: 0, lastOk: 0, moves: { h5: { cnt: 2, last: now - 1*DAY, first: now - 2*DAY } } };
    POS_ERR[oppOnlyPk] = { streak: 0, lastOk: 0, moves: { g5: { cnt: 1, last: now - 1*DAY, first: now - 2*DAY } } };
    POS_ERR[offOnlyPk] = { streak: 0, lastOk: 0, moves: { b5: { cnt: 1, last: now - 1*DAY, first: now - 2*DAY } } };
    const savedRlAo = REVLOG, savedGsAo = GAME_SCAN;
    REVLOG = [
      { ts: now - DAY, id: inactLineId, q: 'again', zone: 'trunk', gf: 3 },
      { ts: now - DAY, id: offLine.id, q: 'again', zone: 'branch', gf: 2 }
    ];
    GAME_SCAN = {
      lapses: new Map([['b|' + inactPk, { resolved: false, pk: inactPk }], ['w|' + oppOnlyPk, { resolved: true, pk: oppOnlyPk }]]),
      hesitations: new Map([['b|' + offOnlyPk, { resolved: true, pk: offOnlyPk }]])
    };
    const cqActOnly = computeConquestStats(now, { activeOnly: true });
    const activeOnlyOk = cqActOnly.total === 10 && cqActOnly.fresh === 1 && cqActOnly.cooling === 3 && cqActOnly.fixed === 6 &&
      cqActOnly.zoneTotal === 0 && cqActOnly.blankedCnt === 0 && cqActOnly.otbTotal === 0 && cqActOnly.otbProven === 0;
    REVLOG = savedRlAo; GAME_SCAN = savedGsAo; PROFILE_TIERS = savedTiersAo;
    delete POS_ERR.orphan_only_pk;
    delete POS_ERR[inactPk];
    delete POS_ERR[oppOnlyPk];
    delete POS_ERR[offOnlyPk];
    if(!activeOnlyOk) throw new Error('activeOnly filter failed: ' + JSON.stringify(cqActOnly));

    // 4. computeConquestStats: OTB Proven (lapses + hesitations) & non-Map guard
    GAME_SCAN = {
      lapses: new Map([
        ['w|p1', { resolved: true }],
        ['w|p2', { resolved: false }],
        ['w|p3', { resolved: true }]
      ]),
      hesitations: new Map([
        ['w|h1', { resolved: true }],
        ['w|h2', { resolved: false }]
      ])
    };
    const cqOtb = computeConquestStats(now);
    const otbOk = cqOtb.otbProven === 3 && cqOtb.otbTotal === 5;
    GAME_SCAN = { lapses: { bad: true }, hesitations: null };
    const cqBadMap = computeConquestStats(now);
    const badMapOk = cqBadMap.otbProven === 0 && cqBadMap.otbTotal === 0;

    // 5. computeConquestStats: 30d non-clean REVLOG zones + blanked (gf >= 2)
    REVLOG = [
      null,
      'corrupt',
      { ts: now - 1*DAY, q: 'again', zone: 'trunk', gf: 3 },
      { ts: now - 2*DAY, q: 'partial', zone: 'branch', gf: 2 },
      { ts: now - 3*DAY, q: 'again', zone: 'mid', gf: 1 },
      { ts: now - 4*DAY, q: 'again', zone: 'trap_punchline', gf: 2 }, // folded into mid
      { ts: now - 5*DAY, q: 'partial', zone: 'tail' },
      { ts: now - 6*DAY, q: 'again', zone: 'trunk', gf: 2, abandoned: 1 }, // abandoned included!
      { ts: now - 7*DAY, q: 'shaky', zone: 'branch', ovr: 'shaky' }, // ovr shaky included!
      // Exclusions:
      { ts: now - 2*DAY, q: 'easy', zone: 'mid', ovr: 'easy', gf: 3 }, // ovr easy excluded
      { ts: now - 2*DAY, q: 'again', zone: 'trunk', flag: 'w', gf: 3 }, // flag excluded
      { ts: now - 2*DAY, q: 'good', zone: 'clean', gf: 2 }, // clean excluded
      { ts: now - 2*DAY, q: 'hard', zone: 'hesitation', gf: 2 }, // hesitation excluded
      { ts: now - 31*DAY, q: 'again', zone: 'trunk', gf: 4 }, // >30d excluded
      { ts: now - 1*DAY, q: 'again', zone: 'tail', gf: '3' }, // non-number gf not blanked, zone still counted
      { ts: now - 1*DAY, q: 'again', zone: 'tail', gf: true }, // boolean gf not blanked, zone still counted
      { ts: NaN, q: 'again', zone: 'trunk', gf: 5 } // non-finite ts excluded
    ];
    const cqZones = computeConquestStats(now);
    const zonesOk = cqZones.zones.trunk === 2 && cqZones.zones.branch === 2 &&
      cqZones.zones.mid === 2 && cqZones.zones.tail === 3 &&
      cqZones.zoneTotal === 9 && cqZones.blankedCnt === 4;

    // 6. computeConquestStats: older-vs-newer half OTB book depth delta (<10 -> null, >=10 -> exact delta, filtered <10 -> null)
    const shallowSans = ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','h5','Nc3','h4']; // dev=7 plies
    const deepSans = ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb6','Nc3','Qf6','Qe2','Nge7','Be3','d6','O-O-O','O-O','f3','Be6']; // deeper
    const mkGame = (id, ts, sans, rated) => ({ id, ts, side: 'w', speed: 'blitz', rated, oppElo: 1200, score: 1, initSec: 300, incSec: 0, sans, clk: null });
    // 9 games -> null
    const games9 = [];
    for(let i = 0; i < 9; i++) games9.push(mkGame('g9_' + i, now - (20 - i)*DAY, shallowSans, true));
    clearGameCache();
    mergeGamesIntoCache(games9, 'm3_d9');
    recomputeGameScan();
    const depthUnder10Null = computeConquestStats(now).depthDelta === null;

    // 12 games: 6 older shallow (7 plies = 3.5m), 6 newer deep (shuffled input order to prove chronological sort!)
    const games12 = [];
    for(let i = 0; i < 6; i++){
      games12.push(mkGame('gn_' + i, now - (6 - i)*DAY, deepSans, i < 4));
      games12.push(mkGame('go_' + i, now - (18 - i)*DAY, shallowSans, i < 4));
    }
    clearGameCache();
    mergeGamesIntoCache(games12, 'm3_d12');
    recomputeGameScan();
    const dd12 = computeConquestStats(now).depthDelta;
    const dShallow = GAME_SCAN.gameDepths.find(x => x.ts === now - 18*DAY).depthPly;
    const dDeep = GAME_SCAN.gameDepths.find(x => x.ts === now - 6*DAY).depthPly;
    const expOld = Math.round((dShallow / 2) * 10) / 10;
    const expNew = Math.round((dDeep / 2) * 10) / 10;
    const expDel = Math.round((expNew - expOld) * 10) / 10;
    const depth12Ok = !!dd12 && dd12.sampleCnt === 12 && dd12.olderAvg === expOld && dd12.newerAvg === expNew && dd12.delta === expDel && dd12.delta > 0;

    // Filter down to 8 rated games -> must return null even though GAME_CACHE.games.length === 12!
    const origRatedOnly = S.gmFilter.ratedOnly;
    S.gmFilter.ratedOnly = true;
    recomputeGameScan();
    const depthFilteredNull = GAME_CACHE.games.length === 12 && GAME_SCAN.gameDepths.length === 8 && computeConquestStats(now).depthDelta === null;
    S.gmFilter.ratedOnly = origRatedOnly;
    recomputeGameScan();

    // 7. computeReflexStats: filtering, chronological sort, rolling median window 5, delta, instPct (<5 vs ===5), pausesFixed, >60 cap
    const activeLineIds = ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off').map(l => l.id);
    REVLOG = [
      // Unordered clean review entries with maxSec:
      // Sorted order by ts: [14.0, 12.0, 10.0, 8.0, 5.0, 4.9, 3.0]
      // Trailing 5-pt rolling medians:
      // idx 0: [14] -> 14
      // idx 1: [12, 14] -> 13
      // idx 2: [10, 12, 14] -> 12
      // idx 3: [8, 10, 12, 14] -> 11
      // idx 4: [5, 8, 10, 12, 14] -> 10
      // idx 5: [4.9, 5, 8, 10, 12] -> 8
      // idx 6: [3, 4.9, 5, 8, 10] -> 5
      // instCnt (<5): 4.9 and 3.0 = 2 of 7 => Math.round(2/7*100) = 29% (5.0 NOT counted!)
      { ts: now - 3*DAY, id: activeLineIds[4], st: 'review', q: 'good', maxSec: 5.0 },
      { ts: now - 7*DAY, id: activeLineIds[5], st: 'review', q: 'good', maxSec: 14.0 },
      { ts: now - 5*DAY, id: activeLineIds[6], st: 'review', q: 'good', maxSec: 10.0 },
      { ts: now - 1*DAY, id: activeLineIds[7], st: 'review', q: 'good', maxSec: 3.0 },
      { ts: now - 6*DAY, id: activeLineIds[8], st: 'review', q: 'good', maxSec: 12.0 },
      { ts: now - 2*DAY, id: activeLineIds[9], st: 'review', q: 'good', maxSec: 4.9 },
      { ts: now - 4*DAY, id: activeLineIds[10], st: 'review', q: 'good', maxSec: 8.0 },
      // Excluded entries:
      { ts: now - 1*DAY, id: 'm3_x1', st: 'learning', q: 'good', maxSec: 2.0 },
      { ts: now - 1*DAY, id: 'm3_x2', st: 'relearning', q: 'good', maxSec: 2.0 },
      { ts: now - 1*DAY, id: 'm3_x3', st: 'new', q: 'good', maxSec: 2.0 },
      { ts: now - 1*DAY, id: 'm3_x4', st: 'review', q: 'hard', maxSec: 15.0 },
      { ts: now - 1*DAY, id: 'm3_x5', st: 'review', q: 'again', maxSec: 20.0 },
      { ts: now - 1*DAY, id: 'm3_x6', st: 'review', q: 'good', flag: 'sd', maxSec: 1.5 },
      { ts: now - 1*DAY, id: 'm3_x7', st: 'review', q: 'good', ovr: 'easy', maxSec: 1.5 },
      { ts: now - 1*DAY, id: 'm3_x8', st: 'review', q: 'good', abandoned: 1, maxSec: 1.5 },
      { ts: now - 1*DAY, id: 'm3_x9', st: 'review', q: 'good', maxSec: 0 },
      { ts: now - 1*DAY, id: 'm3_x10', st: 'review', q: 'good', maxSec: -2 },
      { ts: now - 1*DAY, id: 'm3_x11', st: 'review', q: 'good', maxSec: NaN },
      { ts: now - 1*DAY, id: 'm3_x12', st: 'review', q: 'good', maxSec: Infinity },
      { ts: now - 1*DAY, id: 'm3_x13', st: 'review', q: 'good', maxSec: '4.0' },
      { ts: now - 1*DAY, id: 'm3_x14', st: 'review', q: 'good', maxSec: true }
    ];
    GAME_SCAN = {
      lapses: new Map([['w|' + activePks[0], { resolved: true, pk: activePks[0] }]]),
      hesitations: new Map([
        ['w|' + activePks[1], { resolved: true, pk: activePks[1] }],
        ['w|' + activePks[2], { resolved: true, pk: activePks[2] }],
        ['w|' + activePks[3], { resolved: false, pk: activePks[3] }]
      ]),
      gameDepths: GAME_SCAN.gameDepths
    };
    const rfx = computeReflexStats(now);
    const meds = rfx.points.map(p => p.med);
    const reflexMathOk = rfx.sampleCnt === 7 && rfx.points.length === 7 &&
      JSON.stringify(meds) === JSON.stringify([14, 13, 12, 11, 10, 8, 5]) &&
      rfx.firstMed === 14 && rfx.lastMed === 5 && rfx.delta === -9 &&
      rfx.instPct === 29 && rfx.pausesFixed === 2 && rfx.pausesTotal === 3;

    // 65-point reflex series: bounded to last 60 points with rolling median computed on full series
    const bigRl = [];
    for(let i = 0; i < 65; i++){
      bigRl.push({ ts: now - (70 - i)*3600000, id: 'm3_b' + i, st: 'review', q: 'good', maxSec: i < 5 ? 20 : 4 });
    }
    const savedRl = REVLOG;
    REVLOG = bigRl;
    const rfx65 = computeReflexStats(now);
    const reflexCap60Ok = rfx65.sampleCnt === 65 && rfx65.points.length === 60 && rfx65.points[0].med === 20 && rfx65.lastMed === 4 && rfx65.delta === -16;
    REVLOG = savedRl;

    // 8. #statsPanel M3 HTML/SVG rendering (empty, single-point, seeded, extreme maxSec, XSS, REPS_V4)
    const savedPe = POS_ERR, savedGs = GAME_SCAN, savedGc = GAME_CACHE;
    POS_ERR = { _migrated: 1 }; REVLOG = []; GAME_SCAN = null; GAME_CACHE = { user: '', games: [], newestTs: 0 };
    $('statsPanel').style.display = 'none';
    $('statsTogBtn').click();
    const htmlEmpty = $('statsPanel').innerHTML;
    const htmlEmptyOk = htmlEmpty.includes('id="stConqCard"') && htmlEmpty.includes('id="stReflexCard"') &&
      htmlEmpty.includes('No weak spots') && htmlEmpty.includes('OTB Proven <b>--</b>') &&
      htmlEmpty.includes('viewBox="0 0 300 58"') && htmlEmpty.includes('data-guide="10s"') && htmlEmpty.includes('data-guide="13s"') &&
      htmlEmpty.includes('stroke-dasharray="3 3"') && htmlEmpty.includes('Complete clean reviews to plot speed') &&
      !htmlEmpty.includes('<polyline') && !htmlEmpty.includes('OTB Depth') &&
      !htmlEmpty.includes('NaN') && !htmlEmpty.includes('Infinity') && !htmlEmpty.includes('undefined');

    // Single-point reflex HTML
    REVLOG = [{ ts: now - DAY, id: activeLineIds[0], st: 'review', q: 'good', maxSec: 6.4 }];
    const htmlOne = buildStatsM3CardsHtml(now);
    const htmlOneOk = htmlOne.includes('<circle') && !htmlOne.includes('<polyline') && htmlOne.includes('6.4s') && !htmlOne.includes('NaN');

    // Extreme maxSec (120s, 300s, 10000s) clamping & >=8.5px guide label separation check
    const parseGuideLblYs = html => {
      const m13 = html.match(/y="([^"]+)"[^>]*>13s<\\/text>/);
      const m10 = html.match(/y="([^"]+)"[^>]*>10s<\\/text>/);
      return [m13 ? parseFloat(m13[1]) : NaN, m10 ? parseFloat(m10[1]) : NaN];
    };
    REVLOG = [
      { ts: now - 2*DAY, id: activeLineIds[0], st: 'review', q: 'good', maxSec: 120 },
      { ts: now - 1*DAY, id: activeLineIds[0], st: 'review', q: 'good', maxSec: 110 }
    ];
    const htmlExt = buildStatsM3CardsHtml(now);
    const htmlExtOk = htmlExt.includes('<polyline') && !htmlExt.includes('NaN') && !htmlExt.includes('Infinity') && !htmlExt.includes('undefined');

    let guideLabelGapOk = true;
    for(const bigV of [300, 10000]){
      REVLOG = [
        { ts: now - 3*DAY, id: activeLineIds[0], st: 'review', q: 'good', maxSec: 5 },
        { ts: now - 2*DAY, id: activeLineIds[0], st: 'review', q: 'good', maxSec: bigV },
        { ts: now - 1*DAY, id: activeLineIds[0], st: 'review', q: 'good', maxSec: bigV }
      ];
      const hBig = buildStatsM3CardsHtml(now);
      const [y13L, y10L] = parseGuideLblYs(hBig);
      if(!(Number.isFinite(y13L) && Number.isFinite(y10L) && y13L >= 8 && y13L <= 46.5 && y10L <= 55 && (y10L - y13L) >= 8.5 - 1e-9)){
        guideLabelGapOk = false;
      }
    }

    // Overflow-safe calcMedian & computeReflexStats / SVG plotting at 1e308 and 2e307
    const medBigEven = calcMedian([1e308, 1e308]);
    REVLOG = [{ ts: now - 2*DAY, id: activeLineIds[0], st: 'review', q: 'good', maxSec: 1e308 }];
    const rfx1e308One = computeReflexStats(now);
    const h1e308One = buildStatsM3CardsHtml(now);
    const [y13Ov1, y10Ov1] = parseGuideLblYs(h1e308One);

    REVLOG = [
      { ts: now - 2*DAY, id: activeLineIds[0], st: 'review', q: 'good', maxSec: 1e308 },
      { ts: now - 1*DAY, id: activeLineIds[0], st: 'review', q: 'good', maxSec: 1e308 }
    ];
    const rfx1e308Two = computeReflexStats(now);
    const h1e308Two = buildStatsM3CardsHtml(now);

    REVLOG = [
      { ts: now - 3*DAY, id: activeLineIds[0], st: 'review', q: 'good', maxSec: 5 },
      { ts: now - 2*DAY, id: activeLineIds[0], st: 'review', q: 'good', maxSec: 2e307 },
      { ts: now - 1*DAY, id: activeLineIds[0], st: 'review', q: 'good', maxSec: 2e307 }
    ];
    const rfx2e307 = computeReflexStats(now);
    const h2e307 = buildStatsM3CardsHtml(now);
    const [y13Ov3, y10Ov3] = parseGuideLblYs(h2e307);

    const overflowSafeOk = medBigEven === 1e308 && Number.isFinite(medBigEven) &&
      rfx1e308One.points.length === 1 && rfx1e308One.points[0].raw === 1e308 && rfx1e308One.points[0].med === 1e308 && rfx1e308One.delta === null &&
      h1e308One.includes('cy="6"') && !h1e308One.includes('cy="52"') &&
      !h1e308One.includes('Infinity') && !h1e308One.includes('NaN') && !h1e308One.includes('undefined') &&
      (y10Ov1 - y13Ov1) >= 8.5 - 1e-9 &&
      rfx1e308Two.points.length === 2 && rfx1e308Two.firstMed === 1e308 && rfx1e308Two.lastMed === 1e308 && rfx1e308Two.delta === 0 &&
      h1e308Two.includes('cy="6"') && !h1e308Two.includes('cy="52"') &&
      !h1e308Two.includes('Infinity') && !h1e308Two.includes('NaN') && !h1e308Two.includes('undefined') &&
      rfx2e307.points.length === 3 && rfx2e307.points.every(p => Number.isFinite(p.raw) && Number.isFinite(p.med)) &&
      rfx2e307.firstMed === 5 && rfx2e307.lastMed === 2e307 && rfx2e307.delta === 2e307 &&
      h2e307.includes('cy="6"') && !h2e307.includes('cy="52"') &&
      !h2e307.includes('Infinity') && !h2e307.includes('NaN') && !h2e307.includes('undefined') &&
      (y10Ov3 - y13Ov3) >= 8.5 - 1e-9;

    // Seeded #statsPanel HTML check
    const activeSeedIds = ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off').slice(0, 4).map(l => l.id);
    POS_ERR = savedPe; GAME_SCAN = savedGs; GAME_CACHE = savedGc; REVLOG = savedRl;
    REVLOG.push(
      { ts: now - 1*DAY, id: activeSeedIds[0], q: 'again', zone: 'trunk', gf: 3 },
      { ts: now - 2*DAY, id: activeSeedIds[1], q: 'partial', zone: 'branch', gf: 2 },
      { ts: now - 3*DAY, id: activeSeedIds[2], q: 'again', zone: 'mid' },
      { ts: now - 4*DAY, id: activeSeedIds[3], q: 'partial', zone: 'tail' }
    );
    $('statsPanel').style.display = 'none';
    $('statsTogBtn').click();
    const htmlSeed = $('statsPanel').innerHTML;
    const htmlSeedOk = htmlSeed.includes('id="stConqCard"') && htmlSeed.includes('id="stReflexCard"') &&
      htmlSeed.includes('Fixed <b class="st-ok-num">6/10</b>') &&
      htmlSeed.includes('OTB Proven <b>3/4</b>') &&
      htmlSeed.includes('Median fix <b>6.5d</b>') &&
      htmlSeed.includes('OTB Depth <b>+') &&
      htmlSeed.includes('Fresh <b>1</b>') && htmlSeed.includes('Cooling <b>3</b>') && htmlSeed.includes('Fixed <b>6</b>') &&
      htmlSeed.includes('Blanked (gf&gt;=2): <b>2</b>') &&
      (htmlSeed.match(/class="st-z-row"/g) || []).length === 4 &&
      htmlSeed.includes('viewBox="0 0 300 58"') && htmlSeed.includes('<polyline') && htmlSeed.includes('is-fast') &&
      htmlSeed.includes('Instinctive (&lt;5s): <b>29%</b>') && htmlSeed.includes('OTB pauses fixed: <b>2/3</b>') &&
      !htmlSeed.includes('NaN') && !htmlSeed.includes('Infinity') && !htmlSeed.includes('undefined');
    $('statsPanel').style.display = 'none';

    // XSS safety + REPS_V4 round-trip
    POS_ERR.pk_xss = { streak: 0, lastOk: 0, moves: { '<img src=x onerror=alert(1)>': { cnt: 2, last: now - DAY, first: now - 2*DAY } } };
    const xssHtml = buildStatsM3CardsHtml(now);
    const xssSafe = !xssHtml.includes('<img') && !xssHtml.includes('onerror=');
    delete POS_ERR.pk_xss;
    // Remove corrupt test keys before REPS_V4 round-trip
    delete POS_ERR.corruptNull; delete POS_ERR.corruptArr; delete POS_ERR.corruptNoMoves; delete POS_ERR.corruptBadVal;
    const enc = encodeSave();
    const dec = JSON.parse(decodeURIComponent(escape(atob(enc.slice('REPS_V4:'.length)))));
    const beforeCq = computeConquestStats(now);
    const beforeRfx = computeReflexStats(now);
    POS_ERR = { _migrated: 1 }; REVLOG = [];
    await applySavePayload(enc);
    const afterCq = computeConquestStats(now);
    const afterRfx = computeReflexStats(now);
    const repsV4Ok = enc.startsWith('REPS_V4:') && dec.v === 4 && !('gameCache' in dec) &&
      afterCq.fixed === beforeCq.fixed && afterCq.total === beforeCq.total &&
      afterCq.medianFixDays === beforeCq.medianFixDays && afterCq.blankedCnt === beforeCq.blankedCnt &&
      afterRfx.sampleCnt === beforeRfx.sampleCnt && afterRfx.delta === beforeRfx.delta;

    clearGameCache();
    return {
      scanDepthsOk, cqEmptyOk, oddMedOk, evenMedOk, otbOk, badMapOk, zonesOk,
      depthUnder10Null, depth12Ok, depthFilteredNull,
      reflexMathOk, reflexCap60Ok, htmlEmptyOk, htmlOneOk, htmlExtOk, guideLabelGapOk, overflowSafeOk, htmlSeedOk, xssSafe, repsV4Ok
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M3 check failed: ' + k));
});

test('Milestone 4: computeStructureStats, computeOpeningHorizon, corrupt/prototype/XSS safety, zero ST/POS_M mutation & REPS_V4', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    const now = Date.now();
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; GAME_SCAN = null;

    // 1. computeStructureStats: non-array / empty / malformed items
    const badInputsOk = computeStructureStats(null, now).length === 0 &&
      computeStructureStats(undefined, NaN).length === 0 &&
      computeStructureStats('bad', Infinity).length === 0 &&
      computeStructureStats(42, now).length === 0 &&
      computeStructureStats({}, now).length === 0 &&
      computeStructureStats([null, undefined, 123, 'x', [], true], now).length === 0;

    // 2. computeStructureStats: >=3 named, <3 & untagged & literal 'Other Plans' merged, omitted when 0, sorting, mastery, OTB horizons
    const mkL = (id, st) => ({ id, p: st === undefined ? null : { st } });
    // Alpha: 3 lines (2 mastered -> 67%), Beta: 3 lines (0 mastered -> 0%, tie-break after Alpha),
    // Gamma: 4 lines (4 mastered -> 100%, sorts first),
    // Tiny1 (2 lines), Tiny2 (1 line), untagged (1 line), literal 'Other Plans' (1 line) -> Other Plans total=5 (2 mastered -> 40%), sorts LAST despite largest count!
    const synLines = [
      mkL('g1', 'Gamma'), mkL('g2', 'Gamma'), mkL('g3', 'Gamma'), mkL('g4', 'Gamma'),
      mkL('b1', 'Beta'), mkL('b2', 'Beta'), mkL('b3', 'Beta'),
      mkL('a1', '  Alpha  '), mkL('a2', 'Alpha'), mkL('a3', 'Alpha'),
      mkL('t1', 'Tiny1'), mkL('t2', 'Tiny1'),
      mkL('t3', 'Tiny2'),
      mkL('u1', undefined),
      mkL('u2', '   '),
      mkL('o1', 'Other Plans')
    ];
    const mastRec = { reps: 4, ivl: 7, S: 7, D: 5, due: now + 7*DAY, lastRev: now, lapses: 0, s: 3, state: 'review', step: 0, seen: 1 };
    ['g1','g2','g3','g4','a1','a2','t1','o1'].forEach(id => { ST[id] = { ...mastRec }; });
    ST['b1'] = { reps: 1, ivl: 10/1440, S: 1.2, D: 5, due: now + 10*MIN, lastRev: now, lapses: 0, s: 1, state: 'learning', step: 0, seen: 1 }; // learning not mastered!

    // Horizons Map:
    // Gamma: scoreN=1 -> otbPct must remain null (<2)
    // Alpha: two entries (1.5/2 + 0.5/1 = 2/3 -> 67%)
    // Beta: corrupt scored > scoreN (5 / 2 clamped to 2 / 2 -> 100%)
    // Tiny1 (folded): 1/2 + untagged '': 0/1 = 1/3 -> 33% on Other Plans
    // Unrelated tag 'NoSuchTag': 2/2 -> MUST NOT pollute Other Plans!
    // Corrupt entries: scoreN=0, -1, NaN, Infinity, true, '2'; scored=-1, NaN, true -> skipped!
    GAME_SCAN = {
      horizons: new Map([
        ['h1', { lineId: 'g1', struct: 'Gamma', scored: 1, scoreN: 1 }],
        ['h2', { lineId: 'a1', struct: 'Alpha', scored: 1.5, scoreN: 2 }],
        ['h3', { lineId: 'a2', struct: ' Alpha ', scored: 0.5, scoreN: 1 }],
        ['h4', { lineId: 'b1', struct: 'Beta', scored: 5, scoreN: 2 }],
        ['h5', { lineId: 't1', struct: 'Tiny1', scored: 1, scoreN: 2 }],
        ['h6', { lineId: 'u1', struct: '', scored: 0, scoreN: 1 }],
        ['h7', { lineId: 'nosuch', struct: 'NoSuchTag', scored: 2, scoreN: 2 }],
        ['hc1', { lineId: 'g1', struct: 'Gamma', scored: 1, scoreN: 0 }],
        ['hc2', { lineId: 'g1', struct: 'Gamma', scored: 1, scoreN: -2 }],
        ['hc3', { lineId: 'g1', struct: 'Gamma', scored: 1, scoreN: NaN }],
        ['hc4', { lineId: 'g1', struct: 'Gamma', scored: 1, scoreN: Infinity }],
        ['hc5', { lineId: 'g1', struct: 'Gamma', scored: 1, scoreN: true }],
        ['hc6', { lineId: 'g1', struct: 'Gamma', scored: 1, scoreN: '3' }],
        ['hc7', { lineId: 'g1', struct: 'Gamma', scored: -1, scoreN: 3 }],
        ['hc8', { lineId: 'g1', struct: 'Gamma', scored: NaN, scoreN: 3 }],
        ['hc9', { lineId: 'g1', struct: 'Gamma', scored: true, scoreN: 3 }],
        ['hc10', null]
      ])
    };
    const stStats = computeStructureStats(synLines, now);
    const structGroupingOk = stStats.length === 4 &&
      stStats[0].tag === 'Gamma' && !stStats[0].isOther && stStats[0].total === 4 && stStats[0].mastered === 4 && stStats[0].pct === 100 && stStats[0].scoreN === 1 && stStats[0].otbPct === null &&
      stStats[1].tag === 'Alpha' && !stStats[1].isOther && stStats[1].total === 3 && stStats[1].mastered === 2 && stStats[1].pct === 67 && stStats[1].scoreN === 3 && stStats[1].otbPct === 67 &&
      stStats[2].tag === 'Beta' && !stStats[2].isOther && stStats[2].total === 3 && stStats[2].mastered === 0 && stStats[2].pct === 0 && stStats[2].scoreN === 2 && stStats[2].otbPct === 100 &&
      stStats[3].tag === 'Other Plans' && stStats[3].isOther === true && stStats[3].total === 6 && stStats[3].mastered === 2 && stStats[3].pct === 33 && stStats[3].scoreN === 3 && stStats[3].otbPct === 33;

    // Omit Other Plans when otherTotal === 0 + iterable Array horizons support + zero scored (-0 guard)
    GAME_SCAN = { horizons: [{ lineId: 'g1', struct: 'Gamma', scored: 0, scoreN: 2 }] };
    const noOther = computeStructureStats([mkL('g1', 'Gamma'), mkL('g2', 'Gamma'), mkL('g3', 'Gamma')], now);
    const omitOtherOk = noOther.length === 1 && noOther[0].tag === 'Gamma' && noOther[0].otbPct === 0 && !Object.is(noOther[0].otbPct, -0);

    // Prototype-key safety in computeStructureStats
    GAME_SCAN = { horizons: new Map([['p1', { lineId: '__proto__', struct: '__proto__', scored: 2, scoreN: 2 }]]) };
    const protoLines = [
      mkL('__proto__', '__proto__'), mkL('constructor', '__proto__'), mkL('toString', '__proto__'),
      mkL('hasOwnProperty', 'constructor'), mkL('valueOf', 'toString')
    ];
    const protoRes = computeStructureStats(protoLines, now);
    const protoStructOk = protoRes.length === 2 &&
      protoRes[0].tag === '__proto__' && protoRes[0].total === 3 && protoRes[0].otbPct === 100 &&
      protoRes[1].tag === 'Other Plans' && protoRes[1].total === 2 && !({}).polluted;

    // Real nara Core lines: every named bucket exists in Mix all (isQueueLine), King Hunt (trap-only) absent
    GAME_SCAN = null;
    const naraCore = ALL.filter(isQueueLine);
    const naraStructs = computeStructureStats(naraCore, now);
    const mixAllTagSet = new Set(naraCore.map(l => l.p && l.p.st).filter(Boolean));
    const realNaraStructOk = naraStructs.length > 5 &&
      naraStructs[naraStructs.length - 1].isOther === true &&
      naraStructs.filter(r => !r.isOther).every(r => r.total >= 3 && mixAllTagSet.has(r.tag)) &&
      !naraStructs.some(r => r.tag === 'King Hunt');

    // 3. computeOpeningHorizon: malformed / null group inputs
    const hzNull = computeOpeningHorizon(null, NaN);
    const hzBadOk = hzNull.segments.length === 12 &&
      hzNull.segments.every((s, idx) => s.m === idx + 1 && s.cls === 'empty' && s.pct === null && s.total === 0 && !s.hasErr) &&
      hzNull.safeTo === 0 && hzNull.avgExitMove === null &&
      computeOpeningHorizon('bad', now).safeTo === 0 &&
      computeOpeningHorizon({ id: 'x', side: 'w', ok: 'notArr' }, now).segments.length === 12;

    // 4. computeOpeningHorizon: White & Black ply indexing, dedup, tier filtering, thresholds (green/amber/slate/dark/empty), POS_ERR red dot + safeTo truncation, fixed POS_ERR allowed, avgExitMove
    POS_M = {}; POS_ERR = { _migrated: 1 }; GAME_SCAN = null;
    const mkMv = (from, to) => ({ from, to });
    const autoPm = (mv) => ({ ok: 5, last: now - 1000, bad: 0, S: 30, mv: moveKeyOf(mv) });
    const pracPm = (mv) => ({ ok: 1, last: now - 1000, bad: 0, S: 1, mv: moveKeyOf(mv) });

    // Build 5 White Core lines + 1 Trap line (must be ignored) up to m5 (ply 8; m6..m12 empty):
    // m1 (ply 0): shared pk 'w_m1' -> 1/1 auto (100% -> green)
    // m2 (ply 2): 5 distinct pks -> 4/5 auto (80% -> green), AND fixed POS_ERR on one pk (must NOT block safeTo!)
    // m3 (ply 4): 5 distinct pks -> 5/5 auto (100% -> green), BUT unresolved fresh POS_ERR -> hasErr=true, truncates safeTo at 2!
    // m4 (ply 6): 5 distinct pks -> 2/5 auto (40% -> amber)
    // m5 (ply 8): 5 distinct pks -> 1/5 auto (20%) + 1 practiced -> slate
    // m6 (ply 10): 1 distinct pk -> unseen -> dark
    // m7..m12: empty
    const wLines = [];
    for(let i = 0; i < 5; i++){
      const keys = ['w_m1', 'o1', 'w_m2_' + i, 'o2', 'w_m3_' + i, 'o3', 'w_m4_' + i, 'o4', 'w_m5_' + i, 'o5'];
      const moves = [mkMv(52,36), mkMv(12,28), mkMv(62,45), mkMv(1,18), mkMv(51,35), mkMv(28,35), mkMv(45,35), mkMv(5,26), mkMv(35,41), mkMv(26,17)];
      if(i === 0){ keys.push('w_m6_0'); moves.push(mkMv(57,42)); }
      wLines.push({ id: 'hw_' + i, t: 'core', side: 'w', keys, moves });
    }
    // Non-core trap line with unseen move at m1: must be ignored so m1 stays 1/1 auto!
    wLines.push({ id: 'hw_trap', t: 'trap', side: 'w', keys: ['w_trap_m1'], moves: [mkMv(50,34)] });
    // Malformed lines: must be ignored
    wLines.push(null, { id: 'hw_bad', t: 'core', keys: [123, ''], moves: [null, {}] });

    POS_M['w_m1'] = autoPm(mkMv(52, 36));
    for(let i = 0; i < 4; i++) POS_M['w_m2_' + i] = autoPm(mkMv(62, 45));
    for(let i = 0; i < 5; i++) POS_M['w_m3_' + i] = autoPm(mkMv(51, 35));
    for(let i = 0; i < 2; i++) POS_M['w_m4_' + i] = autoPm(mkMv(45, 35));
    POS_M['w_m5_0'] = pracPm(mkMv(35, 41));
    // Fixed POS_ERR on m2 -> hasErr stays false!
    POS_ERR['w_m2_0'] = { streak: 3, lastOk: now - 1000, moves: { Nc3: { cnt: 1, last: now - 2*DAY, first: now - 3*DAY } } };
    // Unresolved fresh POS_ERR on m3 -> hasErr true, truncates safeTo to 2!
    POS_ERR['w_m3_0'] = { streak: 0, lastOk: 0, moves: { c3: { cnt: 1, last: now - 1000, first: now - 2000 } } };
    GAME_SCAN = { gidDepths: new Map([['w_grp', { sumPly: 29, count: 2 }]]) }; // 29/2/2 = 7.25 -> 7.3

    const hzW = computeOpeningHorizon({ id: 'w_grp', side: 'w', ok: wLines }, now);
    const hzWOk = hzW.segments.length === 12 &&
      hzW.segments[0].total === 1 && hzW.segments[0].cls === 'green' && hzW.segments[0].pct === 100 && !hzW.segments[0].hasErr &&
      hzW.segments[1].total === 5 && hzW.segments[1].cls === 'green' && hzW.segments[1].pct === 80 && !hzW.segments[1].hasErr &&
      hzW.segments[2].total === 5 && hzW.segments[2].cls === 'green' && hzW.segments[2].pct === 100 && hzW.segments[2].hasErr === true &&
      hzW.segments[3].total === 5 && hzW.segments[3].cls === 'amber' && hzW.segments[3].pct === 40 &&
      hzW.segments[4].total === 5 && hzW.segments[4].cls === 'slate' && hzW.segments[4].pct === 0 && hzW.segments[4].practicedCnt === 1 &&
      hzW.segments[5].total === 1 && hzW.segments[5].cls === 'dark' && hzW.segments[5].pct === 0 &&
      hzW.segments[6].total === 0 && hzW.segments[6].cls === 'empty' && hzW.segments[6].pct === null &&
      hzW.safeTo === 2 && hzW.avgExitMove === 7.3;

    // Black side (k = 1, 3, ..., 23) + prototype keys + zero sumPly (-0 guard) + corrupt gidDepths
    const bKeys = []; const bMoves = [];
    for(let p = 0; p < 24; p++){
      bKeys.push(p === 1 ? '__proto__' : (p === 3 ? 'constructor' : ('b_p' + p)));
      bMoves.push(mkMv(10 + (p % 10), 20 + (p % 10)));
    }
    for(let m = 1; m <= 12; m++){
      const k = (m - 1) * 2 + 1;
      Object.defineProperty(POS_M, bKeys[k], { value: autoPm(bMoves[k]), enumerable: true, configurable: true, writable: true });
    }
    GAME_SCAN = { gidDepths: new Map([['__proto__', { sumPly: 0, count: 3 }]]) };
    const hzB = computeOpeningHorizon({ id: '__proto__', side: 'b', ok: [{ id: 'toString', t: 'core', side: 'b', keys: bKeys, moves: bMoves }] }, now);
    const hzBOk = hzB.safeTo === 12 && hzB.segments.every(s => s.cls === 'green' && s.pct === 100) &&
      hzB.avgExitMove === 0 && !Object.is(hzB.avgExitMove, -0);

    GAME_SCAN = { gidDepths: { w_grp: { sumPly: 20, count: 2 } } }; // non-Map
    const hzBadDepth1 = computeOpeningHorizon({ id: 'w_grp', side: 'w', ok: [] }, now).avgExitMove === null;
    GAME_SCAN = { gidDepths: new Map([['w_grp', { sumPly: -4, count: 2 }]]) };
    const hzBadDepth2 = computeOpeningHorizon({ id: 'w_grp', side: 'w', ok: [] }, now).avgExitMove === null;
    GAME_SCAN = { gidDepths: new Map([['w_grp', { sumPly: Infinity, count: 2 }]]) };
    const hzBadDepth3 = computeOpeningHorizon({ id: 'w_grp', side: 'w', ok: [] }, now).avgExitMove === null;
    const hzCorruptDepthOk = hzBadDepth1 && hzBadDepth2 && hzBadDepth3;

    // 5. #statsPanel M4 HTML rendering, XSS safety, zero ST/POS_M mutation & REPS_V4 round-trip
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; GAME_SCAN = null;
    const scGrp = allGroups().find(g => g.id === 'sc');
    const scCore = (scGrp.ok || []).filter(l => tierOf(l) === 'core');
    // Make m1 & m2 of all Scotch Core lines automatic, put unresolved POS_ERR at m3, seed gidDepths
    const seenM12 = new Set();
    scCore.forEach(l => {
      [0, 2].forEach(k => {
        if(l.keys[k] && l.moves[k] && !seenM12.has(l.keys[k])){
          seenM12.add(l.keys[k]);
          POS_M[l.keys[k]] = { ok: 5, last: now - 1000, bad: 0, S: 30, mv: moveKeyOf(l.moves[k]) };
        }
      });
    });
    const m3Pk = scCore[0].keys[4];
    POS_ERR[m3Pk] = { streak: 0, lastOk: 0, moves: { c3: { cnt: 2, last: now - 1000, first: now - 5000 } } };
    GAME_SCAN = {
      gidDepths: new Map([['sc', { sumPly: 13, count: 1 }]]), // 6.5m
      horizons: new Map([
        ['h_sc1', { lineId: scCore[0].id, struct: 'Open Center', scored: 1.5, scoreN: 2 }]
      ])
    };

    const stSnapBefore = JSON.stringify(ST);
    const pmSnapBefore = JSON.stringify(POS_M);
    const prefsBefore = localStorage.getItem(pKey('prefs'));

    $('statsPanel').style.display = 'none';
    $('statsTogBtn').click();
    const htmlPanel = $('statsPanel').innerHTML;
    $('statsPanel').style.display = 'none';

    const panelM4Ok = htmlPanel.includes('data-st-gview="opening"') &&
      htmlPanel.includes('data-st-gview="struct"') &&
      htmlPanel.includes('By Opening') && htmlPanel.includes('By Structure') &&
      htmlPanel.includes('class="st-hz-bar"') &&
      htmlPanel.includes('Safe m1-m2') &&
      htmlPanel.includes('class="st-hz-dot"') &&
      htmlPanel.includes('class="st-hz-tick"') &&
      htmlPanel.includes('OTB m6.5') &&
      !htmlPanel.includes('NaN') && !htmlPanel.includes('Infinity') && !htmlPanel.includes('undefined');

    // Structure HTML + XSS check
    const xssTag = '<img src=x onerror=alert(1)>" onclick="alert(2)';
    const xssLines = [mkL('x1', xssTag), mkL('x2', xssTag), mkL('x3', xssTag), mkL('x4', 'OneOff')];
    const htmlStructReal = buildStructureRowsHtml(naraCore, now);
    const htmlStructXss = buildStructureRowsHtml(xssLines, now);
    const structHtmlOk = htmlStructReal.includes('data-st-struct="Open Center"') &&
      htmlStructReal.includes('OTB 75% (2)') &&
      htmlStructReal.includes('data-st-other="1"') &&
      !htmlStructReal.includes('data-st-struct="Other Plans"') &&
      !htmlStructXss.includes('<img') &&
      !htmlStructXss.includes('" onclick="') &&
      htmlStructXss.includes('data-st-struct="&lt;img src=x onerror=alert(1)&gt;&quot; onclick=&quot;alert(2)"');

    // Zero ST/POS_M mutation & zero new persisted prefs
    const zeroMutationOk = JSON.stringify(ST) === stSnapBefore &&
      JSON.stringify(POS_M) === pmSnapBefore &&
      localStorage.getItem(pKey('prefs')) === prefsBefore;

    // REPS_V4 round-trip preserves computeStructureStats & computeOpeningHorizon
    ST[scCore[0].id] = { ...mastRec };
    const beforeHz = computeOpeningHorizon(scGrp, now);
    const beforeSt = computeStructureStats(naraCore, now);
    const enc = encodeSave();
    const dec = JSON.parse(decodeURIComponent(escape(atob(enc.slice('REPS_V4:'.length)))));
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 };
    await applySavePayload(enc);
    const afterHz = computeOpeningHorizon(scGrp, now);
    const afterSt = computeStructureStats(naraCore, now);
    const repsV4Ok = enc.startsWith('REPS_V4:') && dec.v === 4 &&
      afterHz.safeTo === beforeHz.safeTo &&
      afterHz.segments[2].hasErr === beforeHz.segments[2].hasErr &&
      afterSt.length === beforeSt.length &&
      afterSt[0].mastered === beforeSt[0].mastered;

    GAME_SCAN = null;
    return {
      badInputsOk, structGroupingOk, omitOtherOk, protoStructOk, realNaraStructOk,
      hzBadOk, hzWOk, hzBOk, hzCorruptDepthOk, panelM4Ok, structHtmlOk, zeroMutationOk, repsV4Ok
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M4 check failed: ' + k));
});

test('Milestone 4 hardening: corrupt/orphaned horizons, fractional scoreN, cross-realm Maps, buildStructSel/passStruct trim & proto, Blitz exit on struct tap, POS_M numeric/moveKeyOf/horizon validation', () => {
  const env = createAppEnv();
  // Create genuine cross-realm Maps (instanceof env.win.Map === false)
  env.win.__xrHorizons = vm.runInNewContext(`new Map([
    ['x1', { lineId: 'a1', struct: 'IQP', scored: 2, scoreN: 2 }],
    ['x2', { lineId: 'r1', struct: 'Rare', scored: 1, scoreN: 2 }]
  ])`);
  env.win.__xrGidDepths = vm.runInNewContext(`new Map([
    ['xr_grp', { sumPly: 21, count: 2 }]
  ])`);

  env.win.__xrProtoMap = vm.runInNewContext(`Object.create(Map.prototype)`);
  env.win.__xrProtoSet = vm.runInNewContext(`Object.create(Set.prototype)`);

  const res = env.eval(`(() => {
    const now = Date.now();
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; GAME_SCAN = null;
    const mkL = (id, st) => ({ id, p: st === undefined ? null : { st } });

    // 1. Corrupt non-string/missing h.struct & orphaned '' / 'Other Plans' horizons must NOT leak into Other Plans
    const linesRareOnly = [mkL('a1', 'IQP'), mkL('a2', 'IQP'), mkL('a3', 'IQP'), mkL('r1', 'Rare')];
    GAME_SCAN = {
      horizons: new Map([
        ['c1', { lineId: 'r1', struct: null, scored: 0, scoreN: 3 }],
        ['c2', { lineId: 'r1', struct: undefined, scored: 0, scoreN: 3 }],
        ['c3', { lineId: 'r1', struct: 123, scored: 0, scoreN: 3 }],
        ['c4', { lineId: 'r1', struct: {}, scored: 0, scoreN: 3 }],
        ['u1', { lineId: 'u1', struct: '', scored: 0, scoreN: 4 }],
        ['u2', { lineId: 'o1', struct: 'Other Plans', scored: 0, scoreN: 4 }]
      ])
    };
    const stNoLeak = computeStructureStats(linesRareOnly, now);
    const otherRowNoLeak = stNoLeak.find(r => r.isOther);
    const noCorruptOrOrphanLeakOk = !!(otherRowNoLeak && otherRowNoLeak.scoreN === 0 && otherRowNoLeak.otbPct === null);

    // Untagged & literal 'Other Plans' horizons DO attribute when matching lines exist
    const linesWithUntaggedAndOther = [
      mkL('a1', 'IQP'), mkL('a2', 'IQP'), mkL('a3', 'IQP'),
      mkL('u1', ''), mkL('o1', 'Other Plans')
    ];
    const stAttr = computeStructureStats(linesWithUntaggedAndOther, now);
    const otherAttr = stAttr.find(r => r.isOther);
    const validOtherAttrOk = !!(otherAttr && otherAttr.scoreN === 8 && otherAttr.otbPct === 0);

    // Cross-realm Map in computeStructureStats
    const xrIsForeignMap = !(__xrHorizons instanceof Map);
    GAME_SCAN = { horizons: __xrHorizons };
    const stXr = computeStructureStats(linesRareOnly, now);
    const iqpXr = stXr.find(r => r.tag === 'IQP');
    const otherXr = stXr.find(r => r.isOther);
    const crossRealmHorizonsOk = xrIsForeignMap && !!(iqpXr && iqpXr.scoreN === 2 && iqpXr.otbPct === 100 && otherXr && otherXr.scoreN === 2 && otherXr.otbPct === 50);

    // 1b. Forged Map/Set prototypes, hostile iterators, and array-corrupted GAME_SCAN in computeStructureStats
    const iqpOnlyLines = [mkL('a1', 'IQP'), mkL('a2', 'IQP'), mkL('a3', 'IQP')];
    GAME_SCAN = { horizons: Object.create(Map.prototype) };
    const stProtoMap = computeStructureStats(iqpOnlyLines, now);
    GAME_SCAN = { horizons: __xrProtoMap };
    const stXrProtoMap = computeStructureStats(iqpOnlyLines, now);
    GAME_SCAN = { horizons: Object.create(Set.prototype) };
    const stProtoSet = computeStructureStats(iqpOnlyLines, now);
    GAME_SCAN = { horizons: __xrProtoSet };
    const stXrProtoSet = computeStructureStats(iqpOnlyLines, now);
    GAME_SCAN = { horizons: { get() {}, values() { throw new Error('hostile values'); } } };
    const stHostileVals = computeStructureStats(iqpOnlyLines, now);
    GAME_SCAN = { horizons: { [Symbol.iterator]() { throw new Error('hostile iter'); } } };
    const stHostileIter = computeStructureStats(iqpOnlyLines, now);
    GAME_SCAN = { horizons: { [Symbol.iterator]() { return { next() { throw new Error('hostile next'); } }; } } };
    const stHostileNext = computeStructureStats(iqpOnlyLines, now);
    const arrScan = [];
    arrScan.horizons = [{ struct: 'IQP', scored: 2, scoreN: 2 }];
    GAME_SCAN = arrScan;
    const stArrayScan = computeStructureStats(iqpOnlyLines, now);
    const hostileHorizonsAndArrayScanOk =
      [stProtoMap, stXrProtoMap, stProtoSet, stXrProtoSet, stHostileVals, stHostileIter, stHostileNext, stArrayScan]
        .every(rows => rows.length === 1 && rows[0].tag === 'IQP' && rows[0].scoreN === 0 && rows[0].otbPct === null);

    // 2. Fractional h.scoreN rejected in computeStructureStats
    GAME_SCAN = {
      horizons: new Map([
        ['f1', { struct: 'IQP', scored: 1, scoreN: 1.2 }],
        ['f2', { struct: 'IQP', scored: 1, scoreN: 1.2 }],
        ['f3', { struct: 'IQP', scored: 1, scoreN: 1.9 }]
      ])
    };
    const stFrac = computeStructureStats([mkL('a1', 'IQP'), mkL('a2', 'IQP'), mkL('a3', 'IQP')], now);
    const fractionalScoreNRejectedOk = stFrac.length === 1 && stFrac[0].scoreN === 0 && stFrac[0].otbPct === null;

    // 3. buildStructSel & passStruct: whitespace-padded and prototype-key l.p.st
    const origAllLen = ALL.length;
    const origMixLen = TABS[TABS.length - 1].lines.length;
    const sample = ALL.find(isQueueLine);
    const addedPadded = [
      { ...sample, id: '__m4_pad1', p: { ...(sample.p || {}), st: ' PaddedTag ' } },
      { ...sample, id: '__m4_pad2', p: { ...(sample.p || {}), st: 'PaddedTag' } },
      { ...sample, id: '__m4_pad3', p: { ...(sample.p || {}), st: '  PaddedTag' } },
      { ...sample, id: '__m4_pt1', p: { ...(sample.p || {}), st: 'toString' } },
      { ...sample, id: '__m4_pt2', p: { ...(sample.p || {}), st: 'toString' } },
      { ...sample, id: '__m4_pt3', p: { ...(sample.p || {}), st: 'toString' } },
      { ...sample, id: '__m4_pr1', p: { ...(sample.p || {}), st: '__proto__' } },
      { ...sample, id: '__m4_pr2', p: { ...(sample.p || {}), st: '__proto__' } },
      { ...sample, id: '__m4_pr3', p: { ...(sample.p || {}), st: '__proto__' } }
    ];
    ALL.push(...addedPadded);
    TABS[TABS.length - 1].lines.push(...addedPadded);
    S.tab = TABS.length - 1; S.filt = 'all'; S.struct = 'PaddedTag';
    buildStructSel();
    const padKept = S.struct === 'PaddedTag' && $('structSel').innerHTML.includes('<option value="PaddedTag">PaddedTag (3)</option>');
    const padPassCnt = addedPadded.filter(passStruct).length;
    S.struct = 'toString';
    buildStructSel();
    const protoSelHtml = $('structSel').innerHTML;
    const protoSelOk = S.struct === 'toString' &&
      protoSelHtml.includes('<option value="toString">toString (3)</option>') &&
      protoSelHtml.includes('<option value="__proto__">__proto__ (3)</option>') &&
      !protoSelHtml.includes('native code');
    S.struct = 'valueOf';
    buildStructSel();
    const protoResetOk = S.struct === 'all';
    ALL.length = origAllLen;
    TABS[TABS.length - 1].lines.length = origMixLen;
    S.struct = 'all';
    buildStructSel();
    const structSelAndPassOk = padKept && padPassCnt === 3 && protoSelOk && protoResetOk;

    // 4. [data-st-struct] tap exits active Blitz mode AND Learn mode and drills tapped structure
    const panel = $('statsPanel');
    const origPanelQsa = panel.querySelectorAll;
    const origDocQsa = document.querySelectorAll;
    const mkModeBtns = (activeMode) => ['drill', 'learn', 'blitz'].map(m => {
      const cls = new Set(m === activeMode ? (m === 'blitz' ? ['on', 'blitz-on'] : ['on']) : []);
      return {
        dataset: { mode: m },
        classList: {
          toggle(c, f) { if(f === undefined) { if(cls.has(c)) cls.delete(c); else cls.add(c); } else if(f) cls.add(c); else cls.delete(c); },
          remove(c) { cls.delete(c); },
          contains(c) { return cls.has(c); }
        }
      };
    });
    const modeBtns = mkModeBtns('blitz');
    const rareStructRow = computeStructureStats(ALL.filter(isQueueLine), now).filter(r => !r.isOther).slice(-1)[0];
    const targetTag = rareStructRow.tag;
    const gviewBtn = { dataset: { stGview: 'struct' }, onclick: null };
    const structBtn = { dataset: { stStruct: targetTag }, onclick: null };
    panel.querySelectorAll = (sel) => {
      if(sel === '[data-st-gview]') return [gviewBtn];
      if(sel === '[data-st-struct]') return [structBtn];
      return [];
    };
    document.querySelectorAll = (sel) => (sel === '#modeSeg button' ? modeBtns : []);
    S.mode = 'blitz';
    S.blitz.active = true;
    S.blitz.pool = 'active';
    S.blitz.usedIds = new Set();
    $('blitzHud').style.display = 'flex';
    $('blitzOver').style.display = 'block';
    panel.style.display = 'none';
    $('statsTogBtn').click();
    if(gviewBtn.onclick) gviewBtn.onclick();
    if(structBtn.onclick) structBtn.onclick();
    const blitzExitOk = S.mode === 'drill' &&
      S.blitz.active === false &&
      $('blitzHud').style.display === 'none' &&
      $('blitzOver').style.display === 'none' &&
      modeBtns[0].classList.contains('on') &&
      !modeBtns[2].classList.contains('on') &&
      !modeBtns[2].classList.contains('blitz-on') &&
      S.struct === targetTag &&
      !!(S.line && S.line.p && typeof S.line.p.st === 'string' && S.line.p.st.trim() === targetTag);

    // 4b. [data-st-struct] tap from Learn mode cleanly switches to Drill mode
    const learnModeBtns = mkModeBtns('learn');
    document.querySelectorAll = (sel) => (sel === '#modeSeg button' ? learnModeBtns : []);
    S.struct = 'all'; buildStructSel();
    S.mode = 'learn';
    S._learnPinnedSel = true;
    $('blitzHud').style.display = 'flex';
    $('blitzOver').style.display = 'block';
    panel.style.display = 'none';
    $('statsTogBtn').click();
    if(gviewBtn.onclick) gviewBtn.onclick();
    if(structBtn.onclick) structBtn.onclick();
    panel.querySelectorAll = origPanelQsa;
    document.querySelectorAll = origDocQsa;
    const learnExitOk = S.mode === 'drill' &&
      S._learnPinnedSel === false &&
      $('blitzHud').style.display === 'none' &&
      $('blitzOver').style.display === 'none' &&
      learnModeBtns[0].classList.contains('on') &&
      !learnModeBtns[1].classList.contains('on') &&
      S.struct === targetTag &&
      !!(S.line && S.line.p && typeof S.line.p.st === 'string' && S.line.p.st.trim() === targetTag);
    S.struct = 'all'; buildStructSel();

    // 5. posStability, posR, isAutoPos finite numeric & fail-closed e.bad hardening
    POS_M = {}; POS_ERR = { _migrated: 1 };
    POS_M['sinf'] = { ok: 3, last: now - 365 * DAY, bad: 0, S: Infinity, mv: '12-28' };
    POS_M['snan'] = { ok: 4, last: now - 1000, bad: 0, S: NaN, mv: '12-28' };
    POS_M['sneg'] = { ok: 4, last: now - 1000, bad: 0, S: -5, mv: '12-28' };
    POS_M['sstr'] = { ok: 4, last: now - 10 * DAY, bad: 0, S: '100', mv: '12-28' };
    POS_M['sbool'] = { ok: 4, last: now, bad: 0, S: true, mv: '12-28' };
    POS_M['snull'] = { ok: 4, last: now, bad: 0, S: null, mv: '12-28' };
    POS_M['linf'] = { ok: 4, last: Infinity, bad: now + 1000, S: 12, mv: '12-28' };
    POS_M['lstr'] = { ok: 4, last: String(now), bad: 0, S: 12, mv: '12-28' };
    POS_M['lneg'] = { ok: 4, last: -100, bad: 0, S: 12, mv: '12-28' };
    POS_M['legacy_ok'] = { ok: 4, last: now - 1000, bad: 0 };
    POS_M['undef_bad_ok'] = { ok: 4, last: now - 1000, S: 12, mv: '12-28' };
    POS_M['older_bad_ok'] = { ok: 4, last: now - 1000, bad: now - 5000, S: 12, mv: '12-28' };
    POS_M['recent_bad'] = { ok: 4, last: now - 1000, bad: now - 500, S: 12, mv: '12-28' };
    POS_M['bad_inf'] = { ok: 4, last: now, bad: Infinity, S: 12, mv: '12-28' };
    POS_M['bad_ninf'] = { ok: 4, last: now, bad: -Infinity, S: 12, mv: '12-28' };
    POS_M['bad_strHi'] = { ok: 4, last: now, bad: '9999999999999', S: 12, mv: '12-28' };
    POS_M['bad_strTx'] = { ok: 4, last: now, bad: 'not-a-number', S: 12, mv: '12-28' };
    POS_M['bad_nan'] = { ok: 4, last: now, bad: NaN, S: 12, mv: '12-28' };
    POS_M['bad_bool'] = { ok: 4, last: now, bad: true, S: 12, mv: '12-28' };
    POS_M['bad_neg'] = { ok: 4, last: now, bad: -1, S: 12, mv: '12-28' };
    POS_M['bad_null'] = { ok: 4, last: now, bad: null, S: 12, mv: '12-28' };
    POS_M['bad_obj'] = { ok: 4, last: now, bad: {}, S: 12, mv: '12-28' };
    const mv1228 = { from: 12, to: 28 };
    const posNumericChecks =
      posStability({ ok: Infinity, S: Infinity }) === 0 &&
      posStability({ ok: '5', S: '100' }) === 0 &&
      posStability({ ok: true, S: true }) === 0 &&
      posStability({ ok: 4, S: undefined }) === 12 &&
      posR(POS_M['linf'], now) === 0 &&
      posR(POS_M['lstr'], now) === 0 &&
      posR(POS_M['lneg'], now) === 0 &&
      isAutoPos('sinf', now, mv1228) === false &&
      isAutoPos('snan', now, mv1228) === false &&
      isAutoPos('sneg', now, mv1228) === false &&
      isAutoPos('sstr', now, mv1228) === false &&
      isAutoPos('sbool', now, mv1228) === false &&
      isAutoPos('snull', now, mv1228) === false &&
      isAutoPos('linf', now, mv1228) === false &&
      isAutoPos('lstr', now, mv1228) === false &&
      isAutoPos('lneg', now, mv1228) === false &&
      isAutoPos('recent_bad', now, mv1228) === false &&
      isAutoPos('bad_inf', now, mv1228) === false &&
      isAutoPos('bad_ninf', now, mv1228) === false &&
      isAutoPos('bad_strHi', now, mv1228) === false &&
      isAutoPos('bad_strTx', now, mv1228) === false &&
      isAutoPos('bad_nan', now, mv1228) === false &&
      isAutoPos('bad_bool', now, mv1228) === false &&
      isAutoPos('bad_neg', now, mv1228) === false &&
      isAutoPos('bad_null', now, mv1228) === false &&
      isAutoPos('bad_obj', now, mv1228) === false &&
      isAutoPos('legacy_ok', now, mv1228) === true &&
      isAutoPos('undef_bad_ok', now, mv1228) === true &&
      isAutoPos('older_bad_ok', now, mv1228) === true;
    POS_M = [{ ok: 5, last: now, bad: 0, S: 25, mv: '12-28' }];
    const arrayPosMRejected = isAutoPos('0', now, mv1228) === false;
    POS_M = { '0': { ok: 5, last: now, bad: 0, S: 25, mv: '12-28' } };
    POS_ERR = [{ streak: 0, lastOk: 0, moves: { e4: { cnt: 5, last: now } } }];
    const arrayPosErrIgnored = isAutoPos('0', now, mv1228) === true;
    POS_ERR = { _migrated: 1 };
    const posNumericHardeningOk = posNumericChecks && arrayPosMRejected && arrayPosErrIgnored;

    // 6. moveKeyOf malformed input, square range 0..63 & whitespace hardening
    const moveKeyHardeningOk =
      moveKeyOf(123) === '' &&
      moveKeyOf({}) === '' &&
      moveKeyOf(true) === '' &&
      moveKeyOf([]) === '' &&
      moveKeyOf('   ') === '' &&
      moveKeyOf({ from: '', to: 'e4' }) === '' &&
      moveKeyOf({ from: 'e2', to: '' }) === '' &&
      moveKeyOf({ from: '  ', to: 'e4' }) === '' &&
      moveKeyOf({ from: 'e2', to: '  ' }) === '' &&
      moveKeyOf({ from: -1, to: 28 }) === '' &&
      moveKeyOf({ from: 12, to: 64 }) === '' &&
      moveKeyOf({ from: 1.5, to: 28 }) === '' &&
      moveKeyOf({ from: NaN, to: 28 }) === '' &&
      moveKeyOf({ from: Infinity, to: 28 }) === '' &&
      moveKeyOf({ from: 12, to: null }) === '' &&
      moveKeyOf({ from: true, to: false }) === '' &&
      moveKeyOf({ from: {}, to: [] }) === '' &&
      moveKeyOf({ from: 0, to: 8 }) === '0-8' &&
      moveKeyOf({ from: 63, to: 55 }) === '63-55' &&
      moveKeyOf({ from: 12, to: 28, promo: 'q' }) === '12-28Q' &&
      moveKeyOf({ from: 12, to: 28, promo: '   ' }) === '12-28' &&
      moveKeyOf({ from: 12, to: 28, promo: 99 }) === '12-28' &&
      moveKeyOf({ from: ' e2 ', to: ' e4 ', promo: ' q ' }) === 'e2-e4Q' &&
      moveKeyOf('e2e4') === 'e2e4' &&
      moveKeyOf(' 12-28 ') === '12-28';

    // 7. computeOpeningHorizon malformed moves, corrupt e.bad, cross-realm & hostile Map.prototype gidDepths
    POS_M = {
      SHARED: { ok: 4, last: now - 1000, bad: 0, S: 12, mv: '12-28' },
      sinf_pk: { ok: 3, last: now - 365 * DAY, bad: 0, S: Infinity, mv: '12-28' },
      bad_inf_pk: { ok: 4, last: now, bad: Infinity, S: 12, mv: '12-28' },
      bad_str_pk: { ok: 4, last: now, bad: '9999999999999', S: 12, mv: '12-28' }
    };
    const lBadMoves = {
      id: 'badmv', t: 'core',
      keys: ['pk1', 'x', 'pk2', 'x', 'pk3', 'x', 'pk4', 'x', 'pk5', 'x', 'pk6', 'x', 'pk7', 'x', 'pk8', 'x'],
      moves: [
        { from: '', to: 'e4' }, 'x', { from: NaN, to: 28 }, 'x',
        { from: true, to: false }, 'x', { from: {}, to: [] }, 'x',
        { from: -1, to: 28 }, 'x', { from: 12, to: 64 }, 'x',
        { from: 1.5, to: 28 }, 'x', '   ', 'x'
      ]
    };
    const hzBadMv = computeOpeningHorizon({ id: 'g1', side: 'w', ok: [lBadMoves] }, now);
    const lPoison = { id: 'c1', t: 'core', keys: ['SHARED', 'x'], moves: [{ from: -1, to: 28 }, 'x'] };
    const lGood = { id: 'c2', t: 'core', keys: ['SHARED', 'x'], moves: [{ from: 12, to: 28 }, 'x'] };
    const hzNoPoison = computeOpeningHorizon({ id: 'g2', side: 'w', ok: [lPoison, lGood] }, now);
    const hzSinf = computeOpeningHorizon({ id: 'g3', side: 'w', ok: [{ id: 's1', t: 'core', keys: ['sinf_pk', 'x'], moves: [{ from: 12, to: 28 }, 'x'] }] }, now);
    const hzBadInf = computeOpeningHorizon({ id: 'g4', side: 'w', ok: [{ id: 'b1', t: 'core', keys: ['bad_inf_pk', 'x'], moves: [{ from: 12, to: 28 }, 'x'] }] }, now);
    const hzBadStr = computeOpeningHorizon({ id: 'g5', side: 'w', ok: [{ id: 'b2', t: 'core', keys: ['bad_str_pk', 'x'], moves: [{ from: 12, to: 28 }, 'x'] }] }, now);
    const xrGdIsForeignMap = !(__xrGidDepths instanceof Map);
    GAME_SCAN = { gidDepths: __xrGidDepths };
    const hzXrGd = computeOpeningHorizon({ id: 'xr_grp', side: 'w', ok: [] }, now);
    GAME_SCAN = { gidDepths: Object.create(Map.prototype) };
    const hzProtoMap = computeOpeningHorizon({ id: 'g_proto', side: 'w', ok: [] }, now);
    GAME_SCAN = { gidDepths: { get() { throw new Error('hostile'); } } };
    const hzHostileMap = computeOpeningHorizon({ id: 'g_hostile', side: 'w', ok: [] }, now);
    const horizonHardeningOk =
      hzBadMv.segments.slice(0, 8).every(s => s.total === 0 && s.cls === 'empty') &&
      hzNoPoison.segments[0].total === 1 && hzNoPoison.segments[0].autoCnt === 1 && hzNoPoison.segments[0].cls === 'green' &&
      hzSinf.segments[0].cls === 'slate' && hzSinf.segments[0].autoCnt === 0 && hzSinf.safeTo === 0 &&
      hzBadInf.segments[0].cls === 'slate' && hzBadInf.segments[0].autoCnt === 0 && hzBadInf.safeTo === 0 &&
      hzBadStr.segments[0].cls === 'slate' && hzBadStr.segments[0].autoCnt === 0 && hzBadStr.safeTo === 0 &&
      xrGdIsForeignMap && hzXrGd.avgExitMove === 5.3 &&
      hzProtoMap.avgExitMove === null && hzProtoMap.safeTo === 0 &&
      hzHostileMap.avgExitMove === null && hzHostileMap.safeTo === 0;

    GAME_SCAN = null;
    return {
      noCorruptOrOrphanLeakOk, validOtherAttrOk, crossRealmHorizonsOk,
      hostileHorizonsAndArrayScanOk,
      fractionalScoreNRejectedOk, structSelAndPassOk, blitzExitOk, learnExitOk,
      posNumericHardeningOk, moveKeyHardeningOk, horizonHardeningOk
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M4 hardening check failed: ' + k));
});

console.log('\n=== 6. Milestone 5: Persistence, Origin Migration & Android Bridge Hardening ===');

test('M5 Fix #1: DIRTY_STORE retains failed kinds, retries with bounded backoff, and resets on markStoreDirty', () => {
  const env = createAppEnv();
  env.flushAllTimers();
  const res = env.eval(`(() => {
    const origSet = localStorage.setItem;
    const posMKey = pKey('posM');
    const posErrKey = pKey('posErr');
    let failPosM = true;
    localStorage.setItem = function(k, v){
      if(failPosM && k === posMKey) throw new Error('QuotaExceededError');
      return origSet.call(this, k, v);
    };

    POS_M['m5_pk_1'] = { ok: 3, S: 5, last: Date.now(), bad: 0, mv: '12-28' };
    POS_ERR['m5_pk_err'] = { c: 1, t: Date.now(), ok: 0, moves: { e4: { c: 1, t: Date.now(), first: Date.now() } } };
    DIRTY_STORE.add('unknown_ghost_kind');
    savePosM();
    savePosErr();

    // First flush: posErr succeeds & is cleared, unknown kind is cleaned, posM throws & stays dirty
    flushDirtyStorageNow();
    const afterFirstOk =
      !DIRTY_STORE.has('posErr') &&
      !DIRTY_STORE.has('unknown_ghost_kind') &&
      DIRTY_STORE.has('posM') &&
      !!localStorage.getItem(posErrKey) &&
      JSON.parse(localStorage.getItem(posErrKey)).m5_pk_err.c === 1 &&
      dirtyRetryCount === 1 &&
      dirtyFlushIsRetry === true &&
      dirtyFlushTimer !== 0;

    // Second flush after transient failure clears: posM persists and resets retry state
    failPosM = false;
    flushDirtyStorageNow();
    const afterSecondOk =
      !DIRTY_STORE.has('posM') &&
      dirtyRetryCount === 0 &&
      dirtyFlushIsRetry === false &&
      dirtyFlushTimer === 0 &&
      JSON.parse(localStorage.getItem(posMKey)).m5_pk_1.ok === 3;

    // Bounded retry cap: persistent failure stops scheduling after DIRTY_RETRY_DELAYS.length retries
    failPosM = true;
    POS_M['m5_pk_2'] = { ok: 2, S: 2, last: Date.now(), bad: 0, mv: '12-28' };
    savePosM();
    return { afterFirstOk, afterSecondOk, maxDelays: DIRTY_RETRY_DELAYS.length };
  })()`);
  assert.strictEqual(res.afterFirstOk, true, 'first flush should clear succeeded kinds and keep failed posM dirty with retry scheduled');
  assert.strictEqual(res.afterSecondOk, true, 'second flush should persist posM and reset retry state');

  // Step through initial 150ms flush + all 5 retry delays + extra margin
  for (const dt of [150, 500, 1500, 3000, 6000, 12000, 20000]) {
    env.advance(dt);
    env.flushTimers();
  }
  const capRes = env.eval(`(() => ({
    cappedOk: DIRTY_STORE.has('posM') && dirtyRetryCount === DIRTY_RETRY_DELAYS.length && dirtyFlushTimer === 0
  }))()`);
  assert.strictEqual(capRes.cappedOk, true, 'persistent setItem failure must cap retries without infinite tight loop');

  // Verify recovery via markStoreDirty after cap reached in a clean env
  const env2 = createAppEnv();
  env2.flushAllTimers();
  env2.eval(`(() => {
    window.__origSetItem = localStorage.setItem;
    window.__blockPosM = true;
    localStorage.setItem = function(k, v){
      if(window.__blockPosM && k === pKey('posM')) throw new Error('disk full');
      return window.__origSetItem.call(this, k, v);
    };
    POS_M['m5_cap_pk'] = { ok: 1, S: 1, last: Date.now(), bad: 0, mv: '12-28' };
    savePosM();
  })()`);
  for (const dt of [150, 500, 1500, 3000, 6000, 12000, 15000]) {
    env2.advance(dt);
    env2.flushTimers();
  }
  const recRes = env2.eval(`(() => {
    const beforeReset = DIRTY_STORE.has('posM') && dirtyRetryCount === DIRTY_RETRY_DELAYS.length && dirtyFlushTimer === 0;
    window.__blockPosM = false;
    markStoreDirty('posM');
    const afterMark = dirtyRetryCount === 0 && dirtyFlushTimer !== 0 && dirtyFlushIsRetry === false;
    return { beforeReset, afterMark };
  })()`);
  env2.advance(150);
  env2.flushTimers();
  const persistedAfterReset = env2.eval(`!DIRTY_STORE.has('posM') && JSON.parse(localStorage.getItem(pKey('posM'))).m5_cap_pk.ok === 1`);
  assert.strictEqual(recRes.beforeReset, true, 'should reach retry cap');
  assert.strictEqual(recRes.afterMark, true, 'markStoreDirty should reset retry counter and schedule 150ms flush');
  assert.strictEqual(persistedAfterReset, true, 'posM should persist after retry reset');

  // Prototype keys ('toString'/'constructor'), reentrant markStoreDirty (no timer leak / no dropped kind), and empty retry reset
  const env3 = createAppEnv();
  env3.flushAllTimers();
  const reentRes = env3.eval(`(() => {
    const keysBefore = new Set(Object.keys(localStorage));
    DIRTY_STORE.add('toString');
    DIRTY_STORE.add('constructor');
    flushDirtyStorageNow();
    const extraKeys = Object.keys(localStorage).filter(k => !keysBefore.has(k));
    const protoKeysIgnored = extraKeys.length === 0 && !DIRTY_STORE.has('toString') && !DIRTY_STORE.has('constructor');

    // Empty flush resets dirtyRetryCount
    dirtyRetryCount = 3;
    DIRTY_STORE.clear();
    flushDirtyStorageNow();
    const emptyResetsRetry = dirtyRetryCount === 0;

    // Reentrant markStoreDirty during flushDirtyStorageNow: no dropped dirty kind and no timer leak
    const origSet = localStorage.setItem;
    const origSetTimeout = globalThis.setTimeout;
    const origClearTimeout = globalThis.clearTimeout;
    const activeTimers = new Set();
    globalThis.setTimeout = function(fn, ms){
      const id = origSetTimeout(fn, ms);
      activeTimers.add(id);
      return id;
    };
    globalThis.clearTimeout = function(id){
      activeTimers.delete(id);
      return origClearTimeout(id);
    };
    let reentered = false;
    let blockPosM = true;
    localStorage.setItem = function(k, v){
      if(blockPosM && k === pKey('posM')) throw new Error('QuotaExceededError');
      const r = origSet.call(this, k, v);
      if(!reentered && k === pKey('st')){
        reentered = true;
        ST['reent_line'] = { state: 'review', reps: 2, modTs: Date.now() };
        markStoreDirty('st');
      }
      return r;
    };
    ST['initial_line'] = { state: 'review', reps: 1, modTs: Date.now() };
    POS_M['reent_pk'] = { ok: 2, S: 4, last: Date.now(), bad: 0, mv: '12-28' };
    DIRTY_STORE.add('st');
    DIRTY_STORE.add('posM');
    flushDirtyStorageNow();
    const reentrantPreservedAndSingleTimer =
      reentered &&
      DIRTY_STORE.has('st') &&
      DIRTY_STORE.has('posM') &&
      activeTimers.size === 1 &&
      dirtyFlushIsRetry === true;

    blockPosM = false;
    flushDirtyStorageNow();
    const reentrantRecovered =
      !DIRTY_STORE.has('st') &&
      !DIRTY_STORE.has('posM') &&
      JSON.parse(localStorage.getItem(pKey('st'))).reent_line.reps === 2 &&
      JSON.parse(localStorage.getItem(pKey('posM'))).reent_pk.ok === 2 &&
      dirtyRetryCount === 0;

    localStorage.setItem = origSet;
    globalThis.setTimeout = origSetTimeout;
    globalThis.clearTimeout = origClearTimeout;
    return { protoKeysIgnored, emptyResetsRetry, reentrantPreservedAndSingleTimer, reentrantRecovered };
  })()`);
  Object.entries(reentRes).forEach(([k, v]) => assert.strictEqual(v, true, 'Fix #1 hardening check failed: ' + k));
});

test('M5 Fix #5: saveProfiles() queues profiles in DIRTY_STORE on setItem failure without AndroidBridge and retries on next flush', () => {
  const env = createAppEnv({
    storage: {
      'reps.profiles.v1': JSON.stringify({ active: 'nara', list: [{ id: 'nara', name: 'Nara', icon: '♞', preset: 'nara' }] })
    }
  });
  env.flushAllTimers();
  const res = env.eval(`(() => {
    const noBridge = !window.AndroidBridge;
    const origSet = localStorage.setItem;
    let failProfiles = true;
    localStorage.setItem = function(k, v){
      if(failProfiles && k === PROFILES_KEY) throw new Error('QuotaExceededError');
      return origSet.call(this, k, v);
    };
    PROFILES.list.push({ id: 'm5_prof', name: 'M5 Profile', preset: 'nara' });
    saveProfiles();
    const queuedOnFail =
      DIRTY_STORE.has('profiles') &&
      dirtyFlushTimer !== 0 &&
      !JSON.parse(localStorage.getItem(PROFILES_KEY)).list.some(p => p.id === 'm5_prof');

    failProfiles = false;
    flushDirtyStorageNow();
    const persistedOnFlush =
      !DIRTY_STORE.has('profiles') &&
      JSON.parse(localStorage.getItem(PROFILES_KEY)).list.some(p => p.id === 'm5_prof');

    // Verify synchronous saveProfiles does not flush unrelated dirty kinds (cross-profile safety)
    ST['m5_unflushed'] = { reps: 1, state: 'learning', modTs: Date.now() };
    DIRTY_STORE.add('st');
    const beforeStRaw = localStorage.getItem(pKey('st'));
    PROFILES.active = 'm5_prof';
    saveProfiles();
    const didNotFlushSt =
      DIRTY_STORE.has('st') &&
      localStorage.getItem(pKey('st')) === beforeStRaw &&
      JSON.parse(localStorage.getItem(PROFILES_KEY)).active === 'm5_prof';

    // Verify saveProfiles() clearing the sole dirty kind resets dirtyRetryCount & timer
    failProfiles = true;
    saveProfiles();
    flushDirtyStorageNow();
    const inBackoff = DIRTY_STORE.has('profiles') && dirtyRetryCount === 1 && dirtyFlushIsRetry === true && dirtyFlushTimer !== 0;
    failProfiles = false;
    DIRTY_STORE.delete('st');
    saveProfiles();
    const saveProfilesResetBackoff =
      inBackoff &&
      !DIRTY_STORE.size &&
      dirtyRetryCount === 0 &&
      dirtyFlushIsRetry === false &&
      dirtyFlushTimer === 0;

    // Cross-profile safety: loadStorage() drops stale profile-scoped kinds (e.g. 'st') so switching profiles cannot wipe target profile, while preserving 'profiles'
    const yattaStPayload = JSON.stringify({ l_yatta: { state: 'review', reps: 9, modTs: 2000, m13: 1, m15: 1, m16: 1, m17: 1, m18: 1, m23: 1, m38: 1 } });
    localStorage.setItem('reps.p.yatta.st', yattaStPayload);
    PROFILE_ID = 'nara';
    ST = {};
    DIRTY_STORE.clear();
    markStoreDirty('st');
    PROFILE_ID = 'yatta';
    loadStorage();
    const clearedStOnLoad = !DIRTY_STORE.has('st') && dirtyFlushTimer === 0 && dirtyRetryCount === 0 && ST.l_yatta && ST.l_yatta.reps === 9;
    flushDirtyStorageNow();
    const yattaIntactAfterFlush = localStorage.getItem('reps.p.yatta.st') === yattaStPayload;

    // Transient getItem failure during switchProfile/loadStorage must NOT wipe target profile via stale retry timer
    const origGet = localStorage.getItem;
    PROFILE_ID = 'nara';
    ST = {};
    DIRTY_STORE.clear();
    markStoreDirty('st');
    PROFILE_ID = 'yatta';
    localStorage.getItem = function(k){
      if(k === 'reps.p.yatta.st') throw new Error('TransientStorageError');
      return origGet.call(this, k);
    };
    loadStorage();
    localStorage.getItem = origGet;
    const noStaleRetryAfterGlitch = !DIRTY_STORE.has('st') && dirtyFlushTimer === 0 && Object.keys(ST).length === 0;
    flushDirtyStorageNow();
    const yattaIntactAfterGlitch = localStorage.getItem('reps.p.yatta.st') === yattaStPayload;

    // When both 'profiles' and 'st' are dirty, loadStorage() drops 'st' but preserves 'profiles'
    DIRTY_STORE.add('st');
    DIRTY_STORE.add('profiles');
    loadStorage();
    const keptProfilesDroppedSt = DIRTY_STORE.has('profiles') && !DIRTY_STORE.has('st');

    localStorage.setItem = origSet;
    return { noBridge, queuedOnFail, persistedOnFlush, didNotFlushSt, saveProfilesResetBackoff, clearedStOnLoad, yattaIntactAfterFlush, noStaleRetryAfterGlitch, yattaIntactAfterGlitch, keptProfilesDroppedSt };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Fix #5 check failed: ' + k));
});

test('M5 Fix #6: loadPrefsForProfile() preserves intentionally empty gmFilter.speeds: [] and defaults only when missing or non-array', () => {
  const env = createAppEnv({
    storage: {
      'reps.p.nara.prefs': JSON.stringify({
        v20: 1,
        v32: 1,
        gmFilter: { speeds: [], ratedOnly: true, pauseSkipOnHes: false, spotIncludeHes: false }
      })
    }
  });
  const bootSpeeds = Array.from(env.eval('S.gmFilter.speeds.slice()'));
  const bootRated = env.eval('S.gmFilter.ratedOnly');
  assert.deepStrictEqual(bootSpeeds, [], 'boot loadPrefsForProfile must preserve saved gmFilter.speeds: []');
  assert.strictEqual(bootRated, true, 'ratedOnly should load alongside empty speeds');

  const cases = JSON.parse(env.eval(`JSON.stringify((() => {
    const run = gmFilter => {
      localStorage.setItem(pKey('prefs'), JSON.stringify({ v20: 1, v32: 1, gmFilter }));
      loadPrefsForProfile();
      return S.gmFilter.speeds.slice();
    };
    return {
      emptyArr: run({ speeds: [] }),
      dedupAndFilter: run({ speeds: ['rapid', 'bullet', 'rapid', 'ultrabullet'] }),
      allInvalidArr: run({ speeds: ['ultrabullet'] }),
      missingField: run({ ratedOnly: false }),
      nonArrayStr: run({ speeds: 'blitz' }),
      nonArrayNull: run({ speeds: null })
    };
  })())`));
  assert.deepStrictEqual(cases.emptyArr, []);
  assert.deepStrictEqual(cases.dedupAndFilter, ['rapid', 'bullet']);
  assert.deepStrictEqual(cases.allInvalidArr, []);
  assert.deepStrictEqual(cases.missingField, ['blitz', 'rapid', 'classical']);
  assert.deepStrictEqual(cases.nonArrayStr, ['blitz', 'rapid', 'classical']);
  assert.deepStrictEqual(cases.nonArrayNull, ['blitz', 'rapid', 'classical']);
});

test('M5 Fixes #7 & #9: mergeMaps validates record shape, preserves local pm, and applies schema-aware extPending/extFromPly policy', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const t1 = 1700000000000;
    const t2 = t1 + 10000;
    const base = {
      keep_good: { state: 'review', reps: 3, ivl: 5, modTs: t1, pm: { 2: 2 }, extPending: 1, extFromPly: 6 },
      omit_pm: { state: 'review', reps: 2, ivl: 3, modTs: t1, pm: { 4: 1, 6: 3 } },
      explicit_pm: { state: 'review', reps: 2, ivl: 3, modTs: t1, pm: { 4: 1 } },
      explicit_empty_pm: { state: 'review', reps: 2, ivl: 3, modTs: t1, pm: { 4: 1 } },
      complete_clear_ext: { state: 'review', reps: 3, ivl: 5, modTs: t1, extPending: 1, extFromPly: 8, pm: { 2: 1 } },
      partial_no_state: { state: 'review', reps: 3, ivl: 5, modTs: t1, extPending: 1, extFromPly: 8 },
      legacy_no_modts: { state: 'review', reps: 3, ivl: 5, lastRev: t1, extPending: 1, extFromPly: 10 },
      partial_explicit_clear: { state: 'review', reps: 3, ivl: 5, modTs: t1, extPending: 1, extFromPly: 8 },
      older_inc: { state: 'review', reps: 5, ivl: 10, modTs: t2, pm: { 2: 1 } }
    };
    const inc = {
      keep_good: 'corrupt-string',
      bad_null: null,
      bad_num: 123,
      bad_arr: [1, 2],
      bad_empty: {},
      bad_unknown: { foo: 'bar', pm: { 0: 1 } },
      bad_nan: { reps: NaN, modTs: Infinity },
      bad_state: { state: 'invalid_state' },
      valid_new: { state: 'learning', reps: 1, modTs: t2, pm: { 0: 1 } },
      omit_pm: { state: 'review', reps: 4, ivl: 8, modTs: t2 },
      explicit_pm: { state: 'review', reps: 4, ivl: 8, modTs: t2, pm: { 8: 2 } },
      explicit_empty_pm: { state: 'review', reps: 4, ivl: 8, modTs: t2, pm: {} },
      complete_clear_ext: { state: 'review', reps: 4, ivl: 9, modTs: t2 },
      partial_no_state: { reps: 4, ivl: 9, modTs: t2 },
      legacy_no_modts: { state: 'review', reps: 4, ivl: 9, lastRev: t2 },
      partial_explicit_clear: { reps: 4, ivl: 9, modTs: t2, extPending: 0, extFromPly: 0 },
      older_inc: { state: 'review', reps: 1, ivl: 1, modTs: t1 }
    };
    // Also test prototype-pollution keys safely via JSON.parse
    const protoInc = JSON.parse('{"__proto__":{"state":"review","reps":9,"modTs":9999999999999},"constructor":{"state":"review","reps":9}}');

    const merged = mergeMaps(base, inc);
    const mergedProto = mergeMaps(base, protoInc);

    // Mutate cloned pm to prove base.omit_pm.pm is isolated
    merged.omit_pm.pm[99] = 7;

    return {
      corruptIgnoredOnExisting: merged.keep_good.reps === 3 && merged.keep_good.pm[2] === 2,
      corruptNotInserted:
        !Object.prototype.hasOwnProperty.call(merged, 'bad_null') &&
        !Object.prototype.hasOwnProperty.call(merged, 'bad_num') &&
        !Object.prototype.hasOwnProperty.call(merged, 'bad_arr') &&
        !Object.prototype.hasOwnProperty.call(merged, 'bad_empty') &&
        !Object.prototype.hasOwnProperty.call(merged, 'bad_unknown') &&
        !Object.prototype.hasOwnProperty.call(merged, 'bad_nan') &&
        !Object.prototype.hasOwnProperty.call(merged, 'bad_state'),
      validNewInserted: merged.valid_new && merged.valid_new.reps === 1 && merged.valid_new.pm[0] === 1,
      omitPmPreservedAndCloned:
        merged.omit_pm.reps === 4 &&
        merged.omit_pm.pm[4] === 1 &&
        merged.omit_pm.pm[6] === 3 &&
        base.omit_pm.pm[99] === undefined,
      explicitPmUsed: merged.explicit_pm.pm[8] === 2 && merged.explicit_pm.pm[4] === undefined,
      explicitEmptyPmRespected: merged.explicit_empty_pm.pm && Object.keys(merged.explicit_empty_pm.pm).length === 0,
      completeRecordDoesNotResurrectExt:
        merged.complete_clear_ext.reps === 4 &&
        merged.complete_clear_ext.extPending === undefined &&
        merged.complete_clear_ext.extFromPly === undefined &&
        merged.complete_clear_ext.pm && merged.complete_clear_ext.pm[2] === 1,
      partialNoStatePreservesExt:
        merged.partial_no_state.reps === 4 &&
        merged.partial_no_state.extPending === 1 &&
        merged.partial_no_state.extFromPly === 8,
      legacyNoModTsPreservesExt:
        merged.legacy_no_modts.reps === 4 &&
        merged.legacy_no_modts.extPending === 1 &&
        merged.legacy_no_modts.extFromPly === 10,
      partialExplicitClearRespected:
        merged.partial_explicit_clear.extPending === 0 &&
        merged.partial_explicit_clear.extFromPly === 0,
      olderIncIgnored: merged.older_inc.reps === 5 && merged.older_inc.ivl === 10,
      protoSafe:
        !Object.prototype.hasOwnProperty.call(mergedProto, '__proto__') &&
        !Object.prototype.hasOwnProperty.call(mergedProto, 'constructor') &&
        ({}).reps === undefined,
      nullAndArrayInputsSafe:
        Object.keys(mergeMaps(null, null)).length === 0 &&
        Object.keys(mergeMaps([], [])).length === 0 &&
        Object.keys(migrateMap([1, 2])).length === 0
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Fixes #7/#9 check failed: ' + k));

  const hardenRes = env.eval(`(() => {
    const t1 = 1700000000000;
    const t2 = t1 + 10000;
    // Prototype pollution inside record body, incoming v.pm, and preserved cur.pm
    const plainProto = Object.getPrototypeOf({});
    const recProtoInc = JSON.parse('{"l1":{"__proto__":{"recPolluted":1},"state":"review","reps":3,"modTs":' + t2 + ',"pm":{"__proto__":{"pmPolluted":1},"2":1}}}');
    const m1 = mergeMaps({}, recProtoInc);
    const curProtoBase = JSON.parse('{"l2":{"state":"review","reps":2,"modTs":' + t1 + ',"pm":{"__proto__":{"curPmPolluted":1},"4":2}}}');
    const m2 = mergeMaps(curProtoBase, { l2: { state: 'review', reps: 4, modTs: t2 } });
    const protoMutationSafe =
      Object.getPrototypeOf(m1.l1) === plainProto &&
      m1.l1.recPolluted === undefined &&
      Object.getPrototypeOf(m1.l1.pm) === plainProto &&
      m1.l1.pm.pmPolluted === undefined &&
      m1.l1.pm[2] === 1 &&
      Object.getPrototypeOf(m2.l2.pm) === plainProto &&
      m2.l2.pm.curPmPolluted === undefined &&
      m2.l2.pm[4] === 2;

    // Malformed pm (null, 'bad', []) sanitized in cloneStRec / mergeMaps
    const mBadPm = mergeMaps(
      {
        a: { state: 'review', reps: 1, modTs: t1, pm: { 2: 1 } },
        b: { state: 'review', reps: 1, modTs: t1, pm: { 2: 1 } },
        c: { state: 'review', reps: 1, modTs: t1, pm: { 2: 1 } }
      },
      {
        a: { state: 'review', reps: 2, modTs: t2, pm: null },
        b: { state: 'review', reps: 2, modTs: t2, pm: 'bad' },
        c: { state: 'review', reps: 2, modTs: t2, pm: [1, 2] }
      }
    );
    const badPmSanitized =
      mBadPm.a.pm === undefined &&
      mBadPm.b.pm === undefined &&
      mBadPm.c.pm === undefined;

    // isValidStRec rejects bogus/non-string state even when numeric fields exist
    const bogusStateRejected =
      !isValidStRec({ state: 'bogus', reps: 2 }) &&
      !isValidStRec({ state: null, reps: 2 }) &&
      !isValidStRec({ state: 123, ivl: 5 }) &&
      isValidStRec({ reps: 2 });

    // isNewerRec returns true when valid replaces invalid cur
    const newerReplacesInvalid =
      isNewerRec({ state: 'new', reps: 0, lapses: 0, due: 0 }, { foo: 1 }) === true &&
      isNewerRec({ state: 'new', reps: 0, lapses: 0, due: 0 }, { state: 'bogus', reps: 9 }) === true;

    // recTs ignores boolean/string modTs and falls back to numeric lastRev
    const recTsStrictNum =
      recTs({ state: 'review', modTs: true, lastRev: 50000 }) === 50000 &&
      recTs({ state: 'review', modTs: '999999', lastRev: 50000 }) === 50000;

    return { protoMutationSafe, badPmSanitized, bogusStateRejected, newerReplacesInvalid, recTsStrictNum };
  })()`);
  Object.entries(hardenRes).forEach(([k, v]) => assert.strictEqual(v, true, 'Fixes #7/#9 hardening check failed: ' + k));
});

test('M5 Fix #3: applyMisclickUndo() initializes missing r.pm when restoring defined prevPm and cleans up empty r.pm', () => {
  const env = createAppEnv();
  env.flushAllTimers();
  const res = env.eval(`(() => {
    const line = ALL[0];
    const mkSnap = (opts) => {
      S.mode = 'drill';
      S.done = false;
      S.sandbox = false;
      S.line = line;
      S.ply = opts.ply;
      S.misclickUsed = false;
      S.mistakes = 1;
      S.plyMissed = new Set([opts.ply]);
      S.plyFailCnt = { [opts.ply]: 1 };
      S.plyTimeRecorded = new Set();
      S.moveTimes = [];
      S.misclickSnap = {
        lineId: line.id,
        ply: opts.ply,
        pk: '',
        expiresAt: Date.now() + 4500,
        prevMistakes: 0,
        hadPlyMissed: false,
        prevFailCnt: 0,
        prevHint: 0,
        prevFirstWrong: -1,
        prevLastWrong: -1,
        hadPlyTime: false,
        prevThinkLen: 0,
        prevStExisted: opts.prevStExisted,
        prevPm: opts.prevPm,
        prevPosErr: undefined,
        prevPosM: undefined
      };
    };

    // Case A: ST[id] exists, r.pm is absent, prevPm is 2 -> initializes r.pm and restores r.pm[ply]=2
    DIRTY_STORE.clear();
    ST[line.id] = { state: 'review', reps: 3, ivl: 4, lapses: 0, seen: 1 };
    mkSnap({ ply: 4, prevStExisted: true, prevPm: 2 });
    applyMisclickUndo();
    const caseA = !!(ST[line.id] && ST[line.id].pm && ST[line.id].pm[4] === 2 && DIRTY_STORE.has('st'));

    // Case B: ST[id] exists, r.pm is absent, prevPm is 0 (falsy defined) -> initializes r.pm and restores 0
    DIRTY_STORE.clear();
    ST[line.id] = { state: 'review', reps: 3, ivl: 4, lapses: 0, seen: 1 };
    mkSnap({ ply: 6, prevStExisted: true, prevPm: 0 });
    applyMisclickUndo();
    const caseB = !!(ST[line.id] && ST[line.id].pm && ST[line.id].pm[6] === 0 && DIRTY_STORE.has('st'));

    // Case C: ST[id] exists with r.pm = { 4: 1 }, prevPm === undefined, prevStExisted === true -> deletes empty r.pm, keeps ST[id]
    DIRTY_STORE.clear();
    ST[line.id] = { state: 'review', reps: 3, ivl: 4, lapses: 0, seen: 1, pm: { 4: 1 } };
    mkSnap({ ply: 4, prevStExisted: true, prevPm: undefined });
    applyMisclickUndo();
    const caseC = !!(ST[line.id] && ST[line.id].pm === undefined && DIRTY_STORE.has('st'));

    // Case D: newly created blank ST stub (prevStExisted === false), prevPm === undefined -> deletes r.pm AND ST[id]
    DIRTY_STORE.clear();
    ST[line.id] = { reps: 0, ivl: 0, ease: 2.5, due: 0, lapses: 0, s: 0, pm: { 2: 1 } };
    mkSnap({ ply: 2, prevStExisted: false, prevPm: undefined });
    applyMisclickUndo();
    const caseD = !!(ST[line.id] === undefined && DIRTY_STORE.has('st'));

    // Case E: ST[id] exists, r.pm absent, prevPm === undefined -> does not create empty r.pm or dirty ST
    DIRTY_STORE.clear();
    ST[line.id] = { state: 'review', reps: 2, ivl: 2, lapses: 0, seen: 1 };
    mkSnap({ ply: 2, prevStExisted: true, prevPm: undefined });
    applyMisclickUndo();
    const caseE = !!(ST[line.id] && ST[line.id].pm === undefined && !DIRTY_STORE.has('st'));

    // Case F: corrupt string r.pm = 'bad' with prevPm === undefined on blank stub -> cleans corrupt r.pm & deletes stub
    DIRTY_STORE.clear();
    ST[line.id] = { reps: 0, lapses: 0, pm: 'bad' };
    mkSnap({ ply: 2, prevStExisted: false, prevPm: undefined });
    applyMisclickUndo();
    const caseF = !!(ST[line.id] === undefined && DIRTY_STORE.has('st'));

    // Case G: corrupt array r.pm = [1] with prevPm === undefined on existing record -> deletes corrupt r.pm & keeps ST[id]
    DIRTY_STORE.clear();
    ST[line.id] = { state: 'review', reps: 2, ivl: 2, lapses: 0, seen: 1, pm: [1] };
    mkSnap({ ply: 2, prevStExisted: true, prevPm: undefined });
    applyMisclickUndo();
    const caseG = !!(ST[line.id] && ST[line.id].pm === undefined && DIRTY_STORE.has('st'));

    // Case H: blank ST stub (!prevStExisted) where r.pm was already removed -> still deletes leaked blank ST stub
    DIRTY_STORE.clear();
    ST[line.id] = { reps: 0, ivl: 0, ease: 2.5, due: 0, lapses: 0, s: 0 };
    mkSnap({ ply: 2, prevStExisted: false, prevPm: undefined });
    applyMisclickUndo();
    const caseH = !!(ST[line.id] === undefined && DIRTY_STORE.has('st'));

    return { caseA, caseB, caseC, caseD, caseE, caseF, caseG, caseH };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Fix #3 check failed: ' + k));
});

test('M5 Fix #4: loadStorage() runs migrateSt15..23 in file: origin session without initDiskSync', () => {
  const t0 = new Date('2026-04-10T12:00:00Z').getTime();
  const legacySeed = {
    leg_a: { reps: 1, s: 2, ivl: 0.002, ease: 2.1, due: t0 + 5000, lapses: 6 },
    leg_b: { reps: 0, seen: 1, ivl: 0, ease: 1.5, due: t0, lapses: 1, D: 8.2 },
    leg_c: { reps: 2, ivl: 3, ease: 1.3, due: t0 + 3 * 86400000, lapses: 1, state: 'review', D: 8.5 }
  };
  const env = createAppEnv({
    now: t0,
    protocol: 'file:',
    hostname: '',
    storage: {
      'reps.p.nara.st': JSON.stringify(legacySeed)
    }
  });
  const res = env.eval(`(() => {
    const fileOriginNoDisk = location.protocol === 'file:' && DISK_MODE === false;
    // Re-seed unmigrated records directly and invoke ONLY loadStorage() (no ui.js boot migrate calls)
    localStorage.setItem(pKey('st'), ${JSON.stringify(JSON.stringify(legacySeed))});
    DIRTY_STORE.clear();
    loadStorage();

    const hasAllFlags = r => !!(r && r.m13 === 1 && r.m15 === 1 && r.m16 === 1 && r.m17 === 1 && r.m18 === 1 && r.m23 === 1 && r.m38 === 1);
    const a = ST.leg_a, b = ST.leg_b, c = ST.leg_c;
    const allFlagsSet = hasAllFlags(a) && hasAllFlags(b) && hasAllFlags(c);

    // Check actual transformations from each migration stage
    const transA = a.seen === 1 && a.reps === 2 && a.ivl === 1 && a.lapses === 4 && a.state === 'review' && a.S >= 1 && a.D >= 1.5 && a.lastRev > 0;
    const transB = b.state === 'learning' && b.reps === 1 && b.D === 6.0 && Math.abs(b.ease - mirrorEaseFromD(6.0)) < 0.001;
    const transC = c.state === 'review' && c.D === 6.5 && Math.abs(c.ease - mirrorEaseFromD(6.5)) < 0.001;

    // Persist migrated ST and verify second loadStorage() is an idempotent no-op
    flushDirtyStorageNow();
    DIRTY_STORE.clear();
    const snapBefore = JSON.stringify(ST);
    loadStorage();
    const idempotent = JSON.stringify(ST) === snapBefore && !DIRTY_STORE.has('st');

    return { fileOriginNoDisk, allFlagsSet, transA, transB, transC, idempotent };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Fix #4 check failed: ' + k));
});

test('M5 Fixes #2, #8 & onPageFinished bridge: MainActivity.java JVM persistence/.bak recovery/migration gating & downloadFile shim preservation', async () => {
  const javaPath = path.join(ROOT, 'src', 'com', 'nara', 'openingreps', 'MainActivity.java');
  const javaSrc = fs.readFileSync(javaPath, 'utf8');

  // Static structural invariants on MainActivity.java
  assert(javaSrc.includes('private boolean writeFileAtomically(File target, String payload)'),
    'writeFileAtomically must return boolean');
  assert(javaSrc.includes('static final String DOWNLOAD_FALLBACK_SHIM_JS'),
    'MainActivity must define DOWNLOAD_FALLBACK_SHIM_JS');
  assert(javaSrc.includes('view.evaluateJavascript(DOWNLOAD_FALLBACK_SHIM_JS, null)'),
    'onPageFinished must evaluate DOWNLOAD_FALLBACK_SHIM_JS');
  assert(javaSrc.includes('persistOriginMigrationFiles(legacyDumpFile(), migrationFlagFile(), safe, DEFAULT_FILE_OPS)'),
    'completeOriginMigration must persist via persistOriginMigrationFiles');
  const compIdx = javaSrc.indexOf('public void completeOriginMigration(');
  const compEnd = javaSrc.indexOf('public String readLegacyOriginDump(', compIdx);
  const compBody = javaSrc.slice(compIdx, compEnd);
  assert(compBody.includes('if (!ok)'), 'completeOriginMigration must gate on !ok');
  assert(compBody.indexOf('if (!ok)') < compBody.indexOf('cachedLegacyDump = safe;'),
    'cachedLegacyDump must only be updated after persistence succeeds');
  assert(compBody.indexOf('if (!ok)') < compBody.indexOf('originMigrationInProgress = false;'),
    'originMigrationInProgress must only be cleared after persistence succeeds');
  assert(compBody.indexOf('if (!ok)') < compBody.indexOf('webView.loadUrl(APP_ENTRY);'),
    'webView.loadUrl(APP_ENTRY) must only run after persistence succeeds');
  assert(javaSrc.includes('CodingErrorAction.REPORT'),
    'readSingleFileUtf8 must decode UTF-8 strictly with CodingErrorAction.REPORT');
  assert(javaSrc.includes('boolean needsOriginMigration = !isOriginMigrationFlagValid(readFileUtf8(migrationFlagFile())) && cachedAtomicSnapshot.isEmpty();'),
    'onCreate must check migration flag usability via !isOriginMigrationFlagValid(readFileUtf8(...)) rather than .exists()');
  assert(javaSrc.includes('if (jsonPayload == null || jsonPayload.isEmpty() || !isValidJsonObject(jsonPayload)) return;'),
    'writeAtomicSnapshot must reject invalid JSON before updating cachedAtomicSnapshot');

  // Real JVM behavioral tests against compiled MainActivity.class
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'v32_java_test_'));
  let compiledShimJs = '';
  try {
    const driverPath = path.join(tmpDir, 'MainActivityTestDriver.java');
    const driverSrc = `package com.nara.openingreps;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;

public class MainActivityTestDriver {
    private static void check(boolean cond, String msg) {
        if (!cond) throw new AssertionError("FAILED: " + msg);
    }

    public static void main(String[] args) throws Exception {
        File dir = new File(args[0], "work");
        check(dir.mkdirs(), "mkdirs work dir");

        // 1. JSON validator checks
        check(MainActivity.isValidJsonObject("{}"), "empty object valid");
        check(MainActivity.isValidJsonObject("{\\"v\\":29,\\"kv\\":{\\"a\\":\\"b\\\\n\\\\u0041\\",\\"n\\":-12.5e+2,\\"ok\\":true,\\"arr\\":[1,false,null]}}"), "complex object valid");
        check(!MainActivity.isValidJsonObject(""), "empty invalid");
        check(!MainActivity.isValidJsonObject("   "), "whitespace invalid");
        check(!MainActivity.isValidJsonObject("{\\"v\\":29,\\"kv\\":{"), "truncated invalid");
        check(!MainActivity.isValidJsonObject("{\\"a\\":1}junk"), "trailing garbage invalid");
        check(!MainActivity.isValidJsonObject("[]"), "array root invalid");
        check(!MainActivity.isValidJsonObject("null"), "null root invalid");
        check(!MainActivity.isValidJsonObject("{\\"a\\":\\"line\\nbreak\\"}"), "unescaped control char invalid");
        StringBuilder deep = new StringBuilder();
        for (int i = 0; i < 70; i++) deep.append("{\\"a\\":");
        deep.append("1");
        for (int i = 0; i < 70; i++) deep.append("}");
        check(!MainActivity.isValidJsonObject(deep.toString()), "excessive depth rejected");

        // 2. Normal atomic write (DEFAULT_FILE_OPS)
        File snap = new File(dir, "reps_atomic_v29.json");
        String v1 = "{\\"v\\":29,\\"ts\\":100,\\"kv\\":{\\"k1\\":\\"val1\\"}}";
        check(MainActivity.writeFileAtomicallyLocked(snap, v1, MainActivity.DEFAULT_FILE_OPS), "normal atomic write returns true");
        check(v1.equals(MainActivity.readFileUtf8Locked(snap)), "readFileUtf8Locked reads written JSON");
        check(!new File(dir, "reps_atomic_v29.json.tmp").exists(), "tmp deleted after atomic rename");

        // 3. Rename failure -> preserves synced .bak BEFORE overwriting target, then cleans up .bak/.tmp
        String v2 = "{\\"v\\":29,\\"ts\\":200,\\"kv\\":{\\"k1\\":\\"val2\\"}}";
        final boolean[] bakReadyBeforeOverwrite = new boolean[]{ false };
        MainActivity.AtomicFileOps fallbackOkOps = new MainActivity.AtomicFileOps() {
            @Override
            public boolean rename(File src, File dst) {
                return false;
            }
            @Override
            public void copyAndSync(File src, File dst) throws IOException {
                if (dst.equals(snap)) {
                    File bak = MainActivity.backupFileFor(snap);
                    bakReadyBeforeOverwrite[0] = bak.exists() && bak.length() == v1.getBytes(StandardCharsets.UTF_8).length;
                }
                MainActivity.DEFAULT_FILE_OPS.copyAndSync(src, dst);
            }
        };
        check(MainActivity.writeFileAtomicallyLocked(snap, v2, fallbackOkOps), "fallback write returns true");
        check(bakReadyBeforeOverwrite[0], "synced .bak must exist with full prior JSON before target overwrite");
        check(v2.equals(MainActivity.readFileUtf8Locked(snap)), "target updated on fallback success");
        check(!MainActivity.backupFileFor(snap).exists(), ".bak cleaned after fallback success");
        check(!new File(dir, "reps_atomic_v29.json.tmp").exists(), ".tmp cleaned after fallback success");

        // 4. Interrupted fallback copy leaving partial corrupt JSON -> returns false, .bak survives, readFileUtf8Locked recovers v2
        String v3 = "{\\"v\\":29,\\"ts\\":300,\\"kv\\":{\\"k1\\":\\"val3\\"}}";
        MainActivity.AtomicFileOps corruptTargetOps = new MainActivity.AtomicFileOps() {
            @Override
            public boolean rename(File src, File dst) {
                return false;
            }
            @Override
            public void copyAndSync(File src, File dst) throws IOException {
                if (dst.equals(snap)) {
                    try (FileOutputStream out = new FileOutputStream(dst)) {
                        out.write("{\\"v\\":29,\\"kv\\":{".getBytes(StandardCharsets.UTF_8));
                        out.flush();
                    }
                    throw new IOException("simulated mid-write crash");
                }
                MainActivity.DEFAULT_FILE_OPS.copyAndSync(src, dst);
            }
        };
        check(!MainActivity.writeFileAtomicallyLocked(snap, v3, corruptTargetOps), "interrupted fallback returns false");
        check(MainActivity.backupFileFor(snap).exists(), ".bak must survive failed fallback");
        check(v2.equals(MainActivity.readFileUtf8Locked(snap)), "readFileUtf8Locked recovers exact v2 from .bak after corrupt primary");

        // 5. Subsequent failed fallback while primary is ALREADY corrupt must NOT clobber the good .bak
        MainActivity.AtomicFileOps truncateTargetOps = new MainActivity.AtomicFileOps() {
            @Override
            public boolean rename(File src, File dst) {
                return false;
            }
            @Override
            public void copyAndSync(File src, File dst) throws IOException {
                if (dst.equals(snap)) {
                    try (FileOutputStream out = new FileOutputStream(dst)) {
                        out.flush();
                    }
                    throw new IOException("simulated zero-byte truncation");
                }
                MainActivity.DEFAULT_FILE_OPS.copyAndSync(src, dst);
            }
        };
        check(!MainActivity.writeFileAtomicallyLocked(snap, v3, truncateTargetOps), "second failed fallback returns false");
        check(v2.equals(MainActivity.readFileUtf8Locked(snap)), "good .bak preserved across repeated corrupt-target failures");

        // Restore good snap for next test
        check(MainActivity.writeFileAtomicallyLocked(snap, v3, MainActivity.DEFAULT_FILE_OPS), "restore v3 atomically");
        check(!MainActivity.backupFileFor(snap).exists(), "stale .bak cleaned on atomic success");

        // 6. Failed .bak creation aborts BEFORE touching target
        final boolean[] touchedTarget = new boolean[]{ false };
        MainActivity.AtomicFileOps failBakOps = new MainActivity.AtomicFileOps() {
            @Override
            public boolean rename(File src, File dst) {
                return false;
            }
            @Override
            public void copyAndSync(File src, File dst) throws IOException {
                if (dst.equals(snap)) {
                    touchedTarget[0] = true;
                }
                if (dst.getName().contains(".bak")) {
                    throw new IOException("simulated bak write error");
                }
                MainActivity.DEFAULT_FILE_OPS.copyAndSync(src, dst);
            }
        };
        check(!MainActivity.writeFileAtomicallyLocked(snap, v1, failBakOps), "failed bak creation returns false");
        check(!touchedTarget[0], "target must never be touched if .bak creation fails");
        check(v3.equals(MainActivity.readFileUtf8Locked(snap)), "original target v3 untouched after bak failure");

        // 7. Fix #2: persistOriginMigrationFiles gating
        File dumpFile = new File(dir, "legacy_file_origin_v28.json");
        File flagFile = new File(dir, "origin_migrated_v29.flag");
        MainActivity.AtomicFileOps failDumpOps = new MainActivity.AtomicFileOps() {
            @Override
            public boolean rename(File src, File dst) {
                return false;
            }
            @Override
            public void copyAndSync(File src, File dst) throws IOException {
                if (dst.equals(dumpFile)) throw new IOException("dump write failed");
                MainActivity.DEFAULT_FILE_OPS.copyAndSync(src, dst);
            }
        };
        check(!MainActivity.persistOriginMigrationFiles(dumpFile, flagFile, "{\\"a\\":\\"1\\"}", failDumpOps), "failed dump returns false");
        check(!flagFile.exists(), "origin_migrated_v29.flag must NOT exist when dump write fails");

        // Dump succeeds, flag fails -> returns false, dump preserved, flag absent
        MainActivity.AtomicFileOps failFlagOps = new MainActivity.AtomicFileOps() {
            @Override
            public boolean rename(File src, File dst) {
                if (dst.equals(flagFile)) return false;
                return MainActivity.DEFAULT_FILE_OPS.rename(src, dst);
            }
            @Override
            public void copyAndSync(File src, File dst) throws IOException {
                if (dst.equals(flagFile)) throw new IOException("flag write failed");
                MainActivity.DEFAULT_FILE_OPS.copyAndSync(src, dst);
            }
        };
        check(!MainActivity.persistOriginMigrationFiles(dumpFile, flagFile, "{\\"a\\":\\"1\\"}", failFlagOps), "failed flag returns false");
        check("{\\"a\\":\\"1\\"}".equals(MainActivity.readFileUtf8Locked(dumpFile)), "dump preserved when flag write fails");
        check(!flagFile.exists(), "flag absent when flag write fails");

        // Happy path -> both written and returns true
        check(MainActivity.persistOriginMigrationFiles(dumpFile, flagFile, "{\\"a\\":\\"2\\"}", MainActivity.DEFAULT_FILE_OPS), "happy path migration returns true");
        check("{\\"a\\":\\"2\\"}".equals(MainActivity.readFileUtf8Locked(dumpFile)), "dump written on happy path");
        check("1".equals(MainActivity.readFileUtf8Locked(flagFile)), "flag written on happy path");

        // 8. Strict UTF-8 decoding triggers .bak recovery on invalid UTF-8 bytes in both .json and .flag
        File utf8Json = new File(dir, "utf8_snap.json");
        File utf8JsonBak = MainActivity.backupFileFor(utf8Json);
        String goodJson = "{\\"v\\":29,\\"kv\\":{\\"k\\":\\"good_orig\\"}}";
        check(MainActivity.writeFileAtomicallyLocked(utf8JsonBak, goodJson, MainActivity.DEFAULT_FILE_OPS), "write good json bak");
        try (FileOutputStream out = new FileOutputStream(utf8Json)) {
            out.write("{\\"k\\":\\"".getBytes(StandardCharsets.UTF_8));
            out.write(new byte[]{ (byte) 0xFF, (byte) 0xFE });
            out.write("\\"}".getBytes(StandardCharsets.UTF_8));
            out.flush();
        }
        check(goodJson.equals(MainActivity.readFileUtf8Locked(utf8Json)), "invalid UTF-8 inside .json must recover .bak");

        File utf8Flag = new File(dir, "utf8_flag.flag");
        File utf8FlagBak = MainActivity.backupFileFor(utf8Flag);
        check(MainActivity.writeFileAtomicallyLocked(utf8FlagBak, "1", MainActivity.DEFAULT_FILE_OPS), "write good flag bak");
        try (FileOutputStream out = new FileOutputStream(utf8Flag)) {
            out.write(new byte[]{ (byte) 0xFF, (byte) 0xFE });
            out.flush();
        }
        check("1".equals(MainActivity.readFileUtf8Locked(utf8Flag)), "invalid UTF-8 in .flag must recover .bak");

        // 9. Malformed non-JSON dumps rejected upfront without writing dump or flag
        String[] badDumps = new String[]{ "", "   ", "corrupt{", "[]", "null", "undefined" };
        for (int i = 0; i < badDumps.length; i++) {
            File badDump = new File(dir, "bad_dump_" + i + ".json");
            File badFlag = new File(dir, "bad_flag_" + i + ".flag");
            check(!MainActivity.persistOriginMigrationFiles(badDump, badFlag, badDumps[i], MainActivity.DEFAULT_FILE_OPS),
                "malformed dump must be rejected: " + i);
            check(!badDump.exists(), "malformed dump file must not be created: " + i);
            check(!badFlag.exists(), "flag file must not be created for malformed dump: " + i);
        }

        // 10. Fresh-file failed fallback copy that creates 0-byte flagFile cleans it up
        File freshFlag = new File(dir, "fresh_origin_migrated_v29.flag");
        MainActivity.AtomicFileOps zeroByteFailOps = new MainActivity.AtomicFileOps() {
            @Override
            public boolean rename(File src, File dst) {
                return false;
            }
            @Override
            public void copyAndSync(File src, File dst) throws IOException {
                try (FileOutputStream out = new FileOutputStream(dst)) {
                    out.flush();
                }
                throw new IOException("simulated ENOSPC after opening target");
            }
        };
        check(!MainActivity.writeFileAtomicallyLocked(freshFlag, "1", zeroByteFailOps), "fresh-file failed fallback returns false");
        check(!freshFlag.exists(), "0-byte fresh flagFile must be deleted on fallback failure");
        check("".equals(MainActivity.readFileUtf8Locked(freshFlag)), "readFileUtf8Locked on cleaned fresh flag is empty");

        // 11. Silent short/corrupt fallback copy (no exception thrown) fails verification and preserves .bak
        File verifySnap = new File(dir, "verify_snap.json");
        String goodVerify = "{\\"v\\":29,\\"kv\\":{\\"ok\\":\\"1\\"}}";
        check(MainActivity.writeFileAtomicallyLocked(verifySnap, goodVerify, MainActivity.DEFAULT_FILE_OPS), "seed verifySnap");
        MainActivity.AtomicFileOps silentCorruptOps = new MainActivity.AtomicFileOps() {
            @Override
            public boolean rename(File src, File dst) {
                return false;
            }
            @Override
            public void copyAndSync(File src, File dst) throws IOException {
                if (dst.equals(verifySnap)) {
                    try (FileOutputStream out = new FileOutputStream(dst)) {
                        out.write("{\\"truncated\\":".getBytes(StandardCharsets.UTF_8));
                        out.flush();
                    }
                    return;
                }
                MainActivity.DEFAULT_FILE_OPS.copyAndSync(src, dst);
            }
        };
        check(!MainActivity.writeFileAtomicallyLocked(verifySnap, "{\\"v\\":29,\\"kv\\":{\\"ok\\":\\"2\\"}}", silentCorruptOps),
            "silent corrupt fallback copy must fail post-copy usability check");
        check(MainActivity.backupFileFor(verifySnap).exists(), ".bak must survive silent corrupt fallback copy");
        check(goodVerify.equals(MainActivity.readFileUtf8Locked(verifySnap)), "readFileUtf8Locked recovers prior good snapshot");

        System.out.println("SHIM_START");
        System.out.println(MainActivity.DOWNLOAD_FALLBACK_SHIM_JS);
        System.out.println("SHIM_END");
    }
}
`;
    fs.writeFileSync(driverPath, driverSrc, 'utf8');
    const { classesDir, androidJar } = ensureMainActivityCompiled();
    const cp = `${tmpDir}:${classesDir}:${androidJar}`;
    execFileSync('javac', ['-cp', `${classesDir}:${androidJar}`, '-d', tmpDir, driverPath], { stdio: 'pipe', timeout: 15000 });
    const javaOut = execFileSync('java', ['-cp', cp, 'com.nara.openingreps.MainActivityTestDriver', tmpDir], { encoding: 'utf8', timeout: 15000 });
    const m = javaOut.match(/SHIM_START\n([\s\S]*?)\nSHIM_END/);
    assert(m && m[1].trim().length > 0, 'failed to capture compiled DOWNLOAD_FALLBACK_SHIM_JS');
    compiledShimJs = m[1].trim();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // Evaluate the EXACT compiled DOWNLOAD_FALLBACK_SHIM_JS against storage.js's saveFileWithCallback bridge
  const cbCalls = [];
  const legacyCalls = [];
  const envCb = createAppEnv({
    androidBridge: {
      saveFileWithCallback(fn, content, mime, cbId) { cbCalls.push({ fn, content, mime, cbId }); },
      saveFile(fn, content, mime) { legacyCalls.push({ fn, content, mime }); },
      writeAtomicSnapshot() {}
    }
  });
  // Simulate WebView onPageFinished executing DOWNLOAD_FALLBACK_SHIM_JS AFTER storage.js ran
  envCb.eval(compiledShimJs);

  const pCancel = envCb.eval(`window.downloadFile('m5_bak.txt', 'hello', 'text/plain')`);
  assert.strictEqual(cbCalls.length, 1, 'onPageFinished shim must preserve saveFileWithCallback bridge');
  assert.strictEqual(legacyCalls.length, 0, 'legacy saveFile must NOT be called when saveFileWithCallback exists');
  envCb.eval(`window.__onNativeSaveResult(${JSON.stringify(cbCalls[0].cbId)}, false)`);
  const cancelRes = await pCancel;
  assert.strictEqual(cancelRes, false, 'cancelled saveFileWithCallback must resolve false');
  envCb.eval(`if (${JSON.stringify(cancelRes)}) markBackupDone();`);
  assert.strictEqual(envCb.eval(`localStorage.getItem(pKey('lastBak'))`), null, 'cancelled save must NOT markBackupDone');

  const pConfirm = envCb.eval(`window.downloadFile('m5_bak2.txt', 'hello2', 'text/plain')`);
  assert.strictEqual(cbCalls.length, 2, 'second downloadFile must still use saveFileWithCallback');
  envCb.eval(`window.__onNativeSaveResult(${JSON.stringify(cbCalls[1].cbId)}, true)`);
  const confirmRes = await pConfirm;
  assert.strictEqual(confirmRes, true, 'confirmed saveFileWithCallback must resolve true');
  envCb.eval(`if (${JSON.stringify(confirmRes)}) markBackupDone();`);
  assert(envCb.eval(`!!localStorage.getItem(pKey('lastBak'))`), 'confirmed save must call markBackupDone');

  // Legacy bridge (no saveFileWithCallback): shim installs fallback returning true (never undefined)
  const legacyOnlyCalls = [];
  const envLegacy = createAppEnv({
    androidBridge: {
      saveFile(fn, content, mime) { legacyOnlyCalls.push({ fn, content, mime }); }
    }
  });
  envLegacy.eval(compiledShimJs);
  const legRes = await envLegacy.eval(`window.downloadFile('leg.txt', 'payload', 'text/plain')`);
  assert.strictEqual(legRes, true, 'legacy fallback shim must resolve true (not undefined)');
  assert.strictEqual(legacyOnlyCalls.length, 1, 'legacy fallback shim must invoke AndroidBridge.saveFile');
  assert.strictEqual(legacyOnlyCalls[0].fn, 'leg.txt');

  // Missing window.downloadFile even with saveFileWithCallback present -> fallback installs and returns true
  const missingDlCalls = [];
  const envMissing = createAppEnv({
    androidBridge: {
      saveFileWithCallback() {},
      saveFile(fn, content, mime) { missingDlCalls.push({ fn, content, mime }); }
    }
  });
  envMissing.eval(`window.downloadFile = undefined;`);
  envMissing.eval(compiledShimJs);
  const missRes = await envMissing.eval(`window.downloadFile('miss.txt', 'body', 'text/plain')`);
  assert.strictEqual(missRes, true, 'fallback installed when window.downloadFile is absent must resolve true');
  assert.strictEqual(missingDlCalls.length, 1, 'fallback must call AndroidBridge.saveFile');
});

test('v33 SRS audit fixes (#1-#11): intro switch, lastId snap, same-day OTB proof, ungradedReplay, extPending, bumpNewToday, live ply, shaky flag, fuzzIvl cap, REVLOG.sk, autoCnt', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    const core = ALL.filter(isQueueLine);
    const l0 = core[0];

    // #1a: attemptMove during S.intro or S.extIntro must NOT set S.altBranch (even when Hide Line Name is OFF)
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = []; S.hideName = false; S.mode = 'drill'; S.sel = 'random'; S.subtreeFilter = null; S.spotDrill = false;
    const sc3d6 = ALL.find(l => l.id === 'sc_3d6');
    const ph3nc6 = ALL.find(l => l.id === 'ph_3nc6');
    let introAltBlocked = false, extIntroAltBlocked = false, switchClearedIntro = false, switchDetectedExt = false, autoSwitchSkipsExt = false;
    if(sc3d6 && ph3nc6){
      const divPly = 6;
      const altMv = ph3nc6.moves[divPly]; // 4.Bb5 vs 4.d5
      S.line = sc3d6; S.sel = sc3d6.id; S.forceFullOnce = true;
      startLine(false);
      while(S.ply < divPly){ play(S.line.moves[S.ply], userTurn()); }
      const wasIntro = S.intro === true;
      attemptMove(altMv.from, altMv.to, altMv.promo);
      introAltBlocked = wasIntro && S.altBranch === null;

      ST[sc3d6.id] = { state:'review', reps:4, ivl:12, S:12, D:5, ease:2.5, due: now - DAY, lastRev: now - 13*DAY, lapses:0, s:3, seen:1, extFromPly: 8, extPending: 1 };
      S.line = sc3d6; S.sel = sc3d6.id; S.forceFullOnce = true;
      startLine(false);
      while(S.ply < divPly){ play(S.line.moves[S.ply], userTurn()); }
      const wasExtIntro = S.extIntro === true;
      attemptMove(altMv.from, altMv.to, altMv.promo);
      extIntroAltBlocked = wasExtIntro && S.altBranch === null;

      // #1b: #switchBranchBtn onto a reviewed line clears S.intro/S.extIntro/S.ungradedReplay
      ST[ph3nc6.id] = { state:'review', reps:5, ivl:14, S:14, D:4.8, ease:2.5, due: now - DAY, lastRev: now - 15*DAY, lapses:0, s:4, seen:1 };
      S.line = sc3d6; S.intro = true; S.extIntro = true; S.ungradedReplay = true; S.done = false; S.graded = false;
      S.ply = divPly; S.pos = startPos();
      for(let p = 0; p < divPly; p++) S.pos = makeMove(S.pos, sc3d6.moves[p]);
      S.altBranch = { line: ph3nc6, move: altMv, nextPly: divPly + 1, transposed: false };
      render();
      const swBtn = $('switchBranchBtn');
      if(swBtn) swBtn.onclick();
      switchClearedIntro = S.intro === false && S.extIntro === false && S.ungradedReplay === false && S.line.id === ph3nc6.id;
      while(!S.done && S.ply < S.line.moves.length){ play(S.line.moves[S.ply], userTurn()); }
      switchClearedIntro = switchClearedIntro && ST[ph3nc6.id].state === 'review' && ST[ph3nc6.id].S >= 14;

      // #1b extFromPly detection on #switchBranchBtn
      ST[ph3nc6.id] = { state:'review', reps:4, ivl:10, S:10, D:5, ease:2.5, due: now - DAY, lastRev: now - 11*DAY, lapses:0, s:2, seen:1, extFromPly: 8, extPending: 1 };
      S.line = sc3d6; S.intro = true; S.extIntro = false; S.ungradedReplay = false; S.done = false; S.graded = false;
      S.ply = divPly; S.pos = startPos();
      for(let p = 0; p < divPly; p++) S.pos = makeMove(S.pos, sc3d6.moves[p]);
      S.altBranch = { line: ph3nc6, move: altMv, nextPly: divPly + 1, transposed: false };
      render();
      const swBtnExt = $('switchBranchBtn');
      if(swBtnExt) swBtnExt.onclick();
      switchDetectedExt = S.intro === false && S.extIntro === true && S.ungradedReplay === false;

      // #1a canAutoSwitch skips target line with active extFromPly
      ST[sc3d6.id] = { state:'review', reps:4, ivl:10, S:10, D:5, ease:2.5, due: now - DAY, lastRev: now - 11*DAY, lapses:0, s:2, seen:1 };
      S.sel = 'random'; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.done = false; S.graded = false; S.altBranch = null;
      S.line = sc3d6; S.ply = divPly; S.pos = startPos();
      for(let p = 0; p < divPly; p++) S.pos = makeMove(S.pos, sc3d6.moves[p]);
      S.hideName = false;
      attemptMove(altMv.from, altMv.to, altMv.promo);
      autoSwitchSkipsExt = S.line.id === sc3d6.id && !!S.altBranch && S.altBranch.line.id === ph3nc6.id;
    }

    // #2: pickLine() filters S.lastId after snapSet & learningWorkingSet
    ST = {}; DAILY_STAT.snap = null; S.maxRevDay = 15; S.tab = 0; S.sel = 'random'; S.subtreeFilter = null; S.retryQ = []; S.spotDrill = false;
    for(let i = 0; i < 20; i++){
      ST[core[i].id] = { state:'review', reps:3, ivl:5, S:5, D:5, ease:2.5, due: now - 3600000*(20-i), lastRev: now - 6*DAY, lapses:0, s:2, seen:1, m13:1,m15:1,m16:1,m17:1,m18:1,m23:1 };
    }
    const sn2 = ensureDailySnap();
    const tmr = nextStudyDayStart(now) + DAY;
    for(let i = 0; i < 14; i++) ST[sn2.ids[i]].due = tmr;
    const lastDueId = sn2.ids[14];
    S.lastId = lastDueId;
    const picked2 = pickLine(now);
    const pickLastSnapOk = !!picked2 && picked2.id === lastDueId;
    S.maxRevDay = 0;

    // #3: Same-day play() refreshes POS_M.last without farming ok/S, and isLiveSpotResolvedAfter verifies pm.mv
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 };
    const base = studyDayStart(now) + 2*3600000;
    const gameTs = base + 3*3600000;
    const drillTs = base + 4*3600000;
    const pk3 = l0.keys[0], mv3 = l0.moves[0];
    POS_M[pk3] = { ok: 3, S: 10, last: base, bad: 0, mv: moveKeyOf(mv3) };
    ST[l0.id] = { state:'review', reps:4, ivl:10, S:10, D:5, ease:2.5, due: nextStudyDayStart(base)+9*DAY, lastRev:base, lapses:0, s:3, seen:1 };
    const realDateNow = Date.now;
    let sameDayResolved = false, sameDayNoFarm = false, wrongMvBlocked = false;
    try{
      Date.now = () => drillTs;
      S.mode = 'drill'; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.spotDrill = true;
      S.line = l0; S.ply = 0; S.pos = startPos(); S.plyMissed = new Set(); S.plyHinted = new Set(); S.hint = 0; S.autoTo = 0;
      S.spotCur = { line: l0, ply: 0, key: pk3, live: true }; S.spotEndPly = 2; S.done = false; S.graded = false;
      play(mv3, true);
      sameDayResolved = isLiveSpotResolvedAfter(pk3, gameTs, [l0]);
      sameDayNoFarm = POS_M[pk3].ok === 3 && POS_M[pk3].S === 10 && POS_M[pk3].last === drillTs;
      // Wrong .mv must NOT resolve a Core live lapse
      POS_M[pk3].mv = 'a2-a3';
      wrongMvBlocked = !isLiveSpotResolvedAfter(pk3, gameTs, [l0]);
    } finally {
      Date.now = realDateNow;
    }

    // #4: ungradedReplay wrong move must NOT mutate POS_M, POS_ERR, ST.pm, or offer misclick undo
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; S.misclickSnap = null;
    POS_M[pk3] = { ok: 5, S: 25, last: now - DAY, bad: 0, mv: moveKeyOf(mv3) };
    S.mode = 'drill'; S.intro = false; S.extIntro = false; S.spotDrill = false; S.ungradedReplay = true; S.sandbox = false; S.done = false; S.graded = false;
    S.line = l0; S.ply = 0; S.autoTo = 0; S.pos = startPos(); S.plyMissed = new Set(); S.plyHinted = new Set(); S.plyFailCnt = {}; S.plyHintLevel = {}; S.hint = 0; S.misclickUsed = false; S.mistakes = 0;
    const wrongM4 = parseSAN(S.pos, 'a3');
    attemptMove(wrongM4.from, wrongM4.to, wrongM4.promo);
    const ungradedIsolated = POS_M[pk3].ok === 5 && POS_M[pk3].S === 25 && !POS_ERR[pk3] && !(ST[l0.id] && ST[l0.id].pm) && S.misclickSnap === null;
    S.ungradedReplay = false;

    // #5: extPending early & warm guards symmetric on good and hard
    ST[l0.id] = { state:'review', reps:5, ivl:20, S:20, D:5, due: now + 9*MIN, lastRev: now - 10*DAY, lapses:0, s:3, seen:1, extPending:1, learnTs: now - 10*MIN };
    const eGoodEarly = gradeAnki(l0, 'good', { now });
    ST[l0.id] = { state:'review', reps:5, ivl:20, S:20, D:5, due: now + 9*MIN, lastRev: now - 10*DAY, lapses:0, s:3, seen:1, extPending:1, learnTs: now - 10*MIN };
    const eHardEarly = gradeAnki(l0, 'hard', { now });
    ST[l0.id] = { state:'review', reps:5, ivl:20, S:20, D:5, due: now - 1000, lastRev: now - 10*DAY, lapses:0, s:3, seen:1, extPending:1, learnTs: now - 60*1000 };
    const eGoodWarm = gradeAnki(l0, 'good', { now });
    ST[l0.id] = { state:'review', reps:5, ivl:20, S:20, D:5, due: now - 1000, lastRev: now - 10*DAY, lapses:0, s:3, seen:1, extPending:1, learnTs: now - 60*1000 };
    const eHardWarm = gradeAnki(l0, 'hard', { now });
    ST[l0.id] = { state:'review', reps:5, ivl:20, S:20, D:5, due: now - 1000, lastRev: now - 10*DAY, lapses:0, s:3, seen:1, extPending:1, learnTs: now - 10*MIN };
    const eHardClear = gradeAnki(l0, 'hard', { now });
    const extSymmetricOk = !!eGoodEarly.extPending && eGoodEarly.early === true &&
      !!eHardEarly.extPending && eHardEarly.early === true &&
      !!eGoodWarm.extPending && eGoodWarm.warmup === true &&
      !!eHardWarm.extPending && eHardWarm.warmup === true &&
      !eHardClear.extPending && eHardClear.due > now + DAY;

    // #6: bumpNewToday initializes ensureDailySnap before incrementing newDay (no phantom newAllow)
    ST = {}; DAILY_STAT.snap = null; localStorage.removeItem(pKey('newDay'));
    for(let i = 1; i < core.length; i++){
      ST[core[i].id] = { state:'review', reps:3, ivl:5, S:5, D:5, due: tmr, lastRev: now - DAY, lapses:0, s:2, seen:1 };
    }
    const onlyNew = core[0];
    bumpNewToday(onlyNew.id);
    ST[onlyNew.id] = { state:'learning', reps:1, ivl:10/1440, S:0, D:5.28, due: now + 10*MIN, lapses:0, s:0, seen:1 };
    const dp6 = dailyProgress(now);
    const noPhantomNewAllow = DAILY_STAT.snap && DAILY_STAT.snap.newAllow === 1 && dp6.target === 1 && dp6.left === 1;

    // #7: buildSpotQueue('live') resolves real line ply on different-length transposition
    const l7 = core.find(x => x.keys && x.keys.length >= 10);
    const realPly7 = l7.side === 'w' ? 4 : 5;
    GAME_SCAN = {
      lapses: new Map([[l7.side + '|' + l7.keys[realPly7], { key: l7.side + '|' + l7.keys[realPly7], pk: l7.keys[realPly7], k: realPly7 + 2, count: 2, line: l7, lines: [l7], resolved: false }]]),
      hesitations: new Map()
    };
    const sq7 = buildSpotQueue('live');
    const livePlyResolvedOk = sq7.items.length === 1 && sq7.items[0].ply === realPly7 && l7.keys[sq7.items[0].ply] === sq7.items[0].key;
    GAME_SCAN = null;

    // #8: overrideLastGrade('shaky') deletes stale REVLOG flag so Conquest counts it
    ST = {}; REVLOG = [];
    ST[l0.id] = { state:'review', reps:4, ivl:10, S:10, D:5, ease:2.5, due: nextStudyDayStart(now) + 9*DAY, lastRev: now - 3600000, lapses:0, s:3, seen:1 };
    const res8 = gradeAnki(l0, 'good', { now });
    const idx8 = pushRevlog({ ts:now, id:l0.id, gid:l0.gid, q:'good', zone:'mid', st:res8.before.state, ivl:res8.ivl, S:res8.S, D:res8.D, sec:12, maxSec:3, mp:0, flag: res8.sameDayRepeat ? 'sd' : 'w' });
    S.lastFinish = { mode:'drill', line:l0, before:res8.before, res:res8, q:'good', revlogIdx:idx8 };
    overrideLastGrade('shaky', { now });
    const cq8 = computeConquestStats(now);
    const shakyClearedFlag = REVLOG[idx8].flag === undefined && REVLOG[idx8].ovr === 'shaky' && cq8.zones.mid === 1;

    // #9: fuzzIvl clamps to cfg.maxIvl across repeated high-S reviews
    let fuzzClampedOk = true;
    for(let i = 0; i < 40; i++){
      if(fuzzIvl(180, 180) > 180) fuzzClampedOk = false;
      ST[l0.id] = { state:'review', reps:10, ivl:180, S:360, D:5, ease:2.5, due: now - DAY, lastRev: now - 180*DAY, lapses:0, s:9, seen:1 };
      const r9 = gradeAnki(l0, 'good', { now });
      if(r9.ivl > 180) fuzzClampedOk = false;
    }

    // #10: Priority 5 fastest-clean scopes by S.autoTo / REVLOG.sk
    ST = {}; REVLOG = []; POS_M = {}; POS_ERR = { _migrated: 1 }; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.spotDrill = false; S.mode = 'drill';
    const l10 = core.find(x => x.moves && x.moves.length >= 6);
    ST[l10.id] = { state:'review', reps:5, ivl:70, S:70, D:5, ease:2.5, due: now - DAY, lastRev: now - 71*DAY, lapses:0, s:4, seen:1 };
    pushRevlog({ ts: now - 5*DAY, id: l10.id, gid: l10.gid, q:'good', zone:'clean', st:'review', ivl:65, S:65, D:5, sec:20, maxSec:4, mp:0 });
    pushRevlog({ ts: now - 2*DAY, id: l10.id, gid: l10.gid, q:'good', zone:'clean', st:'review', ivl:70, S:70, D:5, sec:18, maxSec:4, mp:0 });
    S.line = l10; S.autoTo = 4; S.ply = l10.moves.length; S.done = false; S.graded = false;
    S.plyMissed = new Set(); S.plyHinted = new Set(); S.plyFailCnt = {}; S.plyHintLevel = {}; S.moveTimes = []; S.lineHighlights = []; S.lineNewAuto = 0; S.usedHint = false;
    S.lineT0 = now - 4000; S.linePausedMs = 0; S.lineHiddenAt = 0; S.runPreAllAuto = true; S.runPreLive = [];
    finish();
    const skLogged = REVLOG[REVLOG.length - 1].sk === 4;
    const noCrossSkipCue = S.lastFinish.priorCleanCnt === 0 && pickBreakthroughCue(S.lastFinish) === null;
    // Now add 2 prior clean runs at sk=4 (12s, 10s) and beat them in 5s
    pushRevlog({ ts: now - 4*DAY, id: l10.id, gid: l10.gid, q:'good', zone:'clean', st:'review', ivl:68, S:68, D:5, sec:12, maxSec:3, mp:0, sk:4 });
    pushRevlog({ ts: now - 3*DAY, id: l10.id, gid: l10.gid, q:'good', zone:'clean', st:'review', ivl:69, S:69, D:5, sec:10, maxSec:3, mp:0, sk:4 });
    ST[l10.id] = { state:'review', reps:6, ivl:72, S:72, D:5, ease:2.5, due: now - DAY, lastRev: now - 73*DAY, lapses:0, s:5, seen:1 };
    S.line = l10; S.autoTo = 4; S.ply = l10.moves.length; S.done = false; S.graded = false;
    S.lineT0 = now - 3000; S.runPreAllAuto = true; S.runPreLive = [];
    finish();
    const sameSkipCue = S.lastFinish.priorCleanCnt === 3 && S.lastFinish.priorCleanBestSec === 4 && !!pickBreakthroughCue(S.lastFinish) && pickBreakthroughCue(S.lastFinish).tier === 5;

    // #11: #statsPanel summary autoCnt verifies user-turn move keys (excludes stale .mv)
    POS_M = {}; POS_ERR = { _migrated: 1 };
    const l11 = core.find(x => x.keys && x.keys.length >= 12) || l0;
    const w11 = l11.side === 'w' ? 0 : 1;
    const u11Idx = l11.keys.length - 1 - (((l11.keys.length - 1) % 2) !== w11 ? 1 : 0);
    const u11Pk = l11.keys[u11Idx];
    const u11Mv = l11.moves[u11Idx];
    const opp11Pk = l11.keys[u11Idx - 1];
    POS_M[u11Pk] = { ok: 4, S: 15, last: now - DAY, bad: 0, mv: 'h2-h3' }; // mismatched mv
    POS_M[opp11Pk] = { ok: 4, S: 15, last: now - DAY, bad: 0 }; // opponent ply
    $('statsPanel').style.display = 'none';
    $('statsTogBtn').click();
    const stHtmlStale = $('statsPanel').innerHTML;
    const autoZeroOnStale = stHtmlStale.includes('Automatic Positions</div><div class="v">0 mastered</div>');
    POS_M[u11Pk] = { ok: 4, S: 15, last: now - DAY, bad: 0, mv: moveKeyOf(u11Mv) };
    $('statsPanel').style.display = 'none';
    $('statsTogBtn').click();
    const stHtmlGood = $('statsPanel').innerHTML;
    const autoOneOnMatch = stHtmlGood.includes('Automatic Positions</div><div class="v">1 mastered</div>');
    $('statsPanel').style.display = 'none';

    return {
      introAltBlocked, extIntroAltBlocked, switchClearedIntro, switchDetectedExt, autoSwitchSkipsExt,
      pickLastSnapOk, sameDayResolved, sameDayNoFarm, wrongMvBlocked,
      ungradedIsolated, extSymmetricOk, noPhantomNewAllow, livePlyResolvedOk,
      shakyClearedFlag, fuzzClampedOk, skLogged, noCrossSkipCue, sameSkipCue,
      autoZeroOnStale, autoOneOnMatch
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'v33 SRS audit assertion failed: ' + k));
});

test('Iter 1 SRS-01, SRS-06 & UI-10: hasDirtyProfileStores, switchProfile quota abort & overlay close, loadStorage warning, retry exhaustion & dirty prefs/newDay/newCap/lastBak', () => {
  const env = createAppEnv();
  const warnings = [];
  const origWarn = env.win.console.warn;
  env.win.console = Object.assign({}, origWarn ? env.win.console : console, {
    warn: (...args) => warnings.push(args.join(' '))
  });
  const res = env.eval(`(() => {
    const core = ALL.filter(isQueueLine);
    const l0 = core[0];
    const now = Date.now();
    // Seed a second profile 'yatta'
    PROFILES.list = [
      { id: 'nara', name: 'Nara', preset: 'nara' },
      { id: 'yatta', name: 'Yatta', preset: 'yatta' }
    ];
    PROFILE_ID = 'nara';
    PROFILES.active = 'nara';
    SHOW_FIRST_LAUNCH = false;
    saveProfiles();
    ST = { [l0.id]: { state:'review', reps:3, ivl:5, S:5, D:5, ease:2.5, due: now + DAY, lastRev: now - DAY, lapses:0, s:2, seen:1, m13:1, m15:1, m16:1, m17:1, m18:1, m23:1, m38:1 } };
    save();
    flushDirtyStorageNow();

    // hasDirtyProfileStores semantics
    DIRTY_STORE.clear();
    const dirtyEmpty = hasDirtyProfileStores();
    DIRTY_STORE.add('profiles');
    const dirtyProfilesOnly = hasDirtyProfileStores();
    DIRTY_STORE.add('st');
    const dirtyWithSt = hasDirtyProfileStores();
    DIRTY_STORE.clear();

    // switchProfile aborts on QuotaExceededError without altering PROFILE_ID or dropping DIRTY_STORE
    const origSetItem = localStorage.setItem.bind(localStorage);
    let throwQuota = true;
    localStorage.setItem = (k, v) => {
      if (throwQuota) { const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e; }
      return origSetItem(k, v);
    };
    const origToastCalls = [];
    const prevToast = typeof showToast === 'function' ? showToast : null;
    showToast = (m) => { origToastCalls.push(String(m)); if (prevToast) prevToast(m); };

    ST[l0.id].reps = 99;
    const swAborted = switchProfile('yatta');
    const keptProfile = PROFILE_ID === 'nara';
    const keptDirty = DIRTY_STORE.has('st') && hasDirtyProfileStores();
    const abortToastOk = origToastCalls.some(m => /unsaved data/i.test(m));
    const abortMsgOk = /Could not save/i.test(S.msg || '');

    // Direct loadStorage() while 'st' and 'profiles' are dirty records warning + preserves 'profiles'
    DIRTY_STORE.clear();
    DIRTY_STORE.add('profiles');
    DIRTY_STORE.add('st');
    window.__lastDroppedDirtyStores = null;
    loadStorage();
    const droppedRecorded = Array.isArray(window.__lastDroppedDirtyStores) && window.__lastDroppedDirtyStores.includes('st');
    const keptProfilesAfterLoad = DIRTY_STORE.has('profiles') && !DIRTY_STORE.has('st');
    const statusErrAfterLoad = $('status').className === 'err' && $('status').dataset.storageErr === '1';

    // Retry exhaustion warning after 5 retries on DIRTY_STORE
    DIRTY_STORE.clear();
    origToastCalls.length = 0;
    $('status').textContent = ''; $('status').className = ''; delete $('status').dataset.storageErr;
    ST = { [l0.id]: { state:'review', reps:4, ivl:8, S:8, D:5, ease:2.5, due: now + DAY, lastRev: now - DAY, lapses:0, s:2, seen:1 } };
    markStoreDirty('st');
    for (let i = 0; i < DIRTY_RETRY_DELAYS.length; i++) {
      flushDirtyStorageNow();
    }
    const midStatusErr = $('status').className === 'err';
    // Final flush after retries exhausted MUST warn loudly
    flushDirtyStorageNow();
    const exhaustedStatusOk = $('status').className === 'err' && /Storage full or blocked/i.test($('status').textContent || '') && $('status').dataset.storageErr === '1';
    const exhaustedToastOk = origToastCalls.some(m => /Storage full or blocked/i.test(m));

    // Quota failures on savePrefs, setDailyNewCap, bumpNewToday, saveLastBackupTs, markBackupDone
    DIRTY_STORE.clear();
    S.budgetMin = 35;
    savePrefs();
    const prefsQueued = DIRTY_STORE.has('prefs');

    setDailyNewCap(12);
    const newCapQueued = DIRTY_STORE.has('newCap') && getDailyNewCap() === 12;

    bumpNewToday(l0.id);
    const newDayQueued = DIRTY_STORE.has('newDay') && getNewToday() >= 1;

    const bakTs = now - 1234;
    const bakOkFalse = saveLastBackupTs(bakTs) === false;
    const lastBakQueued = DIRTY_STORE.has('lastBak');
    DIRTY_STORE.delete('lastBak');
    markBackupDone();
    const markBakQueued = DIRTY_STORE.has('lastBak');

    // Recover storage & flush: clears DIRTY_STORE, writes queued values, clears #status storageErr
    throwQuota = false;
    flushDirtyStorageNow();
    const recoveredClean = DIRTY_STORE.size === 0 && !hasDirtyProfileStores() && $('status').dataset.storageErr === undefined && $('status').className === '';
    const prefsPersisted = JSON.parse(localStorage.getItem(pKey('prefs')) || '{}').budgetMin === 35;
    const capPersisted = localStorage.getItem(pKey('newCap')) === '12';
    const dayPersisted = (JSON.parse(localStorage.getItem(pKey('newDay')) || '{}').count || 0) >= 1;
    const bakPersisted = +(localStorage.getItem(pKey('lastBak')) || 0) >= bakTs;

    // UI-10: successful switchProfile closes #filterPanel, #helpModal, #promoModal, and .drawer.open / .tb-tabs button.on
    const fp = $('filterPanel'), hm = $('helpModal'), pm = $('promoModal'), ftb = $('filterTogBtn');
    fp.style.display = 'block';
    hm.style.display = 'flex';
    pm.style.display = 'flex';
    ftb.classList.add('on');
    const mockDrawer = { classList: { removed: false, remove(c) { if (c === 'open') this.removed = true; } } };
    const mockTabBtn = { classList: { removed: false, remove(c) { if (c === 'on') this.removed = true; } } };
    const origQsa = document.querySelectorAll;
    document.querySelectorAll = (sel) => {
      if (sel === '.drawer.open') return [mockDrawer];
      if (sel === '.tb-tabs button[data-dr].on') return [mockTabBtn];
      return origQsa.call(document, sel);
    };
    let swOk = false;
    try {
      swOk = switchProfile('yatta') !== false;
    } finally {
      document.querySelectorAll = origQsa;
      localStorage.setItem = origSetItem;
    }
    const overlaysClosedOnSwitch = swOk && PROFILE_ID === 'yatta' &&
      fp.style.display === 'none' && !ftb.classList.contains('on') &&
      hm.style.display === 'none' && pm.style.display === 'none' &&
      mockDrawer.classList.removed && mockTabBtn.classList.removed;

    return {
      dirtyEmpty: !dirtyEmpty,
      dirtyProfilesOnly: !dirtyProfilesOnly,
      dirtyWithSt,
      swAborted: swAborted === false,
      keptProfile, keptDirty, abortToastOk, abortMsgOk,
      droppedRecorded, keptProfilesAfterLoad, statusErrAfterLoad,
      exhaustedStatusOk, exhaustedToastOk,
      prefsQueued, newCapQueued, newDayQueued, bakOkFalse, lastBakQueued, markBakQueued,
      recoveredClean, prefsPersisted, capPersisted, dayPersisted, bakPersisted,
      overlaysClosedOnSwitch,
      midStatusErrNotPremature: midStatusErr === false
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'SRS-01/06/UI-10 failed: ' + k));
  assert(warnings.some(w => /unsaved changes/i.test(w)), 'loadStorage() must emit console.warn when dropping dirty profile stores');
});

test('Iter 1 SRS-02 & SRS-03: proto guards, shape/range sanitization & zero partial mutation in mergePosM/applySavePayload/tierOf/loadStorage', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    const core = ALL.filter(isQueueLine);
    const l0 = core[0];
    const now = Date.now();
    const okPk = l0.keys[0];

    // 1. tierOf rejects Object.prototype keys
    const tToString = tierOf({ id: 'toString', k: '' });
    const tCtor = tierOf({ id: 'constructor', k: 'p' });
    const tProto = tierOf({ id: '__proto__', t: 'extra' });
    const tHasOwn = tierOf({ id: 'hasOwnProperty', k: '' });
    const tierSafe = tToString === 'core' && tCtor === 'trap' && tProto === 'extra' && tHasOwn === 'core';

    // 2. mergePosM rejects __proto__/toString/constructor/arrays/negative/NaN and preserves valid entries
    POS_M = {};
    let posMSaveCnt = 0;
    const origSavePosM = savePosM;
    savePosM = () => { posMSaveCnt++; origSavePosM(); };
    const maliciousPm = JSON.parse('{"__proto__":{"polluted":1,"ok":9},"toString":{"ok":9},"constructor":{"ok":9},"valueOf":{"ok":9},"hasOwnProperty":{"ok":9},"' + okPk + '":{"ok":4,"S":12,"last":' + now + ',"bad":0,"mv":"e2-e4"},"badArr":[1,2],"badNeg":{"ok":-5,"S":-2,"last":-1}}');
    mergePosM(maliciousPm);
    const protoCleanPm = ({}).polluted === undefined &&
      !Object.prototype.hasOwnProperty.call(POS_M, '__proto__') &&
      !Object.prototype.hasOwnProperty.call(POS_M, 'toString') &&
      !Object.prototype.hasOwnProperty.call(POS_M, 'constructor') &&
      !Object.prototype.hasOwnProperty.call(POS_M, 'valueOf') &&
      !Object.prototype.hasOwnProperty.call(POS_M, 'hasOwnProperty');
    const validPmKept = POS_M[okPk] && POS_M[okPk].ok === 4 && POS_M[okPk].S === 12 && !POS_M.badArr;
    // Atomic staging: throwing getter on mergePosM leaves POS_M unchanged and skips savePosM
    const beforePmSnap = JSON.stringify(POS_M);
    const beforeSaveCnt = posMSaveCnt;
    const throwingPm = { [okPk]: { ok: 99, S: 99, last: now + 10000 } };
    Object.defineProperty(throwingPm, 'boom', { enumerable: true, get() { throw new Error('mid-merge boom'); } });
    let mergeThrew = false;
    try { mergePosM(throwingPm); } catch (e) { mergeThrew = true; }
    const mergeAtomicOk = mergeThrew && JSON.stringify(POS_M) === beforePmSnap && posMSaveCnt === beforeSaveCnt;
    savePosM = origSavePosM;

    // 3. isValidStRec / mergeMaps reject invalid shapes, negative/non-finite fields & D > 10
    const healthyRec = { state:'review', reps:5, ivl:15, S:15, D:5, ease:2.5, due: now + 5*DAY, lastRev: now - DAY, lapses:0, s:3, seen:1, modTs: now - DAY };
    const badStSamples = [
      null, [], 'str', 42,
      { state:'review', reps:-1, ivl:5, S:5, D:5, lastRev:now, modTs:now+1000 },
      { state:'review', reps:2, ivl:-10, S:5, D:5, lastRev:now, modTs:now+1000 },
      { state:'review', reps:2, ivl:5, S:-5, D:5, lastRev:now, modTs:now+1000 },
      { state:'review', reps:2, ivl:5, S:5, D:999, lastRev:now, modTs:now+1000 },
      { state:'review', reps:2, ivl:5, S:5, D:-1, lastRev:now, modTs:now+1000 },
      { state:'review', reps:2, ivl:5, S:NaN, D:5, lastRev:now, modTs:now+1000 },
      { state:'review', reps:2, ivl:Infinity, S:5, D:5, lastRev:now, modTs:now+1000 },
      { state:'review', reps:2, ivl:5, S:5, D:5, due:-10, lastRev:now, modTs:now+1000 }
    ];
    const allBadRejected = badStSamples.every(x => !isValidStRec(x));
    const incCorrupt = JSON.parse('{"__proto__":{"state":"review","reps":9},"toString":{"state":"review","reps":9}}');
    incCorrupt[l0.id] = { state:'review', reps:-1, ivl:-10, S:-5, D:999, lastRev: now + DAY, modTs: now + DAY };
    const mergedSt = mergeMaps({ [l0.id]: healthyRec }, incCorrupt);
    const healthyPreserved = mergedSt[l0.id] && mergedSt[l0.id].reps === 5 && mergedSt[l0.id].S === 15 && mergedSt[l0.id].D === 5 &&
      !Object.prototype.hasOwnProperty.call(mergedSt, '__proto__') && !Object.prototype.hasOwnProperty.call(mergedSt, 'toString');

    // 4. applySavePayload rejects st:null, st:[], invalid roots with zero partial mutation
    ST = { [l0.id]: healthyRec };
    POS_M = { [okPk]: { ok: 3, S: 10, last: now - DAY, bad: 0, mv: 'e2-e4' } };
    POS_ERR = { _migrated: 1, [okPk]: { streak: 1, lastOk: now - 2*DAY } }; // intentionally missing .moves locally
    NOTES = { [l0.id]: 'keep note' };
    BLITZ_REC = { bestScore: 7, bestStreak: 4 };
    STUDY_TIME = { totalSec: 120, days: { '2026-12-27': 120 } };
    PROFILE_TIERS = { [l0.id]: 'core' };
    REVLOG = [{ ts: now - DAY, id: l0.id, gid: l0.gid, q: 'good' }];
    PATCHES = { added: [], updated: {}, removed: [], groups: [] };
    const snapGlobals = () => JSON.stringify({ ST, POS_M, POS_ERR, NOTES, BLITZ_REC, STUDY_TIME, PROFILE_TIERS, REVLOG, PATCHES });
    const beforeAll = snapGlobals();
    const badPayloads = [
      '{"st":null,"notes":{"x":"mutated"},"posM":{"p":{"ok":9}}}',
      '{"st":[],"notes":{"x":"mutated"}}',
      '[]',
      '123',
      'null',
      'not-json{'
    ];
    let badThrowCnt = 0;
    for (const bp of badPayloads) {
      try { await applySavePayload(bp); } catch (e) { badThrowCnt++; }
    }
    const zeroPartialMutation = badThrowCnt === badPayloads.length && snapGlobals() === beforeAll;

    // 5. applySavePayload MERGE sanitizes proto keys, null posErr.moves.e4, local missing .moves, arrays, negative/non-finite blitz/time & bad revlog
    const origConfirm = window.confirm;
    window.confirm = () => true; // MERGE
    const advPayload = '{"st":{"' + l0.id + '":{"state":"review","reps":-5,"ivl":-10,"S":-5,"D":999,"lastRev":' + now + ',"modTs":' + (now+1000) + '},"__proto__":{"state":"review","reps":1}},"posM":{"__proto__":{"ok":9},"toString":{"ok":9},"arr":[1]},"posErr":{"__proto__":{"moves":{}},"' + okPk + '":{"streak":2,"lastOk":' + now + ',"moves":{"e4":null,"__proto__":{"cnt":9},"a3":{"cnt":2,"last":' + now + ',"first":' + now + '}}},"badArr":[]},"tiers":{"__proto__":"off","constructor":"off","x":"bogus","' + l0.id + '":"alt"},"notes":{"__proto__":"pwn","constructor":"pwn","n1":"ok"},"time":{"totalSec":1e309,"days":{"__proto__":99,"2026-12-26":-5,"2026-12-28":45}},"blitz":{"bestScore":"abc","bestStreak":-3},"revlog":["str",[],{"id":"","ts":123},{"id":"x","ts":"999"},{"id":"y","ts":-5},{"id":"' + l0.id + '","ts":' + now + ',"q":"good"}],"patches":{"added":["bad",{},{"id":"__proto__","gid":"sc","n":"P","m":"1.e4 e5"}],"removed":[123,"__proto__","ok_rem"],"updated":{"__proto__":{"n":"x"},"toString":{"n":"y"}}}}';
    let appliedOk = false;
    try { appliedOk = await applySavePayload(advPayload); } finally { window.confirm = origConfirm; }
    const noGlobalPollution = ({}).polluted === undefined && ({}).pwn === undefined && ({}).cnt === undefined;
    const stStillHealthy = ST[l0.id].reps === 5 && ST[l0.id].S === 15 && ST[l0.id].D === 5;
    const posErrSanitized = POS_ERR[okPk] && POS_ERR[okPk].moves && POS_ERR[okPk].moves.e4 === undefined &&
      POS_ERR[okPk].moves.a3 && POS_ERR[okPk].moves.a3.cnt === 2 &&
      !Object.prototype.hasOwnProperty.call(POS_ERR[okPk].moves, '__proto__') && !POS_ERR.badArr;
    const tiersSanitized = PROFILE_TIERS[l0.id] === 'alt' && PROFILE_TIERS.x === undefined &&
      !Object.prototype.hasOwnProperty.call(PROFILE_TIERS, '__proto__') &&
      !Object.prototype.hasOwnProperty.call(PROFILE_TIERS, 'constructor');
    const notesSanitized = NOTES.n1 === 'ok' && NOTES[l0.id] === 'keep note' && !Object.prototype.hasOwnProperty.call(NOTES, '__proto__');
    const timeSanitized = Number.isFinite(STUDY_TIME.totalSec) && STUDY_TIME.totalSec === 120 && STUDY_TIME.days['2026-12-28'] === 45 && STUDY_TIME.days['2026-12-26'] === undefined;
    const blitzSanitized = Number.isFinite(BLITZ_REC.bestScore) && BLITZ_REC.bestScore === 7 && Number.isFinite(BLITZ_REC.bestStreak) && BLITZ_REC.bestStreak === 4;
    const revlogSanitized = REVLOG.length === 2 && REVLOG.every(e => e && typeof e === 'object' && !Array.isArray(e) && typeof e.id === 'string' && typeof e.ts === 'number' && Number.isFinite(e.ts) && e.ts > 0);
    const patchesSanitized = Array.isArray(PATCHES.added) && PATCHES.added.length === 0 &&
      Array.isArray(PATCHES.removed) && PATCHES.removed.length === 0 &&
      PATCHES.updated && !Array.isArray(PATCHES.updated) &&
      !Object.prototype.hasOwnProperty.call(PATCHES.updated, '__proto__') &&
      !Object.prototype.hasOwnProperty.call(PATCHES.updated, 'toString');

    // 6. loadStorage() array/shape guards
    localStorage.setItem(pKey('patches'), JSON.stringify({ added: 'bad', removed: [123, '__proto__', l0.id], updated: [] }));
    localStorage.setItem(pKey('posErr'), '{"' + okPk + '":{"moves":null},"badStr":"oops","__proto__":{"moves":{}}}');
    localStorage.setItem(pKey('posM'), '[]');
    localStorage.setItem(pKey('notes'), '[]');
    localStorage.setItem(pKey('tiers'), '{"constructor":"core","x":"bogus","y":"alt"}');
    localStorage.setItem(pKey('daily'), JSON.stringify({ day: '2026-12-28', streak: -3, bonusNew: 'x', snap: null }));
    localStorage.setItem(pKey('blitz'), JSON.stringify({ bestScore: 'abc', bestStreak: -1 }));
    localStorage.setItem(pKey('time'), '{"totalSec":1e309,"days":[]}');
    localStorage.setItem(pKey('revlog'), JSON.stringify(['str', [], { id: 'a', ts: '123' }, { id: 'b', ts: 1000 }]));
    localStorage.setItem(pKey('st'), JSON.stringify({ [l0.id]: { state: 'review', reps: -2, ivl: -1, S: -1, D: 999 } }));
    loadStorage();
    const loadPatchesOk = Array.isArray(PATCHES.added) && PATCHES.updated && !Array.isArray(PATCHES.updated) && PATCHES.removed.length === 1 && PATCHES.removed[0] === l0.id;
    const loadPosErrOk = POS_ERR && !Array.isArray(POS_ERR) && !POS_ERR.badStr &&
      !Object.prototype.hasOwnProperty.call(POS_ERR, '__proto__') &&
      !!POS_ERR[okPk] && typeof POS_ERR[okPk].moves === 'object' && POS_ERR[okPk].moves !== null && !Array.isArray(POS_ERR[okPk].moves) &&
      Object.keys(POS_ERR[okPk].moves).length === 0;
    const loadPosMOk = POS_M && typeof POS_M === 'object' && !Array.isArray(POS_M);
    const loadNotesOk = NOTES && typeof NOTES === 'object' && !Array.isArray(NOTES);
    const loadTiersOk = PROFILE_TIERS.y === 'alt' && PROFILE_TIERS.x === undefined && !Object.prototype.hasOwnProperty.call(PROFILE_TIERS, 'constructor');
    const loadDailyOk = DAILY_STAT.streak === 0 && DAILY_STAT.bonusNew === 0;
    const loadBlitzOk = BLITZ_REC.bestScore === 0 && BLITZ_REC.bestStreak === 0;
    const loadTimeOk = STUDY_TIME.totalSec === 0 && STUDY_TIME.days && !Array.isArray(STUDY_TIME.days);
    const loadRevlogOk = REVLOG.length === 1 && REVLOG[0].id === 'b' && REVLOG[0].ts === 1000;
    const loadStOk = ST[l0.id] === undefined;

    return {
      tierSafe, protoCleanPm, validPmKept, mergeAtomicOk,
      allBadRejected, healthyPreserved, zeroPartialMutation,
      appliedOk, noGlobalPollution, stStillHealthy, posErrSanitized,
      tiersSanitized, notesSanitized, timeSanitized, blitzSanitized, revlogSanitized, patchesSanitized,
      loadPatchesOk, loadPosErrOk, loadPosMOk, loadNotesOk, loadTiersOk, loadDailyOk, loadBlitzOk, loadTimeOk, loadRevlogOk, loadStOk
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'SRS-02/03 failed: ' + k));
});

test('Iter 1 SRS-04 & SRS-05: partial-storage hydration & MainActivity JVM snapshot overwrite/lock + lifecycle/scheme guards', () => {
  // 1. storage.js partial-storage hydration: PROFILES_KEY exists without .st while readAtomicSnapshot() holds .st
  function runWithStorageProxy(initialKv, snapObj) {
    const lsData = new Map(Object.entries(initialKv));
    const rawStorage = {
      getItem(k) { return lsData.has(k) ? lsData.get(k) : null; },
      setItem(k, v) { lsData.set(String(k), String(v)); },
      removeItem(k) { lsData.delete(k); },
      clear() { lsData.clear(); },
      key(i) { return [...lsData.keys()][i] || null; },
      get length() { return lsData.size; }
    };
    const proxyStorage = new Proxy(rawStorage, {
      ownKeys() { return [...lsData.keys()]; },
      getOwnPropertyDescriptor(t, prop) {
        if (lsData.has(prop)) return { value: lsData.get(prop), enumerable: true, configurable: true, writable: true };
        return Reflect.getOwnPropertyDescriptor(t, prop);
      },
      get(t, prop) {
        if (prop in t) return typeof t[prop] === 'function' ? t[prop].bind(t) : t[prop];
        return lsData.has(prop) ? lsData.get(prop) : undefined;
      }
    });
    const els = new Map();
    const getEl = (id) => { if (!els.has(id)) els.set(id, makeEl(id)); return els.get(id); };
    const win = {
      localStorage: proxyStorage,
      document: { hidden: false, head: makeEl('head'), body: makeEl('body'), documentElement: makeEl('html'), getElementById: getEl, createElement: t => makeEl('', t), createDocumentFragment: () => makeEl('', '#fragment'), createElementNS: (_n, t) => makeEl('', t), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}, execCommand() { return true; } },
      navigator: { userAgent: 'NodeVM', clipboard: { writeText: async () => {} } },
      location: { protocol: 'https:', hostname: 'appassets.androidplatform.net', href: 'https://appassets.androidplatform.net/index.html' },
      confirm: () => true, alert() {}, scrollTo() {}, addEventListener() {}, removeEventListener() {},
      setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
      URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} },
      Blob: class {}, File: class {}, FileReader: class {}, fetch: async () => ({ ok: false }),
      AndroidBridge: {
        readAtomicSnapshot: () => JSON.stringify(snapObj),
        writeAtomicSnapshot() {}
      },
      Math: Object.create(Math), Date, console,
      btoa: s => Buffer.from(s, 'binary').toString('base64'),
      atob: s => Buffer.from(s, 'base64').toString('binary'),
      JSON, Object, Array, Map, Set, Promise, Number, String, Boolean, RegExp, Error, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent, escape, unescape
    };
    win.window = win; win.self = win;
    const ctx = vm.createContext(win);
    for (const f of ['repertoire.js', 'chess.js', 'storage.js']) {
      vm.runInContext(fs.readFileSync(path.join(WWW, f), 'utf8'), ctx, { filename: f });
    }
    vm.runInContext('loadStorage();', ctx);
    return { lsData, ctx };
  }

  const profJson = JSON.stringify({ active: 'nara', list: [{ id: 'nara', name: 'Nara', preset: 'nara' }] });
  const snapSt = JSON.stringify({ sc_3d6: { state: 'review', reps: 4, ivl: 12, S: 12, D: 5, ease: 2.5, due: 1798000000000, lastRev: 1797900000000, lapses: 0, s: 3, seen: 1 } });
  const hydrated = runWithStorageProxy(
    { '__v29_origin_migrated': '1', 'reps.profiles.v1': profJson },
    { v: 29, ts: 200, kv: { 'reps.profiles.v1': profJson, 'reps.p.nara.st': snapSt } }
  );
  assert(hydrated.lsData.get('reps.p.nara.st') === snapSt, 'partial localStorage (PROFILES_KEY without .st) must hydrate .st from atomic snapshot');
  assert.strictEqual(vm.runInContext('ST.sc_3d6 && ST.sc_3d6.reps', hydrated.ctx), 4, 'hydrated .st must be loaded into ST');

  const localSt = JSON.stringify({ sc_3d6: { state: 'review', reps: 9, ivl: 30, S: 30, D: 5, ease: 2.5, due: 1799000000000, lastRev: 1798900000000, lapses: 0, s: 6, seen: 1 } });
  const keptLocal = runWithStorageProxy(
    { '__v29_origin_migrated': '1', 'reps.profiles.v1': profJson, 'reps.p.nara.st': localSt },
    { v: 29, ts: 100, kv: { 'reps.profiles.v1': profJson, 'reps.p.nara.st': snapSt } }
  );
  assert.strictEqual(vm.runInContext('ST.sc_3d6 && ST.sc_3d6.reps', keptLocal.ctx), 9, 'existing localStorage .st must NOT be overwritten by snapshot');

  // 2. MainActivity.java static lifecycle/scheme/SDK-23 invariants
  const javaPath = path.join(ROOT, 'src', 'com', 'nara', 'openingreps', 'MainActivity.java');
  const javaSrc = fs.readFileSync(javaPath, 'utf8');
  assert(!/@Override\s+public\s+boolean\s+shouldOverrideUrlLoading\s*\(\s*WebView\s+\w+\s*,\s*WebResourceRequest/.test(javaSrc),
    'must omit @Override on shouldOverrideUrlLoading(WebView, WebResourceRequest)');
  for (const keep of ['reps_atomic_v29.json', 'origin_migrated_v29.flag', 'legacy_file_origin_v28.json', 'writeAtomicSnapshotForce']) {
    assert(javaSrc.includes(keep), `MainActivity.java missing ${keep}`);
  }
  assert(javaSrc.includes('if (task == null || ioPool.isShutdown())'), 'submitIo must check ioPool.isShutdown()');
  assert(javaSrc.includes('catch (RejectedExecutionException e)'), 'submitIo must catch RejectedExecutionException');
  const directExecCount = (javaSrc.match(/\bioPool\.execute\s*\(/g) || []).length;
  assert.strictEqual(directExecCount, 1, 'only submitIo() should call ioPool.execute() directly');
  assert(javaSrc.includes('if (!originMigrationInProgress || originMigrationCommitted) return;'), 'completeOriginMigration must guard against duplicate/post-migration calls');
  assert(javaSrc.includes('if (!originMigrationInProgress) return;'), 'fallbackFileUrlMigration must guard on originMigrationInProgress');
  assert(javaSrc.includes('"https".equalsIgnoreCase(u.getScheme()) && APP_HOST.equalsIgnoreCase(u.getHost())'), 'shouldInterceptRequest must require https scheme');
  assert(javaSrc.includes('"content".equals(lowerScheme) || "intent".equals(lowerScheme)') && javaSrc.includes('"javascript".equals(lowerScheme) || "data".equals(lowerScheme)'), 'handleExternalUri must block dangerous schemes');

  const manifest = fs.readFileSync(path.join(ROOT, 'AndroidManifest.xml'), 'utf8');
  assert(manifest.includes('android:versionCode="55"') && manifest.includes('android:versionName="1.39.0"'), 'AndroidManifest version must remain v39 (55 / 1.39.0)');
  assert(manifest.includes('android:allowBackup="true"'), 'AndroidManifest must keep android:allowBackup="true"');

  // 3. Real JVM runner for shouldRejectSnapshotOverwrite() & writeSnapshotAtomicallyLocked()
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'v34_java_snap_'));
  try {
    const driverPath = path.join(tmpDir, 'SnapshotGuardDriver.java');
    const driverSrc = `package com.nara.openingreps;
import java.io.File;
import java.io.IOException;
public class SnapshotGuardDriver {
    private static void check(boolean cond, String msg) {
        if (!cond) throw new AssertionError("FAILED: " + msg);
    }
    public static void main(String[] args) throws Exception {
        File dir = new File(args[0], "snapwork");
        check(dir.mkdirs(), "mkdirs snapwork");
        File target = new File(dir, "reps_atomic_v29.json");

        String rich = "{\\"v\\":29,\\"kv\\":{\\"reps.profiles.v1\\":\\"{}\\",\\"reps.p.nara.st\\":\\"{\\\\\\"sc_3d6\\\\\\":{\\\\\\"reps\\\\\\":4}}\\"}}";
        String richYatta = "{\\"v\\":29,\\"kv\\":{\\"reps.profiles.v1\\":\\"{}\\",\\"reps.p.yatta.st\\":\\"{\\\\\\"it_main\\\\\\":{\\\\\\"reps\\\\\\":3}}\\"}}";
        String richBoth = "{\\"v\\":29,\\"kv\\":{\\"reps.profiles.v1\\":\\"{}\\",\\"reps.p.nara.st\\":\\"{\\\\\\"sc_3d6\\\\\\":{\\\\\\"reps\\\\\\":4}}\\",\\"reps.p.yatta.st\\":\\"{\\\\\\"it_main\\\\\\":{\\\\\\"reps\\\\\\":3}}\\"}}";
        String bothEmpty = "{\\"v\\":29,\\"kv\\":{\\"reps.profiles.v1\\":\\"{}\\",\\"reps.p.nara.st\\":\\"{}\\",\\"reps.p.yatta.st\\":\\"{}\\"}}";
        String naraResetKeepYatta = "{\\"v\\":29,\\"kv\\":{\\"reps.profiles.v1\\":\\"{}\\",\\"reps.p.nara.st\\":\\"{}\\",\\"reps.p.yatta.st\\":\\"{\\\\\\"it_main\\\\\\":{\\\\\\"reps\\\\\\":3}}\\"}}";
        String emptyKv = "{\\"v\\":29,\\"kv\\":{}}";
        String noSt = "{\\"v\\":29,\\"kv\\":{\\"reps.profiles.v1\\":\\"{}\\"}}";
        String resetEmptySt = "{\\"v\\":29,\\"kv\\":{\\"reps.profiles.v1\\":\\"{}\\",\\"reps.p.nara.st\\":\\"{}\\"}}";
        String unicodeStKey = "{\\"v\\":29,\\"kv\\":{\\"reps.p.nara.\\\\u0073t\\":\\"{}\\"}}";
        String malformedDotSt = "{\\"v\\":29,\\"kv\\":{\\"reps.p..st\\":\\"{}\\"}}";

        check(MainActivity.shouldRejectSnapshotOverwrite(rich, emptyKv, false), "must reject empty kv overwrite of non-empty .st");
        check(MainActivity.shouldRejectSnapshotOverwrite(rich, noSt, false), "must reject missing .st overwrite of non-empty .st");
        check(MainActivity.shouldRejectSnapshotOverwrite(rich, "", false), "must reject empty payload");
        check(MainActivity.shouldRejectSnapshotOverwrite(rich, "{bad", false), "must reject malformed payload");
        check(MainActivity.shouldRejectSnapshotOverwrite(rich, malformedDotSt, false), "must ignore malformed reps.p..st key");
        check(MainActivity.shouldRejectSnapshotOverwrite(richBoth, resetEmptySt, false), "must reject {nara:ne,yatta:ne} -> {nara:\\"{}\\"}");
        check(MainActivity.shouldRejectSnapshotOverwrite(richBoth, rich, false), "must reject missing yatta.st overwrite");
        check(MainActivity.shouldRejectSnapshotOverwrite(richYatta, resetEmptySt, false), "must reject {yatta:ne} -> {nara:\\"{}\\"}");
        check(MainActivity.shouldRejectSnapshotOverwrite(richBoth, bothEmpty, false), "must reject wiping both non-empty profiles to {}");
        check(!MainActivity.shouldRejectSnapshotOverwrite(richBoth, naraResetKeepYatta, false), "must allow single-profile reset while keeping other profile");
        check(!MainActivity.shouldRejectSnapshotOverwrite(richBoth, emptyKv, true), "force=true must allow multi-profile overwrite");
        check(!MainActivity.shouldRejectSnapshotOverwrite(rich, emptyKv, true), "force=true must allow overwrite");
        check(!MainActivity.shouldRejectSnapshotOverwrite(rich, resetEmptySt, false), "explicit {} .st reset must be allowed");
        check(!MainActivity.shouldRejectSnapshotOverwrite(rich, unicodeStKey, false), "unicode-escaped .st key must be recognized");
        check(!MainActivity.shouldRejectSnapshotOverwrite(resetEmptySt, emptyKv, false), "empty .st may be overwritten");
        check(!MainActivity.shouldRejectSnapshotOverwrite(malformedDotSt, emptyKv, false), "malformed reps.p..st must not count as non-empty .st");

        // Rejected overwrite keeps currentCached unchanged and does not touch disk
        String r1 = MainActivity.writeSnapshotAtomicallyLocked(target, rich, emptyKv, false, MainActivity.DEFAULT_FILE_OPS);
        check(rich.equals(r1), "rejected overwrite must return currentCached unchanged");
        check(!target.exists(), "rejected overwrite must not write target");

        // Failing disk write keeps currentCached unchanged
        MainActivity.AtomicFileOps failOps = new MainActivity.AtomicFileOps() {
            @Override public boolean rename(File src, File dst) { return false; }
            @Override public void copyAndSync(File src, File dst) throws IOException { throw new IOException("disk full"); }
        };
        String r2 = MainActivity.writeSnapshotAtomicallyLocked(target, rich, resetEmptySt, false, failOps);
        check(rich.equals(r2), "failed disk write must keep currentCached unchanged");

        // Successful write updates cached snapshot
        String r3 = MainActivity.writeSnapshotAtomicallyLocked(target, rich, resetEmptySt, false, MainActivity.DEFAULT_FILE_OPS);
        check(resetEmptySt.equals(r3), "successful write must return new payload");
        check(resetEmptySt.equals(MainActivity.readFileUtf8Locked(target)), "target must contain new payload");
        System.out.println("SNAP_GUARD_OK");
    }
}`;
    fs.writeFileSync(driverPath, driverSrc, 'utf8');
    const { classesDir, androidJar } = ensureMainActivityCompiled();
    const cp = `${tmpDir}:${classesDir}:${androidJar}`;
    execFileSync('javac', ['-cp', `${classesDir}:${androidJar}`, '-d', tmpDir, driverPath], { stdio: 'pipe', timeout: 15000 });
    const out = execFileSync('java', ['-cp', cp, 'com.nara.openingreps.SnapshotGuardDriver', tmpDir], { encoding: 'utf8', timeout: 15000 });
    assert(out.includes('SNAP_GUARD_OK'), 'SnapshotGuardDriver did not print SNAP_GUARD_OK');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Iter 2 I2-ST-397: non-enumerable Storage mock uses localStorage.key(i) (skipping null) to avoid snapshot read & secondary-key resurrection', () => {
  function runNonEnumStorage(initialKv, snapObj, includeNullKey) {
    const lsData = new Map(Object.entries(initialKv));
    let readCalls = 0;
    const keyList = () => {
      const keys = [...lsData.keys()];
      return includeNullKey ? [null, ...keys] : keys;
    };
    const nonEnumStorage = {
      getItem(k) { return lsData.has(k) ? lsData.get(k) : null; },
      setItem(k, v) { lsData.set(String(k), String(v)); },
      removeItem(k) { lsData.delete(k); },
      clear() { lsData.clear(); },
      key(i) { const ks = keyList(); return (i >= 0 && i < ks.length) ? ks[i] : null; },
      get length() { return keyList().length; }
    };
    const els = new Map();
    const getEl = (id) => { if (!els.has(id)) els.set(id, makeEl(id)); return els.get(id); };
    const win = {
      localStorage: nonEnumStorage,
      document: { hidden: false, head: makeEl('head'), body: makeEl('body'), documentElement: makeEl('html'), getElementById: getEl, createElement: t => makeEl('', t), createDocumentFragment: () => makeEl('', '#fragment'), createElementNS: (_n, t) => makeEl('', t), querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, removeEventListener() {}, execCommand() { return true; } },
      navigator: { userAgent: 'NodeVM', clipboard: { writeText: async () => {} } },
      location: { protocol: 'https:', hostname: 'appassets.androidplatform.net', href: 'https://appassets.androidplatform.net/index.html' },
      confirm: () => true, alert() {}, scrollTo() {}, addEventListener() {}, removeEventListener() {},
      setTimeout: () => 1, clearTimeout() {}, setInterval: () => 1, clearInterval() {},
      URL: { createObjectURL: () => 'blob:mock', revokeObjectURL() {} },
      Blob: class {}, File: class {}, FileReader: class {}, fetch: async () => ({ ok: false }),
      AndroidBridge: {
        readAtomicSnapshot: () => { readCalls++; return JSON.stringify(snapObj); },
        writeAtomicSnapshot() {}
      },
      Math: Object.create(Math), Date, console,
      btoa: s => Buffer.from(s, 'binary').toString('base64'),
      atob: s => Buffer.from(s, 'base64').toString('binary'),
      JSON, Object, Array, Map, Set, Promise, Number, String, Boolean, RegExp, Error, parseInt, parseFloat, isNaN, isFinite, encodeURIComponent, decodeURIComponent, escape, unescape
    };
    win.window = win; win.self = win;
    const ctx = vm.createContext(win);
    for (const f of ['repertoire.js', 'chess.js', 'storage.js']) {
      vm.runInContext(fs.readFileSync(path.join(WWW, f), 'utf8'), ctx, { filename: f });
    }
    vm.runInContext('loadStorage();', ctx);
    return { readCalls, lsData, ctx, enumKeys: Object.keys(nonEnumStorage) };
  }

  const profJson = JSON.stringify({ active: 'nara', list: [{ id: 'nara', name: 'Nara', preset: 'nara' }] });
  const localSt = JSON.stringify({ sc_3d6: { state: 'review', reps: 9, ivl: 30, S: 30, D: 5, ease: 2.5, due: 1799000000000, lastRev: 1798900000000, lapses: 0, s: 6, seen: 1 } });
  const snapSt = JSON.stringify({ sc_3d6: { state: 'review', reps: 4, ivl: 12, S: 12, D: 5, ease: 2.5, due: 1798000000000, lastRev: 1797900000000, lapses: 0, s: 3, seen: 1 } });
  const snapNotes = '{"fromSnap":"yes"}';

  const existing = runNonEnumStorage(
    { '__v29_origin_migrated': '1', 'reps.profiles.v1': profJson, 'reps.p.nara.st': localSt },
    { v: 29, ts: 200, kv: { 'reps.profiles.v1': profJson, 'reps.p.nara.st': snapSt, 'reps.p.nara.notes': snapNotes } },
    true
  );
  assert(!existing.enumKeys.includes('reps.p.nara.st'), 'mock Storage keys must be non-enumerable');
  assert.strictEqual(existing.readCalls, 0, 'existing .st discovered via key(i) (skipping null) must skip readAtomicSnapshot()');
  assert.strictEqual(vm.runInContext('ST.sc_3d6 && ST.sc_3d6.reps', existing.ctx), 9, 'existing .st must remain intact');
  assert.strictEqual(existing.lsData.get('reps.p.nara.notes'), undefined, 'deleted secondary key notes must NOT be resurrected when .st exists');

  const missing = runNonEnumStorage(
    { '__v29_origin_migrated': '1', 'reps.profiles.v1': profJson },
    { v: 29, ts: 200, kv: { 'reps.profiles.v1': profJson, 'reps.p.nara.st': snapSt, 'reps.p.nara.notes': snapNotes } },
    true
  );
  assert.strictEqual(missing.readCalls, 1, 'missing .st must still call readAtomicSnapshot()');
  assert.strictEqual(missing.lsData.get('reps.p.nara.st'), snapSt, 'missing .st must hydrate from snapshot');
  assert.strictEqual(vm.runInContext('ST.sc_3d6 && ST.sc_3d6.reps', missing.ctx), 4, 'hydrated .st must load into ST');
  assert.strictEqual(missing.lsData.get('reps.p.nara.notes'), snapNotes, 'secondary key notes should hydrate alongside missing .st');
});

test('Iter 2 SRS-08: raw GAME_SCAN survives REPLACE (with/without patches), patch-bearing MERGE & saveNewLine; non-raw nulled; REPLACE recomputeGameScan runs once after activeGids filter', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    const core = ALL.filter(isQueueLine);
    const l0 = core[0];
    const scLapLine = ALL.find(l => l.id === 'sc_potter_bb4');
    if (!scLapLine) return { foundScLapLine: false };
    const now = Date.now();
    const d2 = new Date(now - 2 * DAY);
    const ymd = d2.getUTCFullYear() + '.' + String(d2.getUTCMonth() + 1).padStart(2, '0') + '.' + String(d2.getUTCDate()).padStart(2, '0');
    const hh = String(d2.getUTCHours()).padStart(2, '0');
    const mm = String(d2.getUTCMinutes()).padStart(2, '0');
    const ss = String(d2.getUTCSeconds()).padStart(2, '0');
    const rawPgn = [
      '[Event "Rated Rapid game"]',
      '[White "nara"]',
      '[Black "opp"]',
      '[Date "' + ymd + '"]',
      '[UTCDate "' + ymd + '"]',
      '[UTCTime "' + hh + ':' + mm + ':' + ss + '"]',
      '[TimeControl "600+0"]',
      '[Result "0-1"]',
      '',
      '1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Nb3 Bb4+ 6. c3 Be7 7. Bd3 Nf6 0-1'
    ].join('\\n');

    const seedRawUnresolved = () => {
      GAME_CACHE = { user: '', games: [], newestTs: 0 };
      POS_M = {};
      POS_ERR = { _migrated: 1 };
      PATCHES = { added: [], updated: {}, removed: [], groups: [] };
      S.activeGids = ['sc'];
      rebuildRepertoire();
      ST = {
        [l0.id]: { state:'review', reps:5, ivl:10, S:10, D:5, ease:2.5, due: now + DAY, lastRev: now - 3*DAY, lapses:0, s:3, seen:1 },
        [scLapLine.id]: { state:'review', reps:5, ivl:10, S:10, D:5, ease:2.5, due: now + DAY, lastRev: now - 3*DAY, lapses:0, s:3, seen:1 }
      };
      GAME_SCAN = analyzeGames(rawPgn, 'nara', S.gmFilter);
      return !!GAME_SCAN && GAME_SCAN.source === 'raw' && GAME_SCAN.lapses.size > 0 && [...GAME_SCAN.lapses.values()].some(e => !e.resolved);
    };
    const allResolvedRaw = () => !!GAME_SCAN && GAME_SCAN.source === 'raw' && GAME_SCAN.lapses.size > 0 && [...GAME_SCAN.lapses.values()].every(e => e.resolved === true);

    const origConfirm = window.confirm;
    const runReplace = async (payloadObj) => {
      let cCall = 0;
      window.confirm = () => { cCall++; return cCall === 2; }; // Cancel MERGE -> OK REPLACE
      try { return await applySavePayload(JSON.stringify(payloadObj)); }
      finally { window.confirm = origConfirm; }
    };
    const runMerge = async (payloadObj) => {
      window.confirm = () => true; // MERGE
      try { return await applySavePayload(JSON.stringify(payloadObj)); }
      finally { window.confirm = origConfirm; }
    };

    // 1. REPLACE WITHOUT obj.patches preserves raw GAME_SCAN & refreshes resolution
    const rawBefore1 = seedRawUnresolved();
    const repNoP = await runReplace({ st: {
      [scLapLine.id]: { state:'review', reps:6, ivl:12, S:12, D:5, ease:2.5, due: now + 5*DAY, lastRev: now - 1000, lapses:0, s:4, seen:1 }
    } });
    const rawAfterReplaceNoPatches = repNoP && allResolvedRaw();

    // 2. REPLACE WITH obj.patches preserves raw GAME_SCAN & refreshes resolution
    const rawBefore2 = seedRawUnresolved();
    const repWithP = await runReplace({
      st: {
        [scLapLine.id]: { state:'review', reps:6, ivl:12, S:12, D:5, ease:2.5, due: now + 5*DAY, lastRev: now - 900, lapses:0, s:4, seen:1 }
      },
      patches: {
        groups: [],
        added: [{ id: 'raw_rep_patch', gid: 'sc', n: 'Raw Rep Patch', m: '1.e4 e5 2.Nf3 Nc6 3.h3' }],
        updated: {},
        removed: []
      }
    });
    const rawAfterReplaceWithPatches = repWithP && allResolvedRaw() && PATCHES.added.some(a => a.id === 'raw_rep_patch');

    // 3. Patch-bearing MERGE preserves raw GAME_SCAN & refreshes resolution
    const rawBefore3 = seedRawUnresolved();
    const mergeWithP = await runMerge({
      st: {
        [scLapLine.id]: { state:'review', reps:7, ivl:14, S:14, D:5, ease:2.5, due: now + 6*DAY, lastRev: now - 800, modTs: now - 800, lapses:0, s:5, seen:1 }
      },
      patches: {
        groups: [],
        added: [{ id: 'raw_merge_patch', gid: 'sc', n: 'Raw Merge Patch', m: '1.e4 e5 2.Nf3 Nc6 3.a3' }],
        updated: {},
        removed: []
      }
    });
    const rawAfterMergeWithPatches = mergeWithP && allResolvedRaw() && PATCHES.added.some(a => a.id === 'raw_merge_patch');

    // 4. saveNewLine() preserves raw GAME_SCAN & refreshes resolution
    const rawBefore4 = seedRawUnresolved();
    ST[scLapLine.id].lastRev = now - 700;
    ST[scLapLine.id].s = 5;
    const savedLine = saveNewLine('sc', ['e4','e5','Nf3','Nc6','a3','a6','h3'], 'Raw SaveNew Test', '');
    const rawAfterSaveNewLine = !!savedLine && allResolvedRaw();

    // 5. Non-raw empty-cache GAME_SCAN (source === 'cache') is still nulled by recomputeGameScan()
    GAME_CACHE = { user: '', games: [], newestTs: 0 };
    GAME_SCAN = { source: 'cache', lapses: new Map(), hesitations: new Map(), unseenByLineId: new Map() };
    recomputeGameScan();
    const nonRawCacheNulled = GAME_SCAN === null;

    // 6. REPLACE with non-empty GAME_CACHE.games: recomputeGameScan runs EXACTLY once AND S.activeGids is filtered first
    const gObj = { id: 'g_srs08_i2', ts: now - 2*DAY, side: 'w', speed: 'rapid', rated: true, oppElo: 1200, score: 0, initSec: 600, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb4+','c3','Be7','Bd3','Nf6'], clk: null };
    PATCHES = { added: [], updated: {}, removed: [], groups: [] };
    POS_M = {};
    POS_ERR = { _migrated: 1 };
    ST = { [scLapLine.id]: { state:'review', reps:5, ivl:10, S:10, D:5, ease:2.5, due: now + DAY, lastRev: now - 3*DAY, lapses:0, s:3, seen:1 } };
    GAME_CACHE = { user: 'nara', games: [gObj], newestTs: gObj.ts };
    S.activeGids = ['removed_custom_gid', 'sc'];
    const origRecomp = recomputeGameScan;
    const origRebuild = rebuildRepertoire;
    let recompCount = 0;
    let rebuildGids = null;
    let recompGids = null;
    recomputeGameScan = function() {
      recompCount++;
      recompGids = S.activeGids.slice();
      return origRecomp.apply(this, arguments);
    };
    rebuildRepertoire = function() {
      rebuildGids = S.activeGids.slice();
      return origRebuild.apply(this, arguments);
    };
    let replaceScOk = false;
    try {
      replaceScOk = await runReplace({ st: {
        [scLapLine.id]: { state:'review', reps:6, ivl:12, S:12, D:5, ease:2.5, due: now + 5*DAY, lastRev: now - 500, lapses:0, s:4, seen:1 }
      } });
    } finally {
      recomputeGameScan = origRecomp;
      rebuildRepertoire = origRebuild;
    }
    const replaceCacheOnceOk = replaceScOk && recompCount === 1 &&
      JSON.stringify(rebuildGids) === JSON.stringify(['sc']) &&
      JSON.stringify(recompGids) === JSON.stringify(['sc']) &&
      !!GAME_SCAN && GAME_SCAN.source === 'cache' && GAME_SCAN.lapses.size > 0 &&
      [...GAME_SCAN.lapses.values()].every(e => e.resolved === true);

    // 7. REPLACE with only invalid activeGid falls back to active profile preset (PROFILE_PRESETS.nara) before recomputeGameScan(), reflected in scan classification
    const firstGid = allGroups()[0].id;
    POS_M = {};
    ST = { [scLapLine.id]: { state:'review', reps:5, ivl:10, S:10, D:5, ease:2.5, due: now + DAY, lastRev: now - 3*DAY, lapses:0, s:3, seen:1 } };
    S.activeGids = ['removed_custom_gid'];
    let recompCountFb = 0;
    let rebuildGidsFb = null;
    let recompGidsFb = null;
    recomputeGameScan = function() {
      recompCountFb++;
      recompGidsFb = S.activeGids.slice();
      return origRecomp.apply(this, arguments);
    };
    rebuildRepertoire = function() {
      rebuildGidsFb = S.activeGids.slice();
      return origRebuild.apply(this, arguments);
    };
    let replaceFbOk = false;
    try {
      replaceFbOk = await runReplace({ st: {
        [scLapLine.id]: { state:'review', reps:6, ivl:12, S:12, D:5, ease:2.5, due: now + 5*DAY, lastRev: now - 400, lapses:0, s:4, seen:1 }
      } });
    } finally {
      recomputeGameScan = origRecomp;
      rebuildRepertoire = origRebuild;
    }
    const replaceFallbackActiveOk = replaceFbOk && firstGid !== 'sc' && recompCountFb === 1 &&
      JSON.stringify(rebuildGidsFb) === JSON.stringify(PROFILE_PRESETS.nara) &&
      JSON.stringify(recompGidsFb) === JSON.stringify(PROFILE_PRESETS.nara) &&
      !!GAME_SCAN && GAME_SCAN.source === 'cache' && GAME_SCAN.lapses.size > 0 &&
      [...GAME_SCAN.lapses.values()].every(e => e.resolved === true);
    GAME_CACHE = { user: '', games: [], newestTs: 0 };
    GAME_SCAN = null;
    PATCHES = { added: [], updated: {}, removed: [], groups: [] };

    return {
      foundScLapLine: true,
      rawBefore1, rawAfterReplaceNoPatches,
      rawBefore2, rawAfterReplaceWithPatches,
      rawBefore3, rawAfterMergeWithPatches,
      rawBefore4, rawAfterSaveNewLine,
      nonRawCacheNulled,
      replaceCacheOnceOk,
      replaceFallbackActiveOk
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Iter 2 SRS-08 failed: ' + k));
});

test('Iter 1 SRS-07: cross-profile async race guard in initDiskSync() & persistRepertoireToDisk() + disk.notes/blitz sanitization', async () => {
  const mkDeferred = () => {
    let resolve, reject;
    const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
    return { promise, resolve, reject };
  };
  let pingDef = mkDeferred(), progDef = mkDeferred(), repDef = mkDeferred();
  const env = createAppEnv({
    protocol: 'http:',
    hostname: 'localhost',
    fetch: (url) => {
      if (url === '/api/ping') return pingDef.promise;
      if (String(url).startsWith('/api/progress')) return progDef.promise;
      if (String(url).startsWith('/api/repertoire')) return repDef.promise;
      return Promise.resolve({ ok: false });
    }
  });
  const res = await env.eval(`(async () => {
    const l0 = ALL.filter(isQueueLine)[0];
    const now = Date.now();
    return { l0Id: l0.id, now };
  })()`);

  // Case 1: switch PROFILE_ID mid-flight during initDiskSync() before /api/progress resolves
  env.eval(`
    PROFILE_ID = 'nara';
    ST = {}; NOTES = {}; BLITZ_REC = { bestScore: 0, bestStreak: 0 };
  `);
  const pSyncRace = env.eval(`initDiskSync()`);
  pingDef.resolve({ ok: true, json: async () => ({ ok: true }) });
  await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
  env.eval(`
    PROFILE_ID = 'yatta';
    ST = { yatta_keep: { state:'review', reps:2, ivl:4, S:4, D:5, ease:2.5, due:${res.now}+86400000, lastRev:${res.now}-86400000, lapses:0, s:1, seen:1 } };
    NOTES = { yatta_note: 'stay' };
    BLITZ_REC = { bestScore: 10, bestStreak: 3 };
  `);
  progDef.resolve({
    ok: true,
    json: async () => ({
      st: { [res.l0Id]: { state: 'review', reps: 9, ivl: 20, S: 20, D: 5, ease: 2.5, due: res.now + 86400000, lastRev: res.now, lapses: 0, s: 5, seen: 1 } },
      notes: JSON.parse('{"__proto__":"pwn","nara_note":"leak"}'),
      blitz: { bestScore: 999, bestStreak: 99 }
    })
  });
  await pSyncRace;
  assert.strictEqual(env.eval(`!!ST.yatta_keep && !ST['${res.l0Id}']`), true, 'stale /api/progress must not pollute switched profile ST');
  assert.strictEqual(env.eval(`NOTES.yatta_note === 'stay' && !NOTES.nara_note`), true, 'stale /api/progress must not pollute switched profile NOTES');
  assert.strictEqual(env.eval(`BLITZ_REC.bestScore === 10 && BLITZ_REC.bestStreak === 3`), true, 'stale /api/progress must not overwrite switched profile BLITZ_REC');

  // Case 2: persistRepertoireToDisk() ignores {ok:true} if PROFILE_ID switched mid-flight
  env.eval(`
    DISK_MODE = true;
    PROFILE_ID = 'nara';
    PATCHES = { added: [{ id: 'p_keep', gid: 'sc', n: 'Keep', m: '1.e4 e5' }], updated: {}, removed: [], groups: [] };
  `);
  const pRepRace = env.eval(`persistRepertoireToDisk()`);
  env.eval(`PROFILE_ID = 'yatta';`);
  repDef.resolve({ ok: true, json: async () => ({ ok: true }) });
  const repRes = await pRepRace;
  assert.strictEqual(repRes, false, 'persistRepertoireToDisk must return false after profile switch');
  assert.strictEqual(env.eval(`PATCHES.added.length === 1 && PATCHES.added[0].id === 'p_keep'`), true, 'switched profile PATCHES must not be wiped');

  // Case 3: same-profile initDiskSync sanitizes disk.notes & disk.blitz
  pingDef = mkDeferred(); progDef = mkDeferred();
  env.eval(`
    PROFILE_ID = 'nara';
    ST = {}; NOTES = {}; BLITZ_REC = { bestScore: 5, bestStreak: 2 };
  `);
  const pSyncSan = env.eval(`initDiskSync()`);
  pingDef.resolve({ ok: true, json: async () => ({ ok: true }) });
  await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
  progDef.resolve({
    ok: true,
    json: async () => ({
      st: { [res.l0Id]: { state: 'review', reps: 3, ivl: 6, S: 6, D: 5, ease: 2.5, due: res.now + 86400000, lastRev: res.now, lapses: 0, s: 2, seen: 1 } },
      notes: JSON.parse('{"__proto__":"pwn","toString":"bad","okNote":"good"}'),
      blitz: { bestScore: 'abc', bestStreak: 7 }
    })
  });
  await pSyncSan;
  assert.strictEqual(env.eval(`({}).pwn === undefined && !Object.prototype.hasOwnProperty.call(NOTES, '__proto__') && !Object.prototype.hasOwnProperty.call(NOTES, 'toString') && NOTES.okNote === 'good'`), true, 'disk.notes must be sanitized');
  assert.strictEqual(env.eval(`BLITZ_REC.bestScore === 5 && BLITZ_REC.bestStreak === 7`), true, 'disk.blitz must sanitize non-finite/non-numeric bestScore while keeping valid bestStreak');
});

test('Iter 1 SRS-08..SRS-13: REPLACE/reset/forceReset cleanup, GAME_SCAN refresh, empty queue goal, backward clock skew, extPending caps, override guards & nowOpt', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    const core = ALL.filter(isQueueLine);
    const l0 = core[0];
    const now = Date.now();
    const pk0 = l0.keys[0];

    // SRS-08a: applySavePayload() REPLACE clears retry/spot/finish/runUndo/misclick/restart + refreshes GAME_SCAN when GAME_CACHE has games
    const scLapLine = ALL.find(l => l.id === 'sc_potter_bb4') || l0;
    ST = { [l0.id]: { state:'review', reps:5, ivl:10, S:10, D:5, ease:2.5, due: now + DAY, lastRev: now - DAY, lapses:0, s:3, seen:1 },
           [scLapLine.id]: { state:'review', reps:5, ivl:10, S:10, D:5, ease:2.5, due: now + DAY, lastRev: now - 3*DAY, lapses:0, s:3, seen:1 } };
    S.retryQ = [l0.id]; S.retryPly = { [l0.id]: 2 }; S.retryLeft = { [l0.id]: 1 };
    S.spotOnly = new Set([l0.id]); S.spotDrill = true; S.spotQueue = [{ line: l0, ply: 0, key: pk0 }]; S.spotCur = S.spotQueue[0];
    S.lastFinish = { line: l0 }; S.runUndo = { snap: 1 }; S.misclickSnap = { snap: 1 }; S.restartArmedUntil = now + 5000;
    const gObj = { id: 'g_srs08', ts: now - 2*DAY, side: 'w', speed: 'rapid', rated: true, oppElo: 1200, score: 0, initSec: 600, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb4+','c3','Be7','Bd3','Nf6'], clk: null };
    GAME_CACHE = { user: 'nara', games: [gObj], newestTs: gObj.ts };
    recomputeGameScan();
    const hadUnresolvedBefore = !!GAME_SCAN && GAME_SCAN.lapses.size > 0 && [...GAME_SCAN.lapses.values()].some(e => !e.resolved);
    const origConfirm = window.confirm;
    let cCall = 0;
    window.confirm = () => { cCall++; return cCall === 2; }; // Cancel MERGE -> OK REPLACE
    const repPayload = JSON.stringify({ st: {
      [l0.id]: { state:'review', reps:6, ivl:12, S:12, D:5, ease:2.5, due: now + 5*DAY, lastRev: now - 1000, lapses:0, s:4, seen:1 },
      [scLapLine.id]: { state:'review', reps:6, ivl:12, S:12, D:5, ease:2.5, due: now + 5*DAY, lastRev: now - 1000, lapses:0, s:4, seen:1 }
    } });
    let repOk = false;
    try { repOk = await applySavePayload(repPayload); } finally { window.confirm = origConfirm; }
    const replaceClearedOk = repOk && S.retryQ.length === 0 && Object.keys(S.retryPly).length === 0 &&
      Object.keys(S.retryLeft).length === 0 && S.spotOnly.size === 0 && S.spotDrill === false &&
      S.spotQueue.length === 0 && S.spotCur === null && S.lastFinish === null &&
      S.misclickSnap === null && S.restartArmedUntil === 0;
    const scanRefreshedOnReplace = hadUnresolvedBefore && !!GAME_SCAN && GAME_SCAN.lapses.size > 0 && [...GAME_SCAN.lapses.values()].every(e => e.resolved === true);
    GAME_CACHE = { user: '', games: [], newestTs: 0 };

    // Also test synthetic GAME_SCAN refresh via refreshLiveScanResolution() on MERGE (updatePatches=false)
    GAME_SCAN = {
      lapses: new Map([[l0.side + '|' + pk0, { key: l0.side + '|' + pk0, pk: pk0, k: 2, count: 1, lastTs: now - 2*DAY, line: l0, lines: [l0], resolved: false }]]),
      hesitations: new Map(),
      unseenByLineId: new Map()
    };
    window.confirm = () => true; // MERGE
    try {
      await applySavePayload(JSON.stringify({ st: { [l0.id]: { state:'review', reps:7, ivl:14, S:14, D:5, ease:2.5, due: now + 6*DAY, lastRev: now - 500, modTs: now - 500, lapses:0, s:5, seen:1 } } }));
    } finally { window.confirm = origConfirm; }
    const scanRefreshedOnMerge = !!GAME_SCAN && GAME_SCAN.lapses.get(l0.side + '|' + pk0).resolved === true;

    // SRS-08b: resetAllSrsData() clears spot/finish/runUndo/newDay/GAME_SCAN
    S.spotDrill = true; S.spotQueue = [{}]; S.spotCur = {}; S.lastFinish = {}; S.runUndo = {}; S.misclickSnap = {}; S.restartArmedUntil = now + 5000;
    localStorage.setItem(pKey('newDay'), JSON.stringify({ date: localDayKey(), count: 3 }));
    DIRTY_STORE.add('newDay');
    window.confirm = () => true;
    try { resetAllSrsData(); } finally { window.confirm = origConfirm; }
    const resetClearedOk = S.spotDrill === false && S.spotQueue.length === 0 && S.spotCur === null &&
      S.lastFinish === null && S.misclickSnap === null && S.restartArmedUntil === 0 &&
      localStorage.getItem(pKey('newDay')) === null && !DIRTY_STORE.has('newDay') &&
      !!GAME_SCAN && GAME_SCAN.lapses.get(l0.side + '|' + pk0).resolved === false;
    GAME_SCAN = null;

    // SRS-08c: syncSrsOnLineMoveChange(..., true) removes id from retryQ/retryPly/retryLeft/spotOnly
    ST[l0.id] = { state:'review', reps:3, ivl:5, S:5, D:5, lastRev: now - DAY };
    S.retryQ = [l0.id, 'other']; S.retryPly = { [l0.id]: 4, other: 2 }; S.retryLeft = { [l0.id]: 1, other: 1 };
    S.spotOnly = new Set([l0.id, 'other']);
    const syncRes = syncSrsOnLineMoveChange(l0.id, l0.m, '1.e4 c5', true);
    const forceResetClearedOk = syncRes === 'reset' && !ST[l0.id] && !S.retryQ.includes(l0.id) && S.retryQ.includes('other') &&
      S.retryPly[l0.id] === undefined && S.retryLeft[l0.id] === undefined && !S.spotOnly.has(l0.id) && S.spotOnly.has('other');

    // SRS-09: checkDailyGoal() on empty queue (0/0) must NOT increment streak
    const savedALL = ALL;
    let emptyGoalOk = false;
    try {
      ALL = [];
      DAILY_STAT = { day:'', streak:0, lastGoalDay:'', bypassDay:'', bonusDay:'', bonusNew:0, snap:null, avgSec:50 };
      const dp0 = dailyProgress(now);
      const cg0 = checkDailyGoal();
      emptyGoalOk = dp0.target === 0 && dp0.left === 0 && cg0 === false && DAILY_STAT.streak === 0 && DAILY_STAT.lastGoalDay === '';
    } finally {
      ALL = savedALL;
    }

    // SRS-10: backward clock skew (now < r.learnTs) must NOT trap warmup: true
    ST[l0.id] = { state:'learning', reps:1, ivl:10/1440, S:0, D:5, due: now - 1000, lastRev: now - DAY, lapses:0, s:0, seen:1, warmupPending:1, learnTs: now + 60000 };
    const skewLearn = gradeAnki(l0, 'good', { now });
    ST[l0.id] = { state:'relearning', reps:3, ivl:10/1440, S:2, D:6, due: now - 1000, lastRev: now - DAY, lapses:1, s:0, seen:1, warmupPending:1, learnTs: now + 60000, prevIvl:10 };
    const skewRelearn = gradeAnki(l0, 'good', { now });
    ST[l0.id] = { state:'review', reps:4, ivl:12, S:12, D:5, due: now - 1000, lastRev: now - 13*DAY, lapses:0, s:3, seen:1, warmupPending:1, extPending:1, learnTs: now + 60000 };
    const skewExt = gradeAnki(l0, 'good', { now });
    ST[l0.id] = { state:'review', reps:4, ivl:12, S:12, D:5, due: now - 1000, lastRev: now - 13*DAY, lapses:0, s:3, seen:1, learnTs: now + 60000 };
    const skewRev = gradeAnki(l0, 'good', { now });
    const clockSkewOk = !skewLearn.warmup && !skewRelearn.warmup && !skewExt.warmup && !skewRev.warmup;

    // SRS-11: extPending review clamps S <= maxIvl*2 and ivl <= maxIvl on good and hard
    const maxIvl = S.anki.maxIvl || 180;
    ST[l0.id] = { state:'review', reps:8, ivl:9999, S:9999, D:5, due: now - 1000, lastRev: now - 100*DAY, lapses:0, s:5, seen:1, extPending:1, learnTs: now - 10*MIN };
    const extCapGood = gradeAnki(l0, 'good', { now });
    ST[l0.id] = { state:'review', reps:8, ivl:9999, S:9999, D:5, due: now - 1000, lastRev: now - 100*DAY, lapses:0, s:5, seen:1, extPending:1, learnTs: now - 10*MIN };
    const extCapHard = gradeAnki(l0, 'hard', { now });
    const extCapOk = extCapGood.S <= maxIvl * 2 && extCapGood.ivl <= maxIvl && extCapHard.S <= maxIvl * 2 && extCapHard.ivl <= maxIvl;

    // SRS-12: before.seen, overrideLastGrade('easy') lapses-- guard on extPending, overrideLastGrade('shaky') extFromPly cleanup
    ST[l0.id] = { state:'new', reps:0, ivl:0, S:0, D:5, due:0, lastRev:0, lapses:0, s:0, seen:0 };
    const gUnseen = gradeAnki(l0, 'good', { now });
    const seenCapturedZero = gUnseen.before.seen === 0;
    ST[l0.id] = { state:'review', reps:6, ivl:10, S:10, D:5, ease:2.5, due: now - DAY, lastRev: now - 11*DAY, lapses:8, leech:1, s:3, seen:1, extPending:1, extFromPly:6 };
    const gExt = gradeAnki(l0, 'good', { now });
    S.lastFinish = { mode:'drill', line:l0, before:gExt.before, res:gExt, q:'good', revlogIdx:-1 };
    overrideLastGrade('easy', { now });
    const extLapsesGuarded = ST[l0.id].lapses === 8 && ST[l0.id].leech === 1;
    // overrideLastGrade('shaky') clears extFromPly when NOT b.extPending
    ST[l0.id] = { state:'review', reps:6, ivl:10, S:10, D:5, ease:2.5, due: now - DAY, lastRev: now - 11*DAY, lapses:1, s:3, seen:1, extFromPly:6 };
    const gNoExt = gradeAnki(l0, 'good', { now });
    S.lastFinish = { mode:'drill', line:l0, before:gNoExt.before, res:gNoExt, q:'good', revlogIdx:-1 };
    overrideLastGrade('shaky', { now });
    const extFromPlyCleared = ST[l0.id].extFromPly === undefined;
    // overrideLastGrade('shaky') keeps extFromPly when b.state==='review' && b.extPending
    ST[l0.id] = { state:'review', reps:6, ivl:10, S:10, D:5, ease:2.5, due: now - DAY, lastRev: now - 11*DAY, lapses:1, s:3, seen:1, extPending:1, extFromPly:6 };
    const gWithExt = gradeAnki(l0, 'good', { now });
    S.lastFinish = { mode:'drill', line:l0, before:gWithExt.before, res:gWithExt, q:'good', revlogIdx:-1 };
    overrideLastGrade('shaky', { now });
    const extFromPlyKept = ST[l0.id].extFromPly === 6;

    // SRS-13: nowOpt threading across 4 AM boundary + renderDailyBar < nextStudyDayStart(nowBar)
    const after4am = new Date(2026, 11, 28, 6, 0, 0).getTime();
    const before4am = new Date(2026, 11, 28, 2, 0, 0).getTime();
    const realNowFn = Date.now;
    let nowOptOk = false;
    try {
      Date.now = () => after4am;
      DAILY_STAT = { day:'', streak:0, lastGoalDay:'', bypassDay:'', bonusDay: localDayKey(new Date(before4am)), bonusNew: 3, snap: null, avgSec: 50 };
      const capOldDay = effectiveNewCap(before4am);
      const capNewDay = effectiveNewCap(after4am);
      dailyProgress(before4am);
      const snapDayOld = DAILY_STAT.day === localDayKey(new Date(before4am));
      nowOptOk = capOldDay === capNewDay + 3 && snapDayOld;
      // renderDailyBar excludes future REVLOG entry >= nextStudyDayStart(nowBar)
      S.tab = 0; S.sandbox = false; S.mode = 'drill';
      REVLOG = [{ ts: nextStudyDayStart(after4am) + 60000, id: l0.id, gid: l0.gid, q: 'good' }];
      renderDailyBar();
      const dbHtml = $('dailyBar').innerHTML || '';
      nowOptOk = nowOptOk && !/1 drilled/.test(dbHtml);
    } finally {
      Date.now = realNowFn;
    }

    return {
      replaceClearedOk, scanRefreshedOnReplace, scanRefreshedOnMerge, resetClearedOk, forceResetClearedOk,
      emptyGoalOk, clockSkewOk, extCapOk,
      seenCapturedZero, extLapsesGuarded, extFromPlyCleared, extFromPlyKept,
      nowOptOk
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'SRS-08..13 failed: ' + k));
});

test('Iter 1 DRILL-01..05 & DRILL-11..14: ungradedReplay guard, intra-batch conflict preview & apply demotion, invalid tier/remove, PGN canon, enterSandbox & promo cleanup', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    const now = Date.now();
    const sc3d6 = ALL.find(l => l.id === 'sc_3d6');
    const ph3nc6 = ALL.find(l => l.id === 'ph_3nc6');

    // DRILL-01: canAutoSwitch suppressed during S.ungradedReplay (due Core line keeps FSRS credit)
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 };
    const divPly = 6;
    const altMv = ph3nc6.moves[divPly];
    ST[sc3d6.id] = { state:'review', reps:4, ivl:10, S:10, D:5, ease:2.5, due: now - DAY, lastRev: now - 11*DAY, lapses:0, s:2, seen:1 };
    ST[ph3nc6.id] = { state:'review', reps:5, ivl:14, S:14, D:4.8, ease:2.5, due: now - DAY, lastRev: now - 15*DAY, lapses:0, s:4, seen:1 };
    S.sel = 'random'; S.mode = 'drill'; S.intro = false; S.extIntro = false; S.ungradedReplay = true; S.done = false; S.graded = false; S.altBranch = null; S.hideName = false;
    S.line = sc3d6; S.ply = divPly; S.pos = startPos();
    for (let p = 0; p < divPly; p++) S.pos = makeMove(S.pos, sc3d6.moves[p]);
    attemptMove(altMv.from, altMv.to, altMv.promo);
    const drill01Ok = S.line.id === sc3d6.id && !!S.altBranch && S.altBranch.line.id === ph3nc6.id;

    // DRILL-02 & DRILL-03: validateAIPatch intra-batch conflict warning + invalid update[].t & remove[]
    const vBad = validateAIPatch(JSON.stringify({
      update: [{ id: sc3d6.id, t: 'bogus_tier' }],
      remove: [{ foo: 'bar' }, '', 'nonexistent_id_xyz']
    }));
    const drill03PreviewOk = vBad.errs.some(e => /bogus_tier/.test(e)) &&
      vBad.errs.some(e => /Remove #1/.test(e)) &&
      vBad.errs.some(e => /Remove #2/.test(e)) &&
      vBad.warns.some(w => /nonexistent_id_xyz/.test(w) && /not found/i.test(w));

    const vBatch = validateAIPatch(JSON.stringify({
      add: [
        { id: 'ib_swap_a', gid: 'sc', n: 'Swap A', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Bg5' },
        { id: 'ib_swap_b', gid: 'sc', n: 'Swap B', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Be2' }
      ]
    }));
    const drill02PreviewOk = vBatch.errs.length === 0 &&
      vBatch.patch.add[0]._conflict && vBatch.patch.add[1]._conflict &&
      !!vBatch.patch.add[1]._conflict.batchConflict &&
      vBatch.warns.some(w => /Intra-batch Core conflict/.test(w));

    // Apply-time intra-batch conflict check in aiApplyBtn (both set to swap -> 1st core, 2nd alt) + invalid remove[] skipped
    vBatch.patch.add[0]._res = 'swap';
    vBatch.patch.add[1]._res = 'swap';
    vBatch.patch.remove = [{ bad: 1 }, 'does_not_exist'];
    PATCHES = { added: [], updated: {}, removed: [], groups: [] };
    PENDING_AI_PATCH = vBatch.patch;
    $('aiApplyBtn').click();
    await Promise.resolve(); await Promise.resolve();
    const aAfter = PATCHES.added.find(x => x.id === 'ib_swap_a');
    const bAfter = PATCHES.added.find(x => x.id === 'ib_swap_b');
    const drill02AiApplyOk = !!aAfter && aAfter.t === 'core' && !!bAfter && bAfter.t === 'alt' && PATCHES.removed.length === 0;

    // Apply-time intra-batch conflict check in aiApplyBtn for update[] (both set to swap -> 1st core, 2nd alt)
    PROFILE_TIERS = {};
    PATCHES = {
      added: [
        { id: 'ib_upd_a', gid: 'sc', n: 'Upd A', m: '1.e4 e5 2.Nf3 Nc6 3.h3', t: 'alt' },
        { id: 'ib_upd_b', gid: 'sc', n: 'Upd B', m: '1.e4 e5 2.Nf3 Nc6 3.a3', t: 'alt' }
      ],
      updated: {}, removed: [], groups: []
    };
    rebuildRepertoire();
    const vUpdBatch = validateAIPatch(JSON.stringify({
      update: [
        { id: 'ib_upd_a', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Bg5', t: 'core' },
        { id: 'ib_upd_b', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Be2', t: 'core' }
      ]
    }));
    const drill02UpdPreviewOk = vUpdBatch.errs.length === 0 &&
      vUpdBatch.patch.update[0]._conflict && vUpdBatch.patch.update[1]._conflict &&
      !!vUpdBatch.patch.update[1]._conflict.batchConflict;
    vUpdBatch.patch.update[0]._res = 'swap';
    vUpdBatch.patch.update[1]._res = 'swap';
    PENDING_AI_PATCH = vUpdBatch.patch;
    $('aiApplyBtn').click();
    await Promise.resolve(); await Promise.resolve();
    const uAfterA = PATCHES.added.find(x => x.id === 'ib_upd_a');
    const uAfterB = PATCHES.added.find(x => x.id === 'ib_upd_b');
    const drill02AiUpdApplyOk = drill02UpdPreviewOk && !!uAfterA && uAfterA.t === 'core' && !!uAfterB && uAfterB.t === 'alt';

    // Apply-time intra-batch conflict check in pgnImportBtn (both set to swap -> 1st core, 2nd alt)
    PATCHES = { added: [], updated: {}, removed: [], groups: [] };
    rebuildRepertoire();
    PARSED_PGN = [
      { checked: true, res: 'swap', conflict: vBatch.patch.add[0]._conflict, line: { id: 'pgn_swap_a', gid: 'sc', n: 'PGN A', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Bg5', t: 'core' } },
      { checked: true, res: 'swap', conflict: vBatch.patch.add[1]._conflict, line: { id: 'pgn_swap_b', gid: 'sc', n: 'PGN B', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nc3 Bb4 6.Be2', t: 'core' } }
    ];
    $('pgnImportBtn').click();
    await Promise.resolve(); await Promise.resolve();
    const pa = PATCHES.added.find(x => x.id === 'pgn_swap_a');
    const pb = PATCHES.added.find(x => x.id === 'pgn_swap_b');
    const drill02PgnApplyOk = !!pa && pa.t === 'core' && !!pb && pb.t === 'alt';
    PATCHES = { added: [], updated: {}, removed: [], groups: [] };
    PROFILE_TIERS = {};
    rebuildRepertoire();

    // DRILL-04: parsePgnStudy canonicalizes 0-0, 0-0-0, e8Q and dedupes 0-0 vs O-O
    const pgnCast = '[Event "C"]\\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. 0-0 Nf6\\n\\n[Event "C2"]\\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. O-O Nf6';
    const rCast = parsePgnStudy(pgnCast, 'sc', {});
    const pgnLong = '[Event "L"]\\n1. d4 d5 2. Bf4 Nc6 3. Nc3 Bf5 4. Qd2 e6 5. 0-0-0';
    const rLong = parsePgnStudy(pgnLong, 'sc', {});
    const pgnPromo = '[Event "P"]\\n1. e4 d5 2. exd5 c6 3. dxc6 Nf6 4. cxb7 g6 5. bxa8Q';
    const rPromo = parsePgnStudy(pgnPromo, 'sc', {});
    const drill04Ok = rCast.results.length === 1 && /4\\.O-O\\b/.test(rCast.results[0].line.m) &&
      rLong.results.length === 1 && /5\\.0-0-0/.test(rLong.results[0].line.m) === false && /5\\.O-O-O\\b/.test(rLong.results[0].line.m) &&
      rPromo.results.length === 1 && /5\\.bxa8=Q/.test(rPromo.results[0].line.m);
    // Also dedupe 0-0 against an existing O-O line in g.ok
    const scDataGrp = DATA.find(g => g.id === 'sc');
    const tmpExistOO = { id: 'tmp_exist_oo', n: 'Exist OO', m: '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5 4.O-O' };
    scDataGrp.lines.push(tmpExistOO);
    let drill04ExistDedupe = false;
    try {
      rebuildRepertoire();
      const rDup = parsePgnStudy('[Event "Dup"]\\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Bc5 4. 0-0', 'sc', {});
      drill04ExistDedupe = rDup.results.length === 0;
    } finally {
      const idx = scDataGrp.lines.indexOf(tmpExistOO);
      if (idx >= 0) scDataGrp.lines.splice(idx, 1);
      rebuildRepertoire();
    }

    // DRILL-05 & DRILL-13: enterSandbox clears misclickSnap/Timer/restartArmedUntil & sets usedHint mid-drill when !userTurn()
    S.sandbox = false; S.mode = 'drill'; S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.spotDrill = false; S.ungradedReplay = false;
    S.line = sc3d6; S.ply = 1; S.pos = makeMove(startPos(), sc3d6.moves[0]); // Black to move on White line => !userTurn()
    S.usedHint = false; S.plyHinted = new Set();
    S.misclickSnap = { fake: 1 }; S.misclickTimer = 12345; S.restartArmedUntil = now + 10000;
    enterSandbox(false);
    const drill05Ok = S.misclickSnap === null && S.misclickTimer === 0 && S.restartArmedUntil === 0;
    const drill13Ok = S.usedHint === true && S.plyHinted.size === 0;

    // DRILL-14: #promoModal removed by exitSandbox() and startLine()
    let promoRemovedExit = false, promoRemovedStart = false;
    const pm = $('promoModal');
    pm.remove = () => { promoRemovedExit = true; };
    exitSandbox(true);
    pm.remove = () => { promoRemovedStart = true; };
    startLine(true);

    // DRILL-11: transposed switch resets misclickUsed/startReason/spot in auto-switch AND #switchBranchBtn
    S.mode = 'drill'; S.sel = 'random'; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.done = false; S.graded = false;
    S.line = sc3d6; S.ply = divPly; S.pos = startPos();
    for (let p = 0; p < divPly; p++) S.pos = makeMove(S.pos, sc3d6.moves[p]);
    S.misclickUsed = true; S.startReason = 'due'; S.spot = true;
    S.altBranch = { line: ph3nc6, move: altMv, nextPly: divPly + 1, transposed: true };
    render();
    $('switchBranchBtn').onclick();
    const drill11BtnOk = S.misclickUsed === false && S.startReason === '' && S.spot === false;
    // Transposed auto-switch via attemptMove
    const origAltLine = altLine;
    ST[ph3nc6.id] = { state:'review', reps:5, ivl:14, S:14, D:4.8, ease:2.5, due: now - DAY, lastRev: now - 15*DAY, lapses:0, s:4, seen:1 };
    altLine = () => ({ line: ph3nc6, move: altMv, nextPly: divPly + 1, transposed: true });
    let drill11AutoOk = false;
    try {
      S.tab = TABS.length - 1; S.filt = 'all';
      S.mode = 'drill'; S.sel = 'random'; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.done = false; S.graded = false;
      S.line = sc3d6; S.ply = divPly; S.pos = startPos();
      for (let p = 0; p < divPly; p++) S.pos = makeMove(S.pos, sc3d6.moves[p]);
      S.misclickUsed = true; S.startReason = 'due'; S.spot = true; S.hideName = true;
      attemptMove(altMv.from, altMv.to, altMv.promo);
      drill11AutoOk = S.line.id === ph3nc6.id && S.misclickUsed === false && S.startReason === '' && S.spot === false;
    } finally {
      S.tab = 0; S.filt = 'core';
      altLine = origAltLine;
    }

    // DRILL-12: startLine(true) clears per-run flags when pickLine() returns null
    const origPick = pickLine;
    pickLine = () => null;
    let drill12Ok = false;
    try {
      S.sel = 'random'; S.altBranch = { fake: 1 }; S.intro = true; S.extIntro = true; S.ungradedReplay = true;
      S.plyFailCnt = { 0: 2 }; S.plyHintLevel = { 0: 1 }; S.runUndo = { x: 1 }; S.startReason = 'stale';
      S.lastWrong = { ply: 0 }; S.firstWrong = { ply: 0 };
      startLine(true);
      drill12Ok = S.line === null && S.altBranch === null && S.intro === false && S.extIntro === false &&
        S.ungradedReplay === false && Object.keys(S.plyFailCnt).length === 0 && Object.keys(S.plyHintLevel).length === 0 &&
        S.runUndo === null && S.startReason === '' && S.lastWrong === null && S.firstWrong === null;
    } finally {
      pickLine = origPick;
    }

    return {
      drill01Ok, drill03PreviewOk, drill02PreviewOk, drill02AiApplyOk, drill02AiUpdApplyOk, drill02PgnApplyOk,
      drill04Ok, drill04ExistDedupe, drill05Ok, drill13Ok, promoRemovedExit, promoRemovedStart,
      drill11BtnOk, drill11AutoOk, drill12Ok
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'DRILL-01..05/11..14 failed: ' + k));
});

test('Iter 1 DRILL-06..10, DRILL-15, UI-13 & UI-22: escHtml conflicts, data-rq safe selector, .rm-grp.is-exp, parseFEN/inCheck, stray ), engine & importRepertoirePack', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    // DRILL-08: parseFEN rank/piece/ep & inCheck missing king
    const fenOk = !!parseFEN('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1');
    const fenShortRank = parseFEN('8/8/8/8/8/8/8/4 w - - 0 1') === null;
    const fenLongRank = parseFEN('9/8/8/8/8/8/8/8 w - - 0 1') === null;
    const fenZero = parseFEN('0/8/8/8/8/8/8/8 w - - 0 1') === null;
    const fenBadPiece = parseFEN('X7/8/8/8/8/8/8/8 w - - 0 1') === null;
    const fenBadEp = parseFEN('8/8/8/8/8/8/8/4K2k w - z9 0 1') === null;
    const fenBadEpRank = parseFEN('8/8/8/8/8/8/8/4K2k w - e3 0 1') === null;
    const fenNoEpPawn = parseFEN('8/8/8/8/8/8/8/4K2k w - e6 0 1') === null;
    const fenGoodEp = parseFEN('8/8/8/4p3/8/8/8/4K2k w - e6 0 1');
    const fenNoKingNull = parseFEN('8/8/8/8/8/8/8/7R b - - 0 1') === null;
    const noKingBoard = new Array(64).fill(null);
    noKingBoard[sqi('h1')] = 'R';
    const noKingNotInCheck = inCheck({ b: noKingBoard, turn: 'b', cr: { K: 0, Q: 0, k: 0, q: 0 }, ep: -1 }, 'b') === false;
    const drill08Ok = fenOk && fenShortRank && fenLongRank && fenZero && fenBadPiece &&
      fenBadEp && fenBadEpRank && fenNoEpPawn && fenGoodEp && fenGoodEp.ep === sqi('e6') && fenNoKingNull && noKingNotInCheck;

    // DRILL-09: stray ')' at depth 0 keeps trailing moves
    const tree = parsePgnTree(tokenizePgnBody('1. e4 e5 ) 2. Nf3 Nc6'));
    const walkMain = (n) => { const out = []; let c = n; while (c.children && c.children.length) { c = c.children[0]; out.push(c.san); } return out; };
    const mainSans = walkMain(tree);
    const drill09Ok = mainSans.join(' ') === 'e4 e5 Nf3 Nc6';

    // DRILL-10: uciToMove invalid promo & onSfLine lowerbound/upperbound/-M0/cp -0
    const promoPos = parseFEN('k7/4P3/8/8/8/8/8/4K3 w - - 0 1');
    const badPromoK = uciToMove(promoPos, 'e7e8k') === null;
    const goodPromoN = uciToMove(promoPos, 'e7e8n');
    const nonPromoSuffix = uciToMove(startPos(), 'e2e4q') === null;
    const engPos = parseFEN('k7/8/8/8/8/8/8/4K3 w - - 0 1');
    S.sandbox = true; S.sbEngineOn = true; S.sbSpar = false; S.sbBasePos = engPos; S.sbBasePly = 0; S.sbHist = []; S.sbPly = 0;
    SF_FEN = toFEN(engPos, 0);
    SF_SEARCH_ID = 1; SF_ACTIVE_ID = 1;
    SF_PV_MAP = {};
    SF_PV_DEPTH = 0;
    onSfLine('info depth 10 multipv 1 score cp 250 lowerbound pv e1e2');
    onSfLine('info depth 10 multipv 1 score cp -250 upperbound pv e1e2');
    const ignoredBounds = Object.keys(SF_PV_MAP).length === 0;
    onSfLine('info depth 10 multipv 1 score mate -0 pv e1e2');
    const mateZeroFmt = $('engScore').textContent === '-M0' && $('engFill').style.width === '4%';
    onSfLine('info depth 10 multipv 1 score cp -0 pv e1e2');
    const cpZeroFmt = $('engScore').textContent === '+0.00' && SF_PV_MAP[1] && SF_PV_MAP[1].val === 0;
    S.sandbox = false;
    const drill10Ok = badPromoK && !!goodPromoN && goodPromoN.promo === 'N' && nonPromoSuffix && ignoredBounds && mateZeroFmt && cpZeroFmt;

    // DRILL-06 & UI-13: escHtml(c.sanA/sanB) and .rm-grp.is-exp when expanded
    const origFindCf = findActiveConflicts;
    findActiveConflicts = () => ({
      conflicts: [{ ply: 0, sanA: '<img src=x>', sanB: '"bad"', a: { group: 'G1' }, b: { group: 'G2' } }],
      conflictGids: new Set(['sc'])
    });
    REP_UI.expanded.add('sc');
    let drill06Ok = false, ui13Ok = false;
    try {
      renderRepCustomizer();
      const warnHtml = $('repWarn').innerHTML || '';
      drill06Ok = warnHtml.includes('&lt;img src=x&gt;') && warnHtml.includes('&quot;bad&quot;') && !warnHtml.includes('<img src=x>');
      const bodyHtml = $('repBody').innerHTML || '';
      ui13Ok = /class="rm-grp[^"]*\\bis-exp\\b/.test(bodyHtml);
    } finally {
      findActiveConflicts = origFindCf;
      REP_UI.expanded.delete('sc');
    }

    // DRILL-07 / UI-22: [data-rq] oninput matches special chars via querySelectorAll loop without calling body.querySelector
    let rqFocused = false;
    const oddGid = 'g"][x';
    const rqInp = document.createElement('input');
    rqInp.dataset = { rq: oddGid }; rqInp.value = 'test'; rqInp.selectionStart = 4;
    rqInp.focus = () => { rqFocused = true; };
    rqInp.setSelectionRange = () => {};
    const repBody = $('repBody');
    const origBodyQs = repBody.querySelector;
    const origBodyQsa = repBody.querySelectorAll;
    let bodyQsCalled = false;
    repBody.querySelector = () => { bodyQsCalled = true; throw new Error('raw querySelector must not be called'); };
    repBody.querySelectorAll = (sel) => sel === '[data-rq]' ? [rqInp] : [];
    let drill07Ok = false;
    try {
      renderRepCustomizer();
      rqInp.oninput();
      drill07Ok = rqFocused === true && bodyQsCalled === false;
    } finally {
      repBody.querySelector = origBodyQs;
      repBody.querySelectorAll = origBodyQsa;
    }

    // DRILL-15: importRepertoirePack validation + cross-group move of existing DATA line
    const badPacks = [
      JSON.stringify({ type: 'nara-repertoire-pack', groups: [{ id: '__proto__', name: 'Bad', side: 'w', lines: [] }] }),
      JSON.stringify({ type: 'nara-repertoire-pack', groups: [{ id: 'sc', lines: [{ id: '__proto__', n: 'X', m: '1.e4 e5' }] }] }),
      JSON.stringify({ type: 'nara-repertoire-pack', groups: [{ id: 'sc', lines: [{ id: 'ok1', n: '', m: '1.e4 e5' }] }] }),
      JSON.stringify({ type: 'nara-repertoire-pack', groups: [{ id: 'sc', lines: [{ id: 'ok1', n: 'X', m: '' }] }] }),
      JSON.stringify({ type: 'nara-repertoire-pack', groups: [{ id: 'sc', lines: [{ id: 'ok1', n: 'X', m: '1.e4 e5', t: 'bogus' }] }] }),
      JSON.stringify({ type: 'nara-repertoire-pack', groups: [{ id: 'sc', lines: [{ id: 'ok1', n: 'X', m: '1.e4 e5', k: 'z' }] }] }),
      '{"type":"nara-repertoire-pack","groups":[{"id":"sc","lines":[{"id":"ok1","n":"X","m":"1.e4 e5","__proto__":{"p":1}}]}]}',
      '{"type":"nara-repertoire-pack","groups":[{"id":"sc","lines":[{"id":"ok1","n":"X","m":"1.e4 e5","c":{"__proto__":"bad"}}]}]}'
    ];
    let badPackRejects = 0;
    for (const bp of badPacks) {
      try { await importRepertoirePack(bp); } catch (e) { badPackRejects++; }
    }
    const scLine = DATA.find(g => g.id === 'sc').lines[0];
    const targetGrp = DATA.find(g => g.id !== 'sc' && g.side === 'w');
    PATCHES = { added: [], updated: {}, removed: [], groups: [] };
    const movePack = JSON.stringify({
      type: 'nara-repertoire-pack',
      groups: [{ id: targetGrp.id, lines: [{ id: scLine.id, n: scLine.n, m: scLine.m }] }]
    });
    await importRepertoirePack(movePack);
    const movedOk = PATCHES.removed.includes(scLine.id) && PATCHES.added.some(a => a.id === scLine.id && a.gid === targetGrp.id);
    PATCHES = { added: [], updated: {}, removed: [], groups: [] };
    rebuildRepertoire();
    const drill15Ok = badPackRejects === badPacks.length && movedOk && ({}).p === undefined;

    return { drill08Ok, drill09Ok, drill10Ok, drill06Ok, ui13Ok, drill07Ok, drill15Ok };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'DRILL-06..10/15/UI-13/22 failed: ' + k));
});

test('Iter 1 UI-01, UI-08, UI-09, UI-11, UI-18 & CSS/HTML hygiene: null POS_ERR.moves, keydown guards, filterPanel timer pause, filterTogBtn ordering/focus & unmasked overflow-x', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const core = ALL.filter(isQueueLine);
    const l0 = core[0];
    const now = Date.now();
    const pk0 = l0.side === 'w' ? l0.keys[0] : l0.keys[1];

    // UI-01: buildWrongMovesHtml, render, and collectMistakes (#statsPanel) survive null inside POS_ERR[pk].moves
    POS_ERR = { _migrated: 1, [pk0]: { streak: 0, lastOk: 0, moves: { e4: null, a3: { cnt: 2, last: now - 1000, first: now - 2000 } } } };
    S.line = l0; S.hideName = false; S.done = false; S.mode = 'drill'; S.sandbox = false;
    const wmHtml = buildWrongMovesHtml(l0, recOf(l0));
    render();
    const subHtml = $('submeta').innerHTML || '';
    $('statsPanel').style.display = 'none';
    $('statsTogBtn').click();
    const stHtml = $('statsPanel').innerHTML || '';
    $('statsPanel').style.display = 'none';
    const ui01Ok = wmHtml.includes('a3') && !wmHtml.includes('null') && subHtml.includes('a3') && !subHtml.includes('null') && stHtml.includes('a3');

    // UI-18 & UI-11: filterTogBtn sets filterPanel.display='block' BEFORE window.__closeTree() and does NOT auto-focus #q
    let qFocused = false;
    $('q').focus = () => { qFocused = true; };
    let panelDispDuringCloseTree = null;
    const origCloseTree = window.__closeTree;
    window.__closeTree = () => {
      panelDispDuringCloseTree = $('filterPanel').style.display;
      if (origCloseTree) origCloseTree();
      else $('treePanel').style.display = 'none';
    };
    $('filterPanel').style.display = 'none';
    $('treePanel').style.display = 'block';
    $('filterTogBtn').onclick();
    const ui18Ok = panelDispDuringCloseTree === 'block';
    const ui11Ok = qFocused === false;
    $('filterPanel').style.display = 'none';
    $('treePanel').style.display = 'none';
    window.__closeTree = origCloseTree;

    return { ui01Ok, ui18Ok, ui11Ok };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'UI-01/11/18 failed: ' + k));

  // UI-08: global keydown listener bails on open modal/panel/drawer and on Space/Enter from BUTTON/A/INPUT/SELECT/TEXTAREA
  const keydownFns = env.docListeners.get('keydown') || [];
  assert(keydownFns.length >= 1, 'ui.js must register document keydown listener');
  env.eval(`S.done = true; S.graded = true; S.mode = 'drill'; S.sandbox = false; S.recallMode = false;`);
  let advCount = 0;
  env.win.advanceNextLine = () => { advCount++; };
  let prevented = false;
  const fireKey = (key, tagName = 'BODY') => {
    prevented = false;
    const ev = { key, target: { tagName, isContentEditable: false }, ctrlKey: false, metaKey: false, altKey: false, preventDefault() { prevented = true; } };
    keydownFns.forEach(fn => fn(ev));
  };
  env.getEl('profileModal').style.display = 'flex';
  fireKey(' ');
  env.getEl('profileModal').style.display = 'none';
  assert.strictEqual(advCount, 0, 'keydown Space must be ignored while #profileModal is open');

  env.getEl('helpModal').style.display = 'flex';
  fireKey(' ');
  env.getEl('helpModal').style.display = 'none';
  assert.strictEqual(advCount, 0, 'keydown Space must be ignored while #helpModal is open');

  env.getEl('filterPanel').style.display = 'block';
  fireKey('Enter');
  env.getEl('filterPanel').style.display = 'none';
  assert.strictEqual(advCount, 0, 'keydown Enter must be ignored while #filterPanel is open');

  const origDocQs = env.win.document.querySelector;
  env.win.document.querySelector = (sel) => sel === '.drawer.open' ? {} : origDocQs(sel);
  fireKey(' ');
  env.win.document.querySelector = origDocQs;
  assert.strictEqual(advCount, 0, 'keydown Space must be ignored while .drawer.open is present');

  fireKey(' ', 'BUTTON');
  fireKey('Enter', 'A');
  fireKey(' ', 'INPUT');
  fireKey(' ', 'SELECT');
  fireKey(' ', 'TEXTAREA');
  assert.strictEqual(advCount, 0, 'keydown Space/Enter must not hijack BUTTON/A/INPUT/SELECT/TEXTAREA');

  fireKey(' ', 'BODY');
  assert.strictEqual(advCount, 1, 'keydown Space on BODY when done and unpaused should advance');
  assert.strictEqual(prevented, true, 'keydown Space should call preventDefault when advancing');

  // UI-09: initStudyTimer() 1s interval pauses when #filterPanel is visible and resumes when hidden
  const timerObj = env.intervals.find(x => x.ms === 1000);
  assert(timerObj, 'initStudyTimer must register a 1000ms setInterval');
  env.win.document.visibilityState = 'visible';
  env.getEl('repModal').style.display = 'none';
  env.getEl('helpModal').style.display = 'none';
  env.getEl('profileModal').style.display = 'none';
  env.getEl('statsPanel').style.display = 'none';
  env.getEl('treePanel').style.display = 'none';
  env.getEl('filterPanel').style.display = 'block';
  const beforeTick = env.eval(`STUDY_TIME.totalSec || 0`);
  timerObj.fn();
  assert.strictEqual(env.eval(`STUDY_TIME.totalSec || 0`), beforeTick, 'study timer must NOT tick while #filterPanel is open');
  env.getEl('filterPanel').style.display = 'none';
  timerObj.fn();
  assert.strictEqual(env.eval(`STUDY_TIME.totalSec || 0`), beforeTick + 1, 'study timer must tick once #filterPanel closes');

  // Hygiene: overflow-x hidden/clip absent from html/body/#app CSS rules, var(--text) absent, curly apostrophes absent, 8-script order intact, #sparBtn absent / #sparBtn2 present
  const css = fs.readFileSync(path.join(WWW, 'style.css'), 'utf8');
  const htmlBodyRule = css.match(/html\s*,\s*body\s*\{([^}]*)\}/);
  const appRule = css.match(/(?:^|\n)\s*#app\s*\{([^}]*)\}/);
  assert(htmlBodyRule && !/overflow-x\s*:\s*(hidden|clip)/i.test(htmlBodyRule[1]), 'html,body must not set overflow-x: hidden/clip');
  assert(appRule && !/overflow-x\s*:\s*(hidden|clip)/i.test(appRule[1]), '#app must not set overflow-x: hidden/clip');
  assert(!css.includes('var(--text)'), 'style.css must not contain undefined var(--text)');
  for (const f of CODE_SCRIPTS) {
    const src = fs.readFileSync(path.join(WWW, f), 'utf8');
    assert(!src.includes('var(--text)'), `${f} must not contain undefined var(--text)`);
    assert(!/[\u2018\u2019]/.test(src), `${f} must not contain curly apostrophes`);
  }
  const html = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
  const scriptOrder = SCRIPTS.map(f => html.indexOf(`src="${f}"`));
  assert(scriptOrder.every(i => i >= 0), 'all 8 scripts must be loaded in index.html');
  for (let i = 1; i < scriptOrder.length; i++) assert(scriptOrder[i] > scriptOrder[i - 1], '8-script load order must stay exact');
  assert(!html.includes('id="sparBtn"') && html.includes('id="sparBtn2"'), '#sparBtn must stay absent and #sparBtn2 present');
});

console.log('\n=== 7. Milestone 1 Regressions & Cherry-Picks (create-2..6) ===');

test('M1 bug-1: k:"g"/PROFILE_TIERS parity, validateAIPatch, exportToPGN, extractPgnGameId, strict parseFEN/hasLegalEnPassant, PGN parser/splitter & computeBranchPoint promo', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    // 1. k:'g' / PROFILE_TIERS Core conflict parity in auditGroupLines, findActiveConflicts, exportToPGN coreOnly
    const origTiers = PROFILE_TIERS;
    const mk = (l) => Object.assign({}, l, compile(l));
    const grpLines = [
      mk({ id: 'kg1', n: 'Core G', k: 'g', m: '1.e4 e5 2.Nf3 Nc6 3.Bc4' }),
      mk({ id: 'kg2', n: 'Core B', k: 'm', m: '1.e4 e5 2.Nf3 Nc6 3.Bb5' }),
      mk({ id: 'kg3', n: 'Demoted Trap', k: 'p', t: 'core', m: '1.e4 e5 2.Nf3 Nc6 3.d4' }),
    ];
    const aud = auditGroupLines('t', 'w', grpLines);
    const kgParityAudit = Array.isArray(aud) && aud.length === 1 && aud[0].includes('Bc4') && aud[0].includes('Bb5') && !aud[0].includes('Demoted Trap');
    const pgnCore = exportToPGN([{ id: 't', name: 'Test', side: 'w', lines: grpLines }], 'tree', { coreOnly: true });
    const kgParityPgn = pgnCore.includes('Bc4') && pgnCore.includes('Bb5') && !pgnCore.includes('3. d4');

    // Also verify PROFILE_TIERS override of alt line to 'core' flags a Core conflict
    const sc0 = DATA.find(g => g.id === 'sc');
    const origPatchesPt = PATCHES;
    const origT = Object.assign({}, PROFILE_TIERS);
    PATCHES = { groups: [], added: [{ id: 'pt_alt_cf', gid: 'sc', n: 'PT Alt', t: 'alt', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.h3' }], updated: {}, removed: [] };
    PROFILE_TIERS = {};
    rebuildRepertoire();
    const cfBeforePt = findActiveConflicts();
    PROFILE_TIERS = { pt_alt_cf: 'core' };
    rebuildRepertoire();
    const cfAfterPt = findActiveConflicts();
    const ptOverrideOk = !cfBeforePt.conflicts.some(c => c.a.id === 'pt_alt_cf' || c.b.id === 'pt_alt_cf') &&
      cfAfterPt.conflicts.some(c => c.a.id === 'pt_alt_cf' || c.b.id === 'pt_alt_cf');
    PROFILE_TIERS = origT;
    PATCHES = origPatchesPt;
    rebuildRepertoire();
    const kgParityOk = kgParityAudit && kgParityPgn && ptOverrideOk;
    PROFILE_TIERS = origTiers;

    // 2. validateAIPatch: null/primitive root, bad IDs, non-string fields, p.a validation, hasUnsafeOwnKey(p), blank u.n, u.k conflict trigger & u.k:'p' demotion
    const vpNull = validateAIPatch('null').errs.length > 0;
    const vpPrim = validateAIPatch('42').errs.length > 0;
    const vpBadId = validateAIPatch(JSON.stringify({ add: [{ id: 'bad id', gid: 'sc', n: 'X', m: '1.e4 e5 2.Nf3' }] })).errs.length > 0;
    const vpProto = validateAIPatch(JSON.stringify({ add: [{ id: '__proto__', gid: 'sc', n: 'X', m: '1.e4 e5 2.Nf3' }] })).errs.length > 0;
    const vpNonStr = validateAIPatch(JSON.stringify({ add: [{ id: 'ns1', gid: 'sc', n: 123, m: '1.e4 e5 2.Nf3' }] })).errs.length > 0;
    const vpBadPArr = validateAIPatch(JSON.stringify({ add: [{ id: 'pa1', gid: 'sc', n: 'X', m: '1.e4 e5 2.Nf3', p: { st: 'Open', a: 'g:e4-e5' } }] })).errs.length > 0;
    const vpBadPTok = validateAIPatch(JSON.stringify({ add: [{ id: 'pa2', gid: 'sc', n: 'X', m: '1.e4 e5 2.Nf3', p: { st: 'Open', a: ['z:e4-e5'] } }] })).errs.length > 0;
    const vpUnsafeP = validateAIPatch('{"add":[{"id":"pa_proto","gid":"sc","n":"X","m":"1.e4 e5 2.Nf3","p":{"__proto__":{"polluted":1},"st":"Open"}}]}').errs.length > 0;
    const vpDeepProtoA = validateAIPatch('{"add":[{"id":"dp_a","gid":"sc","n":"X","m":"1.e4 e5","__proto__":{"polluted":1}}]}').errs.length > 0;
    const vpDeepProtoAC = validateAIPatch('{"add":[{"id":"dp_ac","gid":"sc","n":"X","m":"1.e4 e5","c":{"__proto__":{"polluted":1}}}]}').errs.length > 0;
    const vpDeepProtoU = validateAIPatch('{"update":[{"id":"' + sc0.lines[0].id + '","__proto__":{"polluted":1}}]}').errs.length > 0;
    const vpDeepProtoUC = validateAIPatch('{"update":[{"id":"' + sc0.lines[0].id + '","c":{"constructor":{"polluted":1}}}]}').errs.length > 0;
    const vpDeepProtoPNest = validateAIPatch('{"add":[{"id":"dp_p","gid":"sc","n":"X","m":"1.e4 e5","p":{"st":"Open","meta":{"prototype":{"polluted":1}}}}]}').errs.length > 0;
    const vpDeepProtoPArr = validateAIPatch('{"add":[{"id":"dp_pa","gid":"sc","n":"X","m":"1.e4 e5","p":{"st":"Open","nested":[{"__proto__":{"polluted":1}}]}}]}').errs.length > 0;
    const vpDeepCtorA = validateAIPatch('{"add":[{"id":"dp_ca","gid":"sc","n":"X","m":"1.e4 e5","constructor":{"x":1}}]}').errs.length > 0;
    const vpNullP = validateAIPatch(JSON.stringify({ add: [{ id: 'pa3', gid: 'sc', n: 'X', m: '1.e4 e5 2.Nf3', p: null }] })).errs.length > 0;
    const vpUpdBadP = validateAIPatch(JSON.stringify({ update: [{ id: sc0.lines[0].id, p: { st: 'Open', a: ['r:z9'] } }] })).errs.length > 0;
    const vpBlankUn = validateAIPatch(JSON.stringify({ update: [{ id: sc0.lines[0].id, n: '   ' }] })).errs.length > 0;
    const scTrapLine = sc0.lines.find(l => l.k === 'p') || sc0.lines[0];
    const vpUkCheck = validateAIPatch(JSON.stringify({ update: [{ id: scTrapLine.id, k: 'p' }] })).errs.length === 0;
    const vpUkPromo = validateAIPatch(JSON.stringify({ update: [{ id: scTrapLine.id, k: 'g', t: 'core', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Bc5 5.h3' }] }));
    const vpUkPromoOk = vpUkPromo.errs.length === 0 && !!vpUkPromo.patch.update[0]._conflict &&
      vpUkPromo.warns.some(w => /Core conflict/i.test(w));
    const validateOk = vpNull && vpPrim && vpBadId && vpProto && vpNonStr && vpBadPArr && vpBadPTok && vpUnsafeP &&
      vpDeepProtoA && vpDeepProtoAC && vpDeepProtoU && vpDeepProtoUC && vpDeepProtoPNest && vpDeepProtoPArr && vpDeepCtorA &&
      Object.prototype.polluted === undefined && vpNullP && vpUpdBadP && vpBlankUn && vpUkCheck && vpUkPromoOk;

    // 3. exportToPGN: header backslash escape vs comment literal backslash, flat canonical SAN compile, tree canonical key merge & non-array p.a guard
    const slashLine = mk({ id: 'sl1', n: 'Slash\\\\Line', i: 'a\\\\b', k: 'm', m: '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.0-0', p: { st: 'Ruy', a: 'not-an-array' } });
    const mergeLine = mk({ id: 'sl2', n: 'Merge', k: 'm', m: '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6 4.Ba4 Nf6 5.O-O Be7' });
    const flatPgn = exportToPGN([{ id: 't', name: 'Test\\\\G', side: 'w', lines: [slashLine] }], 'flat', {});
    const treePgn = exportToPGN([{ id: 't', name: 'Test\\\\G', side: 'w', lines: [slashLine, mergeLine] }], 'tree', {});
    const pgnEscOk = flatPgn.includes('Test\\\\\\\\G') && flatPgn.includes('{ a\\\\b }') && !flatPgn.includes('{ a\\\\\\\\b }') &&
      flatPgn.includes('O-O') && !flatPgn.includes('0-0') &&
      treePgn.includes('O-O') && (treePgn.match(/O-O/g) || []).length === 1 && !treePgn.includes('undefined');

    // 4. getEffectiveData preserves explicit a.k === ''
    const origPatches = PATCHES;
    PATCHES = { groups: [], added: [{ id: 'ak_empty', gid: 'sc', n: 'EmptyK', k: '', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 Nf6 5.Nxc6' }], updated: {}, removed: [] };
    const effSc = getEffectiveData().find(g => g.id === 'sc');
    const akLine = effSc && effSc.lines.find(l => l.id === 'ak_empty');
    const akPreserved = !!akLine && akLine.k === '';
    PATCHES = origPatches;

    // 5. extractPgnGameId: /study/<id>/<chap> (incl. _ delimiter), /game/export/<id>, 8/12-char root IDs, reserved routes & full sans hash
    const gidStudy1 = extractPgnGameId({ Site: 'https://lichess.org/study/AbCd1234/Chap0001' }, ['e4', 'e5']);
    const gidStudy2 = extractPgnGameId({ Site: 'https://lichess.org/study/AbCd1234/Chap0002' }, ['e4', 'e5']);
    const gidStudyU1 = extractPgnGameId({ Site: 'https://lichess.org/study/a_b/c' }, ['e4']);
    const gidStudyU2 = extractPgnGameId({ Site: 'https://lichess.org/study/a/b_c' }, ['e4']);
    const gidExport = extractPgnGameId({ Site: 'https://lichess.org/game/export/XyZ98765?evals=0' }, ['e4']);
    const gidRoot12 = extractPgnGameId({ Site: 'https://lichess.org/AbCd1234EfGh/white' }, ['e4']);
    const gidResA = extractPgnGameId({ Site: 'https://lichess.org/study' }, ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb6','a4']);
    const gidResB = extractPgnGameId({ Site: 'https://lichess.org/study' }, ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','Bc5','Nb3','Bb6','c3']);
    const reservedPaths = ['practice/a/b/1/2','practice/c/d/3/4','embed/game/aaa','embed/game/bbb','paste/aaa','paste/bbb','coach/a','coach/b','forum/g/1','forum/g/2','players/alice','tv/blitz','editor/foo','puzzles/bar','inbox/new','team/t1','blog/b1','streamer/s1','video/v1','login','signup','settings','register','messages','security','calendar','accounts','coaching','rankings','download','articles','trophies','activity','overview','feedback','contacts','coverage','donation','tourneys','champion','bookmark','follower','notebook','lectures','computer','notification','championship','competitions'];
    const reservedIds = reservedPaths.map(p => extractPgnGameId({ Site: 'https://lichess.org/' + p }, [p]));
    const reservedAllDistinct = new Set(reservedIds).size === reservedPaths.length && reservedIds.every(id => id.startsWith('g_'));
    const gidPort443Study = extractPgnGameId({ Site: 'https://lichess.org:443/study/AbCd1234/Chap0001' }, ['e4']);
    const gidPort443Root = extractPgnGameId({ Site: 'https://lichess.org:443/AbCd1234' }, ['e4']);
    const gidPort443Export = extractPgnGameId({ Site: 'https://lichess.org:443/game/export/XyZ98765' }, ['e4']);
    const gidQuerySpoof = extractPgnGameId({ Site: 'https://evil.example/?next=https://lichess.org/AbCd1234' }, ['e4']);
    const gidPathSpoof = extractPgnGameId({ Site: 'https://evil.example/proxy/https://lichess.org/study/AbCd1234/Chap0001' }, ['e4']);
    const gidExportSpoof = extractPgnGameId({ Site: 'https://evil.example/x?url=https://lichess.org/game/export/XyZ98765' }, ['e4']);
    const gidEvilHost = extractPgnGameId({ Site: 'https://evil-lichess.org/study/AbCd1234/Chap0001' }, ['e4']);
    const gidChessCom = extractPgnGameId({ Site: 'https://www.chess.com/game/live/12345678' }, ['e4']);
    const hostAnchorOk = gidPort443Study === 'study_AbCd1234_Chap0001' && gidPort443Root === 'AbCd1234' &&
      gidPort443Export === 'XyZ98765' && gidQuerySpoof !== 'AbCd1234' &&
      !gidPathSpoof.startsWith('study_') && gidExportSpoof !== 'XyZ98765' &&
      !gidEvilHost.startsWith('study_') && gidChessCom === 'cc_live_12345678';
    const extractOk = gidStudy1 === 'study_AbCd1234_Chap0001' && gidStudy2 === 'study_AbCd1234_Chap0002' &&
      gidStudy1 !== gidStudy2 && gidStudyU1 !== gidStudyU2 && gidStudyU1.startsWith('study:') && gidStudyU2.startsWith('study:') &&
      gidExport === 'XyZ98765' && gidRoot12 === 'AbCd1234EfGh' &&
      gidResA !== gidResB && !gidResA.includes('study') && reservedAllDistinct && hostAnchorOk;

    // 6. hasLegalEnPassant & strict parseFEN
    const epPos = parseFEN('rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3');
    const epOk = !!epPos && hasLegalEnPassant(epPos) === true;
    const epBlocked = epPos ? Object.assign({}, epPos, { b: epPos.b.slice() }) : null;
    if (epBlocked) epBlocked.b[epBlocked.ep] = 'p';
    const epBlockedOk = !!epBlocked && hasLegalEnPassant(epBlocked) === false;
    const badCastlingDup = parseFEN('4k3/8/8/8/8/8/8/4K3 w KK - 0 1') === null;
    const badPawnRank8 = parseFEN('P3k3/8/8/8/8/8/8/4K3 w - - 0 1') === null;
    const badTurn = parseFEN('4k3/8/8/8/8/8/8/4K3 x - - 0 1') === null;
    const badHalf = parseFEN('4k3/8/8/8/8/8/8/4K3 w - - -1 1') === null;
    const badFull = parseFEN('4k3/8/8/8/8/8/8/4K3 w - - 0 0') === null;
    const fenStrictOk = epOk && epBlockedOk && badCastlingDup && badPawnRank8 && badTurn && badHalf && badFull;

    // 7. splitPgnGames (incl. closed multi-line comment & unclosed recovery), pgnHeaders, tokenizePgnBody, deep iterative parsePgnTree, parsePgnStudy Variant/FEN
    const splitRaw = '[Event "G1"]\\r\\n\\r\\n1. e4 e5 (1... c5\\n[Event "Fake"]) 2. Nf3\\n\\n[Event "G2"]\\n{ unclosed\\n[Event "G3"]\\n1. d4 d5';
    const games = splitPgnGames(splitRaw);
    const closedComGames = splitPgnGames('[Event "G1"]\\n\\n1. e4 { quote:\\n[Event "NotAGame"]\\n} e5 *');
    const unclosedReopenGames = splitPgnGames('[Event "G2"]\\n{ unclosed\\n[Event "G3"]\\n1. d4 { real } d5');
    const hdr = pgnHeaders('{ [Site "fake"] }\\r\\n[Event "Real"]\\r\\n[White "Me"]');
    const toks = tokenizePgnBody('1\\u2026e4 1.\\u2026 c5\\u2026');
    let deepBody = '';
    for (let i = 0; i < 600; i++) deepBody += '(1. e4 ';
    deepBody += '1. d4';
    for (let i = 0; i < 600; i++) deepBody += ')';
    const deepTree = parsePgnTree(tokenizePgnBody(deepBody));
    const study960 = parsePgnStudy('[Event "960"]\\n[Variant "Chess960"]\\n[FEN " 4k3/8/8/8/8/8/8/4K3 w - - 0 1 "]\\n\\n1. e4', 'sc');
    const pgnHardOk = games.length >= 2 && closedComGames.length === 1 && unclosedReopenGames.length === 2 &&
      hdr.headers && hdr.headers.Event === 'Real' && !hdr.headers.Site &&
      toks.map(x => x.v).join(',') === 'e4,c5' && !!deepTree &&
      study960.warns.some(w => /variant|960/i.test(w)) && study960.results.length === 0;

    // 8. computeBranchPoint includes promo
    const mQ = parseSAN(parseFEN('7k/4P3/8/8/8/8/8/4K3 w - - 0 1'), 'e8=Q');
    const mN = parseSAN(parseFEN('7k/4P3/8/8/8/8/8/4K3 w - - 0 1'), 'e8=N');
    const m0 = { from: 12, to: 28 }, m1 = { from: 52, to: 36 };
    const lQ = { side: 'w', moves: [m0, m1, m0, m1, m0, m1, mQ], peers: [] };
    const lN = { side: 'w', moves: [m0, m1, m0, m1, m0, m1, mN], peers: [lQ] };
    lQ.peers = [lN];
    const bpPromoOk = computeBranchPoint(lQ) === 5 && computeBranchPoint(lN) === 5;

    return { kgParityOk, validateOk, pgnEscOk, akPreserved, extractOk, fenStrictOk, pgnHardOk, bpPromoOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M1 bug-1 failed: ' + k));
});

test('M1 bug-2: DIRTY_PENDING_BY_PROFILE retention, .gameCache snapshot excl., sanitizePosMEntry/mergePosMInto, reconcilePatches === undefined, REPS_V4, shaky/extFromPly/receipt/ladder/GAP_SKIP', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    const now = Date.now();
    const dayStart = studyDayStart(now);
    const core = ALL.filter(isQueueLine);
    const l0 = core[0], l1 = core[1];

    // 1. DIRTY_PENDING_BY_PROFILE cross-profile retention & flush + .gameCache excluded from buildNativeSnapshotPayload
    localStorage.setItem(pKey('gameCache'), JSON.stringify({ user: 'u', games: [{ id: 'g1' }], newestTs: 1 }));
    const snapJson = JSON.parse(buildNativeSnapshotPayload());
    const gcExcluded = !Object.keys(snapJson.kv).some(k => k.endsWith('.gameCache'));

    const origSetItem = localStorage.setItem;
    PROFILE_ID = 'nara';
    SHOW_FIRST_LAUNCH = false;
    ST = { [l0.id]: { reps: 2, ivl: 3, S: 3, D: 5, ease: 2.5, due: now + 3*DAY, lastRev: now - 1000, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 } };
    localStorage.setItem = () => { throw new Error('quota'); };
    save();
    flushDirtyStorageNow();
    const pendingNara = DIRTY_PENDING_BY_PROFILE.has('nara') && hasDirtyProfileStores();
    const swBlocked = switchProfile('yatta') === false && PROFILE_ID === 'nara';
    // Quota-full cross-profile switch must abort BEFORE penalizeIfDirty() (no lapse, no REVLOG entry)
    const origRev = REVLOG;
    REVLOG = [];
    ST[l0.id] = { reps: 3, ivl: 10, ease: 2.5, due: now - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 5, lastRev: now - 11*DAY };
    S.mode = 'drill'; S.line = l0; S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.ungradedReplay = false;
    S.mistakes = 1; S.plyMissed = new Set([0]); S.ply = 2; S.plyHinted = new Set(); S.moveTimes = [];
    const dirtySwBlocked1 = switchProfile('yatta') === false && PROFILE_ID === 'nara' &&
      ST[l0.id].lapses === 0 && ST[l0.id].state === 'review' && REVLOG.length === 0;
    // Also test with clean DIRTY_STORE where setItem fails only on write
    DIRTY_STORE.clear(); DIRTY_PENDING_BY_PROFILE.clear();
    const dirtySwBlocked2 = switchProfile('yatta') === false && PROFILE_ID === 'nara' &&
      ST[l0.id].lapses === 0 && ST[l0.id].state === 'review' && REVLOG.length === 0;
    const dirtySwitchNoPenalty = dirtySwBlocked1 && dirtySwBlocked2;
    S.mistakes = 0; S.plyMissed = new Set(); S.ply = 0; S.done = true; S.graded = true; REVLOG = origRev;
    localStorage.setItem = origSetItem;
    flushDirtyStorageNow();
    const pendingFlushed = !DIRTY_PENDING_BY_PROFILE.has('nara') && !hasDirtyProfileStores() && !!localStorage.getItem('reps.p.nara.st');

    // 2. sanitizePosMEntry strict mv & mergePosMInto falsy _m33* / newer bad / keyless mv / recovered Automatic mastery
    const sanGood = sanitizePosMEntry({ ok: 3, last: 100, bad: 0, S: 6, mv: '52-60Q' });
    const sanZero = sanitizePosMEntry({ ok: 3, last: 100, bad: 0, S: 6, mv: '0-1' });
    const sanLeadZero = sanitizePosMEntry({ ok: 3, last: 100, bad: 0, S: 6, mv: '00-01' });
    const sanLeadZero2 = sanitizePosMEntry({ ok: 3, last: 100, bad: 0, S: 6, mv: '01-12' });
    const sanSelfMv = sanitizePosMEntry({ ok: 3, last: 100, bad: 0, S: 6, mv: '12-12' });
    const sanBadSq = sanitizePosMEntry({ ok: 3, last: 100, bad: 0, S: 6, mv: '99-10' });
    const sanBadStr = sanitizePosMEntry({ ok: 3, last: 100, bad: 0, S: 6, mv: 'e2e4' });
    const mergedM = mergePosMInto(
      { pk1: { ok: 4, last: 100, bad: 0, S: 12, mv: '12-28' }, pk2: { ok: 4, last: 100, bad: 0, S: 12, mv: '12-28' } },
      { _m33ScReconciled: 0, _m33DrReconciled: 0, pk1: { ok: 2, last: 200, bad: 0, S: 2.5 }, pk2: { ok: 1, last: 50, bad: 300, S: 1 } }
    );
    const mergedRecovered = mergePosMInto(
      { pkR: { ok: 2, S: 2.5, last: 1000, bad: 0, mv: '12-28' } },
      { pkR: { ok: 3, S: 6, last: 2000, bad: 1500, mv: '12-28' } }
    ).pkR;
    const mergedBaseNewer = mergePosMInto(
      { pkB: { ok: 3, S: 6, last: 2000, bad: 1500, mv: '12-28' } },
      { pkB: { ok: 2, S: 2.5, last: 1000, bad: 1500, mv: '12-28' } }
    ).pkB;
    const mergedIncBadNewer = mergePosMInto(
      { pkN: { ok: 3, S: 6, last: 2000, bad: 0, mv: '12-28' } },
      { pkN: { ok: 1, S: 1, last: 1000, bad: 2500, mv: '12-28' } }
    ).pkN;
    const nanFuzzOk = fuzzIvl(NaN, 180) === 0 && loadBalancedFuzzIvl(NaN, 180, now, '') === 0;
    const posMHardOk = sanGood && sanGood.mv === '52-60Q' && sanZero && sanZero.mv === '0-1' &&
      sanLeadZero && !sanLeadZero.mv && sanLeadZero2 && !sanLeadZero2.mv && sanSelfMv && !sanSelfMv.mv &&
      sanBadSq && !sanBadSq.mv && sanBadStr && !sanBadStr.mv &&
      !mergedM._m33ScReconciled && !mergedM._m33DrReconciled &&
      !mergedM.pk1.mv && !mergedM.pk2.mv && mergedM.pk2.ok === 0 && mergedM.pk2.S === 0 &&
      mergedRecovered.ok === 3 && mergedRecovered.S === 6 && mergedRecovered.last === 2000 && mergedRecovered.bad === 1500 && mergedRecovered.mv === '12-28' &&
      mergedBaseNewer.ok === 3 && mergedBaseNewer.S === 6 && mergedBaseNewer.last === 2000 && mergedBaseNewer.mv === '12-28' &&
      mergedIncBadNewer.ok === 0 && mergedIncBadNewer.S === 0 && !mergedIncBadNewer.mv && mergedIncBadNewer.bad === 2500 &&
      nanFuzzOk;

    // 3. reconcilePatchesAgainstData strict === undefined preserving "" clear
    const baseLine = DATA.find(g => g.id === 'sc').lines.find(l => l.i && l.i.length > 0) || DATA.find(g => g.id === 'sc').lines[0];
    const origPatches = PATCHES;
    PATCHES = { groups: [], added: [{ id: baseLine.id, gid: 'sc', n: baseLine.n, m: baseLine.m, i: baseLine.i || '', p: undefined }], updated: { [baseLine.id]: { i: '' } }, removed: [] };
    reconcilePatchesAgainstData();
    const reconOk = !baseLine.i || (PATCHES.updated[baseLine.id] && PATCHES.updated[baseLine.id].i === '');
    PATCHES = origPatches;

    // 4. REPS_V4 optional gapSkip/daily/prefs + recomputeGameScan + raw GAME_SCAN survival
    GAP_SKIP = new Set(['w|gs_v4_1']);
    DAILY_STAT.streak = 9;
    DAILY_STAT.lastGoalDay = localDayKey(new Date(now));
    S.haptics = false;
    S.anki.loadBalance = true;
    S.todayBeforeS.set(l0.id, 5);
    S.todayNewAutoPks.add('pk_x');
    const v4Str = encodeSave();
    const v4Obj = JSON.parse(decodeURIComponent(escape(atob(v4Str.slice('REPS_V4:'.length)))));
    const v4ExclOk = !('gameCache' in v4Obj) && !('todayBeforeS' in v4Obj) && !('todayNewAutoPks' in v4Obj) &&
      v4Obj.gapSkip.includes('w|gs_v4_1') && v4Obj.daily.streak === 9 && v4Obj.prefs.haptics === false && v4Obj.prefs.anki.loadBalance === true;
    GAP_SKIP = new Set(); DAILY_STAT.streak = 0; S.haptics = true; S.anki.loadBalance = false;
    GAME_CACHE = { user: '', games: [], newestTs: 0 };
    GAME_SCAN = { source: 'raw', gaps: new Map(), lapses: new Map(), hesitations: new Map(), unseenByLineId: new Map() };
    let rcCnt = 0; const origRc = recomputeGameScan;
    recomputeGameScan = function() { rcCnt++; return origRc.apply(this, arguments); };
    const origConfirm = window.confirm;
    window.confirm = () => true;
    let impV4Ok = false;
    try { impV4Ok = await applySavePayload(v4Str); } finally { recomputeGameScan = origRc; window.confirm = origConfirm; }
    const v4RoundTripOk = v4ExclOk && impV4Ok && rcCnt >= 1 && GAP_SKIP.has('w|gs_v4_1') && DAILY_STAT.streak === 9 && S.haptics === false && ankiCfg().loadBalance === true && GAME_SCAN && GAME_SCAN.source === 'raw';
    GAP_SKIP = new Set(); S.haptics = true; S.anki.loadBalance = false; GAME_SCAN = null;

    // 5. shaky override: prePartialD, extPending preservation, new card reps >= 1
    ST = {}; REVLOG = [];
    ST[l0.id] = { reps: 3, ivl: 10, S: 10, D: 6.2, prePartialD: 5.0, partialTs: now - DAY, pendingS: 8, ease: 2.5, due: now, lastRev: now - DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1 };
    S.lastFinish = { mode: 'drill', line: l0, q: 'good', before: Object.assign({}, ST[l0.id]), res: Object.assign({}, ST[l0.id]), revIdx: -1, overridden: null };
    overrideLastGrade('shaky', { now });
    const shRevOk = S.lastFinish.overridden === 'shaky' && Math.abs(ST[l0.id].D - fsrsNextD(5.0, 2)) < 0.01;
    ST[l1.id] = { reps: 0, ivl: 0, S: 0, D: 5, ease: 2.5, due: now, lastRev: 0, lapses: 0, s: 0, state: 'new', step: 0, seen: 0 };
    S.lastFinish = { mode: 'drill', line: l1, q: 'good', before: Object.assign({}, ST[l1.id]), res: Object.assign({}, ST[l1.id]), revIdx: -1, overridden: null };
    overrideLastGrade('shaky', { now });
    const shNewRepsOk = S.lastFinish.overridden === 'shaky' && ST[l1.id].reps >= 1;
    // extPending preservation on shaky
    const extBefore = { reps: 4, ivl: 12, S: 12, D: 5, ease: 2.5, due: now, lastRev: now - 5*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, extPending: 1, extFromPly: 4, partialTs: now - DAY, prePartialD: 4.5, pendingS: 10 };
    ST[l0.id] = Object.assign({}, extBefore);
    S.lastFinish = { mode: 'drill', line: l0, q: 'good', before: Object.assign({}, extBefore), res: Object.assign({}, extBefore), revIdx: -1, overridden: null };
    overrideLastGrade('shaky', { now });
    const shExtOk = S.lastFinish.overridden === 'shaky' && ST[l0.id].extFromPly === 4 && ST[l0.id].partialTs === extBefore.partialTs && ST[l0.id].prePartialD === 4.5 && ST[l0.id].pendingS === 10;

    // 6. gradeAnki 4x extFromPly delete sites (good ext, hard ext, partial confirm lapse, again lapse)
    const mkExtR = (extra) => Object.assign({ reps: 4, ivl: 12, S: 12, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 12*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1, extPending: 1, extFromPly: 4 }, extra);
    ST[l0.id] = mkExtR(); gradeAnki(l0, 'good', { now }); const efGood = ST[l0.id].extFromPly === undefined;
    ST[l0.id] = mkExtR(); gradeAnki(l0, 'hard', { now }); const efHard = ST[l0.id].extFromPly === undefined;
    ST[l0.id] = mkExtR({ extPending: 0, partialTs: now - DAY, prePartialD: 5, pendingS: 10 }); gradeAnki(l0, 'partial', { now }); const efPart = ST[l0.id].extFromPly === undefined;
    ST[l0.id] = mkExtR(); gradeAnki(l0, 'again', { now }); const efAgain = ST[l0.id].extFromPly === undefined;
    const extFromPlyCleared4x = efGood && efHard && efPart && efAgain;

    // 7. computeDailyReceipt: unsorted REVLOG + stale prevIvl suppressed on recovery + today abandoned excluded
    ST = {}; POS_M = {}; REVLOG = []; S.todayDay = ''; S.todayBeforeS.clear(); S.todayNewAutoPks.clear();
    ST[l0.id] = { reps: 5, ivl: 12, S: 12, D: 5, ease: 2.5, due: now + 12*DAY, lastRev: now, lapses: 1, s: 2, state: 'review', step: 0, seen: 1, prevIvl: 25 };
    REVLOG.push(
      { ts: dayStart - DAY, id: l0.id, gid: l0.gid, q: 'good', st: 'relearning', ivl: 4, S: 4, D: 5, sec: 10, mp: 0 },
      { ts: dayStart - 5*DAY, id: l0.id, gid: l0.gid, q: 'good', st: 'review', ivl: 25, S: 25, D: 5, sec: 10, mp: 0 },
      { ts: dayStart + 1000, id: l0.id, gid: l0.gid, q: 'good', st: 'relearning', ivl: 12, S: 12, D: 5, sec: 10, mp: 0 },
      { ts: dayStart + 2000, id: l1.id, gid: l1.gid, q: 'again', st: 'review', ivl: 1, S: 1, D: 6, sec: 99, mp: 1, abandoned: 1 }
    );
    const rcptHard = computeDailyReceipt(now, { done: 0, target: 0, left: 0 });
    const receiptHardOk = rcptHard.firmPromos === 1 && rcptHard.linesDone === 1 && rcptHard.avgSec === 10;

    // 8. migrateSt16 & computeStabilityLadder state:'new' consistency
    ST = {
      m16_l: { reps: 0, ivl: 0, S: 0, D: 5, ease: 2.5, due: 0, lapses: 1, s: 0, state: 'new', step: 0, seen: 0, m15: 1, m13: 1 },
      lad_n: { reps: 1, ivl: 0.01, S: 1.2, D: 5, ease: 2.5, due: now, lapses: 0, s: 0, state: 'new', step: 0, seen: 1 }
    };
    migrateSt16();
    const m16Ok = ST.m16_l.state === 'learning';
    ST[l0.id] = { reps: 1, ivl: 0.01, S: 1.2, D: 5, ease: 2.5, due: now, lapses: 0, s: 0, state: 'new', step: 0, seen: 1 };
    const lad = computeStabilityLadder([l0], now);
    const ladParityOk = m16Ok && lad.buckets.learn === 1 && lad.buckets.new === 0;

    // 9. reviewPriority GAP_SKIP filtering on stale hubGapPks
    const gPk = l0.keys[l0.side === 'w' ? 3 : 2];
    const gKey = l0.side + '|' + gPk;
    ST = { [l0.id]: { reps: 4, ivl: 10, S: 10, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 10*DAY, lapses: 0, s: 3, state: 'review', step: 0, seen: 1 } };
    GAME_SCAN = { source: 'raw', lapses: new Map(), hesitations: new Map(), gaps: new Map([[gKey, { key: gKey, hubPk: gPk, pain: 5 }]]), hubGapPks: new Map([[gPk, 5]]) };
    GAP_SKIP = new Set();
    const prioOpen = reviewPriority(l0, now);
    GAP_SKIP = new Set([gKey]);
    const prioSkip = reviewPriority(l0, now);
    GAME_SCAN.gaps = new Map(); // fallback empty gaps path
    const prioSkipEmptyGaps = reviewPriority(l0, now);
    GAP_SKIP = new Set(); GAME_SCAN = null;
    const gapSkipPrioOk = prioOpen > prioSkip && prioSkip === prioSkipEmptyGaps;

    return { gcExcluded, pendingNara, swBlocked, dirtySwitchNoPenalty, pendingFlushed, posMHardOk, reconOk, v4RoundTripOk, shRevOk, shNewRepsOk, shExtOk, extFromPlyCleared4x, receiptHardOk, ladParityOk, gapSkipPrioOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M1 bug-2 failed: ' + k));
});

test('M1 bug-3: spotQueue exit, dirty spot restart, isFromRetry, engine onerror/SF_LOAD_FAILED, penalizeIfDirty, sbSaveLine, Blitz lineMistake, extIntro retry clear, rollbackRunUndo, promoModal, beep(tick)', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    const core = ALL.filter(isQueueLine);
    const l0 = core[0], l1 = core[1];

    // 1. Empty S.spotQueue exit bumps S.token and stays done/graded
    const tok0 = S.token;
    S.mode = 'drill'; S.spotDrill = true; S.spotQueue = []; S.spotAvail = 3; S.isFromRetry = true; S.tacDiff = 'old';
    startLine(false);
    const emptySpotOk = S.token > tok0 && S.done === true && S.graded === true && S.spotDrill === false && S.isFromRetry === false && S.tacDiff === '' && S.msg.includes('Spot Sprint complete') && S.msg.includes('next 10');

    // 2. Dirty Spot Drill requestRestartLine() logs '(hint)' POS_ERR and re-queues 3 ahead
    POS_ERR = { _migrated: 1 };
    const spPly = getUserTurnPlies(l0)[0];
    const spPk = l0.keys[spPly];
    S.spotDrill = true; S.spotCur = { line: l0, ply: spPly, key: spPk, weight: 1 };
    S.spotQueue = [{ line: l1, ply: 0, key: l1.keys[0], weight: 1 }];
    S.line = l0; S.ply = spPly; S.done = false; S.mistakes = 0; S.usedHint = true; S.plyMissed = new Set();
    S.restartArmedUntil = 0;
    requestRestartLine(); // arm
    const armed = S.restartArmedUntil > 0;
    requestRestartLine(); // confirm
    const dirtySpotOk = armed && POS_ERR[spPk] && POS_ERR[spPk].moves['(hint)'] && POS_ERR[spPk].moves['(hint)'].cnt === 1 && S.spotQueue.some(x => x.key === spPk);
    S.spotDrill = false; S.spotCur = null; S.spotQueue = [];

    // 3. S.isFromRetry clears across Blitz & startLine modes
    S.isFromRetry = true; cancelBlitzRun(); const clrCancel = S.isFromRetry === false;
    S.isFromRetry = true; startBlitzRun(); const clrBlitz = S.isFromRetry === false;
    cancelBlitzRun(); S.mode = 'drill'; S.line = l0; S.sel = l0.id;
    S.isFromRetry = true; S.ungradedReplay = true; startLine(false); const clrUngraded = S.isFromRetry === false;
    S.ungradedReplay = false; S.isFromRetry = true; S.intro = true; startLine(false); const clrIntro = S.isFromRetry === false;
    S.intro = false;
    const isFromRetryOk = clrCancel && clrBlitz && clrUngraded && clrIntro;

    // 4. engine.js w.onerror identity/terminate/SF_READY_PENDING/SF_SEARCH_ID, sync postMessage('uci') throw fallback & terminal SF_LOAD_FAILED
    let terminated = 0;
    const origWorker = window.Worker;
    const origProtocol = location.protocol;
    const origHeadAppend = document.head.appendChild;
    const origStockfish = window.STOCKFISH;
    let scAppended = null;
    window.Worker = class {
      constructor() { this.terminated = false; }
      postMessage() {}
      terminate() { this.terminated = true; terminated++; }
    };
    window.STOCKFISH = undefined;
    document.head.appendChild = (el) => { scAppended = el; };
    SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_READY_PENDING = 0; SF_SEARCH_ID = 5;
    let engOk = false;
    try {
      const w = initStockfish();
      SF_READY_PENDING = 2; SF_ACTIVE_ID = 5;
      const staleErrNoop = (SF_WORKER = { fake: 1 }, w.onerror(), SF_SEARCH_ID === 5 && terminated === 0);
      SF_WORKER = w;
      w.onerror();
      const errRecovered = staleErrNoop && terminated === 1 && SF_READY_PENDING === 0 && SF_SEARCH_ID === 6 && !!scAppended;
      // sc.onload with missing window.STOCKFISH sets terminal SF_LOAD_FAILED
      scAppended.onload();
      const loadFailedTerminal = SF_LOAD_FAILED === true && initStockfish() === null;
      // Synchronous throw inside w.postMessage('uci') terminates worker, clears SF_WORKER, and falls back to loadStockfishInline()
      let syncThrownTerminated = 0;
      scAppended = null;
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_READY_PENDING = 2; SF_SEARCH_ID = 10;
      window.Worker = class {
        postMessage(msg) { if (msg === 'uci') throw new Error('sync boom'); }
        terminate() { syncThrownTerminated++; }
      };
      const syncRet = initStockfish();
      const syncThrowOk = syncRet === null && syncThrownTerminated === 1 && SF_WORKER === null &&
        SF_READY_PENDING === 0 && SF_SEARCH_ID === 11 && !!scAppended;
      // Reentrant w.onerror() inside w.postMessage('uci') must NOT invoke sendIsReady(w) or return dead worker
      let reentTerminated = 0;
      const reentMsgs = [];
      scAppended = null;
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_READY_PENDING = 2; SF_SEARCH_ID = 12;
      window.Worker = class {
        postMessage(msg) { reentMsgs.push(msg); if (msg === 'uci' && this.onerror) this.onerror(); }
        terminate() { reentTerminated++; }
      };
      const reentRet = initStockfish();
      const reentErrOk = reentRet === null && reentTerminated === 1 && SF_WORKER === null &&
        !reentMsgs.includes('isready') && SF_READY_PENDING === 0 && SF_SEARCH_ID === 13 && !!scAppended;
      engOk = errRecovered && loadFailedTerminal && syncThrowOk && reentErrOk;
    } finally {
      window.Worker = origWorker;
      document.head.appendChild = origHeadAppend;
      window.STOCKFISH = origStockfish;
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false;
    }

    // 5. penalizeIfDirty() skips unlearned p < S.autoTo
    POS_ERR = { _migrated: 1 }; POS_M = {}; ST = {};
    ST[l0.id] = { reps: 3, ivl: 5, S: 5, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 6*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };
    S.mode = 'drill'; S.line = l0; S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.ungradedReplay = false;
    S.autoTo = 4; S.ply = 4; S.mistakes = 1; S.plyMissed = new Set([4]); S.plyHinted = new Set(); S.plyFailCnt = { 4: 1 }; S.plyHintLevel = {};
    penalizeIfDirty();
    const skippedUnlearnedAutoTo = !POS_M[l0.keys[0]] && !POS_M[l0.keys[2]];

    // 6. sbSaveLine() extending unfinished line resets into extIntro / startLine(false)
    const origLine = S.line;
    S.sandbox = true; S.sbLineId = l0.id; S.done = false; S.mode = 'drill';
    S.sbBasePos = startPos(); S.sbOrigBasePos = startPos(); S.sbBasePly = 0; S.sbOrigBasePly = 0;
    S.sbHist = l0.moves.map((m, i) => ({ m, san: l0.sans[i] }));
    const endP = (() => { let p = startPos(); l0.moves.forEach(m => { p = makeMove(p, m); }); return p; })();
    const extMv = parseSAN(endP, l0.side === 'w' ? 'a6' : 'a3');
    let sbExtendOk = false;
    if (extMv) {
      const oppSan = moveToSAN(endP, extMv);
      S.sbHist.push({ m: extMv, san: oppSan });
      const oppP = makeMove(endP, extMv);
      if (oppP.turn === l0.side) {
        const uMv = parseSAN(oppP, l0.side === 'w' ? 'h3' : 'h6');
        if (uMv) S.sbHist.push({ m: uMv, san: moveToSAN(oppP, uMv) });
      }
      S.sbPly = S.sbHist.length;
      const tokBeforeSb = S.token;
      sbSaveLine();
      sbExtendOk = S.msg.includes('Extended') && (S.extIntro === true || S.token > tokBeforeSb);
      PATCHES = { groups: [], added: [], updated: {}, removed: [] };
      rebuildRepertoire();
    }
    S.sandbox = false; S.line = origLine;

    // 7. extIntro clears retryPly/retryLeft/spotOnly + rollbackRunUndo reverts todayNewAutoPks
    ST[l0.id] = Object.assign({}, ST[l0.id] || {}, { reps: 3, ivl: 5, S: 5, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 5*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, extPending: 1, extFromPly: 4 });
    S.retryPly[l0.id] = 2; S.retryLeft[l0.id] = 1; S.spotOnly.add(l0.id);
    S.mode = 'drill'; S.sel = l0.id; S.line = l0; S.forceFullOnce = false;
    startLine(false);
    const extClearedRetry = S.extIntro === true && S.retryPly[l0.id] === undefined && S.retryLeft[l0.id] === undefined && !S.spotOnly.has(l0.id);
    S.todayNewAutoPks = new Set(['keep_pk', 'added_pk']);
    S.runUndo = { lineId: l0.id, posM: new Map(), posErr: new Map(), pm: new Map(), stExisted: true, addedTodayAuto: new Set(['added_pk']) };
    rollbackRunUndo();
    const rollbackOk = S.todayNewAutoPks.has('keep_pk') && !S.todayNewAutoPks.has('added_pk');

    // 7b. subtree override strictly clears S.spot
    S.subtreeFilter = { path: l0.sans.slice(0, 2), label: 'sub', side: l0.side };
    S.spot = true; S.startMode = 'smart'; S.forceFullOnce = false; S.sel = l0.id; S.line = l0;
    startLine(false);
    const subClearedSpot = S.spot === false;
    S.subtreeFilter = null;

    // 8. promptPromotionChoice token fence + pause sync + dismissPromoModal / exitSandbox hide and remove
    let picked = false, createdPm = null;
    const origAppend = document.body.appendChild;
    const origGbi = document.getElementById;
    document.body.appendChild = (el) => { if (el && el.id === 'promoModal') createdPm = el; return origAppend.call(document.body, el); };
    document.getElementById = (id) => (id === 'promoModal' && createdPm) ? createdPm : origGbi.call(document, id);
    let promoPaused = false, promoHidden = false;
    try {
      $('profileModal').style.display = 'none';
      S.moveT0 = Date.now(); S.moveHiddenAt = 0; S.movePausedMs = 0;
      promptPromotionChoice('w', () => { picked = true; });
      promoPaused = !!(createdPm && createdPm.style.display === 'flex' && isDrillUiPaused() && S.moveHiddenAt > 0);
      if (createdPm && createdPm.onclick) createdPm.onclick({ target: createdPm });
      const closedByBackdrop = !!(createdPm && createdPm.style.display === 'none' && S.moveHiddenAt === 0);
      S.sandbox = false;
      S.moveT0 = Date.now(); S.lineT0 = Date.now(); S.moveHiddenAt = 0; S.lineHiddenAt = 0;
      promptPromotionChoice('w', () => { picked = true; });
      const promoBtn = createdPm && createdPm.children && createdPm.children[0] && createdPm.children[0].children && createdPm.children[0].children[0];
      S.token++;
      if (promoBtn && promoBtn.onclick) promoBtn.onclick();
      const staleBtnFenced = !!(promoBtn && createdPm.style.display === 'none' && !picked && S.moveHiddenAt === 0 && S.lineHiddenAt === 0);
      S.moveT0 = Date.now(); S.lineT0 = Date.now(); S.moveHiddenAt = 0; S.lineHiddenAt = 0;
      promptPromotionChoice('w', () => { picked = true; });
      const rePaused = !!(S.moveHiddenAt > 0 && S.lineHiddenAt > 0);
      S.token++;
      exitSandbox(true);
      promoHidden = closedByBackdrop && staleBtnFenced && rePaused && !!(createdPm && createdPm.style.display === 'none' && !picked && S.moveHiddenAt === 0 && S.lineHiddenAt === 0);
    } finally {
      document.body.appendChild = origAppend;
      document.getElementById = origGbi;
    }

    // 9. beep('tick') mute gate (no throw either way, verifies AudioContext path)
    let beepCalls = 0;
    const origAC = window.AudioContext;
    window.AudioContext = class {
      constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }
      resume() {}
      createOscillator() { return { type: '', frequency: { setValueAtTime() {} }, connect() {}, start() { beepCalls++; }, stop() {} }; }
      createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    };
    let beepOk = false;
    try {
      S.muted = true; beep('tick'); const mutedCnt = beepCalls;
      S.muted = false; beep('tick'); const unmutedCnt = beepCalls;
      beepOk = mutedCnt === 0 && unmutedCnt === 1;
    } finally {
      window.AudioContext = origAC;
    }

    return { emptySpotOk, dirtySpotOk, isFromRetryOk, engOk, skippedUnlearnedAutoTo, sbExtendOk, extClearedRetry, rollbackOk, subClearedSpot, promoPaused, promoHidden, beepOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M1 bug-3 failed: ' + k));
  const drillSrc = fs.readFileSync(path.join(WWW, 'drill.js'), 'utf8');
  assert(drillSrc.includes('if(alt.transposed) S.blitz.lineMistake=false;'), 'drill.js must reset S.blitz.lineMistake on transposed auto-switch');
  assert(drillSrc.includes("S.spot=false; S.startReason='';"), 'drill.js must clear S.spot and S.startReason on non-transposed auto-switch');
});

test('M1 bug-4: switchProfile reset, stale import invalidation, [data-st-gid] reset, Escape/__handleAndroidBack, !S.line HUD clear, #sbEngine tree gating, #repModal backdrop, f/F flip, await downloadFile, #aiSelOutBtn, #clearPatchBtn, #gmFetchBtn race fence', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    // 1. switchProfile full reset (search, imports, Blitz, treePreview, tacDiff, promoModal, scoped .tb-tabs button[data-dr].on)
    $('q').value = 'scotch'; $('results').style.display = 'block'; $('results').innerHTML = 'x';
    PENDING_AI_PATCH = { add: [] }; PARSED_PGN = [{ n: 'x' }];
    $('aiPatchText').value = '{}'; $('aiApplyBtn').disabled = false;
    $('pgnText').value = '1.e4'; $('pgnImportBtn').disabled = false;
    $('promoModal').style.display = 'flex';
    S.tacDiff = 'hanging'; S.treePreviewArrows = ['g:e4-e5']; S.mode = 'blitz';
    const tbAdv = $('tbAdvBtn'); tbAdv.classList.add('on');
    localStorage.setItem('reps.p.yatta.prefs', JSON.stringify({ advTools: true }));
    switchProfile('yatta');
    const swResetOk = $('q').value === '' && $('results').style.display === 'none' &&
      PENDING_AI_PATCH === null && PARSED_PGN.length === 0 &&
      $('aiApplyBtn').disabled === true && $('pgnImportBtn').disabled === true &&
      $('promoModal').style.display === 'none' && S.tacDiff === '' && S.treePreviewArrows === null &&
      S.mode === 'drill' && tbAdv.classList.contains('on');
    localStorage.removeItem('reps.p.yatta.prefs');
    switchProfile('nara');

    // 1b. switchProfile(PROFILE_ID) while ST is dirty must NOT drop DIRTY_PENDING_BY_PROFILE or unsaved ST
    const origSetSame = localStorage.setItem;
    const savedStBefore = ST;
    const dirtyId = ALL.filter(isQueueLine)[0].id;
    let swSameOk = false;
    try {
      window.__lastDroppedDirtyStores = null;
      ST = Object.assign({}, ST, { [dirtyId]: { reps: 7, ivl: 14, S: 14, D: 5, ease: 2.5, due: Date.now() + 14*DAY, lastRev: Date.now(), lapses: 0, s: 3, state: 'review', step: 0, seen: 1 } });
      localStorage.setItem = (k, v) => { if (String(k).endsWith('.st')) throw new Error('quota'); return origSetSame.call(localStorage, k, v); };
      save();
      flushDirtyStorageNow();
      const pendingBefore = DIRTY_PENDING_BY_PROFILE.has('nara');
      const retSame = switchProfile('nara');
      swSameOk = pendingBefore && retSame === false && DIRTY_PENDING_BY_PROFILE.has('nara') &&
        ST[dirtyId] && ST[dirtyId].reps === 7 && !window.__lastDroppedDirtyStores;
      localStorage.setItem = origSetSame;
      flushDirtyStorageNow();
      swSameOk = swSameOk && !DIRTY_PENDING_BY_PROFILE.has('nara');
    } finally {
      localStorage.setItem = origSetSame;
      ST = savedStBefore;
      flushDirtyStorageNow();
    }

    // 1c. openLineInLearn() while #treePanel is open closes tree, clears S.treePreviewArrows, and switches board/line
    const olLine = ALL.filter(l => l.gid === 'sc' && l.moves.length >= 4)[0];
    $('treePanel').style.display = 'block';
    $('treeTogBtn').classList.add('on');
    S.treePreviewPos = startPos();
    S.treePreviewLast = { from: 0, to: 1 };
    S.treePreviewArrows = ['g:g2-g4'];
    openLineInLearn(olLine, 2);
    const openLearnClosesTree = $('treePanel').style.display === 'none' &&
      !$('treeTogBtn').classList.contains('on') &&
      S.treePreviewPos === null && S.treePreviewArrows === null &&
      S.line && S.line.id === olLine.id && S.ply === 2;

    // 1d. #switchBranchBtn.onclick dismisses #promoModal and clears S.lineHiddenAt / S.moveHiddenAt
    $('helpModal').style.display = 'none'; $('profileModal').style.display = 'none'; $('repModal').style.display = 'none';
    $('promoModal').style.display = 'flex';
    const origHnSw = S.hideName;
    S.hideName = false;
    S.mode = 'drill'; S.sandbox = false; S.line = olLine; S.pos = startPos(); S.ply = 0; S.autoTo = 0; S.done = false; S.graded = false;
    S.plyMissed = new Set(); S.plyHinted = new Set();
    S.altBranch = { line: olLine, move: olLine.moves[0], nextPly: 1, transposed: true };
    S.moveT0 = Date.now(); S.lineT0 = Date.now(); S.moveHiddenAt = Date.now() - 50; S.lineHiddenAt = Date.now() - 50;
    render();
    const swBtnPause = $('switchBranchBtn');
    const clickedSw = !!(swBtnPause && swBtnPause.onclick);
    if (clickedSw) swBtnPause.onclick();
    const swBranchPauseOk = clickedSw && $('promoModal').style.display === 'none' && S.moveHiddenAt === 0 && S.lineHiddenAt === 0;
    S.hideName = origHnSw; S.altBranch = null; S.done = true; S.graded = true;

    // 2. Stale import invalidation on textarea input & #pgnMaxPly input
    PENDING_AI_PATCH = { add: [] }; $('aiApplyBtn').disabled = false;
    $('aiPatchText').dispatchEvent({ type: 'input', target: $('aiPatchText') });
    const aiInvOk = PENDING_AI_PATCH === null && $('aiApplyBtn').disabled === true;
    PARSED_PGN = [{ n: 'p' }]; $('pgnImportBtn').disabled = false;
    $('pgnText').dispatchEvent({ type: 'input', target: $('pgnText') });
    let pgnInvOk = PARSED_PGN.length === 0 && $('pgnImportBtn').disabled === true;
    if ($('pgnMaxPly')) {
      PARSED_PGN = [{ n: 'p2' }]; $('pgnImportBtn').disabled = false;
      $('pgnMaxPly').dispatchEvent({ type: 'input', target: $('pgnMaxPly') });
      pgnInvOk = pgnInvOk && PARSED_PGN.length === 0 && $('pgnImportBtn').disabled === true;
    }

    // 3. Escape routes through __handleAndroidBack before pause guards & dismisses promoModal first (verified via docListeners below)
    $('promoModal').style.display = 'flex';
    $('helpModal').style.display = 'flex';
    const escHandled = window.__handleAndroidBack() === true && $('promoModal').style.display === 'none' && $('helpModal').style.display === 'flex';
    $('helpModal').style.display = 'none';
    const backOk = escHandled;

    // 4. !S.line early return clears #mvNoteBox & stale HUD
    S.line = null;
    $('mvNoteBox').style.display = 'block'; $('mvNoteBox').textContent = 'stale';
    render();
    const emptyLineOk = $('mvNoteBox').style.display === 'none' && $('mvNoteBox').textContent === '' && $('hintBtn').disabled === true;

    // 5. #sbEngine / #sbBtnsBelow gated on !treeOpenNow
    S.line = ALL.filter(isQueueLine)[0];
    S.sandbox = true; S.sbEngineOn = true; S.sbBasePos = startPos(); S.sbHist = []; S.sbPly = 0;
    $('treePanel').style.display = 'none'; S.treePreviewPos = null;
    render();
    const sbVisibleClosed = $('sbEngine').style.display === 'block' && $('sbBtnsBelow').style.display === 'flex';
    $('treePanel').style.display = 'block'; S.treePreviewPos = startPos();
    render();
    const sbGatedTree = sbVisibleClosed && $('sbEngine').style.display === 'none' && $('sbBtnsBelow').style.display === 'none';
    $('treePanel').style.display = 'none'; S.treePreviewPos = null; S.sandbox = false; S.sbEngineOn = false;

    // 6. isDrillUiPaused includes #promoModal and first-launch #profileModal
    $('profileModal').style.display = 'flex';
    const pauseFirstProf = isDrillUiPaused() === true;
    $('profileModal').style.display = 'none';
    $('promoModal').style.display = 'flex';
    const pausePromo = isDrillUiPaused() === true;
    $('promoModal').style.display = 'none';
    const pauseOk = pauseFirstProf && pausePromo && isDrillUiPaused() === false;

    // 7. #repModal backdrop close
    $('repModal').style.display = 'flex';
    if ($('repModal').onclick) $('repModal').onclick({ target: $('repModal') });
    const repBackdropOk = $('repModal').style.display === 'none';

    const flushMicro = async () => { for (let i = 0; i < 8; i++) await Promise.resolve(); };
    // 8. await downloadFile honors false cancellation
    const origDl = window.downloadFile;
    window.downloadFile = async () => false;
    $('expPgnAllBtn').click();
    await flushMicro();
    const dlCancelOk = /cancel/i.test($('msg').textContent || '');
    window.downloadFile = origDl;

    // 9. #aiSelOutBtn reports info class on copy failure
    $('aiOutText').value = 'patch text';
    const origExec = document.execCommand;
    document.execCommand = () => false;
    $('aiSelOutBtn').click();
    document.execCommand = origExec;
    const selOutOk = $('msg').className === 'info';

    // 10. #clearPatchBtn full reset
    PATCHES = { groups: [], added: [{ id: 'tmp_cp', gid: 'sc', n: 'Tmp', m: '1.e4 e5' }], updated: {}, removed: [] };
    S.spotDrill = true; S.subtreeFilter = { path: ['e4'], label: 'e4', side: 'w' }; S.treePreviewArrows = ['g:e4-e5'];
    const origConf = window.confirm; window.confirm = () => true;
    try { $('clearPatchBtn').click(); await flushMicro(); } finally { window.confirm = origConf; }
    const clearPatchOk = patchCount() === 0 && S.spotDrill === false && S.subtreeFilter === null && S.treePreviewArrows === null;

    // 11. #gmFetchBtn GM_FETCH_ID race fence ignores stale response after #gmClearBtn
    const origFetch = window.fetch;
    let resolveLate = null;
    window.fetch = () => new Promise(res => { resolveLate = res; });
    $('gmUser').value = 'race_user';
    $('gmFetchBtn').click();
    $('gmClearBtn').click();
    if (resolveLate) resolveLate({ ok: true, status: 200, text: async () => '[Event "Late"]\\n[White "race_user"]\\n[Black "opp"]\\n[Result "1-0"]\\n\\n1. e4 e5 1-0' });
    await flushMicro();
    window.fetch = origFetch;
    const gmFenceOk = GAME_CACHE.games.length === 0;

    return { swResetOk, swSameOk, openLearnClosesTree, swBranchPauseOk, aiInvOk, pgnInvOk, backOk, emptyLineOk, sbGatedTree, pauseOk, repBackdropOk, dlCancelOk, selOutOk, clearPatchOk, gmFenceOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M1 bug-4 failed: ' + k));
  // Real document keydown checks for Escape (before typing/pause guards) and f/F flip shortcut
  const kdHandlers = env.docListeners.get('keydown') || [];
  assert(kdHandlers.length > 0, 'document keydown handler must be registered');
  env.getEl('promoModal').style.display = 'flex';
  env.getEl('helpModal').style.display = 'flex';
  let escPrevented = false;
  kdHandlers.forEach(fn => fn({ key: 'Escape', ctrlKey: false, metaKey: false, altKey: false, target: { tagName: 'INPUT' }, preventDefault() { escPrevented = true; } }));
  assert.strictEqual(escPrevented, true, 'Escape must call preventDefault even when target is INPUT');
  assert.strictEqual(env.getEl('promoModal').style.display, 'none', 'Escape must dismiss #promoModal first');
  assert.strictEqual(env.getEl('helpModal').style.display, 'flex', 'Escape must leave #helpModal open when #promoModal was on top');
  env.getEl('helpModal').style.display = 'none';
  // Static checks: refocusSettings across all 14 Settings controls, [data-st-gid] reset & scoped .tb-tabs selector
  const uiSrc = fs.readFileSync(path.join(WWW, 'ui.js'), 'utf8');
  const rfCalls = (uiSrc.match(/refocusSettings\(/g) || []).length;
  assert(rfCalls >= 14, 'Expected >=14 refocusSettings( calls in ui.js, got ' + rfCalls);
  assert(!/querySelectorAll\(['"]\.tb-tabs button\.on['"]\)/.test(uiSrc), 'ui.js must scope .tb-tabs button[data-dr].on');
  assert(uiSrc.includes('exitSandbox(true); cancelBlitzRun();'), 'ui.js [data-st-gid] must cancel Sandbox and Blitz');
});

test('M1 bug-5: JVM native helper tests (flag, APP_CSP, port/userInfo, guessMime/mimeEncoding, cleanupTempFiles, normalizeAcceptMimeTypes), DUMP_LOCALSTORAGE_JS & migrate.html/manifest hygiene', () => {
  const migrateHtml = fs.readFileSync(path.join(WWW, 'migrate.html'), 'utf8');
  assert(!/<script\b/i.test(migrateHtml), 'assets/www/migrate.html must contain zero <script> tags');
  assert(!/\bon[a-z]+\s*=/i.test(migrateHtml), 'assets/www/migrate.html must contain zero inline on*= handlers');
  assert(!/<meta\b[^>]*http-equiv\s*=\s*['"]?refresh/i.test(migrateHtml), 'assets/www/migrate.html must not use meta refresh');
  assert(!/<iframe\b/i.test(migrateHtml), 'assets/www/migrate.html must not contain <iframe>');
  assert(!/<object\b/i.test(migrateHtml), 'assets/www/migrate.html must not contain <object>');
  const manifest = fs.readFileSync(path.join(ROOT, 'AndroidManifest.xml'), 'utf8');
  assert(manifest.includes('android:allowBackup="true"'), 'AndroidManifest.xml must keep android:allowBackup="true"');
  assert(manifest.includes('android:usesCleartextTraffic="false"'), 'AndroidManifest.xml must disable cleartext traffic');
  assert(!manifest.includes('android.permission.VIBRATE'), 'AndroidManifest.xml must not add VIBRATE permission');
  const cfgMatch = manifest.match(/android:configChanges="([^"]+)"/);
  assert(cfgMatch, 'AndroidManifest.xml missing android:configChanges attribute');
  const cfgSet = new Set(cfgMatch[1].split('|').map(s => s.trim()).filter(Boolean));
  for (const cfg of ['orientation', 'screenSize', 'smallestScreenSize', 'screenLayout', 'uiMode', 'keyboardHidden', 'density', 'fontScale', 'locale', 'layoutDirection', 'keyboard']) {
    assert(cfgSet.has(cfg), 'AndroidManifest.xml android:configChanges missing ' + cfg);
  }
  const indexHtml = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
  assert(indexHtml.includes('<link rel="icon" href="data:,">'), 'index.html must include data:, favicon suppression link');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'm1_native_test_'));
  let dumpJs = '';
  try {
    const driverPath = path.join(tmpDir, 'M1NativeHelperDriver.java');
    const driverSrc = `package com.nara.openingreps;

import java.io.File;
import java.io.FileOutputStream;
import java.lang.reflect.Field;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

public class M1NativeHelperDriver {
    private static void check(boolean cond, String msg) {
        if (!cond) throw new AssertionError("FAILED: " + msg);
    }
    public static void main(String[] args) throws Exception {
        check(MainActivity.isOriginMigrationFlagValid("1"), "flag 1 valid");
        check(MainActivity.isOriginMigrationFlagValid(" 1\\n"), "flag trimmed 1 valid");
        check(!MainActivity.isOriginMigrationFlagValid(""), "flag empty invalid");
        check(!MainActivity.isOriginMigrationFlagValid("0"), "flag 0 invalid");
        check(!MainActivity.isOriginMigrationFlagValid("12"), "flag 12 invalid");
        check(!MainActivity.isOriginMigrationFlagValid(null), "flag null invalid");

        String csp = MainActivity.APP_CSP;
        check(csp.contains("default-src 'self'"), "csp default-src");
        check(csp.contains("script-src 'self' 'unsafe-eval'"), "csp script-src");
        check(csp.contains("worker-src 'self' blob:"), "csp worker-src");
        check(csp.contains("style-src 'self' 'unsafe-inline'"), "csp style-src");
        check(csp.contains("connect-src 'self' https://lichess.org"), "csp connect-src");
        check(csp.contains("object-src 'none'"), "csp object-src");
        check(csp.contains("base-uri 'none'"), "csp base-uri");
        check(csp.contains("form-action 'none'"), "csp form-action");
        check(csp.contains("frame-ancestors 'none'"), "csp frame-ancestors");

        check(MainActivity.isAllowedAppPortAndUserInfo(-1, null), "default port ok");
        check(MainActivity.isAllowedAppPortAndUserInfo(443, null), "443 ok");
        check(!MainActivity.isAllowedAppPortAndUserInfo(80, null), "80 blocked");
        check(!MainActivity.isAllowedAppPortAndUserInfo(8443, null), "8443 blocked");
        check(!MainActivity.isAllowedAppPortAndUserInfo(443, "user:pass"), "userInfo blocked");

        check("text/html".equals(MainActivity.guessMime("INDEX.HTML")), "upper HTML mime");
        check("application/javascript".equals(MainActivity.guessMime("APP.JS")), "upper JS mime");
        check("application/wasm".equals(MainActivity.guessMime("SF.WASM")), "upper WASM mime");
        check("image/png".equals(MainActivity.guessMime("ICON.PNG")), "upper PNG mime");
        check("image/svg+xml".equals(MainActivity.guessMime("A.SVG")), "upper SVG mime");
        check("application/octet-stream".equals(MainActivity.guessMime("FILE.BIN")), "unknown mime");
        check(MainActivity.mimeEncoding("image/png") == null, "png encoding null");
        check(MainActivity.mimeEncoding("application/wasm") == null, "wasm encoding null");
        check(MainActivity.mimeEncoding("application/octet-stream") == null, "octet encoding null");
        check("UTF-8".equals(MainActivity.mimeEncoding("image/svg+xml")), "svg encoding utf8");
        check("UTF-8".equals(MainActivity.mimeEncoding("text/html")), "html encoding utf8");

        File filesDir = new File(args[0], "files");
        check(filesDir.mkdirs(), "mkdir filesDir");
        File fTmp = new File(filesDir, "old.tmp");
        File fBak = new File(filesDir, "reps_atomic_v29.json.bak");
        File fJson = new File(filesDir, "reps_atomic_v29.json");
        File fSub = new File(filesDir, "sub.tmp");
        check(fSub.mkdirs(), "mkdir sub.tmp");
        for (File f : new File[]{ fTmp, fBak, fJson }) {
            try (FileOutputStream out = new FileOutputStream(f)) { out.write("x".getBytes(StandardCharsets.UTF_8)); }
        }
        check(MainActivity.cleanupTempFiles(filesDir, false) == 1, "deletes only .tmp file");
        check(!fTmp.exists() && fBak.exists() && fJson.exists() && fSub.isDirectory(), "preserves .bak/.json/dir");

        File cacheDir = new File(args[0], "cache");
        check(cacheDir.mkdirs(), "mkdir cacheDir");
        File cSaf = new File(cacheDir, "saf_pending_1.tmp");
        File cOther = new File(cacheDir, "other.tmp");
        for (File f : new File[]{ cSaf, cOther }) {
            try (FileOutputStream out = new FileOutputStream(f)) { out.write("x".getBytes(StandardCharsets.UTF_8)); }
        }
        check(MainActivity.cleanupTempFiles(cacheDir, true) == 1, "cache saf only deletes saf_pending_*.tmp");
        check(!cSaf.exists() && cOther.exists(), "other.tmp preserved in cache");

        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ ".pgn", "text/plain" }) == null, "bare ext returns null");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "*/*" }) == null, "wildcard returns null");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "text/plain,.pgn" }) == null, "comma-joined ext returns null");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "text/plain, .pgn" }) == null, "comma-space ext returns null");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "text/plain,application/json" }) == null, "comma-joined mimes returns null");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "text/plain;charset=utf-8,.pgn" }) == null, "param comma ext returns null");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "text/plain;charset=utf-8, .pgn" }) == null, "param comma-space ext returns null");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "application/json;v=1,.pgn" }) == null, "param v=1 comma ext returns null");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "text/plain", ";,.pgn" }) == null, "semi-comma ext returns null");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "../.." }) == null, "dot-dot slash rejected");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "text/*" }) == null, "subtype wildcard returns null");
        check(Arrays.equals(new String[]{ "application/json", "text/plain" },
            MainActivity.normalizeAcceptMimeTypes(new String[]{ "Application/JSON; charset=utf-8", "text/plain", "application/json" })),
            "concrete mimes lowercased and deduped");
        check(Arrays.equals(new String[]{ "application/vnd.chess-pgn", "text/plain" },
            MainActivity.normalizeAcceptMimeTypes(new String[]{ "application/vnd.chess-pgn", "text/plain" })),
            "valid rfc6838 mimes preserved");

        check(MainActivity.isFallbackMigrationUrl("file:///android_asset/www/migrate.html?x=1#y"), "fallback url match");
        check(!MainActivity.isFallbackMigrationUrl("file:///android_asset/www/index.html"), "index file url rejected");
        check(MainActivity.isAppOriginUrl("https://appassets.androidplatform.net/index.html"), "app origin match");
        check(MainActivity.isAppOriginUrl("https://APPASSETS.ANDROIDPLATFORM.NET/index.html"), "uppercase app origin match");
        check(MainActivity.isAppOriginUrl("https://appassets.androidplatform.net:443/index.html"), "port 443 app origin match");
        check(!MainActivity.isAppOriginUrl("https://appassets.androidplatform.net:8443/index.html"), "port 8443 rejected");
        check(!MainActivity.isAppOriginUrl("https://user@appassets.androidplatform.net/index.html"), "userinfo rejected");

        Field fDump = MainActivity.class.getDeclaredField("DUMP_LOCALSTORAGE_JS");
        fDump.setAccessible(true);
        System.out.println("DUMP_START");
        System.out.println((String) fDump.get(null));
        System.out.println("DUMP_END");
    }
}`;
    fs.writeFileSync(driverPath, driverSrc, 'utf8');
    const { classesDir, androidJar } = ensureMainActivityCompiled();
    const cp = `${tmpDir}:${classesDir}:${androidJar}`;
    execFileSync('javac', ['-cp', `${classesDir}:${androidJar}`, '-d', tmpDir, driverPath], { stdio: 'pipe', timeout: 15000 });
    const out = execFileSync('java', ['-cp', cp, 'com.nara.openingreps.M1NativeHelperDriver', tmpDir], { encoding: 'utf8', timeout: 15000 });
    const m = out.match(/DUMP_START\n([\s\S]*?)\nDUMP_END/);
    assert(m && m[1].trim().length > 0, 'failed to capture DUMP_LOCALSTORAGE_JS');
    dumpJs = m[1].trim();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // Run compiled DUMP_LOCALSTORAGE_JS in Node vm across normal, SecurityError, and unexpected error cases
  const runDump = (lsMock) => {
    const calls = { ok: [], err: [] };
    const ctx = vm.createContext({
      localStorage: lsMock,
      JSON,
      Object,
      window: {
        AndroidBridge: {
          completeOriginMigration: (s) => calls.ok.push(s),
          reportOriginMigrationError: (s) => calls.err.push(s),
        }
      }
    });
    vm.runInContext(dumpJs, ctx);
    return calls;
  };
  const normalCalls = runDump({
    length: 3,
    key: (i) => ['', 'k1', 'kNull'][i],
    getItem: (k) => (k === 'k1' ? 'v1' : null),
  });
  assert.deepStrictEqual(JSON.parse(normalCalls.ok[0]), { k1: 'v1' });
  assert.strictEqual(normalCalls.err.length, 0);

  const secCalls = runDump({ get length() { const e = new Error('denied'); e.name = 'SecurityError'; throw e; } });
  assert.strictEqual(secCalls.ok[0], '{}');
  assert.strictEqual(secCalls.err.length, 0);

  const ioCalls = runDump({ get length() { throw new Error('transient io'); } });
  assert.strictEqual(ioCalls.ok.length, 0);
  assert.strictEqual(ioCalls.err.length, 1);
});

test('M1 cherry-picks create-2..6: nonCoreHits/blindSpots, loadBalancedFuzzIvl, treePreviewArrows, diagnoseTacticalSlip & decoupled S.haptics', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();

    // create-2: blindSpots reason & trap promote suppression + Branch-3 promo-aware nonCoreHits priority (4>3>2>1) without polluting gaps/hubGapPks
    const sc = allGroups().find(g => g.id === 'sc');
    const inactW = DATA.find(g => g.side === 'w' && g.id !== 'sc');
    const trapLine = ALL.find(l => l.id === 'sc_qg6_nc3_bb4') || sc.lines.find(l => l.k === 'p') || sc.lines[0];
    const origActive = S.activeGids.slice();
    const origPatchesC2 = PATCHES;
    S.activeGids = ['sc'];
    PATCHES = { groups: [], added: [], updated: {}, removed: [] };
    rebuildRepertoire();
    const trapSans = trapLine.sans ? trapLine.sans.slice() : tokens(trapLine.m);
    const gTrap = { id: 'nc_t1', ts: now - 1000, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0,
      sans: trapSans, clk: null };
    const gRealGap = { id: 'nc_g1', ts: now - 2000, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0,
      sans: ['e4','e5','Nf3','Nc6','d4','exd4','Nxd4','h5','Nc3','h4'], clk: null };
    const gBs = { id: 'nc_bs', ts: now - 3000, side: 'b', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0,
      sans: ['e4','c6','d4','d5','e5','Bf5','Nf3','e6'], clk: null };
    const scan2 = analyzeGames([gTrap, gRealGap, gBs], 'u', S.gmFilter);
    const bsCk = [...scan2.blindSpots.values()].find(x => x.gid === 'ck');
    const c2BsOk = !!bsCk && bsCk.reason === 'inactive';
    const ncTrap = [...(scan2.nonCoreHits || new Map()).values()].find(x => x.reason === 'trap');
    const gap0 = [...scan2.gaps.values()][0];
    let c2GapClean = !!ncTrap && ncTrap.san === 'Bb4' && scan2.gaps.size === 1 && !!(gap0 && gap0.oppMove === 'h5');
    // Strict 4 > 3 > 2 > 1 priority ranking test at the same dev >= 4 hub (gRealGap: 7...h5)
    const priMoves = '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 h5 5.Nc3';
    const runPri = (lines) => {
      PATCHES = { groups: [], added: lines, updated: {}, removed: [] };
      rebuildRepertoire();
      const scP = analyzeGames([gRealGap], 'u', S.gmFilter);
      const hit = [...(scP.nonCoreHits || new Map()).values()][0];
      return { hit, gaps: scP.gaps.size, hubGaps: scP.hubGapPks.size };
    };
    const r1 = runPri([{ id: 'nc_r1_trap', gid: 'sc', n: 'R1 Trap', m: priMoves, k: 'p', t: 'trap' }]);
    const r2 = inactW ? runPri([
      { id: 'nc_r1_trap', gid: 'sc', n: 'R1 Trap', m: priMoves, k: 'p', t: 'trap' },
      { id: 'nc_r2_iext', gid: inactW.id, n: 'R2 InactExt', m: priMoves, k: '', t: 'extra' }
    ]) : null;
    const r3 = inactW ? runPri([
      { id: 'nc_r1_trap', gid: 'sc', n: 'R1 Trap', m: priMoves, k: 'p', t: 'trap' },
      { id: 'nc_r2_iext', gid: inactW.id, n: 'R2 InactExt', m: priMoves, k: '', t: 'extra' },
      { id: 'nc_r3_icore', gid: inactW.id, n: 'R3 InactCore', m: priMoves, k: '', t: 'core' }
    ]) : null;
    const r4 = inactW ? runPri([
      { id: 'nc_r1_trap', gid: 'sc', n: 'R1 Trap', m: priMoves, k: 'p', t: 'trap' },
      { id: 'nc_r2_iext', gid: inactW.id, n: 'R2 InactExt', m: priMoves, k: '', t: 'extra' },
      { id: 'nc_r3_icore', gid: inactW.id, n: 'R3 InactCore', m: priMoves, k: '', t: 'core' },
      { id: 'nc_r4_ext', gid: 'sc', n: 'R4 ActExt', m: priMoves, k: '', t: 'extra' }
    ]) : null;
    c2GapClean = c2GapClean && !!inactW &&
      !!r1.hit && r1.hit.reason === 'trap' && r1.hit.sampleLine.id === 'nc_r1_trap' && r1.gaps === 0 && r1.hubGaps === 0 &&
      !!r2.hit && r2.hit.reason === 'inactive' && r2.hit.sampleLine.id === 'nc_r2_iext' && r2.gaps === 0 && r2.hubGaps === 0 &&
      !!r3.hit && r3.hit.reason === 'inactive' && r3.hit.sampleLine.id === 'nc_r3_icore' && r3.gaps === 0 && r3.hubGaps === 0 &&
      !!r4.hit && r4.hit.reason === 'extra' && r4.hit.sampleLine.id === 'nc_r4_ext' && r4.gaps === 0 && r4.hubGaps === 0;
    // Verify trap reason in nonCoreHits if trap diverges >=4
    const origScan = GAME_SCAN;
    GAME_SCAN = {
      source: 'raw', games: 1, filteredOut: 0,
      lapses: new Map(), unseenHits: new Map(), gaps: new Map(), transpositions: new Map(), hesitations: new Map(),
      horizons: new Map(), strugglingHorizons: new Map(),
      blindSpots: new Map([['b|t', { hubPk: 'h', gid: 'sc', name: 'T', side: 'b', reason: 'trap', count: 1, scored: 0, scoreN: 1, maxDepth: 6, sampleLine: { id: 't', k: 'p', n: 'Trap', moves: [] }, samplePrefix: ['e4'] }]]),
      nonCoreHits: new Map([['w|t', { gapKey: 'w|t', hubPk: 'h', gid: 'sc', name: 'T', side: 'w', reason: 'trap', san: 'Qh5', count: 1, scored: 0, scoreN: 1, maxDepth: 8, sampleLine: { id: 't', k: 'p', n: 'Trap', moves: [] }, samplePrefix: ['e4','e5','Nf3','Nc6'] }]]),
      lapsePks: new Set(), hesPks: new Set(), hubGapPks: new Map(), unseenByLineId: new Map(), lapseByLineId: new Map()
    };
    renderGameScan('t');
    const c2NoTrapPromote = !$('gmOut').innerHTML.includes('data-bspromote') && !$('gmOut').innerHTML.includes('data-ncpromote') && $('gmOut').innerHTML.includes('Non-Core Repertoire Hits');
    GAME_SCAN = origScan;
    PATCHES = origPatchesC2;
    S.activeGids = origActive;
    rebuildRepertoire();

    // create-3: ANKI_DEFAULTS.loadBalance false, loadBalancedFuzzIvl (2 AM +3h, active queue only, excludes, nearest-target tie-break, maxIvl clamp), easyPreviewIvl unfuzzed
    const c3DefaultOff = ANKI_DEFAULTS.loadBalance === false;
    const am2 = new Date(2026, 11, 27, 2, 0, 0).getTime(); // 2 AM -> +3h study-day boundary
    const lo = Math.max(3, Math.floor(10 * 0.9)), hi = Math.ceil(10 * 1.1);
    const actQ = ALL.filter(isQueueLine);
    const inactL = ALL.find(l => !isQueueLine(l));
    ST = {};
    let qIdx = 0;
    for (let k = lo; k <= hi; k++) {
      if (k === 10) continue; // leave day +10 empty -> load 0
      ST[actQ[qIdx++].id] = { state: 'review', reps: 2, ivl: k, S: k, D: 5, due: snapToStudyDay(am2, k), lapses: 0, seen: 1 };
    }
    const exclSelfId = actQ[qIdx++].id;
    const exclBoolId = actQ[qIdx++].id;
    const exclNewId = actQ[qIdx++].id;
    // Excluded entries (self, bool due, new, inactive opening, orphan) on day 10 must NOT count against day 10 load
    ST[exclSelfId] = { state: 'review', reps: 2, ivl: 10, S: 10, D: 5, due: snapToStudyDay(am2, 10), lapses: 0, seen: 1 };
    ST[exclBoolId] = { state: 'review', reps: 2, ivl: 10, S: 10, D: 5, due: true, lapses: 0, seen: 1 };
    ST[exclNewId] = { state: 'new', reps: 0, ivl: 0, S: 0, D: 5, due: snapToStudyDay(am2, 10), lapses: 0, seen: 0 };
    if (inactL) ST[inactL.id] = { state: 'review', reps: 2, ivl: 10, S: 10, D: 5, due: snapToStudyDay(am2, 10), lapses: 0, seen: 1 };
    ST['orphan_dead_day10'] = { state: 'review', reps: 2, ivl: 10, S: 10, D: 5, due: snapToStudyDay(am2, 10), lapses: 0, seen: 1 };
    const pickedDay = loadBalancedFuzzIvl(10, 180, am2, exclSelfId);
    const clampedDay = loadBalancedFuzzIvl(100, 105, am2, '');
    const huge16 = loadBalancedFuzzIvl(1e16, 0, am2, '');
    const huge308 = loadBalancedFuzzIvl(1e308, 0, am2, '');
    const hugeSpan = loadBalancedFuzzIvl(50000, 100000, am2, '');
    // Nearest-target tie-break when all lo..hi have load 0
    ST = {};
    const tieDay = loadBalancedFuzzIvl(10, 180, am2, '');
    const easyUnfuzzed = JSON.stringify(easyPreviewIvl({ state: 'review', reps: 4, ivl: 10, S: 10, D: 5, due: now - DAY, lastRev: now - 10*DAY, lapses: 0, seen: 1 }, now, Object.assign({}, ANKI_DEFAULTS, { loadBalance: true }))) === JSON.stringify(easyPreviewIvl({ state: 'review', reps: 4, ivl: 10, S: 10, D: 5, due: now - DAY, lastRev: now - 10*DAY, lapses: 0, seen: 1 }, now, Object.assign({}, ANKI_DEFAULTS, { loadBalance: false })));
    const c3Ok = c3DefaultOff && !!inactL && pickedDay === 10 && clampedDay <= 105 && huge16 === 1e16 && huge308 === 1e308 && hugeSpan === 50000 && tieDay === 10 && easyUnfuzzed;

    // create-4: renderPlanArrows no-fallback on overrideArrows !== undefined + clearTreePreviewState
    const svg = $('planSvg');
    S.showArrows = true; S.workout = null;
    S.line = { p: { a: ['g:e2-e4'] } };
    S.treePreviewPos = startPos(); S.treePreviewLast = {}; S.treePreviewSide = 'w'; S.treePreviewArrows = ['b:d2-d4'];
    renderPlanArrows(false, null);
    const ovNullEmpty = svg.innerHTML === '';
    renderPlanArrows(false, []);
    const ovArrEmpty = svg.innerHTML === '';
    clearTreePreviewState();
    const clearedTree = S.treePreviewPos === null && S.treePreviewLast === null && S.treePreviewSide === null && S.treePreviewArrows === null;
    const c4Ok = ovNullEmpty && ovArrEmpty && clearedTree;

    // create-5: pin-aware non-spoiling diagnoseTacticalSlip (check, pin White/Black, underpromotion, EP guard, winning-capture exchange, <=60 chars)
    const foolPos = parseFEN('rnbqkbnr/pppp1ppp/8/4p3/8/5P2/PPPPP1PP/RNBQKBNR w KQkq - 0 2');
    const badFool = parseSAN(foolPos, 'g4');
    const expFool = parseSAN(foolPos, 'g3');
    const foolMsg = diagnoseTacticalSlip(foolPos, badFool, expFool);
    // White pin-aware hanging rook (Re4 pinned to Ke1 by Re8 -> Rf4 hangs) vs unpinned (Re4 defends Rf4)
    const pinPosW = parseFEN('4rrk1/8/8/8/4RR2/8/P7/4K3 w - - 0 1');
    const noPinPosW = parseFEN('5rk1/8/8/8/4RR2/8/P7/4K3 w - - 0 1');
    const pinRes = diagnoseTacticalSlip(pinPosW, parseSAN(pinPosW, 'a3'), parseSAN(pinPosW, 'Rh4'));
    const noPinRes = diagnoseTacticalSlip(noPinPosW, parseSAN(noPinPosW, 'a3'), parseSAN(noPinPosW, 'Rh4'));
    // Black pin-aware hanging rook (re4 pinned to ke8 by Re1 -> rf4 hangs) vs unpinned (re4 defends rf4)
    const pinPosB = parseFEN('4k3/p7/8/8/4rr2/8/8/4RRK1 b - - 0 1');
    const noPinPosB = parseFEN('4k3/p7/8/8/4rr2/8/8/5RK1 b - - 0 1');
    const pinResB = diagnoseTacticalSlip(pinPosB, parseSAN(pinPosB, 'a6'), parseSAN(pinPosB, 'Rh4'));
    const noPinResB = diagnoseTacticalSlip(noPinPosB, parseSAN(noPinPosB, 'a6'), parseSAN(noPinPosB, 'Rh4'));
    // Pinned Black attacker cannot take White pawn
    const pinAtkPos = parseFEN('4k3/8/8/3Pr3/8/8/8/4RK2 w - - 0 1');
    const pinAtkMsg = diagnoseTacticalSlip(pinAtkPos, parseSAN(pinAtkPos, 'Kf2'), parseSAN(pinAtkPos, 'Kg2'));
    // Legal White-to-move underpromotion check (Black threatens a1=N+ checking Kb3)
    const promoPos = parseFEN('6k1/8/8/8/8/1K6/p6P/8 w - - 0 1');
    const upMsg = diagnoseTacticalSlip(promoPos, parseSAN(promoPos, 'h3'), parseSAN(promoPos, 'Kxa2'));
    // EP guard: valid EP reports winning capture; mutating b[ep] non-null prevents treating it as EP
    const epP = parseFEN('7k/8/8/3pP3/8/8/P7/4K3 w - d6 0 1');
    const epValidMsg = diagnoseTacticalSlip(epP, parseSAN(epP, 'a3'), parseSAN(epP, 'exd6'));
    const epOcc = Object.assign({}, epP, { b: epP.b.slice() });
    epOcc.b[epOcc.ep] = 'P';
    const epMsg = diagnoseTacticalSlip(epOcc, parseSAN(epOcc, 'a3'), parseSAN(epOcc, 'exd6'));
    // Winning capture net exchange: Qxe5 losing Q for P+P (-7) and Qxe5 Rxe5 Bxe5 (-3) must NOT say "winning"
    const loseQ1 = parseFEN('7k/8/3p4/4p3/8/8/P3Q3/4R1K1 w - - 0 1');
    const loseQ1Msg = diagnoseTacticalSlip(loseQ1, { from: sqi('a2'), to: sqi('a3') }, { from: sqi('e2'), to: sqi('e5') });
    const loseQ2 = parseFEN('k3r3/8/8/4p3/3B4/8/8/4Q1K1 w - - 0 1');
    const loseQ2Msg = diagnoseTacticalSlip(loseQ2, parseSAN(loseQ2, 'Kh1'), parseSAN(loseQ2, 'Qxe5'));
    const freePawn = parseFEN('7k/8/8/4p3/8/8/P3Q3/6K1 w - - 0 1');
    const freePawnMsg = diagnoseTacticalSlip(freePawn, { from: sqi('a2'), to: sqi('a3') }, { from: sqi('e2'), to: sqi('e5') });
    // 2-ply & x-ray SEE regressions: losing multi-defender captures must NOT say "winning"
    const see1 = parseFEN('3r3k/8/4p3/3n4/8/5B2/P2Q4/6K1 w - - 0 1');
    const see1Msg = diagnoseTacticalSlip(see1, { from: sqi('a2'), to: sqi('a3') }, { from: sqi('f3'), to: sqi('d5') });
    const see2 = parseFEN('7k/8/4p3/3nr3/8/5B2/P2Q4/6K1 w - - 0 1');
    const see2Msg = diagnoseTacticalSlip(see2, { from: sqi('a2'), to: sqi('a3') }, { from: sqi('f3'), to: sqi('d5') });
    const see3 = parseFEN('7k/2n5/4p3/3n4/8/5B2/P2Q4/6K1 w - - 0 1');
    const see3Msg = diagnoseTacticalSlip(see3, { from: sqi('a2'), to: sqi('a3') }, { from: sqi('f3'), to: sqi('d5') });
    const see4 = parseFEN('k3r3/4r3/8/4n3/8/2B5/P3Q3/6K1 w - - 0 1');
    const see4Msg = diagnoseTacticalSlip(see4, { from: sqi('a2'), to: sqi('a3') }, { from: sqi('c3'), to: sqi('e5') });
    // Winning captures: Bxe5 exchange (+2), pinned defender, Bxe5 dxe5 Qxe5 (+1)
    const seeExch = parseFEN('7k/8/3p4/4r3/8/2B5/P7/6K1 w - - 0 1');
    const seeExchMsg = diagnoseTacticalSlip(seeExch, { from: sqi('a2'), to: sqi('a3') }, { from: sqi('c3'), to: sqi('e5') });
    const seePinDef = parseFEN('R3r2k/8/8/4n3/8/2B5/7P/R6K w - - 0 1');
    const seePinDefMsg = diagnoseTacticalSlip(seePinDef, { from: sqi('h2'), to: sqi('h3') }, { from: sqi('c3'), to: sqi('e5') });
    const seeRecapWin = parseFEN('7k/8/3p4/4n3/8/2B5/P3Q3/6K1 w - - 0 1');
    const seeRecapWinMsg = diagnoseTacticalSlip(seeRecapWin, { from: sqi('a2'), to: sqi('a3') }, { from: sqi('c3'), to: sqi('e5') });
    const c5Ok = foolMsg === 'Allows a check' && !foolMsg.includes('g3') && !foolMsg.includes('Qh4') &&
      pinRes === 'Leaves a piece hanging' && noPinRes === '' &&
      pinResB === 'Leaves a piece hanging' && noPinResB === '' &&
      pinAtkMsg === '' &&
      upMsg === 'Allows a check' &&
      epValidMsg === 'Missed a winning capture' && !epValidMsg.includes('exd6') && !epValidMsg.includes('d6') &&
      epMsg === '' &&
      loseQ1Msg === 'Missed a capture' && loseQ2Msg === 'Missed a capture' &&
      freePawnMsg === 'Missed a winning capture' &&
      see1Msg === 'Missed a capture' && see2Msg === 'Missed a capture' &&
      see3Msg === 'Missed a capture' && see4Msg === 'Missed a capture' &&
      seeExchMsg === 'Missed a winning capture' && seePinDefMsg === 'Missed a winning capture' &&
      seeRecapWinMsg === 'Missed a winning capture';

    // create-6: decoupled S.haptics + loadPrefsForProfile reset to true + serializePrefs
    let vibs = 0;
    const origVib = navigator.vibrate;
    navigator.vibrate = () => { vibs++; return true; };
    let c6Ok = false;
    try {
      S.muted = true; S.haptics = true; haptic(10); const vMutedOn = vibs;
      S.muted = false; S.haptics = false; haptic(10); const vUnmutedOff = vibs;
      localStorage.setItem(pKey('prefs'), JSON.stringify({ muted: false }));
      S.haptics = false;
      loadPrefsForProfile();
      const resetToTrue = S.haptics === true;
      S.haptics = false;
      const savedFalse = JSON.parse(serializePrefs()).haptics === false;
      c6Ok = vMutedOn === 1 && vUnmutedOff === 1 && resetToTrue && savedFalse;
    } finally {
      navigator.vibrate = origVib;
      S.haptics = true; S.muted = false;
    }

    return { c2BsOk, c2GapClean, c2NoTrapPromote, c3Ok, c4Ok, c5Ok, c6Ok };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M1 create-2..6 failed: ' + k));
  const srsSrc = fs.readFileSync(path.join(WWW, 'srs.js'), 'utf8');
  assert.strictEqual((srsSrc.match(/loadBalancedFuzzIvl\(/g) || []).length, 8, 'srs.js must define and wire loadBalancedFuzzIvl at all 7 gradeAnki() sites');
});

console.log('\n=== 8. Milestone 2 Training Studio Phase 1 MVP (S.workout, WORKOUT_REC, pressure, cram, gauntlet) ===');

test('M2 non-SRS isolation: ST/POS_M/POS_ERR/DAILY_STAT/REVLOG/PATCHES byte-identical across pressure, cram, gauntlet & SRS guards', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    // Seed rich non-empty SRS state across all 6 stores so any accidental mutation is caught
    const scCore = ALL.find(l => l.gid === 'sc' && tierOf(l) === 'core' && l.moves.length >= 6);
    const scTrap = ALL.find(l => l.gid === 'sc' && (l.k === 'p' || tierOf(l) === 'trap')) || scCore;
    ST[scCore.id] = { state: 'review', reps: 4, ivl: 6, S: 6, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 5 * DAY, lapses: 1, s: 2, seen: 1, leech: 1 };
    const expPk = scCore.keys[2];
    const expMk = moveKeyOf(scCore.moves[2]);
    $('profileModal').style.display = 'none'; SHOW_FIRST_LAUNCH = false;
    // posR = 0.88 exact FSRS inverse for expiring cram
    const expAge = ((5 / FSRS_FACTOR) * (Math.pow(0.88, -2) - 1)) * DAY;
    POS_M[expPk] = { ok: 4, S: 5, last: now - expAge, bad: 0, mv: expMk };
    POS_ERR[scCore.keys[4]] = { streak: 0, lastOk: 0, moves: { a3: { cnt: 2, last: now - 3600000, first: now - 7200000 } } };
    DAILY_STAT.streak = 3;
    DAILY_STAT.lastGoalDay = localDayKey(new Date(now));
    REVLOG.push({ id: scCore.id, ts: now - DAY, st: 'review', q: 'good', maxSec: 11, gf: 2, zone: 'trap_punchline' });
    PATCHES = { groups: [], added: [], updated: { [scCore.id]: { n: scCore.n } }, removed: [] };
    S.lastFinish = { mode: 'drill', line: scCore, q: 'good', before: Object.assign({}, ST[scCore.id]), res: Object.assign({}, ST[scCore.id]), highlights: [], newAuto: 0, overridden: null };

    const snap = () => ({
      ST: JSON.stringify(ST),
      POS_M: JSON.stringify(POS_M),
      POS_ERR: JSON.stringify(POS_ERR),
      DAILY_STAT: JSON.stringify(DAILY_STAT),
      REVLOG: JSON.stringify(REVLOG),
      PATCHES: JSON.stringify(PATCHES),
    });
    const same = (a, b) => Object.keys(a).every(k => a[k] === b[k]);
    const before = snap();

    // Helper: run current active card cleanly or with a wrong move / timeout
    const playRight = () => {
      const mv = S.line.moves[S.ply];
      attemptMove(mv.from, mv.to, mv.promo);
    };
    const playWrong = () => {
      for (let f = 0; f < 64; f++) {
        const pc = S.pos.b[f];
        if (!pc || colorOf(pc) !== S.pos.turn) continue;
        for (let t = 0; t < 64; t++) {
          if (f === t) continue;
          const m = userMove(S.pos, f, t);
          if (!m) continue;
          const exp = S.line.moves[S.ply];
          if (m.from !== exp.from || m.to !== exp.to || (m.promo || 'Q') !== (exp.promo || 'Q')) {
            attemptMove(f, t, m.promo);
            return true;
          }
        }
      }
      return false;
    };
    const driveUntilDone = (maxSteps) => {
      let guard = 0;
      while (S.workout && !S.workout.over && guard++ < (maxSteps || 120)) {
        if (userTurn()) playRight();
        if (S.workout && S.workout.msgTimerId) {
          const fn = clearPendingMsg();
          if (fn) fn();
        }
      }
    };

    // Track timeouts cleanly for deterministic stepping
    const origSetTimeout = window.setTimeout;
    const origClearTimeout = window.clearTimeout;
    const pendingTo = new Map();
    let seq = 1;
    window.setTimeout = (fn, ms) => { const id = seq++; pendingTo.set(id, { fn, ms }); return id; };
    window.clearTimeout = (id) => { pendingTo.delete(id); };
    const drainNext = () => {
      const first = pendingTo.entries().next();
      if (first.done) return false;
      const [id, item] = first.value;
      pendingTo.delete(id);
      item.fn();
      return true;
    };
    const clearPendingMsg = () => {
      if (S.workout && S.workout.msgTimerId && pendingTo.has(S.workout.msgTimerId)) {
        const id = S.workout.msgTimerId;
        const item = pendingTo.get(id);
        pendingTo.delete(id);
        return item.fn;
      }
      return null;
    };

    let guardsOk = false;
    let pressureOk = false;
    let cramAllOk = true;
    let gauntletOk = false;
    let restartNoGradeOk = false;

    try {
      // 1. Pressure: hit, wrong move, timeout + re-queue, and completion
      const pStarted = startWorkout('pressure', { sub: 'blitz', limit: 3 });
      // Drain opponent auto-plays if any
      while (S.workout && !userTurn() && !S.workout.over && drainNext()) {}
      // Direct SRS guard checks during S.workout
      overrideLastGrade('easy');
      overrideLastGrade('shaky');
      const dirtyBefore = JSON.stringify(ST);
      S.mistakes = 2; S.usedHint = true; S.ply = 2; S.autoTo = 0; S.done = false; S.graded = false;
      penalizeIfDirty();
      S.moveT0 = Date.now() - 12000;
      recordMoveThinkTime();
      const dirtyAfter = JSON.stringify(ST);
      // requestRestartLine() is blocked on clocked pressure (H2-3) and performs zero grading
      const tok0 = S.token;
      const idx0 = S.workout.idx;
      requestRestartLine();
      restartNoGradeOk = S.token === tok0 && S.workout.idx === idx0 && !S.graded && S.mistakes === 2 && !S.restartArmed;
      loadWorkoutCard();
      while (S.workout && !userTurn() && !S.workout.over && drainNext()) {}

      // Direct play() during S.workout performs zero POS_M / POS_ERR writes
      const pmBeforePlay = JSON.stringify(POS_M);
      const peBeforePlay = JSON.stringify(POS_ERR);
      const autoPksBefore = S.todayNewAutoPks ? S.todayNewAutoPks.size : 0;
      const expMv0 = S.line.moves[S.ply];
      play(expMv0, true);
      const playClean = JSON.stringify(POS_M) === pmBeforePlay && JSON.stringify(POS_ERR) === peBeforePlay && ((S.todayNewAutoPks ? S.todayNewAutoPks.size : 0) === autoPksBefore);
      // Reload card cleanly and exercise hit -> wrong -> timeout -> complete
      loadWorkoutCard();
      while (S.workout && !userTurn() && !S.workout.over && drainNext()) {}
      // First card: wrong move then right move (re-queued)
      const playedWrong = playWrong();
      playRight();
      while (S.workout && !S.workout.over) {
        if (pendingTo.size) { drainNext(); continue; }
        if (userTurn()) {
          if (S.workout.fails === 1 && S.workout.idx === 1) {
            handlePressureTimeout();
          } else {
            playRight();
          }
        } else {
          break;
        }
      }
      pressureOk = pStarted && playedWrong && !!S.workout && S.workout.over === true && S.workout.total === 3 && S.workout.fails >= 2;
      guardsOk = dirtyBefore === dirtyAfter && playClean && same(before, snap());
      exitWorkout(true);
      pendingTo.clear();

      // 2. Cram: all 4 decks, clocked & unclocked
      const decks = ['expiring', 'horizon', 'traps', 'leech'];
      for (const sub of decks) {
        for (const clock of [false, true]) {
          const ok = startWorkout('cram', { sub, clock });
          if (!ok) { cramAllOk = false; continue; }
          let steps = 0;
          while (S.workout && !S.workout.over && steps++ < 500) {
            if (pendingTo.size) { drainNext(); continue; }
            if (userTurn()) playRight();
            else break;
          }
          if (!S.workout || !S.workout.over) cramAllOk = false;
          exitWorkout(true);
          pendingTo.clear();
        }
      }

      // 3. Gauntlet: sibling replies + completion
      const gOk = startWorkout('gauntlet', {});
      let gSteps = 0;
      while (S.workout && !S.workout.over && gSteps++ < 200) {
        if (pendingTo.size) { drainNext(); continue; }
        if (userTurn()) playRight();
        else break;
      }
      gauntletOk = gOk && !!S.workout && S.workout.over === true && S.workout.cleared === S.workout.total && S.workout.total >= 2;
      exitWorkout(true);
      pendingTo.clear();
    } finally {
      window.setTimeout = origSetTimeout;
      window.clearTimeout = origClearTimeout;
    }

    const after = snap();
    return {
      byteIdentical: same(before, after),
      guardsOk,
      pressureOk,
      cramAllOk,
      gauntletOk,
      restartNoGradeOk,
      diffKeys: Object.keys(before).filter(k => before[k] !== after[k]),
    };
  })()`);
  assert.strictEqual(res.byteIdentical, true, 'SRS stores mutated during workout: ' + res.diffKeys.join(','));
  assert.strictEqual(res.guardsOk, true, 'SRS guards failed during S.workout');
  assert.strictEqual(res.pressureOk, true, 'pressure hit/wrong/timeout/complete flow failed');
  assert.strictEqual(res.cramAllOk, true, 'cram all-4-deck clocked+unclocked run failed');
  assert.strictEqual(res.gauntletOk, true, 'gauntlet completion flow failed');
  assert.strictEqual(res.restartNoGradeOk, true, 'requestRestartLine() did not restart cleanly without grading');
  // Explicit source guard check: attemptMove must gate canAutoSwitch with !S.workout
  const drillSrc = fs.readFileSync(path.join(WWW, 'drill.js'), 'utf8');
  assert(/const\s+canAutoSwitch\s*=\s*!S\.workout\s*&&/.test(drillSrc), 'canAutoSwitch must be guarded with !S.workout');
});

test('M2 WORKOUT_REC: 32-key schema, <=2048B clamped size, backup/disk exclusion, native snapshot, DIRTY_PENDING_BY_PROFILE, reset & empty-run guard', async () => {
  const diskBodies = [];
  const env = createAppEnv({
    fetch: async (url, opts) => {
      if (String(url).includes('/api/progress') && opts && opts.body) diskBodies.push(String(opts.body));
      return { ok: true, json: async () => ({ ok: true }) };
    }
  });
  const res = await env.eval(`(async () => {
    const expectedKeys = [
      'v', 'lastDay', 'totalRuns', 'totalCleared',
      'prBulletBest', 'prBlitzBest', 'prRapidBest', 'prStreakBest', 'prFastMs',
      'crRuns', 'crClearedBest', 'crCleanPctBest',
      'gaRuns', 'gaCleanBest', 'gaHubsCleared',
      'trRuns', 'trStreakBest', 'trColdBest',
      'pqRuns', 'pqPctBest', 'pqStreakBest',
      'shRuns', 'sh2Best', 'sh4Best', 'shBlindBest',
      'cbRuns', 'cbHeldBest', 'cbBestCp',
      'wuRuns', 'wuBestSec', 'wuStreak', 'wuLastDay'
    ];
    const defKeys = Object.keys(WORKOUT_REC_DEFAULTS);
    const schema32Ok = defKeys.length === 32 && expectedKeys.every(k => defKeys.includes(k));

    // Worst-case clamped sanitization (drops unknown keys, clamps pct/cp/max/dates, normalizes -0)
    const rawMax = { evilExtra: 'drop', v: 99, lastDay: '2099-12-31', wuLastDay: 'bad-date', crCleanPctBest: 150, pqPctBest: -5, cbBestCp: -50000, totalRuns: 999999999, totalCleared: -0, prFastMs: NaN };
    defKeys.forEach(k => { if (!(k in rawMax)) rawMax[k] = 999999999; });
    const sanitized = sanitizeWorkoutRec(rawMax);
    const serializedMax = JSON.stringify(sanitized);
    const clampOk = !('evilExtra' in sanitized) && sanitized.v === 1 && sanitized.lastDay === '2099-12-31' &&
      sanitized.wuLastDay === '' && sanitized.crCleanPctBest === 100 && sanitized.pqPctBest === 0 &&
      sanitized.cbBestCp === -9999 && sanitized.totalRuns === 99999999 && Object.is(sanitized.totalCleared, 0) &&
      sanitized.prFastMs === 0;

    // Seed non-default WORKOUT_REC
    WORKOUT_REC = sanitizeWorkoutRec({ lastDay: '2026-12-29', totalRuns: 5, totalCleared: 19, prBlitzBest: 8, prStreakBest: 6, crRuns: 2, gaRuns: 1 });
    S.workout = { kind: 'pressure', sub: 'blitz', total: 0, cleared: 0, over: false, queue: [], results: [] };
    completeWorkoutRun();
    const emptyNoUpdate = WORKOUT_REC.totalRuns === 5 && WORKOUT_REC.totalCleared === 19;
    exitWorkout(true);

    // Excluded from encodeSave() / REPS_V4
    const encoded = encodeSave();
    const decodedV4 = JSON.parse(decodeURIComponent(escape(atob(encoded.slice('REPS_V4:'.length)))));
    const encExcludes = !('workoutRec' in decodedV4) && !('workout' in decodedV4) && !('WORKOUT_REC' in decodedV4);

    // Excluded from exportJsonBtn download payload
    let exportRaw = '';
    const origDl = window.downloadFile;
    window.downloadFile = async (_fn, txt) => { exportRaw = txt; return true; };
    try {
      $('exportJsonBtn').click();
      await Promise.resolve();
      await Promise.resolve();
    } finally {
      window.downloadFile = origDl;
    }
    const exportObj = exportRaw ? JSON.parse(exportRaw) : {};
    const exportExcludes = !!exportRaw && !('workoutRec' in exportObj) && !('workout' in exportObj) && !('WORKOUT_REC' in exportObj);

    // Disk save exclusion: flushDirtyStorageNow after saveWorkoutRec must NOT trigger /api/progress
    DISK_MODE = true;
    saveWorkoutRec();
    flushDirtyStorageNow();
    const storedLocal = localStorage.getItem(pKey('workoutRec'));
    const nativeSnap = JSON.parse(buildNativeSnapshotPayload());
    const nativeMirrors = !!(nativeSnap && nativeSnap.kv && nativeSnap.kv[pKey('workoutRec')]);

    // scheduleDiskSave body must not contain workoutRec even if called directly
    scheduleDiskSave();

    // Failed write retained in DIRTY_PENDING_BY_PROFILE across switchProfile()
    const origSet = localStorage.setItem;
    let retainedAcrossSwitch = false;
    let flushedAfterRetry = false;
    try {
      WORKOUT_REC.prBlitzBest = 12;
      localStorage.setItem = (k, v) => {
        if (k === 'reps.p.nara.workoutRec') throw new Error('QuotaExceededError');
        return origSet.call(localStorage, k, v);
      };
      saveWorkoutRec();
      flushDirtyStorageNow();
      const swBlockedOrKept = DIRTY_PENDING_BY_PROFILE.has('nara') && DIRTY_PENDING_BY_PROFILE.get('nara').has('workoutRec');
      // Force profile switch to simulate cross-profile pending retention
      const prevPid = PROFILE_ID;
      PROFILE_ID = 'yatta';
      loadStorage();
      retainedAcrossSwitch = swBlockedOrKept && DIRTY_PENDING_BY_PROFILE.has('nara') && DIRTY_PENDING_BY_PROFILE.get('nara').has('workoutRec');
      // Restore writer and flush while on yatta -> nara workoutRec must still flush cleanly
      localStorage.setItem = origSet;
      flushDirtyStorageNow();
      const naraAfter = JSON.parse(localStorage.getItem('reps.p.nara.workoutRec') || '{}');
      flushedAfterRetry = naraAfter.prBlitzBest === 12;
      PROFILE_ID = prevPid;
      loadStorage();
    } finally {
      localStorage.setItem = origSet;
    }

    // Cleared on resetAllSrsData()
    WORKOUT_REC.prBlitzBest = 15;
    WORKOUT_REC.totalRuns = 9;
    saveWorkoutRec();
    flushDirtyStorageNow();
    resetAllSrsData();
    flushDirtyStorageNow();
    const savedReset = JSON.parse(localStorage.getItem(pKey('workoutRec')) || '{}');
    const resetCleared = WORKOUT_REC.totalRuns === 0 && WORKOUT_REC.prBlitzBest === 0 && savedReset.totalRuns === 0 && savedReset.prBlitzBest === 0;

    // Genuine completed run (w.total > 0) DOES update WORKOUT_REC
    S.workout = { kind: 'pressure', sub: 'blitz', total: 2, cleared: 2, fails: 0, streak: 2, bestStreak: 2, fastMs: 900, results: [{ ok: true }, { ok: true }], over: false, queue: [], tempoSec: 5 };
    completeWorkoutRun();
    flushDirtyStorageNow();
    const updatedOnReal = WORKOUT_REC.totalRuns === 1 && WORKOUT_REC.totalCleared === 2 && WORKOUT_REC.prBlitzBest === 2 && WORKOUT_REC.prFastMs === 900 && WORKOUT_REC.prStreakBest === 2;
    exitWorkout(true);

    return {
      schema32Ok,
      clampOk,
      serializedMax,
      emptyNoUpdate,
      encExcludes,
      exportExcludes,
      hasStoredLocal: !!storedLocal,
      nativeMirrors,
      retainedAcrossSwitch,
      flushedAfterRetry,
      resetCleared,
      updatedOnReal,
    };
  })()`);
  env.flushAllTimers();
  await new Promise(r => setTimeout(r, 15));
  const maxUtf8Bytes = Buffer.byteLength(res.serializedMax, 'utf8');
  assert.strictEqual(res.schema32Ok, true, 'WORKOUT_REC_DEFAULTS must have exact 32 keys');
  assert.strictEqual(res.clampOk, true, 'sanitizeWorkoutRec clamping/validation failed');
  assert(maxUtf8Bytes <= 2048, 'WORKOUT_REC max UTF-8 size exceeds 2048 bytes: ' + maxUtf8Bytes);
  assert.strictEqual(res.emptyNoUpdate, true, 'empty workout (total===0) must not update WORKOUT_REC');
  assert.strictEqual(res.encExcludes, true, 'encodeSave()/REPS_V4 must exclude workoutRec/workout');
  assert.strictEqual(res.exportExcludes, true, 'exportJsonBtn must exclude workoutRec/workout');
  assert.strictEqual(res.hasStoredLocal, true, 'WORKOUT_REC must persist locally');
  assert.strictEqual(res.nativeMirrors, true, 'buildNativeSnapshotPayload must mirror workoutRec locally');
  assert.strictEqual(res.retainedAcrossSwitch, true, 'failed workoutRec write must be retained in DIRTY_PENDING_BY_PROFILE across switchProfile');
  assert.strictEqual(res.flushedAfterRetry, true, 'retained workoutRec write must flush on retry');
  assert.strictEqual(res.resetCleared, true, 'resetAllSrsData must clear WORKOUT_REC');
  assert.strictEqual(res.updatedOnReal, true, 'genuine completed workout must update WORKOUT_REC');
  assert(diskBodies.length >= 1, 'expected scheduleDiskSave fetch capture');
  for (const b of diskBodies) {
    assert(!b.includes('workoutRec') && !b.includes('WORKOUT_REC'), 'scheduleDiskSave body must exclude workoutRec');
  }
});

test('M2 pressure: tempo math (+1s at ply>=16), final-2s tick/haptic pause & hidden suppression, timeout re-queue, pause/resume & safe unlockAudioCtx', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const tempoOk =
      calcPressureTempoSec('bullet', 0) === 2.5 &&
      calcPressureTempoSec('bullet', 15) === 2.5 &&
      calcPressureTempoSec('bullet', 16) === 3.5 &&
      calcPressureTempoSec('blitz', 15) === 5 &&
      calcPressureTempoSec('blitz', 16) === 6 &&
      calcPressureTempoSec('rapid', 15) === 10 &&
      calcPressureTempoSec('rapid', 16) === 11;

    // Deterministic interval manager + audio/haptic spies
    const origSI = window.setInterval, origCI = window.clearInterval;
    const origST = window.setTimeout, origCT = window.clearTimeout;
    const origVib = navigator.vibrate;
    const origBeep = beep;
    const origVisDesc = Object.getOwnPropertyDescriptor(document, 'visibilityState');
    const ivs = new Map();
    let ivSeq = 1;
    const beeps = [];
    const vibs = [];
    let visState = 'visible';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visState });
    window.setInterval = (fn) => { const id = ivSeq++; ivs.set(id, fn); return id; };
    window.clearInterval = (id) => { ivs.delete(id); };
    window.setTimeout = () => 9999;
    window.clearTimeout = () => {};
    navigator.vibrate = (p) => { vibs.push(p); return true; };
    beep = (t) => { beeps.push(t); };
    S.haptics = true;
    S.muted = false;

    const tickAll = () => { [...ivs.values()].forEach(fn => fn()); };

    let tickVisibleOk = false;
    let pausedSuppressOk = false;
    let hiddenSuppressOk = false;
    let pauseResumeRemOk = false;
    let timeoutRequeueOk = false;

    try {
      // Force visible, unpaused workout card at user's turn
      $('profileModal').style.display = 'none'; SHOW_FIRST_LAUNCH = false;
      $('workoutSheet').style.display = 'none';
      const ok = startWorkout('pressure', { sub: 'blitz', limit: 6 });
      const w = S.workout;
      // Ensure user turn & fresh 5s clock
      w.cur = w.queue[0]; S.line = w.cur.line; S.ply = w.cur.targetPly;
      w.endPly = S.ply + 1; S.done = false;
      startPressureClock();
      const totalMs = Math.round(w.tempoSec * 1000);

      // Pause/resume preserves remaining ms cleanly
      w.deadlineAt = Date.now() + 2400;
      pauseWorkoutClock();
      const pausedRem = w.pausedRemMs;
      const stoppedOnPause = w.timerId === 0 && w.deadlineAt === 0;
      // Resume restores deadlineAt = now + pausedRem
      resumeWorkoutClock();
      const remAfterResume = w.deadlineAt - Date.now();
      pauseResumeRemOk = ok && stoppedOnPause && Math.abs(pausedRem - 2400) <= 50 && Math.abs(remAfterResume - pausedRem) <= 50;

      // Final 2s visible & unpaused fires beep('tick') + scalar haptic(12) twice (sec=2, sec=1)
      beeps.length = 0; vibs.length = 0;
      w.lastTickSec = 3;
      w.deadlineAt = Date.now() + 1800;
      tickAll();
      w.deadlineAt = Date.now() + 900;
      tickAll();
      tickVisibleOk = beeps.filter(b => b === 'tick').length === 2 &&
        vibs.filter(v => v === 12).length === 2;

      // Paused via #workoutSheet open suppresses tick & haptic and pauses clock
      beeps.length = 0; vibs.length = 0;
      w.lastTickSec = 3;
      w.deadlineAt = Date.now() + 1500;
      $('workoutSheet').style.display = 'flex';
      tickAll();
      pausedSuppressOk = beeps.length === 0 && vibs.length === 0 && w.timerId === 0 && w.pausedRemMs > 0;
      $('workoutSheet').style.display = 'none';
      resumeWorkoutClock();

      // Hidden tab (visibilityState === 'hidden') suppresses tick & haptic and pauses clock
      beeps.length = 0; vibs.length = 0;
      w.lastTickSec = 3;
      w.deadlineAt = Date.now() + 1500;
      visState = 'hidden';
      tickAll();
      hiddenSuppressOk = beeps.length === 0 && vibs.length === 0 && w.timerId === 0 && w.pausedRemMs > 0;
      visState = 'visible';
      resumeWorkoutClock();

      // Timeout fires haptic([30,25,30]) and re-queues card at idx + 4
      beeps.length = 0; vibs.length = 0;
      const timedCardId = w.cur.line.id + ':' + w.cur.targetPly;
      const qLenBefore = w.queue.length;
      const targetPos = Math.min(w.idx + 4, qLenBefore);
      handlePressureTimeout();
      const requeued = w.queue[targetPos];
      timeoutRequeueOk = vibs.some(v => Array.isArray(v) && v.length === 3 && v[0] === 30 && v[1] === 25 && v[2] === 30) &&
        w.queue.length === qLenBefore + 1 &&
        !!requeued && (requeued.line.id + ':' + requeued.targetPly) === timedCardId &&
        requeued.requeued === true && requeued.requeueCnt === 1 &&
        w.fails === 1 && w.streak === 0 && S.hint === 2 && S.flash >= 0 && totalMs >= 5000;

      exitWorkout(true);
    } finally {
      window.setInterval = origSI; window.clearInterval = origCI;
      window.setTimeout = origST; window.clearTimeout = origCT;
      navigator.vibrate = origVib;
      beep = origBeep;
      if (origVisDesc) Object.defineProperty(document, 'visibilityState', origVisDesc);
      else delete document.visibilityState;
      $('workoutSheet').style.display = 'none';
    }

    // Safe unlockAudioCtx() under missing, suspended (incl. rejected resume), and throwing AudioContext
    const origAC = window.AudioContext, origWAC = window.webkitAudioContext;
    let unlockOk = false;
    try {
      delete window.AudioContext; delete window.webkitAudioContext;
      audioCtx = null;
      unlockAudioCtx();
      const missingOk = audioCtx === null;

      let resumed = 0;
      window.AudioContext = function() {
        this.state = 'suspended';
        this.resume = () => { resumed++; return Promise.reject(new Error('blocked')); };
      };
      audioCtx = null;
      unlockAudioCtx();
      const suspOk = resumed === 1;

      window.AudioContext = function() { throw new Error('AudioContext denied'); };
      audioCtx = null;
      unlockAudioCtx();
      const throwOk = audioCtx === null;

      unlockOk = missingOk && suspOk && throwOk;
    } finally {
      if (origAC !== undefined) window.AudioContext = origAC; else delete window.AudioContext;
      if (origWAC !== undefined) window.webkitAudioContext = origWAC; else delete window.webkitAudioContext;
      audioCtx = null;
    }

    return { tempoOk, pauseResumeRemOk, tickVisibleOk, pausedSuppressOk, hiddenSuppressOk, timeoutRequeueOk, unlockOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M2 pressure check failed: ' + k));
});

test('M2 cram: Day-1 fresh profile, Expiring Auto strict bounds, Horizon gid filter, Traps & Slow, Leech parity, needHits 2 vs 1 clocked', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    // 1. Fresh Day-1 profile
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = [];
    const day1 = getCramDeckCounts(now);
    const expFalse = startWorkout('cram', { sub: 'expiring' });
    const leechFalse = startWorkout('cram', { sub: 'leech' });
    const hzCards = mineCramDeck('horizon', now);
    const day1Ok = day1.expiring === 0 && expFalse === false &&
      day1.leech === 0 && leechFalse === false &&
      day1.horizon > 0 && hzCards.every(c => c.targetPly === (c.line.side === 'w' ? 0 : 1)) &&
      day1.traps > 0;

    // 2. Expiring Auto strict posR & preconditions
    // posR(e, now) = Math.pow(0.5, elapsedDays / S) -> 0.5^(t/S)
    // For S = 10: r=0.88 -> t = -10 * log2(0.88) days; r=0.80 -> -10*log2(0.80); r=0.98 -> -10*log2(0.98)
    const scLines = ALL.filter(l => l.gid === 'sc' && tierOf(l) === 'core' && l.keys && l.keys.length >= 16);
    const seen = new Set();
    const pickUnique = () => {
      for (const l of scLines) {
        for (const k of getUserTurnPlies(l)) {
          const pk = l.keys[k];
          if (pk && !seen.has(pk) && k >= 2) { seen.add(pk); return { l, k, pk, mk: moveKeyOf(l.moves[k]) }; }
        }
      }
      return null;
    };
    const pInc = pickUnique();
    const pLow = pickUnique();
    const pHigh = pickUnique();
    const pBadMv = pickUnique();
    const pNoMv = pickUnique();
    const pLowOk = pickUnique();
    const pBadGeLast = pickUnique();
    const pBlocked = pickUnique();
    const ageForR = (targetR, Sval) => ((Sval / FSRS_FACTOR) * (Math.pow(targetR, -2) - 1)) * DAY;

    POS_M[pInc.pk]       = { ok: 3, S: 10, last: now - ageForR(0.88, 10), bad: 0, mv: pInc.mk };
    POS_M[pLow.pk]       = { ok: 4, S: 10, last: now - ageForR(0.80, 10), bad: 0, mv: pLow.mk };
    POS_M[pHigh.pk]      = { ok: 4, S: 10, last: now - ageForR(0.98, 10), bad: 0, mv: pHigh.mk };
    POS_M[pBadMv.pk]     = { ok: 4, S: 10, last: now - ageForR(0.88, 10), bad: 0, mv: 'a2-a3' };
    POS_M[pNoMv.pk]      = { ok: 4, S: 10, last: now - ageForR(0.88, 10), bad: 0 };
    POS_M[pLowOk.pk]     = { ok: 2, S: 10, last: now - ageForR(0.88, 10), bad: 0, mv: pLowOk.mk };
    const tBadLast = now - ageForR(0.88, 10);
    POS_M[pBadGeLast.pk] = { ok: 4, S: 10, last: tBadLast, bad: tBadLast, mv: pBadGeLast.mk };
    POS_M[pBlocked.pk]   = { ok: 4, S: 10, last: now - ageForR(0.88, 10), bad: 0, mv: pBlocked.mk };
    POS_ERR[pBlocked.pk] = { streak: 0, lastOk: 0, moves: { a3: { cnt: 3, last: now - 1000, first: now - 2000 } } };

    const expDeck = mineCramDeck('expiring', now);
    const expPks = expDeck.map(c => c.pk);
    const expOk = expPks.includes(pInc.pk) &&
      !expPks.includes(pLow.pk) &&
      !expPks.includes(pHigh.pk) &&
      !expPks.includes(pBadMv.pk) &&
      !expPks.includes(pNoMv.pk) &&
      !expPks.includes(pLowOk.pk) &&
      !expPks.includes(pBadGeLast.pk) &&
      !expPks.includes(pBlocked.pk);

    // 3. Horizon Edge respects gid
    const hzSc = mineCramDeck('horizon', now, { gid: 'sc' });
    const hzDr = mineCramDeck('horizon', now, { gid: 'dr' });
    const hzGidOk = hzSc.length > 0 && hzSc.every(c => c.line.gid === 'sc') &&
      hzDr.length > 0 && hzDr.every(c => c.line.gid === 'dr');

    // 4. Traps & Slow: maxSec >= 8, trap_punchline, active k==='p' || tierOf==='trap'
    const slowLine = ALL.find(l => isActiveLine(l) && tierOf(l) === 'core' && l.k !== 'p');
    const punchLine = ALL.filter(l => isActiveLine(l) && tierOf(l) === 'core' && l.k !== 'p' && l.id !== slowLine.id)[0];
    REVLOG = [
      { id: slowLine.id, ts: now - 1000, st: 'review', q: 'good', maxSec: 8 },
      { id: punchLine.id, ts: now - 2000, st: 'review', q: 'again', maxSec: 3, zone: 'trap_punchline' }
    ];
    const trapsDeck = mineCramDeck('traps', now);
    const trapIds = new Set(trapsDeck.map(c => c.line.id));
    const hasActiveTrap = trapsDeck.some(c => c.line.k === 'p' || tierOf(c.line) === 'trap');
    const trapsOk = trapIds.has(slowLine.id) && trapIds.has(punchLine.id) && hasActiveTrap;

    // 5. Leech Rescue: ST.leech===1 and REVLOG.gf>=2, parity-safe startPly
    const wLeech = ALL.find(l => isActiveLine(l) && l.side === 'w' && tierOf(l) === 'core' && l.moves.length >= 6);
    const bLeech = ALL.find(l => isActiveLine(l) && l.side === 'b' && tierOf(l) === 'core' && l.moves.length >= 6);
    ST[wLeech.id] = { state: 'review', reps: 3, ivl: 2, S: 2, D: 8, lapses: 4, leech: 1, due: now + DAY };
    REVLOG.push({ id: bLeech.id, ts: now - 3000, st: 'review', q: 'again', gf: 2 });
    const leechDeck = mineCramDeck('leech', now);
    const wCard = leechDeck.find(c => c.line.id === wLeech.id);
    const bCard = leechDeck.find(c => c.line.id === bLeech.id);
    const leechOk = !!wCard && wCard.startPly % 2 === 0 && wCard.startPly === Math.max(0, wCard.targetPly - 2) &&
      !!bCard && bCard.startPly % 2 === 1 && bCard.startPly === Math.max(1, bCard.targetPly - 2);

    // 6. needHits: 2 unclocked vs 1 clocked Blitz 5s + runtime re-queue proof
    const needUnclocked = mineCramDeck('traps', now, { clock: false })[0].needHits;
    const needClocked = mineCramDeck('traps', now, { clock: true })[0].needHits;
    const origST = window.setTimeout;
    window.setTimeout = () => 9999;
    let runtimeNeedOk = false;
    try {
      startWorkout('cram', { sub: 'expiring', clock: false });
      const qLen0 = S.workout.queue.length;
      S.mistakes = 0; S.workout.cur = S.workout.queue[0]; S.workout.cur.hits = 0; S.workout.cur.needHits = 2;
      finishWorkoutCard();
      const requeuedAfter1 = S.workout.queue.length === qLen0 + 1 && S.workout.cleared === 0;
      exitWorkout(true);

      startWorkout('cram', { sub: 'expiring', clock: true });
      const isBlitzClock = S.workout.tempoSec === 5;
      S.mistakes = 0; S.workout.cur = S.workout.queue[0];
      finishWorkoutCard();
      const clearedAfter1 = S.workout.cleared === 1;
      exitWorkout(true);
      runtimeNeedOk = needUnclocked === 2 && needClocked === 1 && requeuedAfter1 && isBlitzClock && clearedAfter1;
    } finally {
      window.setTimeout = origST;
    }

    return { day1Ok, expOk, hzGidOk, trapsOk, leechOk, runtimeNeedOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M2 cram check failed: ' + k));
});

test('M2 gauntlet: collectGauntletHubs (2..6 promo-aware, non-terminal), hideName isolation & handoff finish card exits S.workout', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const hubs = collectGauntletHubs({});
    const hubsOk = hubs.length > 0 && hubs.every(h => {
      if (h.replies.length < 2 || h.replies.length > 6) return false;
      const mks = new Set(h.replies.map(r => r.mk));
      return mks.size === h.replies.length && h.replies.every(r => r.nextPly < r.line.moves.length);
    });

    // Promo-aware reply dedupe + terminal reply exclusion check on ACTIVE_POS_INDEX
    const origIdx = ACTIVE_POS_INDEX.w;
    let promoHubOk = false;
    try {
      const dummyLine = ALL.find(l => l.side === 'w' && isActiveLine(l) && tierOf(l) === 'core' && l.moves.length >= 4);
      const mockMap = new Map();
      mockMap.set('SYN_PROMO_HUB', [
        { san: 'a8=Q', move: { from: sqi('a7'), to: sqi('a8'), promo: 'Q' }, lines: [{ l: dummyLine, nextPly: 2 }] },
        { san: 'a8=N', move: { from: sqi('a7'), to: sqi('a8'), promo: 'N' }, lines: [{ l: dummyLine, nextPly: 2 }] },
        // Terminal move (nextPly >= moves.length) must be excluded
        { san: 'h8=Q', move: { from: sqi('h7'), to: sqi('h8'), promo: 'Q' }, lines: [{ l: dummyLine, nextPly: dummyLine.moves.length }] },
      ]);
      ACTIVE_POS_INDEX.w = mockMap;
      const synHubs = collectGauntletHubs({ hubPk: 'SYN_PROMO_HUB', side: 'w' });
      promoHubOk = synHubs.length === 1 && synHubs[0].replies.length === 2 &&
        synHubs[0].replies.some(r => r.mk.endsWith('Q')) &&
        synHubs[0].replies.some(r => r.mk.endsWith('N'));
    } finally {
      ACTIVE_POS_INDEX.w = origIdx;
    }

    // hideName: true on S.workout without mutating user's S.hideName
    S.hideName = false;
    const origST = window.setTimeout;
    window.setTimeout = () => 9999;
    let hideNameOk = false;
    let handoffOk = false;
    try {
      const started = startWorkout('gauntlet', {});
      hideNameOk = started && S.workout.hideName === true && S.hideName === false;
      const titleDuring = $('title').textContent;
      const subDuring = $('submeta').textContent;
      hideNameOk = hideNameOk && titleDuring.includes('[Name Hidden]') && subDuring.includes('Blind Recall');

      // Complete run and check finish card handoff buttons exit S.workout cleanly before launching
      completeWorkoutRun();
      const ideaHtml = $('idea').innerHTML;
      const hasBtns = ideaHtml.includes('woFinSpotBtn') && ideaHtml.includes('woFinLearnBtn') && (S.workout.handoff.prefixSans.length === 0 || ideaHtml.includes('woFinSubBtn'));
      const savedHo = S.workout.handoff;

      // Test Spot Drill handoff
      $('woFinSpotBtn').onclick();
      const spotOk = S.workout === null && S.spotDrill === true && S.spotScopeLabel === 'Gauntlet' && S.spotQueue.length >= 1;
      toggleSpotDrill(false);

      // Test Learn handoff
      startWorkout('gauntlet', { hubPk: savedHo.hubPk, side: savedHo.side, prefixSans: savedHo.prefixSans, gid: savedHo.gid });
      completeWorkoutRun();
      $('woFinLearnBtn').onclick();
      const learnOk = S.workout === null && S.mode === 'learn' && !!S.line;

      // Test Drill Subtree handoff (using a hub with non-empty prefixSans)
      const subHub = hubs.find(h => h.prefixSans && h.prefixSans.length >= 2) || hubs[0];
      startWorkout('gauntlet', { hubPk: subHub.hubPk, side: subHub.side, prefixSans: subHub.prefixSans, gid: subHub.gid });
      completeWorkoutRun();
      let subOk = true;
      if (subHub.prefixSans.length > 0) {
        $('woFinSubBtn').onclick();
        subOk = S.workout === null && !!S.subtreeFilter && S.subtreeFilter.path.length === subHub.prefixSans.length;
        clearSubtreeFilter();
      }
      handoffOk = hasBtns && spotOk && learnOk && subOk;
    } finally {
      window.setTimeout = origST;
      exitWorkout(true);
    }

    return { hubsOk, promoHubOk, hideNameOk, handoffOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M2 gauntlet check failed: ' + k));
});

test('M2 gauntlet launched from Learn mode masks #title/#submeta, hides #learnBtns/#mvNoteBox & suppresses future #moves', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const origST = window.setTimeout;
    window.setTimeout = () => 9999;
    try {
      S.mode = 'learn';
      S.hideName = false;
      S.sandbox = false;
      const started = startWorkout('gauntlet', {});
      if (!started || !S.workout) return { started: false };
      const statePreserved = S.workout.hideName === true && S.mode === 'drill' && S.hideName === false;
      const titleMasked = $('title').textContent.includes('[Name Hidden]');
      const subMasked = $('submeta').textContent.includes('Blind Recall');
      const learnBtnsHidden = $('learnBtns').style.display === 'none';
      const mvHtml = $('moves').innerHTML || '';
      const futureMovesHidden = !mvHtml.includes('data-k="' + S.ply + '"') && !mvHtml.includes('fut">') || (mvHtml.includes('fut">…') && !mvHtml.includes('data-k="' + S.ply + '"'));
      // Verify mvNoteBox stays hidden even if current line has a move comment on S.ply or S.ply-1
      const origC = S.line.c;
      S.line.c = Object.assign({}, origC || {}, { [S.ply]: 'SECRET_LEARN_NOTE', [Math.max(0, S.ply - 1)]: 'SECRET_PREV_NOTE' });
      render();
      const noteHidden = $('mvNoteBox').style.display === 'none' && !$('mvNoteBox').textContent.includes('SECRET_');
      S.line.c = origC;
      completeWorkoutRun();
      const unmaskedOnFinish = !$('title').textContent.includes('[Name Hidden]') && S.mode === 'drill' && S.hideName === false;
      return { started, statePreserved, titleMasked, subMasked, learnBtnsHidden, futureMovesHidden, noteHidden, unmaskedOnFinish };
    } finally {
      window.setTimeout = origST;
      exitWorkout(true);
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M2 gauntlet Learn-mode masking failed: ' + k));
});

test('M2 lifecycle & M1 Wave 3 L5: isDrillUiPaused, __handleAndroidBack precedence, data-hpress, .st-hz-cram stopPropagation, #trGauntletBtn, #switchBranchBtn guard & stale promoModal', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const origST = window.setTimeout;
    window.setTimeout = () => 9999;
    try {
      // 1. isDrillUiPaused includes workoutSheet
      $('profileModal').style.display = 'none'; SHOW_FIRST_LAUNCH = false;
      $('workoutSheet').style.display = 'none';
      const unpaused = !isDrillUiPaused();
      $('workoutSheet').style.display = 'flex';
      const pausedSheet = isDrillUiPaused();
      // __handleAndroidBack closes #workoutSheet first
      const backSheet = window.__handleAndroidBack() === true && $('workoutSheet').style.display === 'none';

      // 2. __handleAndroidBack pops S.workout ABOVE S.sandbox
      const origExitWo = exitWorkout, origExitSb = exitSandbox;
      const backCalls = [];
      let backWo = false;
      try {
        exitWorkout = (...a) => { backCalls.push('exitWorkout'); return origExitWo(...a); };
        exitSandbox = (...a) => { backCalls.push(a[0] === true ? 'exitSandbox:silent' : 'exitSandbox'); return origExitSb(...a); };
        startWorkout('pressure', { sub: 'blitz', limit: 3 });
        backCalls.length = 0;
        S.sandbox = true;
        const backRet = window.__handleAndroidBack();
        backWo = backRet === true && backCalls[0] === 'exitWorkout' && !backCalls.includes('exitSandbox') && S.workout === null;
      } finally {
        exitWorkout = origExitWo;
        exitSandbox = origExitSb;
        S.sandbox = false;
      }

      // 3. data-hpress closes drawer, calls unlockAudioCtx, starts focused Pressure
      const scLine = ALL.find(l => l.gid === 'sc' && tierOf(l) === 'core' && l.keys && l.keys.length >= 6);
      const hesPk = scLine.keys[2];
      const origScan = GAME_SCAN;
      const origOutQsa = $('gmOut').querySelectorAll;
      const origDocQsa = document.querySelectorAll;
      const origAC = window.AudioContext;
      let acCreated = 0;
      let drawerClosed = false;
      const mockHpress = document.createElement('button');
      mockHpress.dataset = { hpress: '0' };
      const mockDrawer = { classList: { remove(c) { if (c === 'open') drawerClosed = true; } } };
      try {
        window.AudioContext = function() { acCreated++; this.state = 'suspended'; this.resume = () => Promise.resolve(); };
        audioCtx = null;
        GAME_SCAN = {
          source: 'raw', games: 1, filteredOut: 0,
          lapses: new Map(), unseenHits: new Map(), gaps: new Map(), transpositions: new Map(),
          hesitations: new Map([['w|hp', { pk: hesPk, line: scLine, ply: 2, san: scLine.sans[2], count: 1, speed: 'blitz', maxThink: 25, avgThink: 25, maxPct: 12, resolved: false }]]),
          horizons: new Map(), strugglingHorizons: new Map(), blindSpots: new Map(), nonCoreHits: new Map(),
          lapsePks: new Set(), hesPks: new Set([hesPk]), hubGapPks: new Map(), unseenByLineId: new Map(), lapseByLineId: new Map()
        };
        $('gmOut').querySelectorAll = (sel) => sel === '[data-hpress]' ? [mockHpress] : [];
        document.querySelectorAll = (sel) => sel === '.drawer.open' ? [mockDrawer] : [];
        renderGameScan('hp');
        mockHpress.click();
      } finally {
        GAME_SCAN = origScan;
        $('gmOut').querySelectorAll = origOutQsa;
        document.querySelectorAll = origDocQsa;
        if (origAC !== undefined) window.AudioContext = origAC; else delete window.AudioContext;
        audioCtx = null;
      }
      const hpressOk = drawerClosed && acCreated === 1 && !!S.workout && S.workout.kind === 'pressure' && S.workout.cur.pk === hesPk;
      exitWorkout(true);

      // 4. .st-hz-cram calls stopPropagation so parent [data-st-gid] does NOT fire
      const sp = $('statsPanel');
      const origSpQsa = sp.querySelectorAll;
      const mockCramBtn = document.createElement('button');
      mockCramBtn.dataset = { hzCram: 'sc' };
      const mockGidRow = document.createElement('div');
      mockGidRow.dataset = { stGid: 'sc' };
      let gidRowFired = false;
      let stopped = false;
      try {
        sp.querySelectorAll = (sel) => {
          if (sel === '[data-hz-cram]') return [mockCramBtn];
          if (sel === '[data-st-gid]') return [mockGidRow];
          return [];
        };
        sp.style.display = 'none';
        $('statsTogBtn').click(); // opens & binds handlers
        const origGidClick = mockGidRow.onclick;
        mockGidRow.onclick = (e) => { gidRowFired = true; if (origGidClick) origGidClick(e); };
        const ev = { stopPropagation() { stopped = true; }, preventDefault() {} };
        mockCramBtn.onclick(ev);
        if (!stopped && mockGidRow.onclick) mockGidRow.onclick(ev);
      } finally {
        sp.querySelectorAll = origSpQsa;
        sp.style.display = 'none';
      }
      const hzCramOk = stopped && !gidRowFired && !!S.workout && S.workout.kind === 'cram' && S.workout.sub === 'horizon' && S.workout.cfg.gid === 'sc';
      exitWorkout(true);

      // 5. #trGauntletBtn launches matching hub
      const hub = collectGauntletHubs({}).find(h => h.prefixSans && h.prefixSans.length >= 2);
      const savedTab = S.tab, savedFilt = S.filt, savedStruct = S.struct;
      S.tab = TABS.findIndex(t => t.gid === hub.gid);
      if (S.tab < 0) S.tab = TABS.length - 1;
      S.filt = 'all'; S.struct = 'all';
      S.treePath = hub.prefixSans.slice();
      $('treePanel').style.display = 'block';
      window.renderTreePanel();
      const trBtn = $('trGauntletBtn');
      const hadTrBtn = !!trBtn && typeof trBtn.onclick === 'function';
      if (hadTrBtn) trBtn.onclick();
      const trGauntletOk = hadTrBtn && !!S.workout && S.workout.kind === 'gauntlet' && S.workout.handoff.hubPk === hub.hubPk;
      exitWorkout(true);
      S.tab = savedTab; S.filt = savedFilt; S.struct = savedStruct;
      $('treePanel').style.display = 'none';

      // 6. M1 Wave 3 L5: #switchBranchBtn.onclick double-click guard (no throw)
      const altTarget = ALL.find(l => l.gid === 'sc' && l.moves.length >= 4);
      S.sandbox = false; S.workout = null; S.mode = 'drill'; S.hideName = false;
      S.pos = makeMove(makeMove(startPos(), altTarget.moves[0]), altTarget.moves[1]);
      S.ply = 2; S.autoTo = 0; S.done = false; S.graded = false;
      S.altBranch = { line: altTarget, nextPly: 3, move: altTarget.moves[2], transposed: false };
      render();
      const sbBtn = $('switchBranchBtn');
      let dblClickOk = false;
      if (sbBtn && typeof sbBtn.onclick === 'function') {
        sbBtn.onclick();
        sbBtn.onclick();
        dblClickOk = S.altBranch === null && S.line && S.line.id === altTarget.id;
      }

      // 7. M1 Wave 3 L5: stale promoModal button click does NOT dismiss/unpause a newer #promoModal
      const origBodyAppend = document.body.appendChild;
      const origGetById = document.getElementById;
      let activeModal = null;
      const modals = [];
      let staleGuardOk = false;
      try {
        document.body.appendChild = (el) => {
          if (el.id === 'promoModal') {
            el.remove = () => { if (activeModal === el) activeModal = null; };
            activeModal = el;
            modals.push(el);
          }
          return el;
        };
        document.getElementById = (id) => id === 'promoModal' ? activeModal : origGetById.call(document, id);
        promptPromotionChoice('w', () => {});
        const modal1 = modals[0];
        const staleBtn = modal1.children[0].children[1]; // Q button inside box
        // Open newer modal replacing #promoModal
        promptPromotionChoice('b', () => {});
        const modal2 = modals[1];
        // Click stale modal1 button -> must NOT clear modal2 or unpause
        staleBtn.onclick();
        const keptModal2 = activeModal === modal2 && isDrillUiPaused() === true;
        // Clicking modal2 button DOES dismiss modal2
        modal2.children[0].children[1].onclick();
        const closedModal2 = activeModal === null;
        staleGuardOk = keptModal2 && closedModal2;
      } finally {
        document.body.appendChild = origBodyAppend;
        document.getElementById = origGetById;
      }

      return { unpaused, pausedSheet, backSheet, backWo, hpressOk, hzCramOk, trGauntletOk, dblClickOk, staleGuardOk };
    } finally {
      window.setTimeout = origST;
      exitWorkout(true);
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M2 lifecycle/L5 check failed: ' + k));
});

test('M2 Fix 2: workout nav guards (jumpToPly/arrows/swipe/#moves), blitz mode exit, flushSwitch saveWorkoutRec', () => {
  const env = createAppEnv();
  const fireKey = (key) => {
    const fns = env.docListeners.get('keydown') || [];
    let prevented = false;
    const ev = { key, ctrlKey: false, metaKey: false, altKey: false, target: { tagName: 'BODY' }, preventDefault() { prevented = true; } };
    fns.forEach(fn => fn(ev));
    return prevented;
  };
  const pending = new Map();
  let seq = 9000;
  const origST = env.win.setTimeout;
  const origCT = env.win.clearTimeout;
  env.win.setTimeout = (fn, ms) => { const id = seq++; pending.set(id, { fn, ms }); return id; };
  env.win.clearTimeout = (id) => { pending.delete(id); };

  const fireNavAll = (targetPly) => {
    const prevKey = fireKey('ArrowLeft');
    const nextKey = fireKey('ArrowRight');
    env.eval(`(() => {
      jumpToPly(${targetPly});
      const sqEl = { dataset: { i: '0' }, querySelector: () => null };
      const pTarget = { closest: (sel) => sel === '.sq' ? sqEl : null };
      $('board').dispatchEvent({ type: 'pointerdown', target: pTarget, button: 0, pointerId: 7, clientX: 220, clientY: 120 });
      $('board').dispatchEvent({ type: 'pointerup', target: pTarget, button: 0, pointerId: 7, clientX: 90, clientY: 120 });
      const mvEl = { dataset: { k: '0' }, closest: (sel) => sel === '.mv' ? mvEl : null };
      $('moves').dispatchEvent({ type: 'click', target: mvEl });
    })()`);
    return { prevKey, nextKey };
  };
  const snapNav = () => env.eval(`({
    ply: S.ply, token: S.token, done: S.done, hint: S.hint, msg: S.msg,
    idx: S.workout ? S.workout.idx : -1,
    over: S.workout ? S.workout.over : false,
    msgTimerId: S.workout ? S.workout.msgTimerId : 0
  })`);
  const drainNonTimer = () => {
    for (const [id, item] of [...pending.entries()]) {
      if (env.eval(`S.workout ? S.workout.msgTimerId : 0`) === id) continue;
      if (env.eval(`S.workout ? S.workout.timerId : 0`) === id) continue;
      pending.delete(id);
      item.fn();
      return true;
    }
    return false;
  };
  const flushNonClock = () => { let n = 0; while (n++ < 40 && drainNonTimer()) {} };
  const playExpected = () => env.eval(`(() => { const m = S.line.moves[S.ply]; if (!m) return false; attemptMove(m.from, m.to, m.promo); return true; })()`);

  try {
    // 1. P1-1a: Drill mode mid-msgTimerId transition
    env.eval(`S.mode = 'drill'; startWorkout('pressure', { sub: 'rapid', limit: 2 });`);
    flushNonClock();
    assert.strictEqual(playExpected(), true, 'P1-1a failed to play expected move');
    const midBefore = snapNav();
    assert.strictEqual(midBefore.done, true, 'P1-1a expected S.done === true');
    assert(midBefore.msgTimerId > 0 && pending.has(midBefore.msgTimerId), 'P1-1a expected pending msgTimerId');
    const midKeys = fireNavAll(0);
    const midAfter = snapNav();
    assert.strictEqual(midKeys.prevKey || midKeys.nextKey, false, 'P1-1a Arrow keys should not preventDefault during S.workout');
    assert.deepStrictEqual(midAfter, midBefore, 'P1-1a nav mutated mid-transition workout state');
    assert(pending.has(midBefore.msgTimerId), 'P1-1a msgTimerId was cancelled');
    const advItem = pending.get(midBefore.msgTimerId);
    pending.delete(midBefore.msgTimerId);
    advItem.fn();
    flushNonClock();
    assert.strictEqual(env.eval(`S.workout.idx`), 1, 'P1-1a msgTimerId did not advance to card 1');
    env.eval(`exitWorkout(true);`);
    pending.clear();

    // 2. P1-1b: Learn-mode launch (no S.hint=2 or Next: <SAN> leak)
    env.eval(`S.mode = 'learn'; startWorkout('gauntlet', {});`);
    flushNonClock();
    const lrnBefore = snapNav();
    assert.strictEqual(lrnBefore.hint, 0, 'P1-1b expected S.hint === 0 in gauntlet');
    fireNavAll(Math.max(0, lrnBefore.ply + 1));
    const lrnAfter = snapNav();
    assert.deepStrictEqual(lrnAfter, lrnBefore, 'P1-1b nav mutated learn-launched workout state');
    assert(!/Next:/i.test(lrnAfter.msg), 'P1-1b leaked Next: SAN message');
    env.eval(`exitWorkout(true);`);
    pending.clear();

    // 3. P1-1c: Finish card (S.workout.over === true)
    env.eval(`S.mode = 'drill'; startWorkout('pressure', { sub: 'rapid', limit: 1 });`);
    flushNonClock();
    assert.strictEqual(playExpected(), true, 'P1-1c failed to solve card');
    const finBefore = snapNav();
    assert.strictEqual(finBefore.over, true, 'P1-1c expected S.workout.over === true');
    assert.strictEqual(finBefore.done, true, 'P1-1c expected S.done === true');
    fireNavAll(0);
    const finAfter = snapNav();
    assert.deepStrictEqual(finAfter, finBefore, 'P1-1c nav mutated finish card state');
    assert(!/Next:/i.test(finAfter.msg), 'P1-1c leaked Next: SAN behind finish card');
    env.eval(`exitWorkout(true);`);
    pending.clear();

    // 4. P1-2: startWorkout() launched while S.mode === 'blitz'
    const blitzRes = env.eval(`(() => {
      const origQsa = document.querySelectorAll;
      const btns = ['drill', 'learn', 'blitz'].map(m => {
        const b = document.createElement('button');
        b.dataset = { mode: m };
        if (m === 'blitz') { b.classList.add('on'); b.classList.add('blitz-on'); }
        return b;
      });
      try {
        document.querySelectorAll = (sel) => sel === '#modeSeg button' ? btns : origQsa.call(document, sel);
        S.mode = 'blitz';
        $('blitzHud').style.display = 'block';
        $('drillBtns').style.display = 'none';
        const started = startWorkout('pressure', { sub: 'blitz', limit: 2 });
        render();
        return {
          started,
          mode: S.mode,
          hud: $('blitzHud').style.display,
          drillBtns: $('drillBtns').style.display,
          drillOn: btns[0].classList.contains('on'),
          learnOn: btns[1].classList.contains('on'),
          blitzOn: btns[2].classList.contains('on'),
          anyBlitzCls: btns.some(b => b.classList.contains('blitz-on'))
        };
      } finally {
        document.querySelectorAll = origQsa;
        exitWorkout(true);
      }
    })()`);
    assert.strictEqual(blitzRes.started, true, 'P1-2 startWorkout failed from blitz');
    assert.strictEqual(blitzRes.mode, 'drill', 'P1-2 S.mode must switch to drill');
    assert.strictEqual(blitzRes.hud, 'none', 'P1-2 #blitzHud must be hidden');
    assert.strictEqual(blitzRes.drillBtns, 'flex', 'P1-2 #drillBtns must be shown');
    assert.strictEqual(blitzRes.drillOn, true, 'P1-2 Drill button must have .on');
    assert.strictEqual(blitzRes.learnOn, false, 'P1-2 Learn button must not have .on');
    assert.strictEqual(blitzRes.blitzOn, false, 'P1-2 Blitz button must not have .on');
    assert.strictEqual(blitzRes.anyBlitzCls, false, 'P1-2 no #modeSeg button may keep .blitz-on');

    // 5. P1-3: flushSwitch() persists unsaved WORKOUT_REC.totalRuns
    const flushRes = env.eval(`(() => {
      WORKOUT_REC.totalRuns = 123;
      const ok = flushSwitch();
      const raw = localStorage.getItem('reps.p.' + PROFILE_ID + '.workoutRec');
      const saved = raw ? JSON.parse(raw) : null;
      return { ok, totalRuns: saved ? saved.totalRuns : -1 };
    })()`);
    assert.strictEqual(flushRes.ok, true, 'P1-3 flushSwitch returned false');
    assert.strictEqual(flushRes.totalRuns, 123, 'P1-3 flushSwitch did not persist unsaved WORKOUT_REC.totalRuns');
  } finally {
    env.win.setTimeout = origST;
    env.win.clearTimeout = origCT;
  }
});

test('M3 transpose: verifyAltPrefixToKey, extractPgnGameId liHostRe, collectTranspositionHubs moveKey disambiguation & GAME_SCAN Branch 3 priority', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    // 1. verifyAltPrefixToKey accepts valid SAN & {from,to,promo} prefixes and rejects invalid/non-matching ones
    const buildLine = (id, gid, side, tier, sansList, overrides) => {
      let pos = startPos();
      const moves = [], keys = [], sans = [];
      for (let i = 0; i < sansList.length; i++) {
        const lm = parseSAN(pos, sansList[i]);
        if (!lm) throw new Error('Illegal synthetic SAN ' + sansList[i] + ' in ' + id);
        keys.push(posKey(pos));
        sans.push(moveToSAN(pos, lm));
        moves.push({ from: lm.from, to: lm.to, promo: lm.promo || '' });
        pos = makeMove(pos, lm);
      }
      return Object.assign({ id, gid, group: gid, name: id, side, t: tier, k: tier === 'trap' ? 'p' : '', moves, keys, sans }, overrides || {});
    };

    const targetSeq = ['Nf3', 'd5', 'd4', 'Nf6'];
    const altSeq = ['d4', 'Nf6', 'Nf3', 'd5'];
    let tPos = startPos();
    const altObjSeq = [];
    let aPos = startPos();
    for (const s of targetSeq) tPos = makeMove(tPos, parseSAN(tPos, s));
    for (const s of altSeq) {
      const m = parseSAN(aPos, s);
      altObjSeq.push({ from: m.from, to: m.to, promo: m.promo || '' });
      aPos = makeMove(aPos, m);
    }
    const targetPk = posKey(tPos);

    const vSan = verifyAltPrefixToKey(altSeq, targetPk);
    const vObj = verifyAltPrefixToKey(altObjSeq, targetPk);
    const verifyOk =
      !!vSan && vSan.moves.length === 4 && vSan.sans.join(' ') === altSeq.join(' ') && posKey(vSan.pos) === targetPk &&
      !!vObj && vObj.moves.length === 4 && vObj.sans.join(' ') === altSeq.join(' ') && posKey(vObj.pos) === targetPk &&
      verifyAltPrefixToKey(null, targetPk) === null &&
      verifyAltPrefixToKey([], targetPk) === null &&
      verifyAltPrefixToKey(altSeq, '') === null &&
      verifyAltPrefixToKey(['e5'], targetPk) === null &&
      verifyAltPrefixToKey([{ from: sqi('e2'), to: sqi('e5') }], targetPk) === null &&
      verifyAltPrefixToKey(['e4', 'e5'], targetPk) === null;

    // 2. extractPgnGameId liHostRe query/hash polish
    const idExportQ = extractPgnGameId({ Site: 'https://lichess.org/game/export/AbCd1234?evals=0' }, ['e4', 'e5']);
    const idRootHash = extractPgnGameId({ Site: 'https://lichess.org/AbCd1234/white#10' }, ['e4', 'e5']);
    const idStudyQ = extractPgnGameId({ Site: 'https://lichess.org/study/st1234/ch5678?foo=bar' }, ['e4', 'e5']);
    const idHostQ = extractPgnGameId({ Site: 'https://lichess.org?foo=bar' }, ['e4', 'e5']);
    const idHostHash = extractPgnGameId({ Site: 'https://lichess.org#frag' }, ['e4', 'e5']);
    const idSpoof = extractPgnGameId({ Site: 'https://lichess.org.evil.com/study/st1234/ch5678' }, ['e4', 'e5']);
    const liHostOk =
      idExportQ === 'AbCd1234' &&
      idRootHash === 'AbCd1234' &&
      idStudyQ === 'study_st1234_ch5678' &&
      /^g_[0-9a-z]+$/.test(idHostQ) &&
      /^g_[0-9a-z]+$/.test(idHostHash) &&
      idSpoof !== 'study_st1234_ch5678';

    // 3. collectTranspositionHubs() keys strictly by side + '|' + posKey and moveKeyOf(m), never raw SAN
    const origAll = ALL.slice();
    const origScan = GAME_SCAN;
    let disambigRejectOk = false;
    let disambigMatchOk = false;
    let sideIsolateOk = false;
    let branch3Ok = false;
    try {
      // Synthetic hub where BOTH knights (b1 and f3) can move to d2: Nbd2 vs Nfd2
      const synA = buildLine('syn_tr_a', 'sc', 'w', 'core', ['Nf3', 'd5', 'd4', 'Nf6', 'Nbd2']);
      const synB = buildLine('syn_tr_b', 'sc', 'w', 'extra', ['d4', 'Nf6', 'Nf3', 'd5', 'Nfd2']);
      // Deliberately collide raw SAN to ambiguous 'Nd2' on both lines
      synA.sans[4] = 'Nd2';
      synB.sans[4] = 'Nd2';
      const synHubPk = synA.keys[4];
      const mkNbd2 = moveKeyOf(synA.moves[4]);
      const mkNfd2 = moveKeyOf(synB.moves[4]);

      ALL.length = 0;
      ALL.push(synA, synB);
      GAME_SCAN = null;
      const hubsDistinct = collectTranspositionHubs({ hubPk: synHubPk, side: 'w' });
      disambigRejectOk = mkNbd2 !== mkNfd2 && synA.keys[4] === synB.keys[4] && hubsDistinct.length === 0;

      // Now add Line C with SAME moveKeyOf(m) (Nbd2) via alt order, but deliberately corrupted raw SAN ('Nfd2')
      const synC = buildLine('syn_tr_c', 'sc', 'w', 'alt', ['d4', 'Nf6', 'Nf3', 'd5', 'Nbd2']);
      synC.sans[4] = 'Nfd2';
      ALL.push(synC);
      const hubsMatch = collectTranspositionHubs({ hubPk: synHubPk, side: 'w' });
      disambigMatchOk =
        hubsMatch.length === 1 &&
        hubsMatch[0].hubKey === 'w|' + synHubPk &&
        hubsMatch[0].expMoveKey === mkNbd2 &&
        hubsMatch[0].altLineId === 'syn_tr_c' &&
        hubsMatch[0].source === 'rep' &&
        hubsMatch[0].altSans.join(' ') === 'd4 Nf6 Nf3 d5';
      const hubsWrongSide = collectTranspositionHubs({ hubPk: synHubPk, side: 'b' });
      sideIsolateOk = hubsWrongSide.length === 0;
    } finally {
      ALL.length = 0;
      origAll.forEach(l => ALL.push(l));
      GAME_SCAN = origScan;
    }

    // 4. GAME_SCAN.transpositions Branch 3 enrichment (returnPrefix, returnMoves, returnMoveKey, shorter-trPly update, source==='game' priority)
    try {
      const makePgn = (id, movesArr) => [
        '[Event "Test"]',
        '[Site "https://lichess.org/' + id + '"]',
        '[White "Tester"]',
        '[Black "Opp"]',
        '[Result "1-0"]',
        '',
        movesArr.map((s, idx) => (idx % 2 === 0 ? ((idx / 2 + 1) + '. ') : '') + s).join(' ') + ' 1-0'
      ].join('\\n');
      const baseCore = buildLine('br3_core', 'sc', 'w', 'core', ['Nf3', 'd5', 'd4', 'Nf6', 'Nbd2', 'e6', 'e3']);
      const oldAll = ALL.slice();
      const oldIdx = ACTIVE_POS_INDEX.w;
      try {
        ALL.push(baseCore);
        const mapCopy = new Map(oldIdx);
        for (let ply = 0; ply < baseCore.moves.length; ply++) {
          const pk = baseCore.keys[ply];
          const arr = (mapCopy.get(pk) || []).slice();
          arr.push({ san: baseCore.sans[ply], move: baseCore.moves[ply], lines: [{ l: baseCore, nextPly: ply + 1 }] });
          mapCopy.set(pk, arr);
        }
        ACTIVE_POS_INDEX.w = mapCopy;
        // gLong returns at ply 6 (e3); gShort shares gapKey (1. Nf3 Nf6) and returns earlier at ply 4 (Nbd2)
        const gLong = parsePgnToCompactGames(makePgn('Br3Long1', ['Nf3', 'Nf6', 'd4', 'e6', 'Nbd2', 'd5', 'e3']), 'Tester');
        const gShort = parsePgnToCompactGames(makePgn('Br3Shrt2', ['Nf3', 'Nf6', 'd4', 'd5', 'Nbd2', 'e6', 'e3']), 'Tester');
        const sLong = analyzeGames(gLong, 'Tester', 'all');
        const trLong = [...sLong.transpositions.values()].find(t => t.side === 'w' && t.dev === 1 && t.oppMove === 'Nf6');
        const sBoth = analyzeGames(gLong.concat(gShort), 'Tester', 'all');
        const trRec = [...sBoth.transpositions.values()].find(t => t.side === 'w' && t.dev === 1 && t.oppMove === 'Nf6');
        const expMk4 = moveKeyOf(baseCore.moves[4]);
        const expMk6 = moveKeyOf(baseCore.moves[6]);
        if (trLong && trRec) {
          GAME_SCAN = sBoth;
          const promoted2 = collectTranspositionHubs({ hubPk: baseCore.keys[4], side: 'w' });
          const vRec = verifyAltPrefixToKey(trRec.returnMoves, trRec.returnPk);
          branch3Ok =
            trLong.returnPly === 6 &&
            trLong.returnPrefix.length === 6 &&
            trLong.returnMoves.length === 6 &&
            trLong.returnMoveKey === expMk6 &&
            trRec.returnPly === 4 &&
            trRec.returnPrefix.length === 4 &&
            trRec.returnMoves.length === 4 &&
            trRec.returnMoveKey === expMk4 &&
            trRec.returnSan === 'Nbd2' &&
            !!vRec &&
            promoted2.length === 1 &&
            promoted2[0].source === 'game' &&
            promoted2[0].score >= 100 &&
            promoted2[0].expMoveKey === expMk4;
        }
      } finally {
        ALL.length = 0;
        oldAll.forEach(l => ALL.push(l));
        ACTIVE_POS_INDEX.w = oldIdx;
      }
    } finally {
      GAME_SCAN = origScan;
    }

    return { verifyOk, liHostOk, disambigRejectOk, disambigMatchOk, sideIsolateOk, branch3Ok };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M3 transpose check failed: ' + k));
});

test('M3 transpose runtime: animated replay vs cold-board 1.1s flash, hideName isolation, WORKOUT_REC trRuns/trStreakBest/trColdBest', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    SHOW_FIRST_LAUNCH = false;
    $('profileModal').style.display = 'none';
    S.hideName = false;
    WORKOUT_REC = sanitizeWorkoutRec({});

    // 1. Animated replay mode (cold: false)
    const start1 = startWorkout('transpose', { cold: false, limit: 2 });
    const w1 = S.workout;
    const hideIso1 = start1 && w1.hideName === true && S.hideName === false &&
      $('title').textContent.includes('[Name Hidden]') &&
      $('turnProg').style.display === 'none' &&
      w1.transposePlaying === true && userTurn() === false;
    const card0 = w1.cur;
    return { start1, hideIso1, altLen: card0 ? card0.altMoves.length : 0, hubPk0: card0 ? card0.hubPk : '' };
  })()`);
  assert.strictEqual(res.start1, true, 'transpose replay failed to start');
  assert.strictEqual(res.hideIso1, true, 'transpose replay hideName isolation or initial state failed');
  assert(res.altLen >= 1, 'transpose replay expected altMoves');

  // Step through animated prefix using real fake timers (170ms per move)
  let guard = 0;
  while (env.eval('!!(S.workout && S.workout.transposePlaying)') && guard++ < 40) {
    env.advance(200);
    env.flushTimers();
  }
  const mid1 = env.eval(`(() => {
    const w = S.workout;
    const card = w.cur;
    return {
      stoppedPlaying: !w.transposePlaying,
      isUserTurn: userTurn(),
      reachedHub: posKey(S.pos) === card.hubPk,
      altSansMatch: w.playedAltSans.join(' ') === card.altSans.join(' '),
      movesHasAlt: $('moves').innerHTML.includes(card.altSans[0]),
      hideStillOff: S.hideName === false
    };
  })()`);
  Object.entries(mid1).forEach(([k, v]) => assert.strictEqual(v, true, 'transpose replay mid check failed: ' + k));

  // Solve both cards
  for (let i = 0; i < 2; i++) {
    let g = 0;
    while (env.eval('!!(S.workout && S.workout.transposePlaying)') && g++ < 40) {
      env.advance(200);
      env.flushTimers();
    }
    const played = env.eval(`(() => { const m = S.line.moves[S.ply]; if (!m) return false; attemptMove(m.from, m.to, m.promo); return true; })()`);
    assert.strictEqual(played, true, 'transpose replay failed to play move on card ' + i);
    env.advance(1000);
    env.flushTimers();
  }
  const done1 = env.eval(`({
    over: !!S.workout && S.workout.over === true,
    cleared: S.workout ? S.workout.cleared : -1,
    trRuns: WORKOUT_REC.trRuns,
    trStreakBest: WORKOUT_REC.trStreakBest,
    trColdBest: WORKOUT_REC.trColdBest,
    hideUnchanged: S.hideName === false,
    titleUnmasked: !$('title').textContent.includes('[Name Hidden]')
  })`);
  assert.strictEqual(done1.over, true, 'transpose replay should finish');
  assert.strictEqual(done1.cleared, 2, 'transpose replay should clear 2 cards');
  assert.strictEqual(done1.trRuns, 1, 'trRuns should be 1 after replay run');
  assert.strictEqual(done1.trStreakBest, 2, 'trStreakBest should be 2 after replay run');
  assert.strictEqual(done1.trColdBest, 0, 'trColdBest must remain 0 after non-cold run');
  assert.strictEqual(done1.hideUnchanged, true, 'user S.hideName must remain false');
  assert.strictEqual(done1.titleUnmasked, true, 'title must unmask on finish card');
  env.eval('exitWorkout(true);');

  // 2. Cold-board flash mode (cold: true)
  const coldInit = env.eval(`(() => {
    $('profileModal').style.display = 'none'; SHOW_FIRST_LAUNCH = false;
    $('workoutSheet').style.display = 'none';
    const ok = startWorkout('transpose', { cold: true, limit: 2 });
    const w = S.workout;
    return {
      ok,
      hideIso: w.hideName === true && S.hideName === false,
      noReplay: w.transposePlaying === false,
      atHub: posKey(S.pos) === w.cur.hubPk,
      flashOn: w.coldFlashActive === true,
      hasColdCls: $('boardWrap').classList.contains('wo-cold-flash'),
      hasLast: S.last !== null,
      hasColdChip: $('moves').innerHTML.includes('wo-alt-chip')
    };
  })()`);
  Object.entries(coldInit).forEach(([k, v]) => assert.strictEqual(v, true, 'transpose cold init failed: ' + k));

  // Must NOT clear before 1.1s
  env.advance(1050);
  env.flushTimers();
  const coldBefore = env.eval(`({ flashOn: S.workout.coldFlashActive === true, hasLast: S.last !== null, hasColdCls: $('boardWrap').classList.contains('wo-cold-flash') })`);
  Object.entries(coldBefore).forEach(([k, v]) => assert.strictEqual(v, true, 'transpose cold cleared too early: ' + k));

  // Clears at >= 1.1s
  env.advance(60);
  env.flushTimers();
  const coldAfter = env.eval(`({
    flashOff: S.workout.coldFlashActive === false,
    timerCleared: S.workout.coldTimerId === 0,
    lastCleared: S.last === null,
    clsRemoved: !$('boardWrap').classList.contains('wo-cold-flash')
  })`);
  Object.entries(coldAfter).forEach(([k, v]) => assert.strictEqual(v, true, 'transpose cold did not clear after 1.1s: ' + k));

  // Solve both cold cards & verify trColdBest
  for (let i = 0; i < 2; i++) {
    const okMove = env.eval(`(() => { const m = S.line.moves[S.ply]; if (!m) return false; attemptMove(m.from, m.to, m.promo); return true; })()`);
    assert.strictEqual(okMove, true, 'transpose cold move failed on card ' + i);
    env.advance(1500);
    env.flushTimers();
  }
  const coldDone = env.eval(`({
    over: !!S.workout && S.workout.over === true,
    trRuns: WORKOUT_REC.trRuns,
    trStreakBest: WORKOUT_REC.trStreakBest,
    trColdBest: WORKOUT_REC.trColdBest
  })`);
  assert.strictEqual(coldDone.over, true, 'transpose cold run should finish');
  assert.strictEqual(coldDone.trRuns, 2, 'trRuns should increment to 2');
  assert.strictEqual(coldDone.trStreakBest, 2, 'trStreakBest should stay 2');
  assert.strictEqual(coldDone.trColdBest, 2, 'trColdBest should update to 2');

  // Verify exitWorkout clears pending coldTimerId without error
  env.eval(`exitWorkout(true); startWorkout('transpose', { cold: true, limit: 1 }); exitWorkout(true);`);
  env.advance(2000);
  env.flushTimers();
});

test('M3 planquiz: parsePlanQuizTokens validation, multi-token tap/double-tap/drag (incl. empty/opponent origin & al_bf5_qd5), struct fallback & WORKOUT_REC PBs', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const ovRe = /^([gbr]:[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/;
    WORKOUT_REC = sanitizeWorkoutRec({});
    S.hideName = false;

    // 1. parsePlanQuizTokens() validation & dedupe
    const parsedValid = parsePlanQuizTokens({
      p: {
        a: ['g:e4-e5', 'b:f7-h8', 'r:d8', 'r:a1-h8', 'g:e4-e5',
            'g:a1', 'b:e4', 'x:e2-e4', 'r:a9', 'r:a1-b2-c3', 'g:e2-e9', 'b:e2-e4 ', '', null, 123]
      }
    });
    const parsedNonArr = parsePlanQuizTokens({ p: { a: 'g:e2-e4' } });
    const parsedOk =
      parsedValid.join(',') === 'g:e4-e5,b:f7-h8,r:d8,r:a1-h8' &&
      parsedValid.every(t => ovRe.test(t)) &&
      parsedNonArr.length === 0;

    // Helper to build a single-card planquiz workout with deterministic card state
    const loadCustomPq = (line, cardOverrides) => {
      exitWorkout(true);
      const c = Object.assign(makeWorkoutCard(line, line.moves.length, line.moves.length, line.moves.length, { needHits: 1, tag: 'planquiz-arrow' }), {
        pqMode: 'arrow', pqKind: 'b', pqAccepted: [], pqAcceptedSq: new Set(), pqAcceptedArrows: new Set(),
        pqAcceptsSq: false, pqAcceptsArrows: false, pqHintMove: null, pqAttempts: 0, pqRevealed: false, pqCorrectSt: ''
      }, cardOverrides || {});
      S.workout = {
        kind: 'planquiz', sub: 'mix', queue: [c], cur: c, idx: 0, total: 1,
        cleared: 0, fails: 0, streak: 0, bestStreak: 0, fastMs: 0, results: [],
        tempoSec: 0, deadlineAt: 0, pausedRemMs: 0, timerId: 0, lastTickSec: 3,
        blindPlies: 0, fullBlind: false, fullBlindRun: false, frozenPos: null, virtualPos: null, shadowSans: [], shadowRevealed: false,
        transposePlaying: false, altIdx: 0, playedAltSans: [], coldTimerId: 0, coldFlashActive: false, pqRevealTokens: [],
        evalBefore: null, cfg: {}, hideName: true, over: false, endPly: line.moves.length,
        handoff: null, side: '', gid: '', prefixSans: [], pbNew: false, cardStartMs: Date.now() - 50, msgTimerId: 0, prevLine: null
      };
      loadWorkoutCard();
    };

    // 2. Real line al_bf5_qd5 (b:f7-h8, b:c1-f4, r:d8, r:h8)
    let alLine = ALL.find(l => l.id === 'al_bf5_qd5');
    if (!alLine) {
      // Fall back to DATA lookup if profile preset omits al group
      const alGrp = DATA.find(g => g.id === 'al');
      const rawAl = alGrp && alGrp.lines.find(l => l.id === 'al_bf5_qd5');
      if (rawAl) {
        let p = startPos(); const moves = [], keys = [], sans = [];
        for (const s of rawAl.m.replace(/\\d+\\.+\\s*/g, '').trim().split(/\\s+/)) {
          const lm = parseSAN(p, s); keys.push(posKey(p)); sans.push(moveToSAN(p, lm));
          moves.push({ from: lm.from, to: lm.to, promo: lm.promo || '' }); p = makeMove(p, lm);
        }
        alLine = { id: rawAl.id, gid: 'al', side: 'w', moves, keys, sans, p: rawAl.p };
      }
    }
    const alTokens = parsePlanQuizTokens(alLine).filter(t => t.startsWith('b:'));
    loadCustomPq(alLine, {
      pqKind: 'b',
      pqAccepted: alTokens,
      pqAcceptedArrows: new Set(['f7-h8', 'c1-f4']),
      pqAcceptsArrows: true,
      pqHintMove: { from: sqi('f7'), to: sqi('h8') }
    });
    const svgHiddenBefore = $('planSvg').innerHTML === '';
    const hideIsoPq = S.workout.hideName === true && S.hideName === false;
    // Tap the SECOND accepted token (c1 -> f4)
    onTap(sqi('c1'));
    onTap(sqi('f4'));
    const alTap2Ok =
      S.workout.cleared === 1 &&
      S.workout.cur.pqRevealed === true &&
      S.workout.pqRevealTokens.every(t => ovRe.test(t)) &&
      S.workout.pqRevealTokens.length === 2 &&
      $('planSvg').innerHTML.includes('<line');

    // Drag/attemptMove on first token (f7 -> h8)
    loadCustomPq(alLine, {
      pqKind: 'b',
      pqAccepted: alTokens,
      pqAcceptedArrows: new Set(['f7-h8', 'c1-f4']),
      pqAcceptsArrows: true,
      pqHintMove: { from: sqi('f7'), to: sqi('h8') }
    });
    attemptMove(sqi('f7'), sqi('h8'));
    const alDragOk = S.workout.cleared === 1 && S.workout.cur.pqRevealed === true && S.workout.results[0].san === 'b:f7-h8';

    // 3. Empty origin square & opponent origin square taps + drags
    const leafPos = S.pos;
    let emptySq = -1, oppSq = -1;
    for (let sq = 0; sq < 64; sq++) {
      if (emptySq < 0 && !leafPos.b[sq]) emptySq = sq;
      if (oppSq < 0 && leafPos.b[sq] && colorOf(leafPos.b[sq]) !== alLine.side) oppSq = sq;
    }
    const emptyName = sqNameOf(emptySq), oppName = sqNameOf(oppSq);
    const dstName = emptyName === 'h8' ? 'g8' : 'h8';
    const oppDst = oppName === 'e5' ? 'e4' : 'e5';

    loadCustomPq(alLine, {
      pqKind: 'b',
      pqAccepted: ['b:' + emptyName + '-' + dstName],
      pqAcceptedArrows: new Set([emptyName + '-' + dstName]),
      pqAcceptsArrows: true
    });
    onTap(emptySq);
    onTap(sqi(dstName));
    const emptyTapOk = S.workout.cleared === 1 && S.workout.results[0].san === 'b:' + emptyName + '-' + dstName;

    loadCustomPq(alLine, {
      pqKind: 'g',
      pqAccepted: ['g:' + oppName + '-' + oppDst],
      pqAcceptedArrows: new Set([oppName + '-' + oppDst]),
      pqAcceptsArrows: true
    });
    attemptPlanQuizInput(oppSq, sqi(oppDst), true);
    const oppDragOk = S.workout.cleared === 1 && S.workout.results[0].san === 'g:' + oppName + '-' + oppDst;

    // 4. r:<sq> single-tap (arrowless), mixed r:<sq> + r:<s1>-<s2> double-tap & drag
    loadCustomPq(alLine, {
      pqKind: 'r',
      pqAccepted: ['r:d8'],
      pqAcceptedSq: new Set(['d8']),
      pqAcceptsSq: true,
      pqAcceptsArrows: false
    });
    onTap(sqi('d8'));
    const rSingleTapOk = S.workout.cleared === 1 && S.workout.results[0].san === 'r:d8' && $('planSvg').innerHTML.includes('<circle');

    loadCustomPq(alLine, {
      pqKind: 'r',
      pqAccepted: ['r:d8', 'r:a1-h8'],
      pqAcceptedSq: new Set(['d8']),
      pqAcceptedArrows: new Set(['a1-h8']),
      pqAcceptsSq: true,
      pqAcceptsArrows: true
    });
    onTap(sqi('d8'));
    const firstTapSelectsOnly = S.selSq === sqi('d8') && S.workout.cleared === 0;
    onTap(sqi('d8'));
    const rDoubleTapOk = firstTapSelectsOnly && S.workout.cleared === 1 && S.workout.results[0].san === 'r:d8';

    loadCustomPq(alLine, {
      pqKind: 'r',
      pqAccepted: ['r:d8', 'r:a1-h8'],
      pqAcceptedSq: new Set(['d8']),
      pqAcceptedArrows: new Set(['a1-h8']),
      pqAcceptsSq: true,
      pqAcceptsArrows: true
    });
    attemptPlanQuizInput(sqi('a1'), sqi('h8'), true);
    const rArrowDragOk = S.workout.cleared === 1 && S.workout.results[0].san === 'r:a1-h8';

    // 5. Wrong attempt 1 keeps #planSvg hidden; wrong attempt 2 reveals valid OVERLAY_RE tokens
    loadCustomPq(alLine, {
      pqKind: 'b',
      pqAccepted: alTokens,
      pqAcceptedArrows: new Set(['f7-h8', 'c1-f4']),
      pqAcceptsArrows: true
    });
    onTap(sqi('a2'));
    onTap(sqi('a3'));
    const miss1Ok = S.workout.fails === 1 && S.workout.cur.missed === true && S.workout.cur.pqRevealed === false && $('planSvg').innerHTML === '';
    onTap(sqi('b2'));
    onTap(sqi('b3'));
    const miss2Ok = S.workout.fails === 2 && S.workout.cur.pqRevealed === true &&
      S.workout.pqRevealTokens.every(t => ovRe.test(t)) &&
      $('planSvg').innerHTML.includes('<line') &&
      S.workout.results[0].reason === 'reveal' && S.workout.results[0].ok === false;

    // 6. Struct fallback (3 distinct p.st choices when p.a has no valid tokens) + PQ_FALLBACK_STRUCTS
    const origAll = ALL.slice();
    let structFallbackOk = false;
    let structGradeOk = false;
    try {
      const dummyBase = origAll.find(l => l.side === 'w' && isActiveLine(l) && tierOf(l) === 'core' && l.moves.length >= 4);
      const stLine = Object.assign({}, dummyBase, { id: 'syn_pq_struct', p: { a: ['bad:token', 'g:z9'], st: 'Carlsbad' } });
      ALL.length = 0;
      ALL.push(stLine);
      const qSt = buildPlanQuizQueue({ limit: 5 });
      structFallbackOk =
        qSt.length === 1 &&
        qSt[0].pqMode === 'struct' &&
        qSt[0].pqCorrectSt === 'Carlsbad' &&
        Array.isArray(qSt[0].pqChoices) &&
        qSt[0].pqChoices.length === 3 &&
        new Set(qSt[0].pqChoices).size === 3 &&
        qSt[0].pqChoices.includes('Carlsbad');

      // Test attemptPlanQuizStruct right, wrong, and out-of-range
      const cRight = Object.assign({}, qSt[0]);
      const cWrong = Object.assign({}, qSt[0], { pqPickedIdx: -1, pqRevealed: false, missed: false });
      const okIdx = cRight.pqChoices.indexOf('Carlsbad');
      const badIdx = (okIdx + 1) % 3;
      exitWorkout(true);
      S.workout = {
        kind: 'planquiz', sub: 'mix', queue: [cRight, cWrong], cur: cRight, idx: 0, total: 2,
        cleared: 0, fails: 0, streak: 0, bestStreak: 0, fastMs: 0, results: [],
        tempoSec: 0, deadlineAt: 0, pausedRemMs: 0, timerId: 0, lastTickSec: 3,
        blindPlies: 0, fullBlind: false, fullBlindRun: false, frozenPos: null, virtualPos: null, shadowSans: [], shadowRevealed: false,
        transposePlaying: false, altIdx: 0, playedAltSans: [], coldTimerId: 0, coldFlashActive: false, pqRevealTokens: [],
        evalBefore: null, cfg: {}, hideName: true, over: false, endPly: stLine.moves.length,
        handoff: null, side: '', gid: '', prefixSans: [], pbNew: false, cardStartMs: Date.now() - 20, msgTimerId: 0, prevLine: null
      };
      S.line = stLine;
      attemptPlanQuizStruct(-1);
      attemptPlanQuizStruct(99);
      const oobNoop = S.workout.results.length === 0;
      attemptPlanQuizStruct(okIdx);
      const rightOk = S.workout.cleared === 1 && S.workout.streak === 1 && S.workout.results[0].ok === true;
      // Advance to cWrong directly (clear msgTimerId)
      if (S.workout.msgTimerId) { clearTimeout(S.workout.msgTimerId); S.workout.msgTimerId = 0; }
      S.workout.idx = 1; S.workout.cur = cWrong; S.done = false;
      attemptPlanQuizStruct(badIdx);
      const wrongOk = S.workout.fails === 1 && S.workout.streak === 0 && cWrong.pqPickedIdx === badIdx && S.workout.results[1].ok === false;
      structGradeOk = oobNoop && rightOk && wrongOk;
      if (S.workout.msgTimerId) { clearTimeout(S.workout.msgTimerId); S.workout.msgTimerId = 0; }
    } finally {
      ALL.length = 0;
      origAll.forEach(l => ALL.push(l));
      exitWorkout(true);
    }

    // 7. WORKOUT_REC updates: pqRuns, pqPctBest, pqStreakBest (and lower run does not overwrite PBs)
    const runPq = (wins) => {
      const ok = startWorkout('planquiz', { limit: wins.length, pqKind: 'mix' });
      if (!ok) return false;
      for (let i = 0; i < wins.length; i++) {
        const w = S.workout;
        if (!w || w.over) break;
        const card = w.cur;
        if (card.pqMode === 'struct') {
          const ci = card.pqChoices.indexOf(card.pqCorrectSt);
          attemptPlanQuizStruct(wins[i] ? ci : (ci + 1) % card.pqChoices.length);
        } else if (wins[i]) {
          const tok = card.pqAccepted[0];
          const spec = tok.slice(2);
          if (spec.includes('-')) {
            const [s1, s2] = spec.split('-');
            attemptPlanQuizInput(sqi(s1), sqi(s2), true);
          } else {
            attemptPlanQuizInput(sqi(spec), sqi(spec), false);
          }
        } else {
          // Two wrong inputs on an unrelated square
          const pickBad = () => {
            for (let sq = 0; sq < 64; sq++) {
              const sn = sqNameOf(sq);
              if (!card.pqAcceptedSq.has(sn) && ![...card.pqAcceptedArrows].some(a => a.endsWith('-' + sn))) return sq;
            }
            return 0;
          };
          const bq = pickBad();
          attemptPlanQuizInput(bq, bq, false);
          attemptPlanQuizInput(bq, bq, false);
        }
        if (w.msgTimerId) { clearTimeout(w.msgTimerId); w.msgTimerId = 0; }
        advanceWorkoutCard();
      }
      exitWorkout(true);
      return true;
    };
    const r1 = runPq([true, true]);
    const recAfter1 = { pqRuns: WORKOUT_REC.pqRuns, pqPctBest: WORKOUT_REC.pqPctBest, pqStreakBest: WORKOUT_REC.pqStreakBest };
    const r2 = runPq([true, false]);
    const recAfter2 = { pqRuns: WORKOUT_REC.pqRuns, pqPctBest: WORKOUT_REC.pqPctBest, pqStreakBest: WORKOUT_REC.pqStreakBest };
    const recOk = r1 && r2 &&
      recAfter1.pqRuns === 1 && recAfter1.pqPctBest === 100 && recAfter1.pqStreakBest === 2 &&
      recAfter2.pqRuns === 2 && recAfter2.pqPctBest === 100 && recAfter2.pqStreakBest === 2;

    return {
      parsedOk, svgHiddenBefore, hideIsoPq, alTap2Ok, alDragOk,
      emptyTapOk, oppDragOk, rSingleTapOk, rDoubleTapOk, rArrowDragOk,
      miss1Ok, miss2Ok, structFallbackOk, structGradeOk, recOk
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M3 planquiz check failed: ' + k));
});

test('M3 shadow: freeze 2p/4p, virtualPos castling/promo/ep, no null-crash moveToSAN, non-spoiling diagnoseTacticalSlip, fullBlindRun PB gate', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    WORKOUT_REC = sanitizeWorkoutRec({});

    const buildLine = (id, sansList) => {
      let p = startPos();
      const moves = [], keys = [], sans = [];
      for (const s of sansList) {
        const lm = parseSAN(p, s);
        if (!lm) throw new Error('Illegal shadow test SAN ' + s + ' in ' + id);
        keys.push(posKey(p));
        sans.push(moveToSAN(p, lm));
        moves.push({ from: lm.from, to: lm.to, promo: lm.promo || '' });
        p = makeMove(p, lm);
      }
      return { id, gid: 'sc', group: 'sc', name: id, side: 'w', t: 'core', k: '', moves, keys, sans };
    };
    const replayTo = (moves, n) => {
      let p = startPos();
      for (let i = 0; i < n; i++) p = makeMove(p, moves[i]);
      return p;
    };
    const loadCustomShadow = (line, blindPlies, fullBlind) => {
      exitWorkout(true);
      const tp = line.moves.length - 1;
      const fp = tp - blindPlies;
      const card = makeWorkoutCard(line, fp, tp, tp + 1, { needHits: 1, tag: 'shadow' });
      card.shadowPlies = blindPlies;
      card.shadowSans = line.sans.slice(fp, tp);
      card.shadowMoves = line.moves.slice(fp, tp);
      S.workout = {
        kind: 'shadow', sub: blindPlies + 'p', queue: [card], cur: card, idx: 0, total: 1,
        cleared: 0, fails: 0, streak: 0, bestStreak: 0, fastMs: 0, results: [],
        tempoSec: 0, deadlineAt: 0, pausedRemMs: 0, timerId: 0, lastTickSec: 3,
        blindPlies, fullBlind: !!fullBlind, fullBlindRun: !!fullBlind,
        frozenPos: null, virtualPos: null, shadowSans: [], shadowRevealed: false,
        transposePlaying: false, altIdx: 0, playedAltSans: [], coldTimerId: 0, coldFlashActive: false, pqRevealTokens: [],
        evalBefore: null, cfg: { blindPlies, fullBlind: !!fullBlind }, hideName: false, over: false, endPly: tp + 1,
        handoff: null, side: '', gid: '', prefixSans: [], pbNew: false, cardStartMs: Date.now() - 20, msgTimerId: 0, prevLine: null
      };
      loadWorkoutCard();
    };

    // 1. Freeze 2p & 4p + #shadowBar chips + #moves hides intervening plies
    startWorkout('shadow', { blindPlies: 2, limit: 2 });
    const w2 = S.workout, c2 = w2.cur;
    const freeze2Ok =
      w2.blindPlies === 2 &&
      c2.startPly === c2.targetPly - 2 &&
      posKey(S.pos) === posKey(replayTo(c2.line.moves, c2.targetPly - 2)) &&
      posKey(w2.virtualPos) === posKey(replayTo(c2.line.moves, c2.targetPly)) &&
      w2.shadowSans.length === 2 &&
      $('shadowBar').style.display === 'flex' &&
      $('shadowBar').innerHTML.includes('wo-sh-chip') &&
      !$('moves').innerHTML.includes('data-k="' + (c2.targetPly - 1) + '"') &&
      !$('moves').innerHTML.includes('data-k="' + c2.targetPly + '"');
    exitWorkout(true);

    startWorkout('shadow', { blindPlies: 4, limit: 2 });
    const w4 = S.workout, c4 = w4.cur;
    const freeze4Ok =
      w4.blindPlies === 4 &&
      c4.startPly === c4.targetPly - 4 &&
      posKey(S.pos) === posKey(replayTo(c4.line.moves, c4.targetPly - 4)) &&
      posKey(w4.virtualPos) === posKey(replayTo(c4.line.moves, c4.targetPly)) &&
      w4.shadowSans.length === 4;
    exitWorkout(true);

    // 2. Kingside castling (e1->g1) illegal on frozen S.pos, legal on virtualPos via onTap
    const castleK = buildLine('sh_oo', ['e4', 'e5', 'Bc4', 'Nc6', 'Nf3', 'Be7', 'O-O']);
    loadCustomShadow(castleK, 2, false);
    const frozenBlocksOO = userMove(S.pos, sqi('e1'), sqi('g1')) === null;
    const virtualAllowsOO = userMove(S.workout.virtualPos, sqi('e1'), sqi('g1')) !== null;
    onTap(sqi('e1'));
    onTap(sqi('g1'));
    const castleKOk = frozenBlocksOO && virtualAllowsOO && S.workout.shadowRevealed === true &&
      S.pos.b[sqi('g1')] === 'K' && S.pos.b[sqi('f1')] === 'R' && S.workout.cleared === 1;

    // 3. Queenside castling (e1->c1) illegal on frozen S.pos, legal on virtualPos via attemptWorkoutMove
    const castleQ = buildLine('sh_ooo', ['d4', 'd5', 'Nc3', 'Nf6', 'Bf4', 'Nc6', 'Qd2', 'e6', 'O-O-O']);
    loadCustomShadow(castleQ, 2, false);
    const frozenBlocksOOO = userMove(S.pos, sqi('e1'), sqi('c1')) === null;
    attemptWorkoutMove(sqi('e1'), sqi('c1'));
    const castleQOk = frozenBlocksOOO && S.workout.shadowRevealed === true &&
      S.pos.b[sqi('c1')] === 'K' && S.pos.b[sqi('d1')] === 'R' && S.workout.cleared === 1;

    // 4. Promotion (needsPromoChoice on virtualPos, promo modal & Q vs N validation)
    const promoLine = buildLine('sh_promo', ['h4', 'a5', 'h5', 'a4', 'h6', 'a3', 'hxg7', 'Nh6', 'gxh8=Q']);
    loadCustomShadow(promoLine, 2, false);
    const frozenNoPromo = needsPromoChoice(S.pos, sqi('g7'), sqi('h8')) === false;
    const virtualNeedsPromo = needsPromoChoice(S.workout.virtualPos, sqi('g7'), sqi('h8')) === true;
    // Intercept #promoModal creation
    const origAppend = document.body.appendChild;
    let promoModalEl = null;
    try {
      document.body.appendChild = (el) => { if (el.id === 'promoModal') { promoModalEl = el; el.remove = () => { promoModalEl = null; }; } return el; };
      attemptWorkoutMove(sqi('g7'), sqi('h8'));
    } finally {
      document.body.appendChild = origAppend;
    }
    const openedPromoModal = !!promoModalEl;
    // Wrong underpromotion N rejected
    attemptWorkoutMove(sqi('g7'), sqi('h8'), 'N');
    const underpromoRejected = S.workout.fails === 1 && S.workout.cleared === 0 && !S.workout.shadowRevealed && S.msg.includes('gxh8=N');
    // Correct promotion Q completes & reveals board (cleared stays 0 because of prior miss)
    attemptWorkoutMove(sqi('g7'), sqi('h8'), 'Q');
    const promoRevealedAfterMiss = S.workout.shadowRevealed === true && S.pos.b[sqi('h8')] === 'Q' && S.workout.cleared === 0 && S.workout.over === true;
    // Clean promotion Q on fresh card clears with cleared === 1
    loadCustomShadow(promoLine, 2, false);
    attemptWorkoutMove(sqi('g7'), sqi('h8'), 'Q');
    const promoOk = frozenNoPromo && virtualNeedsPromo && openedPromoModal && underpromoRejected && promoRevealedAfterMiss &&
      S.workout.shadowRevealed === true && S.pos.b[sqi('h8')] === 'Q' && S.workout.cleared === 1;

    // 5. En-passant (virtualPos.ep)
    const epLine = buildLine('sh_ep', ['e4', 'a6', 'e5', 'd5', 'exd6']);
    loadCustomShadow(epLine, 2, false);
    const frozenNoEp = S.pos.ep === -1 && userMove(S.pos, sqi('e5'), sqi('d6')) === null;
    const virtualHasEp = S.workout.virtualPos.ep === sqi('d6');
    attemptWorkoutMove(sqi('e5'), sqi('d6'));
    const epOk = frozenNoEp && virtualHasEp && S.workout.shadowRevealed === true &&
      S.pos.b[sqi('d6')] === 'P' && S.pos.b[sqi('d5')] === null && S.workout.cleared === 1;

    // 6. Wrong move from square EMPTY in frozen S.pos -> no null crash in moveToSAN + non-spoiling diagnoseTacticalSlip against virtualPos
    const slipLine = buildLine('sh_slip', ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']);
    loadCustomShadow(slipLine, 2, false);
    const originEmptyFrozen = S.pos.b[sqi('f3')] === null;
    const badMv = userMove(S.workout.virtualPos, sqi('f3'), sqi('e5'));
    const expMv = slipLine.moves[4];
    const expDiag = diagnoseTacticalSlip(S.workout.virtualPos, badMv, expMv);
    S.mode = 'learn'; // Verify tacDiff still renders in #mvNoteBox during shadow even if launched from Learn
    attemptWorkoutMove(sqi('f3'), sqi('e5'));
    const slipOk =
      originEmptyFrozen &&
      S.lastWrong && S.lastWrong.badSan === 'Nxe5' &&
      S.tacDiff === expDiag &&
      expDiag.length > 0 && expDiag.length <= 60 &&
      !expDiag.includes('Bc4') && !/\\bc4\\b/i.test(expDiag) && !/\\bbishop\\b/i.test(expDiag) &&
      $('mvNoteBox').style.display === 'block' &&
      ($('mvNoteBox').textContent.includes(expDiag) || $('mvNoteBox').children.some(c => c && c.className === 'mv-tac' && c.textContent.includes(expDiag)));
    S.mode = 'drill';
    exitWorkout(true);

    // 7. fullBlind: true & fullBlindRun PB gate (toggling off mid-run prevents shBlindBest update even if toggled back on)
    WORKOUT_REC = sanitizeWorkoutRec({});
    const runShadowSolve = (opts, toggleMid) => {
      const ok = startWorkout('shadow', opts);
      if (!ok) return false;
      const w = S.workout;
      let blindChecks = true;
      if (opts.fullBlind) {
        blindChecks = w.fullBlind === true && w.fullBlindRun === true && $('board').classList.contains('wo-blind');
        // Tapping an empty square must NOT be suppressed as an occupancy oracle
        const emptySq = w.virtualPos.b.findIndex(x => !x);
        onTap(emptySq);
        blindChecks = blindChecks && S.selSq === emptySq;
        S.selSq = -1;
      }
      if (toggleMid && $('woBlindTogBtn')) {
        $('woBlindTogBtn').onclick();
        blindChecks = blindChecks && w.fullBlind === false && w.fullBlindRun === false && !$('board').classList.contains('wo-blind');
        // Flip back ON before finishing -> fullBlindRun must STAY false!
        $('woBlindTogBtn').onclick();
        blindChecks = blindChecks && w.fullBlind === true && w.fullBlindRun === false && $('board').classList.contains('wo-blind');
      }
      for (let i = 0; i < w.total; i++) {
        if (w.over) break;
        const m = S.line.moves[S.ply];
        attemptWorkoutMove(m.from, m.to, m.promo);
        if (w.msgTimerId) { clearTimeout(w.msgTimerId); w.msgTimerId = 0; }
        advanceWorkoutCard();
      }
      exitWorkout(true);
      return blindChecks;
    };
    const b1 = runShadowSolve({ blindPlies: 2, fullBlind: true, limit: 1 }, false);
    const rec1 = { shRuns: WORKOUT_REC.shRuns, sh2Best: WORKOUT_REC.sh2Best, sh4Best: WORKOUT_REC.sh4Best, shBlindBest: WORKOUT_REC.shBlindBest };
    const b2 = runShadowSolve({ blindPlies: 2, fullBlind: true, limit: 2 }, true);
    const rec2 = { shRuns: WORKOUT_REC.shRuns, sh2Best: WORKOUT_REC.sh2Best, sh4Best: WORKOUT_REC.sh4Best, shBlindBest: WORKOUT_REC.shBlindBest };
    const b3 = runShadowSolve({ blindPlies: 4, fullBlind: false, limit: 1 }, false);
    const rec3 = { shRuns: WORKOUT_REC.shRuns, sh2Best: WORKOUT_REC.sh2Best, sh4Best: WORKOUT_REC.sh4Best, shBlindBest: WORKOUT_REC.shBlindBest };
    const blindPbOk = b1 && b2 && b3 &&
      rec1.shRuns === 1 && rec1.sh2Best === 1 && rec1.sh4Best === 0 && rec1.shBlindBest === 1 &&
      rec2.shRuns === 2 && rec2.sh2Best === 2 && rec2.sh4Best === 0 && rec2.shBlindBest === 1 &&
      rec3.shRuns === 3 && rec3.sh2Best === 2 && rec3.sh4Best === 1 && rec3.shBlindBest === 1;

    return { freeze2Ok, freeze4Ok, castleKOk, castleQOk, promoOk, epOk, slipOk, blindPbOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M3 shadow check failed: ' + k));
});

test('M3 isolation, guards & WORKOUT_REC hygiene: byte-identical SRS stores across transpose/planquiz/shadow, <=2048B, excluded from REPS_V4, nav/blitz guards', () => {
  const env = createAppEnv();
  const fireKey = (key) => {
    const fns = env.docListeners.get('keydown') || [];
    let prevented = false;
    const ev = { key, ctrlKey: false, metaKey: false, altKey: false, target: { tagName: 'BODY' }, preventDefault() { prevented = true; } };
    fns.forEach(fn => fn(ev));
    return prevented;
  };
  const res = env.eval(`(() => {
    const now = Date.now();
    const core = ALL.find(l => isActiveLine(l) && tierOf(l) === 'core' && l.keys && l.keys.length >= 6);
    const pk0 = core.keys[2];
    ST[core.id] = { state: 'review', reps: 4, ivl: 6, S: 6, D: 5, lapses: 1, leech: 0, due: now + DAY };
    POS_M[pk0] = { ok: 3, S: 8, last: now - DAY, bad: 0, mv: moveKeyOf(core.moves[2]) };
    POS_ERR[pk0] = { streak: 0, lastOk: 0, moves: { a3: { cnt: 2, last: now - 1000, first: now - 5000 } } };
    DAILY_STAT = { day: localDayKey(), snap: { v: 6, ids: [core.id], revIds: [core.id], newIds: [], newAllow: 5, rolled: 0, rolledRev: 0, rolledLearn: 0 } };
    REVLOG = [{ id: core.id, ts: now - 3600000, st: 'review', q: 'good', maxSec: 4 }];
    PATCHES = { [core.id]: { n: 'seed-note' } };
    WORKOUT_REC = sanitizeWorkoutRec({});
    if (typeof renderDailyBar === 'function') renderDailyBar();

    const snap = () => ({
      ST: JSON.stringify(ST),
      POS_M: JSON.stringify(POS_M),
      POS_ERR: JSON.stringify(POS_ERR),
      DAILY_STAT: JSON.stringify(DAILY_STAT),
      REVLOG: JSON.stringify(REVLOG),
      PATCHES: JSON.stringify(PATCHES),
    });
    const before = snap();

    const origST = window.setTimeout, origCT = window.clearTimeout;
    let seq = 8000;
    const pending = new Map();
    window.setTimeout = (fn) => { const id = seq++; pending.set(id, fn); return id; };
    window.clearTimeout = (id) => { pending.delete(id); };
    const drainOne = () => {
      const it = pending.entries().next();
      if (it.done) return false;
      pending.delete(it.value[0]);
      it.value[1]();
      return true;
    };
    const drainTranspose = () => {
      let g = 0;
      while (S.workout && S.workout.transposePlaying && pending.size && g++ < 50) drainOne();
    };
    const hitGuards = () => {
      overrideLastGrade('easy');
      overrideLastGrade('shaky');
      const savedMistakes = S.mistakes, savedHint = S.usedHint, savedPly = S.ply, savedDone = S.done;
      S.mistakes = 2; S.usedHint = true; S.done = false; S.graded = false;
      penalizeIfDirty();
      S.moveT0 = Date.now() - 15000;
      recordMoveThinkTime();
      S.mistakes = savedMistakes; S.usedHint = savedHint; S.ply = savedPly; S.done = savedDone;
    };
    const checkNavNoop = () => {
      const beforeNav = { ply: S.ply, token: S.token, done: S.done, idx: S.workout.idx };
      jumpToPly(0);
      const mvEl = { dataset: { k: '0' }, closest: (sel) => sel === '.mv' ? mvEl : null };
      $('moves').dispatchEvent({ type: 'click', target: mvEl });
      const sqEl = { dataset: { i: '0' }, querySelector: () => null };
      const pTarget = { closest: (sel) => sel === '.sq' ? sqEl : null };
      $('board').dispatchEvent({ type: 'pointerdown', target: pTarget, button: 0, pointerId: 9, clientX: 220, clientY: 120 });
      $('board').dispatchEvent({ type: 'pointerup', target: pTarget, button: 0, pointerId: 9, clientX: 80, clientY: 120 });
      const afterNav = { ply: S.ply, token: S.token, done: S.done, idx: S.workout.idx };
      return JSON.stringify(beforeNav) === JSON.stringify(afterNav);
    };

    const modeChecks = {};
    try {
      const runs = [
        { name: 'transpose_replay', kind: 'transpose', cfg: { cold: false, limit: 2 } },
        { name: 'transpose_cold', kind: 'transpose', cfg: { cold: true, limit: 2 } },
        { name: 'planquiz', kind: 'planquiz', cfg: { pqKind: 'mix', limit: 2 } },
        { name: 'shadow_2p', kind: 'shadow', cfg: { blindPlies: 2, fullBlind: false, limit: 2 } },
        { name: 'shadow_4p_blind', kind: 'shadow', cfg: { blindPlies: 4, fullBlind: true, limit: 2 } },
      ];
      for (const r of runs) {
        // Launch from Blitz to verify clean exit into drill
        S.mode = 'blitz';
        $('blitzHud').style.display = 'block';
        $('drillBtns').style.display = 'none';
        const ok = startWorkout(r.kind, r.cfg);
        render();
        const blitzExited = ok && S.mode === 'drill' && $('blitzHud').style.display === 'none' && $('drillBtns').style.display === 'flex';
        drainTranspose();
        const navOk = checkNavNoop();
        hitGuards();

        // Exercise restart & hint on first card without SRS mutation
        const idx0 = S.workout.idx;
        requestRestartLine();
        drainTranspose();
        const restartOk = S.workout.idx === idx0 && !S.graded;
        if ($('hintBtn') && !$('hintBtn').disabled) $('hintBtn').click();

        // Exercise 1 wrong move + solve all cards
        let didSolve = true;
        let steps = 0;
        let didWrong = false;
        while (S.workout && !S.workout.over && steps++ < 40) {
          drainTranspose();
          const w = S.workout;
          if (!w || w.over) break;
          if (w.kind === 'planquiz') {
            const card = w.cur;
            if (card.pqMode === 'struct') {
              attemptPlanQuizStruct(card.pqChoices.indexOf(card.pqCorrectSt));
            } else {
              if (!didWrong) {
                didWrong = true;
                attemptPlanQuizInput(0, 0, false);
              }
              const spec = card.pqAccepted[0].slice(2);
              if (spec.includes('-')) {
                const [s1, s2] = spec.split('-');
                attemptPlanQuizInput(sqi(s1), sqi(s2), true);
              } else {
                attemptPlanQuizInput(sqi(spec), sqi(spec), false);
              }
            }
            if (w.msgTimerId) { clearTimeout(w.msgTimerId); w.msgTimerId = 0; }
            advanceWorkoutCard();
          } else {
            const activePos = (w.kind === 'shadow' && w.virtualPos) ? w.virtualPos : S.pos;
            const exp = S.line.moves[S.ply];
            if (!exp) { didSolve = false; break; }
            if (!didWrong) {
              for (let f = 0; f < 64 && !didWrong; f++) {
                const pc = activePos.b[f];
                if (!pc || colorOf(pc) !== S.line.side) continue;
                for (let t = 0; t < 64; t++) {
                  const lm = userMove(activePos, f, t);
                  if (lm && (lm.from !== exp.from || lm.to !== exp.to)) {
                    attemptWorkoutMove(f, t, lm.promo);
                    didWrong = true;
                    break;
                  }
                }
              }
            }
            attemptWorkoutMove(exp.from, exp.to, exp.promo);
            if (w.msgTimerId) { clearTimeout(w.msgTimerId); w.msgTimerId = 0; }
            if (!w.over) advanceWorkoutCard();
          }
        }
        const finishedOk = !!S.workout && S.workout.over === true && didSolve;
        exitWorkout(true);
        pending.clear();
        modeChecks[r.name] = blitzExited && navOk && restartOk && finishedOk;
      }
    } finally {
      window.setTimeout = origST;
      window.clearTimeout = origCT;
      exitWorkout(true);
    }

    const after = snap();
    const diffKeys = Object.keys(before).filter(k => before[k] !== after[k]);
    const recJson = JSON.stringify(WORKOUT_REC);
    const encoded = encodeSave();
    const decodedV4 = JSON.parse(decodeURIComponent(escape(atob(encoded.slice('REPS_V4:'.length)))));
    const encExcludes = !('workoutRec' in decodedV4) && !('workout' in decodedV4) && !('WORKOUT_REC' in decodedV4);

    return {
      byteIdentical: diffKeys.length === 0,
      diffKeys,
      modeChecks,
      recJson,
      encExcludes,
      hasM3Stats: WORKOUT_REC.trRuns === 2 && WORKOUT_REC.pqRuns === 1 && WORKOUT_REC.shRuns === 2
    };
  })()`);

  // Also confirm ArrowLeft / ArrowRight return false (do not preventDefault) during M3 workouts
  for (const [kind, cfg] of [['transpose', { cold: true, limit: 1 }], ['planquiz', { limit: 1 }], ['shadow', { blindPlies: 2, limit: 1 }]]) {
    const started = env.eval(`startWorkout(${JSON.stringify(kind)}, ${JSON.stringify(cfg)})`);
    assert.strictEqual(started, true, 'guard test failed to start ' + kind);
    const prevL = fireKey('ArrowLeft');
    const prevR = fireKey('ArrowRight');
    assert.strictEqual(prevL || prevR, false, 'Arrow keys must not fire during ' + kind);
    env.eval('exitWorkout(true);');
  }

  assert.strictEqual(res.byteIdentical, true, 'M3 workouts mutated SRS stores: ' + res.diffKeys.join(','));
  Object.entries(res.modeChecks).forEach(([k, v]) => assert.strictEqual(v, true, 'M3 isolation/guard check failed for ' + k));
  assert(Buffer.byteLength(res.recJson, 'utf8') <= 2048, 'WORKOUT_REC exceeds 2048 bytes');
  assert.strictEqual(res.encExcludes, true, 'REPS_V4 encodeSave must exclude workoutRec/workout');
  assert.strictEqual(res.hasM3Stats, true, 'expected M3 WORKOUT_REC run counters to update');
});

test('M3 fix P1-1: cleanupDrag clears DRAG, .drag-ghost nodes, and prevents phantom moves across all 4 mid-drag transitions', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    // Track live DOM attach/remove for .drag-ghost nodes since makeEl().remove is a no-op
    const origCreate = document.createElement;
    document.createElement = function(tag) {
      const el = origCreate.call(document, tag);
      el.remove = function() {
        const p = el.parentNode;
        if (p && Array.isArray(p.children)) {
          const i = p.children.indexOf(el);
          if (i >= 0) p.children.splice(i, 1);
        }
        el.parentNode = null;
      };
      return el;
    };
    const countGhosts = () => document.body.children.filter(c => c && (/(?:^|\\s)drag-ghost(?:\\s|$)/.test(c.className || '') || (c.classList && c.classList.contains('drag-ghost')))).length;
    const dragInfo = () => DRAG ? { dragging: !!DRAG.dragging, fromSq: DRAG.fromSq, isNull: false } : { dragging: false, fromSq: -1, isNull: true };
    const isClean = () => {
      const d = dragInfo();
      return d.isNull && d.dragging === false && d.fromSq === -1 && countGhosts() === 0;
    };
    const sqCenter = (sq) => {
      const flip = (S.line && S.line.side === 'b') !== S.flipped;
      const r = Math.floor(sq / 8), f = sq % 8;
      const rr = flip ? r : 7 - r;
      const c = flip ? 7 - f : f;
      return { x: c * 40 + 20, y: rr * 40 + 20 };
    };
    const findDraggableSq = (allowEmpty) => {
      const shVirtual = !!(S.workout && S.workout.kind === 'shadow' && S.workout.virtualPos && !S.workout.shadowRevealed);
      const pos = shVirtual ? S.workout.virtualPos : S.pos;
      if (allowEmpty) return 12;
      for (let i = 0; i < 64; i++) {
        const pc = pos.b[i];
        if (pc && S.line && colorOf(pc) === S.line.side) return i;
      }
      return -1;
    };
    const startDrag = (sq, pointerId) => {
      const pt = sqCenter(sq);
      const sqEl = { dataset: { i: String(sq) }, querySelector: () => null };
      const target = { closest: (sel) => sel === '.sq' ? sqEl : null };
      $('board').dispatchEvent({ type: 'pointerdown', target, button: 0, pointerId, clientX: pt.x, clientY: pt.y });
      // Move >= 8px to an adjacent square so DRAG.dragging becomes true and ghost spawns
      const dx = pt.x > 160 ? -40 : 40;
      $('board').dispatchEvent({ type: 'pointermove', target, button: 0, pointerId, clientX: pt.x + dx, clientY: pt.y });
      return { pt, target };
    };
    const dropAt = (sq, pointerId) => {
      const pt = sqCenter(sq);
      $('board').dispatchEvent({ type: 'pointerup', target: {}, button: 0, pointerId, clientX: pt.x, clientY: pt.y });
    };

    const origST = window.setTimeout, origCT = window.clearTimeout;
    const origSI = window.setInterval, origCI = window.clearInterval;
    const pendingT = new Map();
    let seq = 9000;
    window.setTimeout = (fn) => { const id = seq++; pendingT.set(id, fn); return id; };
    window.clearTimeout = (id) => { pendingT.delete(id); };
    window.setInterval = () => 9999;
    window.clearInterval = () => {};

    try {
      // Case 1: Normal Drill mid-drag -> startWorkout('shadow', { blindPlies: 2, fullBlind: true })
      const wLine = ALL.find(l => isActiveLine(l) && tierOf(l) === 'core' && l.side === 'w');
      S.mode = 'drill'; S.line = wLine; S.pos = startPos(); S.ply = 0; S.autoTo = 0;
      S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.mistakes = 0;
      const sq1 = findDraggableSq(false);
      startDrag(sq1, 101);
      const c1Active = !!DRAG && DRAG.dragging === true && DRAG.fromSq === sq1 && countGhosts() === 1;
      const c1Started = startWorkout('shadow', { blindPlies: 2, fullBlind: true, limit: 2 });
      const c1Clean = isClean();
      exitWorkout(true);

      // Case 2: planquiz arrow drag -> __handleAndroidBack() (exitWorkout)
      const c2Started = startWorkout('planquiz', { pqKind: 'g', limit: 2 });
      const sq2 = findDraggableSq(true);
      startDrag(sq2, 102);
      const c2Active = !!DRAG && DRAG.dragging === true && DRAG.fromSq === sq2 && S.workout && S.workout.cur && S.workout.cur.pqMode === 'arrow';
      // H6-F10: locked first-launch #profileModal must swallow Android Back without closing S.workout underneath
      const lockedBackHandled = window.__handleAndroidBack() === true && !!S.workout;
      SHOW_FIRST_LAUNCH = false;
      $('profileModal').style.display = 'none';
      const backHandled = window.__handleAndroidBack();
      const c2Clean = lockedBackHandled && backHandled && !S.workout && isClean();
      const plyAfterBack = S.ply, mistAfterBack = S.mistakes;
      dropAt((sq2 + 8) % 64, 102);
      const c2NoPhantom = S.ply === plyAfterBack && S.mistakes === mistAfterBack;

      // Case 3: pressure timeout mid-drag -> Card 2 (no ghost, no phantom fail on Card 2)
      const c3Started = startWorkout('pressure', { sub: 'blitz', limit: 3 });
      const c3Has2 = !!(S.workout && S.workout.queue.length >= 2);
      const sq3 = findDraggableSq(false);
      startDrag(sq3, 103);
      const c3Active = !!DRAG && DRAG.dragging === true && DRAG.fromSq === sq3 && countGhosts() === 1;
      const expCard1 = S.line.moves[S.ply];
      handlePressureTimeout();
      const c3CleanAtTimeout = isClean();
      const failsAfterTimeout = S.workout.fails;
      advanceWorkoutCard();
      const c3OnCard2 = S.workout.idx === 1 && isClean();
      // Drop old Card 1 gesture onto Card 2 (including expCard1.to) — must NOT cause a phantom fail
      dropAt(expCard1 ? expCard1.to : (sq3 + 16) % 64, 103);
      const c3NoPhantom = S.workout.fails === failsAfterTimeout;
      // Also verify loadWorkoutCard() directly cleans up an active drag via resetDrillTransientState()
      const sq3b = findDraggableSq(false);
      startDrag(sq3b, 104);
      const c3bActive = !!DRAG && DRAG.dragging === true && countGhosts() === 1;
      advanceWorkoutCard();
      const c3bClean = isClean();
      exitWorkout(true);

      // Case 4a: switchProfile() mid-drag in normal Drill mode (calls startLine(true), not exitWorkout)
      S.mode = 'drill'; S.line = wLine; S.pos = startPos(); S.ply = 0; S.autoTo = 0;
      S.done = false; S.graded = false; S.intro = false; S.extIntro = false; S.mistakes = 0;
      const sq4a = findDraggableSq(false);
      startDrag(sq4a, 105);
      const c4aActive = !!DRAG && DRAG.dragging === true && countGhosts() === 1;
      const sw4a = switchProfile('yatta');
      const c4aClean = sw4a && PROFILE_ID === 'yatta' && isClean();
      const p4aPly = S.ply, p4aMist = S.mistakes;
      dropAt((sq4a + 16) % 64, 105);
      const c4aNoPhantom = S.ply === p4aPly && S.mistakes === p4aMist;

      // Case 4b: switchProfile() mid-drag in active workout mode
      const c4bStarted = startWorkout('pressure', { sub: 'blitz', limit: 2 });
      const sq4b = findDraggableSq(false);
      startDrag(sq4b, 106);
      const c4bActive = !!DRAG && DRAG.dragging === true && countGhosts() === 1;
      const sw4b = switchProfile('nara');
      const c4bClean = sw4b && PROFILE_ID === 'nara' && !S.workout && isClean();

      return {
        c1: c1Active && c1Started && c1Clean,
        c2: c2Started && c2Active && c2Clean && c2NoPhantom,
        c3: c3Started && c3Has2 && c3Active && c3CleanAtTimeout && c3OnCard2 && c3NoPhantom && c3bActive && c3bClean,
        c4a: c4aActive && c4aClean && c4aNoPhantom,
        c4b: c4bStarted && c4bActive && c4bClean
      };
    } finally {
      window.setTimeout = origST;
      window.clearTimeout = origCT;
      window.setInterval = origSI;
      window.clearInterval = origCI;
      document.createElement = origCreate;
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M3 P1-1 drag cleanup failed for ' + k));
});

console.log('\n=== 9. Milestone 4 Training Studio Phase 3 (curveball, warmup, PB strip & Section 4 proofs) ===');

test('M4 non-SRS isolation: ST/POS_M/POS_ERR/DAILY_STAT/REVLOG/PATCHES byte-identical across all 7 workout kinds + warmup', () => {
  const env = createAppEnv({ protocol: 'file:' });
  const res = env.eval(`(() => {
    const now = Date.now();
    const scCore = ALL.find(l => l.gid === 'sc' && tierOf(l) === 'core' && l.moves.length >= 6);
    if (!scCore) throw new Error('Missing sc core line for M4 isolation test');
    ST[scCore.id] = { state: 'review', reps: 4, ivl: 6, S: 6, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 5 * DAY, lapses: 1, s: 2, seen: 1, leech: 1 };
    const expAge = ((5 / FSRS_FACTOR) * (Math.pow(0.88, -2) - 1)) * DAY;
    POS_M[scCore.keys[2]] = { ok: 4, S: 5, last: now - expAge, bad: 0, mv: moveKeyOf(scCore.moves[2]) };
    POS_ERR[scCore.keys[4]] = { streak: 0, lastOk: 0, moves: { a3: { cnt: 2, last: now - 3600000, first: now - 7200000 } } };
    DAILY_STAT.streak = 3;
    DAILY_STAT.lastGoalDay = localDayKey(new Date(now));
    REVLOG.push({ id: scCore.id, ts: now - DAY, st: 'review', q: 'good', maxSec: 11, gf: 2, zone: 'trap_punchline' });
    PATCHES = { groups: [], added: [], updated: { [scCore.id]: { n: scCore.n } }, removed: [] };
    $('profileModal').style.display = 'none';
    SHOW_FIRST_LAUNCH = false;

    const snap = () => ({
      ST: JSON.stringify(ST),
      POS_M: JSON.stringify(POS_M),
      POS_ERR: JSON.stringify(POS_ERR),
      DAILY_STAT: JSON.stringify(DAILY_STAT),
      REVLOG: JSON.stringify(REVLOG),
      PATCHES: JSON.stringify(PATCHES)
    });
    const before = snap();
    const origST = window.setTimeout, origCT = window.clearTimeout;
    const origSI = window.setInterval, origCI = window.clearInterval;
    const origSf = window.STOCKFISH;
    const pendingTo = new Map();
    let seq = 1;
    window.setTimeout = (fn, ms) => { const id = seq++; pendingTo.set(id, { fn, ms }); return id; };
    window.clearTimeout = (id) => { pendingTo.delete(id); };
    window.setInterval = () => 9999;
    window.clearInterval = () => {};
    SF_WORKER = null; SF_LOAD_FAILED = true; SF_INLINE_LOADING = false; SF_CB_JOB = null;

    const results = {};
    const kinds = [
      ['pressure', { sub: 'blitz', limit: 2 }],
      ['cram', { sub: 'expiring', clock: true }],
      ['gauntlet', {}],
      ['transpose', {}],
      ['planquiz', {}],
      ['shadow', { blindPlies: 2 }],
      ['curveball', { source: 'trap', targetPlies: 3 }],
      ['warmup', {}]
    ];
    try {
      const makeWrongMove = () => {
        if (!S.workout || S.workout.over || !userTurn()) return;
        const pos = (S.workout.kind === 'shadow' && S.workout.virtualPos) ? S.workout.virtualPos : S.pos;
        const exp = S.line && S.line.moves ? S.line.moves[S.ply] : null;
        if (!exp) return;
        for (let f = 0; f < 64; f++) {
          const pc = pos.b[f];
          if (!pc || colorOf(pc) !== pos.turn) continue;
          for (let t = 0; t < 64; t++) {
            if (f === t) continue;
            const m = userMove(pos, f, t);
            if (m && (m.from !== exp.from || m.to !== exp.to || (m.promo || '') !== (exp.promo || ''))) {
              attemptWorkoutMove(m.from, m.to, m.promo);
              return;
            }
          }
        }
      };

      for (const [k, cfg] of kinds) {
        const ok = startWorkout(k, cfg);
        results[k + '_started'] = ok === true;
        if (!ok) continue;

        if (k === 'pressure') {
          makeWrongMove();
          overrideLastGrade('easy');
          penalizeIfDirty();
          requestRestartLine(true);
          recordMoveThinkTime(S.ply);
          completeWorkoutRun();
        } else if (k === 'cram') {
          makeWrongMove();
          penalizeIfDirty();
          completeWorkoutRun();
        } else if (k === 'gauntlet') {
          overrideLastGrade('shaky');
          makeWrongMove();
          completeWorkoutRun();
        } else if (k === 'transpose') {
          playTransposePrefixStep();
          overrideLastGrade('easy');
          completeWorkoutRun();
        } else if (k === 'planquiz') {
          if (S.workout.cur && S.workout.cur.pqMode === 'struct') {
            attemptPlanQuizStruct(0);
          } else {
            attemptPlanQuizInput(0, 1, true);
          }
          completeWorkoutRun();
        } else if (k === 'shadow') {
          makeWrongMove();
          recordMoveThinkTime(S.ply);
          completeWorkoutRun();
        } else if (k === 'curveball') {
          sbSaveLine(); // Must be blocked while S.workout active
          let guard = 0;
          while (S.workout && !S.workout.over && guard++ < 16) {
            const cur = sbCurrentPos();
            if (cur.turn === S.workout.cb.userSide) {
              const mv = pickCurveballFallbackOppMove(cur);
              if (!mv) break;
              attemptMove(mv.from, mv.to, mv.promo);
            } else {
              const oppMv = pickCurveballFallbackOppMove(cur);
              if (!oppMv) break;
              sbPlayMove(oppMv);
            }
          }
          results.curveball_over = !!(S.workout && S.workout.over && S.sandbox === false);
        } else if (k === 'warmup') {
          handlePressureTimeout();
          results.warmup_no_requeue = S.workout.queue.length === 8;
          completeWorkoutRun();
        }
        exitWorkout(true);
      }

      const after = snap();
      const diffKeys = Object.keys(before).filter(key => before[key] !== after[key]);
      results.allIdentical = diffKeys.length === 0;
      if (diffKeys.length) results.diffKeys = diffKeys.join(',');
      return results;
    } finally {
      window.setTimeout = origST;
      window.clearTimeout = origCT;
      window.setInterval = origSI;
      window.clearInterval = origCI;
      if (origSf !== undefined) window.STOCKFISH = origSf; else delete window.STOCKFISH;
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_CB_JOB = null;
      exitWorkout(true);
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M4 isolation check failed: ' + k + '=' + v));
});

test('M4 curveball: sourcing priority (gap > trap > engine), nonCoreHits/GAP_SKIP filtering, MultiPV 4 60-220cp, score clamping & single-dispatch inline depth<=9', () => {
  const env = createAppEnv({ protocol: 'file:' });
  const res = env.eval(`(() => {
    const scCore = ALL.find(l => l.gid === 'sc' && tierOf(l) === 'core' && l.moves.length >= 6);
    const p0 = startPos();
    const after0 = makeMove(p0, scCore.moves[0]);
    const oppM = scCore.moves[1];
    const findAltOppList = (need) => {
      const out = [];
      for (let f = 0; f < 64 && out.length < need; f++) {
        const pc = after0.b[f];
        if (!pc || colorOf(pc) !== after0.turn) continue;
        for (let t = 0; t < 64 && out.length < need; t++) {
          if (f === t) continue;
          const m = userMove(after0, f, t);
          if (m && (m.from !== oppM.from || m.to !== oppM.to || (m.promo || '') !== (oppM.promo || ''))) out.push(m);
        }
      }
      return out;
    };
    const [devA, devB, devC] = findAltOppList(3);
    const sanA = moveToSAN(after0, devA);
    const sanB = moveToSAN(after0, devB);
    const sanC = moveToSAN(after0, devC);
    const keyA = scCore.side + '|' + posKey(makeMove(after0, devA));
    const keyB = scCore.side + '|' + posKey(makeMove(after0, devB));
    const keyC = scCore.side + '|' + posKey(makeMove(after0, devC));

    const origScan = GAME_SCAN, origSkip = new Set(GAP_SKIP);
    let gapFilterOk = false, priorityGapOk = false, priorityTrapOk = false, priorityEngineOk = false;
    try {
      // 1a. Skipped + nonCoreHits gaps are filtered out completely
      GAP_SKIP = new Set([keyA]);
      GAME_SCAN = {
        gaps: new Map([
          [keyA, { key: keyA, side: scCore.side, dev: 1, gapPly: 2, gid: scCore.gid, prefix: [scCore.sans[0], sanA], oppMove: sanA, pain: 99, count: 9 }],
          [keyB, { key: keyB, side: scCore.side, dev: 1, gapPly: 2, gid: scCore.gid, prefix: [scCore.sans[0], sanB], oppMove: sanB, pain: 1, count: 1 }]
        ]),
        nonCoreHits: new Map([[keyB, { gapKey: keyB }]])
      };
      gapFilterOk = getCurveballSourceCounts('').gaps === 0;
      const trapCand = buildCurveballCandidate({ source: 'auto' });
      priorityTrapOk = !!(trapCand && trapCand.source === 'trap' && trapCand.line && (trapCand.line.k === 'p' || tierOf(trapCand.line) === 'trap'));

      // 1b. Clean legal gap beats active trap lines under auto priority
      GAME_SCAN = {
        gaps: new Map([
          [keyA, { key: keyA, side: scCore.side, dev: 1, gapPly: 2, gid: scCore.gid, prefix: [scCore.sans[0], sanA], oppMove: sanA, pain: 99, count: 9 }],
          [keyB, { key: keyB, side: scCore.side, dev: 1, gapPly: 2, gid: scCore.gid, prefix: [scCore.sans[0], sanB], oppMove: sanB, pain: 1, count: 1 }],
          [keyC, { key: keyC, side: scCore.side, dev: 1, gapPly: 2, gid: scCore.gid, prefix: [scCore.sans[0], sanC], oppMove: sanC, pain: 5, count: 2 }]
        ]),
        nonCoreHits: new Map([[keyB, { gapKey: keyB }]])
      };
      const gapCand = buildCurveballCandidate({ source: 'auto' });
      priorityGapOk = !!(gapCand && gapCand.source === 'gap' && gapCand.devSan === sanC && posKey(gapCand.afterPos) === keyC.replace(/^[wb]\\|/, ''));

      // 1c. Engine hub selected when explicit or when no gaps/traps exist
      GAME_SCAN = { gaps: new Map(), nonCoreHits: new Map() };
      const origAll = ALL.slice();
      try {
        ALL.splice(0, ALL.length, ...origAll.filter(l => l.k !== 'p' && tierOf(l) !== 'trap'));
        const engCand = buildCurveballCandidate({ source: 'auto' });
        priorityEngineOk = !!(engCand && engCand.source === 'engine' && engCand.devMove === null && engCand.bookOppMove);
      } finally {
        ALL.splice(0, ALL.length, ...origAll);
      }
    } finally {
      GAME_SCAN = origScan;
      GAP_SKIP = origSkip;
    }

    // 2. pickCurveballMultiPvMove: strictly #2-#4 cp lines in [60, 220]cp, rejects mate / out-of-band / #1-only
    const uciOf = m => sqNameOf(m.from) + sqNameOf(m.to) + (m.promo ? m.promo.toLowerCase() : '');
    const pick120 = pickCurveballMultiPvMove(after0, {
      1: { mpv: 1, uci: uciOf(oppM), kind: 'cp', val: 100 },
      2: { mpv: 2, uci: uciOf(devA), kind: 'cp', val: 70 },  // 30cp drop -> reject
      3: { mpv: 3, uci: uciOf(devB), kind: 'cp', val: -20 }, // 120cp drop -> accept
      4: { mpv: 4, uci: uciOf(devA), kind: 'mate', val: 2 }  // mate -> reject
    });
    const pickLowEdge = pickCurveballMultiPvMove(after0, {
      1: { mpv: 1, uci: uciOf(oppM), kind: 'cp', val: 100 },
      2: { mpv: 2, uci: uciOf(devA), kind: 'cp', val: 40 }   // exact 60cp -> accept
    });
    const pickHighEdge = pickCurveballMultiPvMove(after0, {
      1: { mpv: 1, uci: uciOf(oppM), kind: 'cp', val: 100 },
      4: { mpv: 4, uci: uciOf(devC), kind: 'cp', val: -120 } // exact 220cp -> accept
    });
    const pick59 = pickCurveballMultiPvMove(after0, {
      1: { mpv: 1, uci: uciOf(oppM), kind: 'cp', val: 100 },
      2: { mpv: 2, uci: uciOf(devA), kind: 'cp', val: 41 }   // 59cp -> reject
    });
    const pick221 = pickCurveballMultiPvMove(after0, {
      1: { mpv: 1, uci: uciOf(oppM), kind: 'cp', val: 100 },
      2: { mpv: 2, uci: uciOf(devA), kind: 'cp', val: -121 } // 221cp -> reject
    });
    const pickOnly1 = pickCurveballMultiPvMove(after0, {
      1: { mpv: 1, uci: uciOf(oppM), kind: 'cp', val: 100 },
      5: { mpv: 5, uci: uciOf(devA), kind: 'cp', val: -20 }  // mpv 5 ignored
    });
    const mpvOk = !!(pick120 && pick120.mpv === 3 && pick120.dropCp === 120 &&
      pickLowEdge && pickLowEdge.dropCp === 60 &&
      pickHighEdge && pickHighEdge.mpv === 4 && pickHighEdge.dropCp === 220 &&
      pick59 === null && pick221 === null && pickOnly1 === null);

    // 3. curveballScoreToUserCp sign flip, mate conversion & [-9999, 9999] clamp
    const scoreClampOk =
      curveballScoreToUserCp({ kind: 'cp', val: 250 }, 'w', 'w') === 250 &&
      curveballScoreToUserCp({ kind: 'cp', val: 250 }, 'b', 'w') === -250 &&
      curveballScoreToUserCp({ kind: 'cp', val: 50000 }, 'w', 'w') === 9999 &&
      curveballScoreToUserCp({ kind: 'cp', val: -50000 }, 'w', 'w') === -9999 &&
      curveballScoreToUserCp({ kind: 'mate', val: 0 }, 'w', 'w') === -9000 &&
      curveballScoreToUserCp({ kind: 'mate', val: 2 }, 'w', 'w') > 8000 &&
      curveballScoreToUserCp({ kind: 'mate', val: 2 }, 'b', 'w') < -8000;

    // 4. Single go dispatch guard & inline depth <= 9 cap on file: and reused _inline worker
    const origST = window.setTimeout, origCT = window.clearTimeout, origSf = window.STOCKFISH;
    const origProto = location.protocol;
    const sent = [];
    window.setTimeout = () => 1;
    window.clearTimeout = () => {};
    SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_CB_JOB = null;
    let singleDispatchFileOk = false, singleDispatchReuseOk = false, startEngineSingleGoOk = false;
    try {
      window.STOCKFISH = () => {
        const api = { onmessage: null };
        let lastMpv = 1;
        api.postMessage = (cmd) => {
          sent.push(cmd);
          if (cmd.startsWith('setoption name MultiPV value ')) lastMpv = +cmd.split(' ').pop();
          if (cmd === 'isready' && api.onmessage) api.onmessage('readyok');
          if (cmd.startsWith('go ') && api.onmessage) {
            if (lastMpv === 4) {
              api.onmessage('info depth 8 multipv 1 score cp 100 pv ' + uciOf(oppM));
              api.onmessage('info depth 8 multipv 2 score cp -20 pv ' + uciOf(devA));
              api.onmessage('bestmove ' + uciOf(oppM));
            } else {
              api.onmessage('info depth 8 multipv 1 score cp -140 pv ' + uciOf(oppM));
              api.onmessage('bestmove ' + uciOf(oppM));
            }
          }
        };
        return api;
      };

      // First call on file: with depthInline: 12 must dispatch exactly 1 go depth 9
      let cb1 = null;
      requestCurveballSfJob({ fen: toFEN(after0, 1), pos: after0, multipv: 4, depthInline: 12, timeoutMs: 500 }, (r, e) => { cb1 = { r, e }; });
      const go1 = sent.filter(c => c.startsWith('go '));
      singleDispatchFileOk = go1.length === 1 && go1[0] === 'go depth 9' && !!cb1 && cb1.e === '' && !!cb1.r.pvMap[2];

      // Reuse existing _inline worker under https: with depthInline: 14 -> still single go depth 9
      sent.length = 0;
      location.protocol = 'https:';
      let cb2 = null;
      requestCurveballSfJob({ fen: toFEN(after0, 1), pos: after0, multipv: 4, depthInline: 14, timeoutMs: 500 }, (r, e) => { cb2 = { r, e }; });
      const go2 = sent.filter(c => c.startsWith('go '));
      singleDispatchReuseOk = go2.length === 1 && go2[0] === 'go depth 9' && !!cb2 && cb2.e === '';

      // Full startWorkout('curveball', { source: 'engine' }) dispatches exactly 1 go depth 8
      sent.length = 0;
      location.protocol = 'file:';
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_CB_JOB = null;
      const started = startWorkout('curveball', { source: 'engine', targetPlies: 3, sfTimeoutMs: 500 });
      const go3 = sent.filter(c => c.startsWith('go '));
      startEngineSingleGoOk = started === true && go3.length === 1 && /^go depth ([1-9])$/.test(go3[0]);
      exitWorkout(true);
    } finally {
      location.protocol = origProto;
      window.setTimeout = origST;
      window.clearTimeout = origCT;
      if (origSf !== undefined) window.STOCKFISH = origSf; else delete window.STOCKFISH;
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_CB_JOB = null;
      exitWorkout(true);
    }

    return { gapFilterOk, priorityTrapOk, priorityGapOk, priorityEngineOk, mpvOk, scoreClampOk, singleDispatchFileOk, singleDispatchReuseOk, startEngineSingleGoOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M4 curveball sourcing/SF check failed: ' + k));
});

test('M4 curveball: sandbox guards, undo/reset floor, spoiler suppression, Blitz exit, offline/timeout fallback, 60s reap, disclaimer/URL & WORKOUT_REC', () => {
  const env = createAppEnv({ protocol: 'file:' });
  const res = env.eval(`(() => {
    const origST = window.setTimeout, origCT = window.clearTimeout, origSf = window.STOCKFISH;
    const timers = [];
    const reapCbs = [];
    let tSeq = 1;
    window.setTimeout = (fn, ms) => {
      const id = tSeq++;
      timers.push({ id, fn, ms });
      if (ms === 60000) reapCbs.push(fn);
      return id;
    };
    window.clearTimeout = (id) => {
      const idx = timers.findIndex(t => t.id === id);
      if (idx >= 0) timers.splice(idx, 1);
    };
    SF_WORKER = null; SF_LOAD_FAILED = true; SF_INLINE_LOADING = false; SF_CB_JOB = null;

    let enterSbGuardOk = false, blitzExitOk = false, saveBlockedOk = false;
    let undoResetFloorOk = false, spoilerSuppressedOk = false, stopProtectOk = false;
    let unavailFallbackOk = false, timeoutFallbackOk = false, reapOk = false;
    let recNegCpOk = false, cbPbDeferOk = false, finishCardUrlOk = false;
    try {
      // 1. enterSandbox during S.workout must NOT set S.usedHint = true
      startWorkout('pressure', { sub: 'blitz', limit: 2 });
      S.usedHint = false; S.mode = 'drill'; S.done = false; S.graded = false;
      enterSandbox(true, { engineOn: false });
      enterSbGuardOk = S.usedHint === false;
      exitWorkout(true);

      // 2. Blitz -> Curveball exit guard resets S.mode to 'drill' and hides #blitzHud
      S.mode = 'blitz';
      S.blitz = Object.assign({}, S.blitz, { active: true });
      $('blitzHud').style.display = 'flex';
      const cbStarted = startWorkout('curveball', { source: 'trap', targetPlies: 3 });
      blitzExitOk = cbStarted === true && S.mode === 'drill' && !S.blitz.active &&
        $('blitzHud').style.display === 'none' && S.sandbox === true && S.sbSpar === true && S.sbEngineOn === false;

      // 3. sbSaveLine blocked while S.workout active (zero PATCHES mutation)
      PATCHES = { groups: [], added: [], updated: {}, removed: [] };
      const pBefore = JSON.stringify(PATCHES);
      sbSaveLine();
      saveBlockedOk = JSON.stringify(PATCHES) === pBefore && (S.msg || '').includes('Exit workout');

      // 4. sbUndo & sbReset respect deviation floor (cb.baseHistLen) and ignore roundDone
      const floor = S.workout.cb.baseHistLen;
      sbUndo();
      const floorHeld = S.sbPly === floor && S.workout.cb.userMoves.length === 0;
      const u1 = pickCurveballFallbackOppMove(sbCurrentPos());
      attemptMove(u1.from, u1.to, u1.promo);
      const afterU1 = S.sbPly === floor + 1 && S.workout.cb.userMoves.length === 1;
      sbUndo();
      const undoOppTurnOk = S.sbPly === floor && S.workout.cb.userMoves.length === 0;
      const u1b = pickCurveballFallbackOppMove(sbCurrentPos());
      attemptMove(u1b.from, u1b.to, u1b.promo);
      const o1 = pickCurveballFallbackOppMove(sbCurrentPos());
      sbPlayMove(o1);
      const afterPair = S.sbPly === floor + 2 && S.workout.cb.userMoves.length === 1;
      sbUndo();
      const undoUserTurnOk = S.sbPly === floor && S.workout.cb.userMoves.length === 0;
      const u1c = pickCurveballFallbackOppMove(sbCurrentPos());
      attemptMove(u1c.from, u1c.to, u1c.promo);
      const o1c = pickCurveballFallbackOppMove(sbCurrentPos());
      sbPlayMove(o1c);
      sbReset();
      const resetOk = S.sbPly === floor && S.sbHist.length === floor && S.workout.cb.userMoves.length === 0;
      undoResetFloorOk = floorHeld && afterU1 && undoOppTurnOk && afterPair && undoUserTurnOk && resetOk;
      exitWorkout(true);

      // 5. onSfLine suppresses #engScore / #engPv spoilers during curveball & SF_CB_JOB
      const testPos = startPos();
      const testFen = toFEN(testPos, 0);
      const testUci = 'e2e4';
      // Positive control: outside workout, onSfLine updates #engScore & #engPv
      S.workout = null; S.sandbox = true; S.sbEngineOn = true; S.sbBasePos = testPos; S.sbBasePly = 0; S.sbHist = []; S.sbPly = 0;
      SF_WORKER = { _inline: true, postMessage() {} };
      SF_FEN = testFen; SF_SEARCH_ID = 7; SF_ACTIVE_ID = 7; SF_PV_MAP = {}; SF_PV_DEPTH = 0;
      $('engScore').textContent = 'CTRL'; $('engPv').textContent = 'CTRL';
      onSfLine('info depth 8 multipv 1 score cp 150 pv ' + testUci);
      const ctrlUpdated = $('engScore').textContent !== 'CTRL' && $('engPv').innerHTML.includes('e4');
      // Active curveball round (even with S.sbEngineOn=true) suppresses spoilers
      $('engScore').textContent = 'HIDDEN'; $('engPv').textContent = 'HIDDEN';
      S.workout = { kind: 'curveball', over: false, cb: { waitingDeviation: false, waitingEval: false } };
      onSfLine('info depth 9 multipv 1 score cp 220 pv ' + testUci);
      const cbSuppressed = $('engScore').textContent === 'HIDDEN' && $('engPv').textContent === 'HIDDEN';
      // Active SF_CB_JOB suppresses spoilers while recording SF_PV_MAP
      SF_PV_MAP = {}; SF_PV_DEPTH = 0;
      SF_CB_JOB = { id: 7, fen: testFen, pos: testPos, onDone() {} };
      S.workout.cb.waitingDeviation = true;
      onSfLine('info depth 10 multipv 1 score cp 180 pv ' + testUci);
      const jobSuppressedAndCaptured = $('engScore').textContent === 'HIDDEN' && $('engPv').textContent === 'HIDDEN' && SF_PV_MAP[1] && SF_PV_MAP[1].val === 180;
      spoilerSuppressedOk = ctrlUpdated && cbSuppressed && jobSuppressedAndCaptured;

      // 6. stopSandboxEngine() without force preserves active SF_CB_JOB; force=true clears it
      stopSandboxEngine();
      const keptWithoutForce = SF_CB_JOB !== null;
      stopSandboxEngine(true);
      const clearedWithForce = SF_CB_JOB === null;
      stopProtectOk = keptWithoutForce && clearedWithForce;
      S.workout = null; S.sandbox = false; SF_WORKER = null;

      // 7. Unavailable worker resolves cleanly & engine curveball falls back without hanging
      SF_LOAD_FAILED = true; SF_WORKER = null; SF_INLINE_LOADING = false; SF_CB_JOB = null;
      let unavailErr = '';
      const unavailRet = requestCurveballSfJob({ fen: testFen, pos: testPos, multipv: 4, timeoutMs: 100 }, (r, e) => { unavailErr = e; });
      const engFbStart = startWorkout('curveball', { source: 'engine', targetPlies: 3 });
      unavailFallbackOk = unavailRet === false && unavailErr === 'unavailable' &&
        engFbStart === true && S.workout && S.workout.cb && S.workout.cb.waitingDeviation === false;
      // Also verify roundDone blocks sbUndo/sbReset
      finishCurveballRound();
      const plyAtDone = S.sbPly;
      sbUndo(); sbReset();
      undoResetFloorOk = undoResetFloorOk && S.sbPly === plyAtDone;
      exitWorkout(true);

      // 8. Hung worker timeout timer fires cleanly without hanging UI
      window.STOCKFISH = () => ({ onmessage: null, postMessage() {} });
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_CB_JOB = null;
      let toErr = '';
      timers.length = 0;
      const toStarted = requestCurveballSfJob({ fen: testFen, pos: testPos, multipv: 4, depthInline: 8, timeoutMs: 25 }, (r, e) => { toErr = e; });
      const toEntry = timers.find(t => t.ms === 25);
      if (toEntry) toEntry.fn();
      timeoutFallbackOk = toStarted === true && !!toEntry && toErr === 'timeout' && SF_CB_JOB === null;

      // 9. 60s SF_REAP_TIMER terminates non-inline Worker only when !S.sandbox && !SF_CB_JOB
      let terminated = false;
      S.sandbox = false; SF_CB_JOB = null;
      SF_WORKER = { _inline: false, postMessage() {}, terminate() { terminated = true; } };
      reapCbs.length = 0;
      scheduleSfReap();
      const has60s = timers.some(t => t.ms === 60000);
      // While in sandbox, must NOT terminate
      S.sandbox = true;
      reapCbs[reapCbs.length - 1]();
      const keptInSb = !terminated && SF_WORKER !== null;
      // When !S.sandbox && !SF_CB_JOB, MUST terminate
      S.sandbox = false;
      scheduleSfReap();
      reapCbs[reapCbs.length - 1]();
      reapOk = has60s && keptInSb && terminated === true && SF_WORKER === null;

      // 10. WORKOUT_REC cbRuns/cbHeldBest/cbBestCp (negative preserved & totalCleared synced on async flip)
      WORKOUT_REC = defaultWorkoutRec();
      const scCore = ALL.find(l => l.gid === 'sc' && tierOf(l) === 'core' && l.moves.length >= 6);
      const uciOf = m => sqNameOf(m.from) + sqNameOf(m.to) + (m.promo ? m.promo.toLowerCase() : '');
      const bmUci = uciOf(scCore.moves[0]);
      // Mock SF that defers post-round evaluation with configurable user-perspective score
      let postEvalCb = null;
      let mockUserCp = -120;
      window.STOCKFISH = () => {
        const api = { onmessage: null };
        api.postMessage = (cmd) => {
          if (cmd === 'isready' && api.onmessage) api.onmessage('readyok');
          if (cmd.startsWith('go ') && api.onmessage) {
            const targetCp = mockUserCp;
            // Delay post-round job by storing trigger
            postEvalCb = () => {
              const curPos = S.pos;
              const legal = pickCurveballFallbackOppMove(curPos);
              const u = legal ? uciOf(legal) : bmUci;
              // Report score from side-to-move so curveballScoreToUserCp gives targetCp for user
              const rawVal = curPos.turn === S.workout.cb.userSide ? targetCp : -targetCp;
              api.onmessage('info depth 8 multipv 1 score cp ' + rawVal + ' pv ' + u);
              api.onmessage('bestmove ' + u);
            };
          }
        };
        return api;
      };
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_CB_JOB = null;
      mockUserCp = -120;
      startWorkout('curveball', { source: 'trap', targetPlies: 3 });
      S.workout.cb.evalBefore = 0; // baseline 0cp so afterCp -120cp -> deltaCp = -120cp
      S.workout.cb.userMoves = ['a3', 'b3', 'c3'];
      S.workout.cb.matDeltaCp = 0; // initially held (cleared=3) before SF flips it to slipped (cleared=0)
      finishCurveballRound();
      const clearedBeforeFlip = WORKOUT_REC.totalCleared;
      const runsBeforeFlip = WORKOUT_REC.cbRuns;
      if (postEvalCb) postEvalCb();
      const recNegClamped = sanitizeWorkoutRec({ cbRuns: 1, cbHeldBest: 3, cbBestCp: -99999 }).cbBestCp === -9999;
      recNegCpOk = runsBeforeFlip === 0 && clearedBeforeFlip === 0 &&
        WORKOUT_REC.cbRuns === 1 && WORKOUT_REC.cbBestCp === 0 &&
        WORKOUT_REC.totalCleared === 0 && S.workout.cb.held === false &&
        S.workout.pbNew === false && S.workout.results[0].ok === false &&
        S.workout.results[0].reason === 'slipped' && recNegClamped;
      exitWorkout(true);

      // 10b. P1-1 regression: provisional waitingEval must NOT commit totalCleared/cbRuns or poison cbHeldBest/cbBestCp/pbNew
      // Case A: fresh profile (cbRuns=0, cbHeldBest=0), matDeltaCp=0, late SF returns -900 (deltaCp=-950)
      WORKOUT_REC = defaultWorkoutRec();
      postEvalCb = null; mockUserCp = -900;
      SF_CB_JOB = null;
      startWorkout('curveball', { source: 'trap', targetPlies: 3, sfTimeoutMs: 500 });
      S.workout.cb.evalBefore = 50;
      S.workout.cb.userMoves = ['a3', 'b3', 'c3'];
      S.workout.cb.matDeltaCp = 0;
      finishCurveballRound();
      const caseAPendingOk = S.workout.cb.waitingEval === true &&
        WORKOUT_REC.cbRuns === 0 && WORKOUT_REC.cbHeldBest === 0 &&
        S.workout.pbNew === false && WORKOUT_REC.totalCleared === 0;
      if (postEvalCb) postEvalCb();
      const caseAFlippedOk = S.workout.cb.waitingEval === false && S.workout.cb.held === false &&
        S.workout.cleared === 0 && S.workout.fails === 1 &&
        WORKOUT_REC.cbRuns === 1 && WORKOUT_REC.cbHeldBest === 0 && WORKOUT_REC.totalCleared === 0 &&
        WORKOUT_REC.cbBestCp === 0 && S.workout.pbNew === false;
      exitWorkout(true);

      // Case B: pre-existing PB (cbRuns=1, cbBestCp=-100, cbHeldBest=1, totalCleared=1), late SF returns -900 (deltaCp=-950)
      WORKOUT_REC = Object.assign(defaultWorkoutRec(), { cbRuns: 1, cbBestCp: -100, cbHeldBest: 1, totalRuns: 1, totalCleared: 1 });
      postEvalCb = null; mockUserCp = -900;
      SF_CB_JOB = null;
      startWorkout('curveball', { source: 'trap', targetPlies: 3, sfTimeoutMs: 500 });
      S.workout.cb.evalBefore = 50;
      S.workout.cb.userMoves = ['a3', 'b3', 'c3'];
      S.workout.cb.matDeltaCp = 0;
      finishCurveballRound();
      const caseBPendingOk = S.workout.cb.waitingEval === true &&
        WORKOUT_REC.cbRuns === 1 && WORKOUT_REC.cbHeldBest === 1 && WORKOUT_REC.cbBestCp === -100 &&
        S.workout.pbNew === false && WORKOUT_REC.totalCleared === 1;
      if (postEvalCb) postEvalCb();
      const caseBFlippedOk = S.workout.cb.waitingEval === false && S.workout.cb.held === false &&
        S.workout.cleared === 0 && S.workout.fails === 1 &&
        WORKOUT_REC.cbRuns === 2 && WORKOUT_REC.cbHeldBest === 1 && WORKOUT_REC.cbBestCp === -100 &&
        WORKOUT_REC.totalCleared === 1 && S.workout.pbNew === false;
      exitWorkout(true);

      // Case C: SF times out (!pv1) with matDeltaCp>=0 -> material-held cbHeldBest=3 and pbNew=true committed & saved
      WORKOUT_REC = defaultWorkoutRec();
      postEvalCb = null; mockUserCp = 0;
      SF_CB_JOB = null;
      startWorkout('curveball', { source: 'trap', targetPlies: 3, sfTimeoutMs: 500 });
      S.workout.cb.evalBefore = 0;
      S.workout.cb.userMoves = ['a3', 'b3', 'c3'];
      S.workout.cb.matDeltaCp = 0;
      const prevTimerIds = new Set(timers.map(t => t.id));
      finishCurveballRound();
      if (typeof flushDirtyStorageNow === 'function') flushDirtyStorageNow();
      const caseCPendingOk = S.workout.cb.waitingEval === true &&
        WORKOUT_REC.cbRuns === 0 && WORKOUT_REC.cbHeldBest === 0 &&
        S.workout.pbNew === false && WORKOUT_REC.totalCleared === 0;
      const cbToTimer = timers.find(t => !prevTimerIds.has(t.id) && t.ms === 500);
      if (cbToTimer) cbToTimer.fn();
      if (typeof flushDirtyStorageNow === 'function') flushDirtyStorageNow();
      const savedCbRec = JSON.parse(localStorage.getItem(pKey('workoutRec')) || '{}');
      const caseCTimeoutOk = !!cbToTimer && S.workout.cb.waitingEval === false && S.workout.cb.held === true &&
        S.workout.cb.evalSource === 'timeout' && WORKOUT_REC.cbRuns === 1 && WORKOUT_REC.cbHeldBest === 3 &&
        WORKOUT_REC.totalCleared === 3 && S.workout.pbNew === true && savedCbRec.cbHeldBest === 3;
      cbPbDeferOk = caseAPendingOk && caseAFlippedOk && caseBPendingOk && caseBFlippedOk && caseCPendingOk && caseCTimeoutOk;

      // 11. Finish card renders exact disclaimer, passive rel="noopener" Lichess link, and blocks forged non-Lichess URL
      const html = $('idea').innerHTML;
      const urlW = buildLichessAnalysisUrl('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', 'w');
      const urlB = buildLichessAnalysisUrl('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', 'b');
      const origLic = S.workout.cb.lichessUrl;
      S.workout.cb.lichessUrl = 'javascript:alert(1)';
      const badUrlHtml = workoutFinishCard();
      S.workout.cb.lichessUrl = origLic;
      finishCardUrlOk =
        html.includes('Tactical check only - verify opening theory on Lichess Explorer') &&
        html.includes('https://lichess.org/analysis/standard/') &&
        html.includes('rel="noopener noreferrer"') &&
        urlW.includes('?color=white') && urlW.includes('_b_KQkq') &&
        urlB.includes('?color=black') &&
        !badUrlHtml.includes('javascript:');
      exitWorkout(true);
    } finally {
      window.setTimeout = origST;
      window.clearTimeout = origCT;
      if (origSf !== undefined) window.STOCKFISH = origSf; else delete window.STOCKFISH;
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_CB_JOB = null;
      exitWorkout(true);
    }

    return {
      enterSbGuardOk, blitzExitOk, saveBlockedOk, undoResetFloorOk,
      spoilerSuppressedOk, stopProtectOk, unavailFallbackOk, timeoutFallbackOk,
      reapOk, recNegCpOk, cbPbDeferOk, finishCardUrlOk
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M4 curveball runtime check failed: ' + k));
});

test('M4 5-Min Warmup: 3->2->2->1 circuit, M3 transpose replay, no-requeue, empty-deck substitution & WORKOUT_REC streak/best', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const origST = window.setTimeout, origCT = window.clearTimeout;
    window.setTimeout = () => 9999;
    window.clearTimeout = () => {};
    try {
      // 1. Full circuit chains 3 pressure -> 2 transpose -> 2 horizon cram -> 1 gauntlet (8 unique cards)
      const wu = buildWarmupQueue(Date.now());
      const keys = wu.queue.map(c => c.line.id + ':' + c.targetPly);
      const stagesOk = wu.stages.length === 4 && wu.queue.length === 8 &&
        new Set(keys).size === 8 &&
        wu.stages[0].kind === 'pressure' && wu.stages[0].target === 3 && wu.stages[0].actual === 3 &&
        wu.stages[1].kind === 'transpose' && wu.stages[1].target === 2 && wu.stages[1].actual === 2 &&
        wu.stages[2].kind === 'cram' && wu.stages[2].target === 2 && wu.stages[2].actual === 2 &&
        wu.stages[3].kind === 'gauntlet' && wu.stages[3].target === 1 && wu.stages[3].actual === 1;
      const m3TransposeUsed = wu.stages[1].substituted === 0 &&
        wu.queue[3].stageKind === 'transpose' && Array.isArray(wu.queue[3].altMoves) && wu.queue[3].altMoves.length > 0;

      // 2. M3 playTransposePrefixStep works on a warmup transpose card and keeps kind === 'warmup'
      WORKOUT_REC = defaultWorkoutRec();
      startWorkout('warmup', {});
      let trReplayOk = false;
      const trIdx = S.workout.queue.findIndex(c => c.stageKind === 'transpose' && Array.isArray(c.altMoves) && c.altMoves.length > 0);
      if (trIdx >= 0) {
        S.workout.idx = trIdx;
        loadWorkoutCard();
        const altBefore = S.workout.altIdx;
        playTransposePrefixStep();
        trReplayOk = S.workout.kind === 'warmup' && S.workout.altIdx >= altBefore + 1;
      }

      // 3. No requeue in warmup on timeout or miss
      S.workout.idx = 0;
      loadWorkoutCard();
      handlePressureTimeout();
      const lenAfterTimeout = S.workout.queue.length;
      S.mistakes = 1;
      finishWorkoutCard();
      const noRequeueOk = lenAfterTimeout === 8 && S.workout.queue.length === 8;
      exitWorkout(true);

      // 4. Empty-deck graceful substitution still yields 8 playable offline cards
      const origTr = collectTranspositionHubs, origCram = mineCramDeck, origGa = collectGauntletHubs;
      let subOk = false;
      try {
        collectTranspositionHubs = () => [];
        mineCramDeck = () => [];
        collectGauntletHubs = () => [];
        const wuSub = buildWarmupQueue(Date.now());
        subOk = wuSub.queue.length === 8 &&
          wuSub.stages[1].substituted === 2 &&
          wuSub.stages[2].substituted === 2 &&
          wuSub.stages[3].substituted === 1 &&
          wuSub.queue.every(c => c && c.line && c.line.id);
      } finally {
        collectTranspositionHubs = origTr;
        mineCramDeck = origCram;
        collectGauntletHubs = origGa;
      }

      // 5. WORKOUT_REC wuRuns / wuBestSec / wuStreak / wuLastDay (full clear, same-day partial, consecutive day, gap reset)
      WORKOUT_REC = defaultWorkoutRec();
      const today = localDayKey(new Date(Date.now()));
      const yest = prevStudyDayKey(Date.now());
      startWorkout('warmup', {});
      S.workout.wuStartMs = Date.now() - 42000;
      S.workout.cleared = S.workout.total;
      completeWorkoutRun();
      const run1Ok = WORKOUT_REC.wuRuns === 1 && WORKOUT_REC.wuBestSec >= 40 && WORKOUT_REC.wuStreak === 1 && WORKOUT_REC.wuLastDay === today;
      exitWorkout(true);

      startWorkout('warmup', {});
      S.workout.wuStartMs = Date.now() - 20000;
      S.workout.cleared = 1; // partial clear must NOT overwrite wuBestSec
      completeWorkoutRun();
      const partialOk = WORKOUT_REC.wuRuns === 2 && WORKOUT_REC.wuBestSec >= 40 && WORKOUT_REC.wuStreak === 1 && WORKOUT_REC.wuLastDay === today;
      exitWorkout(true);

      // Consecutive study day increments streak and updates faster wuBestSec
      WORKOUT_REC.wuLastDay = yest;
      WORKOUT_REC.wuStreak = 1;
      startWorkout('warmup', {});
      S.workout.wuStartMs = Date.now() - 25000;
      S.workout.cleared = S.workout.total;
      completeWorkoutRun();
      const consecOk = WORKOUT_REC.wuRuns === 3 && WORKOUT_REC.wuBestSec <= 26 && WORKOUT_REC.wuStreak === 2 && WORKOUT_REC.wuLastDay === today;
      exitWorkout(true);

      // Skipped days reset streak to 1
      WORKOUT_REC.wuLastDay = '2020-01-01';
      WORKOUT_REC.wuStreak = 9;
      startWorkout('warmup', {});
      S.workout.wuStartMs = Date.now() - 50000;
      S.workout.cleared = S.workout.total;
      completeWorkoutRun();
      const gapResetOk = WORKOUT_REC.wuRuns === 4 && WORKOUT_REC.wuStreak === 1 && WORKOUT_REC.wuLastDay === today;
      exitWorkout(true);

      return { stagesOk, m3TransposeUsed, trReplayOk, noRequeueOk, subOk, run1Ok, partialOk, consecOk, gapResetOk };
    } finally {
      window.setTimeout = origST;
      window.clearTimeout = origCT;
      exitWorkout(true);
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M4 warmup check failed: ' + k));
});

test('M4 #statsPanel PB strip, 32-key <=2048B REPS_V4 exclusion & static Section 4 hygiene', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    // 1. Max-clamped 32-key WORKOUT_REC <= 2048 bytes and excluded from encodeSave() / REPS_V4
    const maxIn = {};
    Object.keys(WORKOUT_REC_DEFAULTS).forEach(k => { maxIn[k] = 999999999; });
    maxIn.lastDay = '2099-12-31';
    maxIn.wuLastDay = '2099-12-31';
    maxIn.cbBestCp = -99999;
    WORKOUT_REC = sanitizeWorkoutRec(maxIn);
    const bytes = unescape(encodeURIComponent(JSON.stringify(WORKOUT_REC))).length;
    const clampedOk = Object.keys(WORKOUT_REC).length === 32 &&
      WORKOUT_REC.cbBestCp === -9999 &&
      WORKOUT_REC.crCleanPctBest === 100 &&
      WORKOUT_REC.pqPctBest === 100 &&
      bytes <= 2048;
    const encoded = encodeSave();
    const decoded = JSON.parse(decodeURIComponent(escape(atob(encoded.slice('REPS_V4:'.length)))));
    const exclOk = !('workoutRec' in decoded) && !('workout' in decoded);

    // 2. #statsPanel read-only PB strip renders all 8 tiles, preserves negative cbBestCp, guards NaN/undefined & escapes HTML
    WORKOUT_REC = sanitizeWorkoutRec({
      totalRuns: 5, totalCleared: 19,
      prBulletBest: 3, prBlitzBest: 7, prRapidBest: 4, prStreakBest: 5, prFastMs: 910,
      cbRuns: 2, cbHeldBest: 3, cbBestCp: -125,
      wuRuns: 2, wuBestSec: 65, wuStreak: 3
    });
    const pbHtml = buildStatsWorkoutPbHtml();
    const tileMatches = pbHtml.match(/class="st-wo-tile"/g) || [];
    const stripOk = pbHtml.includes('id="stWorkoutPbCard"') &&
      tileMatches.length === 8 &&
      ['Pressure','Cram','Gauntlet','Transpose','Plan Tap','Shadow','Curveball','Warmup'].every(lbl => pbHtml.includes(lbl)) &&
      pbHtml.includes('-1.25') &&
      !pbHtml.includes('undefined') && !pbHtml.includes('NaN');

    WORKOUT_REC = { totalRuns: NaN, cbRuns: 1, cbBestCp: Infinity, wuLastDay: '<img src=x onerror=alert(1)>', prFastMs: undefined };
    const badHtml = buildStatsWorkoutPbHtml();
    const xssSafeOk = !badHtml.includes('undefined') && !badHtml.includes('NaN') && !badHtml.includes('Infinity') && !badHtml.includes('<img');

    return { clampedOk, exclOk, stripOk, xssSafeOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M4 PB strip / REPS_V4 check failed: ' + k));

  // Section 4 static hygiene across all 7 code JS files, style.css, index.html & AndroidManifest.xml
  for (const f of CODE_SCRIPTS) {
    const src = fs.readFileSync(path.join(WWW, f), 'utf8');
    assert.strictEqual(/[\u2018\u2019\u201C\u201D]/.test(src), false, 'Curly quote found in ' + f);
    assert.strictEqual(src.includes('var(--text)'), false, 'var(--text) found in ' + f);
    assert.strictEqual(/reps\.p\.[^'"\s]*(pat|token)/i.test(src), false, 'PAT key found under reps.p.* in ' + f);
  }
  const cssSrc = fs.readFileSync(path.join(WWW, 'style.css'), 'utf8');
  assert.strictEqual(cssSrc.includes('var(--text)'), false, 'var(--text) found in style.css');

  // Zero fetch() in engine.js / drill.js; zero unauthenticated lichess fetch added in workout code
  const engSrc = fs.readFileSync(path.join(WWW, 'engine.js'), 'utf8');
  const drillSrc = fs.readFileSync(path.join(WWW, 'drill.js'), 'utf8');
  assert.strictEqual(/\bfetch\s*\(/.test(engSrc), false, 'fetch() found in engine.js');
  assert.strictEqual(/\bfetch\s*\(/.test(drillSrc), false, 'fetch() found in drill.js');
  const uiSrc = fs.readFileSync(path.join(WWW, 'ui.js'), 'utf8');
  const uiFetches = uiSrc.match(/\bfetch\s*\(/g) || [];
  assert.strictEqual(uiFetches.length, 1, 'Unexpected extra fetch() added to ui.js (only #gmFetchBtn allowed)');

  const storageSrc = fs.readFileSync(path.join(WWW, 'storage.js'), 'utf8');
  assert.strictEqual(storageSrc.includes('v39:1'), true, 'v39:1 missing in storage.js');
  const manifestSrc = fs.readFileSync(path.join(ROOT, 'AndroidManifest.xml'), 'utf8');
  assert.strictEqual(manifestSrc.includes('android:versionCode="55"'), true, 'versionCode="55" missing');
  assert.strictEqual(manifestSrc.includes('android:versionName="1.39.0"'), true, 'versionName="1.39.0" missing');

  const htmlSrc = fs.readFileSync(path.join(WWW, 'index.html'), 'utf8');
  const loadedScripts = [...htmlSrc.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1]);
  assert.deepStrictEqual(loadedScripts, SCRIPTS, '8-file script load order changed in index.html');
  const modeSegMatch = htmlSrc.match(/id="modeSeg"[\s\S]*?<\/div>/);
  assert(modeSegMatch, '#modeSeg missing in index.html');
  assert.strictEqual((modeSegMatch[0].match(/<button\b/g) || []).length, 3, '#modeSeg must keep exactly 3 buttons');
});

test('M4 curveball fix2: #sandboxBtn exitWorkout+timer cleanup, sbUndo truncation/disabled/promo/ep, nav no-op guards & Sandbox positive control', () => {
  const env = createAppEnv({ protocol: 'file:' });
  const res = env.eval(`(() => {
    const origST = window.setTimeout, origCT = window.clearTimeout;
    const timers = new Map();
    let tSeq = 100;
    window.setTimeout = (fn, ms) => { const id = tSeq++; timers.set(id, { fn, ms }); return id; };
    window.clearTimeout = (id) => { timers.delete(id); };
    SF_WORKER = null; SF_LOAD_FAILED = true; SF_INLINE_LOADING = false; SF_CB_JOB = null;

    let sandboxBtnExitOk = false, undoTruncAndBtnsOk = false, pairUndoOk = false;
    let promoEpUndoOk = false, navNoOpOk = false, normalSandboxOk = false;
    try {
      // 1. Clicking #sandboxBtn during active curveball (with cbOppTimerId armed) calls exitWorkout() cleanly
      const s1 = startWorkout('curveball', { source: 'trap', targetPlies: 3, sfTimeoutMs: 500 });
      const wRef = S.workout;
      const uMove1 = pickCurveballFallbackOppMove(sbCurrentPos());
      attemptMove(uMove1.from, uMove1.to, uMove1.promo);
      const timerIdBefore = wRef.cbOppTimerId;
      const timerArmed = timerIdBefore > 0 && timers.has(timerIdBefore);
      $('sandboxBtn').dispatchEvent({ type: 'click', target: $('sandboxBtn') });
      sandboxBtnExitOk = s1 === true && timerArmed &&
        S.workout === null && S.sandbox === false && S.sbSpar === false &&
        wRef.cbOppTimerId === 0 && !timers.has(timerIdBefore);

      // 2. sbUndo() truncates S.sbHist (no redo tail), clears cbOppTimerId & updates #sbUndoBtn2/#sbRedoBtn2
      startWorkout('curveball', { source: 'trap', targetPlies: 3, sfTimeoutMs: 500 });
      const floor = S.workout.cb.baseHistLen;
      const btnsAtFloor = $('sbUndoBtn2').disabled === true && $('sbRedoBtn2').disabled === true;
      const u1 = pickCurveballFallbackOppMove(sbCurrentPos());
      attemptMove(u1.from, u1.to, u1.promo);
      const w2 = S.workout;
      const t2 = w2.cbOppTimerId;
      const btnsAfterU1 = S.sbPly === floor + 1 && S.sbHist.length === floor + 1 &&
        t2 > 0 && timers.has(t2) && $('sbUndoBtn2').disabled === false && $('sbRedoBtn2').disabled === true;
      sbUndo();
      undoTruncAndBtnsOk = btnsAtFloor && btnsAfterU1 &&
        S.sbPly === floor && S.sbHist.length === floor &&
        w2.cb.userMoves.length === 0 && w2.cbOppTimerId === 0 && !timers.has(t2) &&
        $('sbUndoBtn2').disabled === true && $('sbRedoBtn2').disabled === true;

      // 2b. Pair undo (user move + opponent reply) truncates both entries & keeps redo disabled
      const u1b = pickCurveballFallbackOppMove(sbCurrentPos());
      attemptMove(u1b.from, u1b.to, u1b.promo);
      const o1b = pickCurveballFallbackOppMove(sbCurrentPos());
      sbPlayMove(o1b);
      const btnsAfterPair = S.sbPly === floor + 2 && S.sbHist.length === floor + 2 &&
        $('sbUndoBtn2').disabled === false && $('sbRedoBtn2').disabled === true;
      sbUndo();
      pairUndoOk = btnsAfterPair && S.sbPly === floor && S.sbHist.length === floor &&
        S.workout.cb.userMoves.length === 0 &&
        $('sbUndoBtn2').disabled === true && $('sbRedoBtn2').disabled === true;

      // 2c. Promo & en passant undo restore exact pre-move FEN and truncate S.sbHist
      const promoBase = parseFEN('7k/P7/8/8/8/8/8/7K w - - 0 1');
      S.sbSide = 'w';
      S.sbBasePos = promoBase;
      S.sbHist = [];
      S.sbPly = 0;
      S.workout.cb.baseHistLen = 0;
      S.workout.cb.userSide = 'w';
      S.workout.cb.userMoves = [];
      S.workout.cb.waitingDeviation = false;
      S.workout.cb.roundDone = false;
      const promoStartFen = toFEN(sbCurrentPos(), 0);
      const promoMv = userMove(sbCurrentPos(), 48, 56, 'Q'); // a7-a8=Q
      sbPlayMove(promoMv);
      const promoApplied = !!promoMv && sbCurrentPos().b[56] === 'Q' && !sbCurrentPos().b[48] && S.sbHist.length === 1;
      sbUndo();
      const promoUndone = S.sbPly === 0 && S.sbHist.length === 0 && S.workout.cb.userMoves.length === 0 &&
        toFEN(sbCurrentPos(), 0) === promoStartFen && $('sbUndoBtn2').disabled === true && $('sbRedoBtn2').disabled === true;

      const epBase = parseFEN('7k/8/8/3pP3/8/8/8/7K w - d6 0 1');
      S.sbBasePos = epBase;
      S.sbHist = [];
      S.sbPly = 0;
      S.workout.cb.userMoves = [];
      const epStartFen = toFEN(sbCurrentPos(), 0);
      const epMv = userMove(sbCurrentPos(), 36, 43); // e5xd6 e.p.
      sbPlayMove(epMv);
      const epApplied = !!epMv && sbCurrentPos().b[43] === 'P' && !sbCurrentPos().b[35] && S.sbHist.length === 1;
      sbUndo();
      const epUndone = S.sbPly === 0 && S.sbHist.length === 0 && S.workout.cb.userMoves.length === 0 &&
        toFEN(sbCurrentPos(), 0) === epStartFen && $('sbUndoBtn2').disabled === true && $('sbRedoBtn2').disabled === true;
      promoEpUndoOk = promoApplied && promoUndone && epApplied && epUndone;
      exitWorkout(true);

      // 3. Direct sbRedo(), sbJumpTo(0), sbJumpToBook(1), board swipe-left & #moves chips are ALL no-ops during curveball
      startWorkout('curveball', { source: 'trap', targetPlies: 3, sfTimeoutMs: 500 });
      const floor3 = S.workout.cb.baseHistLen;
      const u3 = pickCurveballFallbackOppMove(sbCurrentPos());
      attemptMove(u3.from, u3.to, u3.promo);
      const o3 = pickCurveballFallbackOppMove(sbCurrentPos());
      sbPlayMove(o3);
      // Append an extra redo tail entry synthetically so sbRedo/swipe-left would genuinely mutate S.sbPly if unguarded
      const extraMv = pickCurveballFallbackOppMove(sbCurrentPos());
      S.sbHist.push({ m: extraMv, san: moveToSAN(sbCurrentPos(), extraMv), posAfter: makeMove(sbCurrentPos(), extraMv) });
      const snapBefore = JSON.stringify({
        sbBasePly: S.sbBasePly,
        sbPly: S.sbPly,
        histSans: S.sbHist.map(h => h.san),
        histLen: S.sbHist.length,
        userMoves: S.workout.cb.userMoves,
        sbTurn: sbCurrentPos().turn,
        posTurn: S.pos.turn,
        sTurn: S.turn
      });
      sbRedo();
      sbJumpTo(0);
      sbJumpToBook(1);
      const sqEl = { dataset: { i: '0' }, querySelector: () => null };
      const pTarget = { closest: (sel) => sel === '.sq' ? sqEl : null };
      $('board').dispatchEvent({ type: 'pointerdown', target: pTarget, button: 0, pointerId: 11, clientX: 220, clientY: 120 });
      $('board').dispatchEvent({ type: 'pointerup', target: pTarget, button: 0, pointerId: 11, clientX: 80, clientY: 120 });
      const mvBookEl = { dataset: { k: '0' }, closest: (sel) => sel === '.mv' ? mvBookEl : null };
      $('moves').dispatchEvent({ type: 'click', target: mvBookEl });
      const mvSbEl = { dataset: { sb: '0' }, closest: (sel) => sel === '.mv' ? mvSbEl : null };
      $('moves').dispatchEvent({ type: 'click', target: mvSbEl });
      const snapAfter = JSON.stringify({
        sbBasePly: S.sbBasePly,
        sbPly: S.sbPly,
        histSans: S.sbHist.map(h => h.san),
        histLen: S.sbHist.length,
        userMoves: S.workout.cb.userMoves,
        sbTurn: sbCurrentPos().turn,
        posTurn: S.pos.turn,
        sTurn: S.turn
      });
      navNoOpOk = S.sbPly === floor3 + 2 && S.sbHist.length === floor3 + 3 && snapAfter === snapBefore;
      exitWorkout(true);

      // 4. Positive control: normal non-workout Sandbox sbUndo/sbRedo/sbJumpTo/sbJumpToBook/swipe/#moves all still work
      const multiLine = ALL.find(l => l && Array.isArray(l.moves) && l.moves.length >= 2);
      S.line = multiLine;
      S.pos = startPos();
      S.ply = 0;
      $('sandboxBtn').dispatchEvent({ type: 'click', target: $('sandboxBtn') });
      const enteredNormal = S.sandbox === true && S.workout === null;
      sbPlayMove(multiLine.moves[0]);
      sbPlayMove(multiLine.moves[1]);
      const played2 = S.sbPly === 2 && S.sbHist.length === 2 && $('sbUndoBtn2').disabled === false && $('sbRedoBtn2').disabled === true;
      sbUndo();
      const undone1 = S.sbPly === 1 && S.sbHist.length === 2 && $('sbUndoBtn2').disabled === false && $('sbRedoBtn2').disabled === false;
      sbRedo();
      const redone2 = S.sbPly === 2 && $('sbRedoBtn2').disabled === true;
      sbJumpTo(0);
      const jumped0 = S.sbPly === 0 && S.sbHist.length === 2 && $('sbRedoBtn2').disabled === false;
      $('board').dispatchEvent({ type: 'pointerdown', target: pTarget, button: 0, pointerId: 12, clientX: 220, clientY: 120 });
      $('board').dispatchEvent({ type: 'pointerup', target: pTarget, button: 0, pointerId: 12, clientX: 80, clientY: 120 });
      const swipedRedo = S.sbPly === 1;
      sbJumpToBook(1);
      const jumpedBook1 = S.sbBasePly === 1 && S.sbPly === 0 && S.sbHist.length === 0;
      $('moves').dispatchEvent({ type: 'click', target: { dataset: { k: '1' }, closest: (sel) => sel === '.mv' ? { dataset: { k: '1' } } : null } });
      const chipBook2 = S.sbBasePly === 2 && S.sbPly === 0 && S.sbHist.length === 0;
      $('sandboxBtn').dispatchEvent({ type: 'click', target: $('sandboxBtn') });
      const exitedNormal = S.sandbox === false && S.workout === null;
      normalSandboxOk = enteredNormal && played2 && undone1 && redone2 && jumped0 && swipedRedo && jumpedBook1 && chipBook2 && exitedNormal;
    } finally {
      window.setTimeout = origST;
      window.clearTimeout = origCT;
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_CB_JOB = null;
      exitWorkout(true);
      if (S.sandbox) exitSandbox(true);
    }

    return { sandboxBtnExitOk, undoTruncAndBtnsOk, pairUndoOk, promoEpUndoOk, navNoOpOk, normalSandboxOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M4 curveball fix2 check failed: ' + k));
});

test('M4 fix3: #sandboxBtn & #sparBtn2 exit all workouts + finished curveball without card leak or SRS mutation (positive control intact)', () => {
  const env = createAppEnv({ protocol: 'file:' });
  const res = env.eval(`(() => {
    const origST = window.setTimeout, origCT = window.clearTimeout;
    const timers = new Map();
    let tSeq = 500;
    window.setTimeout = (fn, ms) => { const id = tSeq++; timers.set(id, { fn, ms }); return id; };
    window.clearTimeout = (id) => { timers.delete(id); };
    SF_WORKER = null; SF_LOAD_FAILED = true; SF_INLINE_LOADING = false; SF_CB_JOB = null;

    const now = Date.now();
    const prevLine = ALL.find(l => l && l.side === 'w' && tierOf(l) === 'core' && Array.isArray(l.moves) && l.moves.length >= 6);
    if (!prevLine) throw new Error('No suitable White Core prevLine found');

    // Seed all 6 SRS stores with non-empty data so byte-identical checks detect any write/overwrite/delete
    ST = {};
    ST[prevLine.id] = { reps: 3, ivl: 7, S: 8, D: 5.0, ease: 2.5, due: now - DAY, lastRev: now - 8*DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };
    POS_M = { __fix3_pm: { ok: 4, last: now - 2*DAY, bad: 0, S: 12, mv: '12-28' } };
    POS_ERR = { _migrated: 1, __fix3_pe: { streak: 0, lastOk: 0, moves: { Nc3: { cnt: 1, last: now - DAY, first: now - 2*DAY } } } };
    DAILY_STAT = { day: localDayKey(new Date(now)), count: 2, bonus: 0, snap: null, bypassDay: '' };
    REVLOG = [{ ts: now - DAY, id: prevLine.id, gid: prevLine.gid, q: 'good', zone: 'clean', st: 'review', ivl: 7, S: 8, D: 5, sec: 6, maxSec: 3, mp: 0 }];
    PATCHES = { added: [], updated: {}, removed: [], groups: [] };

    const snap = () => JSON.stringify({ ST, POS_M, POS_ERR, DAILY_STAT, REVLOG, PATCHES });
    const startFen = toFEN(startPos(), 0);
    const resetToPrevDrill = () => {
      exitWorkout(true);
      if (S.sandbox) exitSandbox(true);
      exitSpotDrill();
      cancelBlitzRun();
      S.mode = 'drill';
      S.startMode = 'full';
      S.sel = prevLine.id;
      S.line = prevLine;
      S.isFromRetry = false;
      S.ungradedReplay = false;
      startLine(false);
    };
    const switchToBlitz = () => {
      penalizeIfDirty();
      exitSpotDrill();
      cancelBlitzRun();
      if (typeof exitWorkout === 'function') exitWorkout(true);
      S.isFromRetry = false;
      S.mode = 'blitz';
      startLine(true);
    };

    const scenarios = [
      { name: 'warmup', kind: 'warmup', cfg: {} },
      { name: 'pressure', kind: 'pressure', cfg: { sub: 'blitz', limit: 3 } },
      { name: 'cram', kind: 'cram', cfg: { sub: 'horizon' } },
      { name: 'gauntlet', kind: 'gauntlet', cfg: {} },
      { name: 'transpose', kind: 'transpose', cfg: { limit: 2 } },
      { name: 'planquiz', kind: 'planquiz', cfg: { pqKind: 'mix', limit: 2 } },
      { name: 'shadow', kind: 'shadow', cfg: { blindPlies: 2, limit: 2 } },
      { name: 'curveball_over', kind: 'curveball', cfg: { source: 'trap', targetPlies: 3, sfTimeoutMs: 500 }, finishCb: true }
    ];

    const results = {};
    try {
      for (const sc of scenarios) {
        resetToPrevDrill();
        const prepOk = S.line === prevLine && S.mode === 'drill' && !S.intro && !S.extIntro && !S.ungradedReplay && !S.done && !S.graded && S.autoTo === 0 && userTurn() === true;
        const started = startWorkout(sc.kind, sc.cfg);
        let preCondOk = prepOk && started === true && !!S.workout;
        if (sc.name === 'planquiz') {
          preCondOk = preCondOk && !!S.line && S.ply === S.line.moves.length;
        } else if (sc.name === 'shadow') {
          preCondOk = preCondOk && !!(S.workout && S.workout.virtualPos) && toFEN(S.pos, S.ply) !== toFEN(S.workout.virtualPos, S.ply);
        } else if (sc.finishCb) {
          finishCurveballRound();
          preCondOk = preCondOk && S.workout.over === true && S.sandbox === false && S.done === true;
        }
        const before = snap();
        $('sandboxBtn').dispatchEvent({ type: 'click', target: $('sandboxBtn') });
        const enteredOk = S.workout === null &&
          S.sandbox === true &&
          S.line === prevLine &&
          S.ply === 0 &&
          S.done === false &&
          S.graded === false &&
          S.usedHint === false &&
          Object.keys(S.plyHintLevel || {}).length === 0 &&
          toFEN(S.pos, 0) === startFen &&
          toFEN(sbCurrentPos(), 0) === startFen;
        $('sandboxBtn').dispatchEvent({ type: 'click', target: $('sandboxBtn') });
        step();
        penalizeIfDirty();
        const exitedOk = S.sandbox === false && S.workout === null && S.usedHint === false && Object.keys(S.plyHintLevel || {}).length === 0;
        const afterExitSnapOk = snap() === before;
        switchToBlitz();
        const blitzResetOk = S.mode === 'blitz' && S.ungradedReplay === false;
        const afterBlitzSnapOk = snap() === before;
        results[sc.name] = preCondOk && enteredOk && exitedOk && afterExitSnapOk && blitzResetOk && afterBlitzSnapOk;
      }

      // #sparBtn2 from warmup -> exit Sandbox -> step + penalizeIfDirty + Blitz -> byte-identical SRS stores
      resetToPrevDrill();
      const sparPrepOk = S.line === prevLine && !S.intro && !S.ungradedReplay && userTurn() === true;
      const sparStarted = startWorkout('warmup', {});
      const sparBefore = snap();
      $('sparBtn2').dispatchEvent({ type: 'click', target: $('sparBtn2') });
      const sparEnteredOk = S.workout === null &&
        S.sandbox === true &&
        S.sbSpar === true &&
        S.line === prevLine &&
        S.ply === 0 &&
        S.usedHint === false &&
        Object.keys(S.plyHintLevel || {}).length === 0 &&
        toFEN(S.pos, 0) === startFen;
      $('sandboxBtn').dispatchEvent({ type: 'click', target: $('sandboxBtn') });
      step();
      penalizeIfDirty();
      switchToBlitz();
      results.sparBtn2_warmup = sparPrepOk && sparStarted === true && sparEnteredOk &&
        S.sandbox === false && S.sbSpar === false && S.ungradedReplay === false && snap() === sparBefore;

      // Positive control: outside any workout, entering Sandbox on a normal graded Drill line still stamps S.usedHint = true
      resetToPrevDrill();
      const posPrepOk = S.workout === null && S.mode === 'drill' && S.line === prevLine && !S.intro && !S.extIntro && !S.ungradedReplay && !S.done && !S.graded && S.autoTo === 0 && userTurn() === true;
      $('sandboxBtn').dispatchEvent({ type: 'click', target: $('sandboxBtn') });
      const posStampedOk = S.sandbox === true && S.usedHint === true && S.plyHintLevel[0] === 2;
      $('sandboxBtn').dispatchEvent({ type: 'click', target: $('sandboxBtn') });
      results.positiveControl = posPrepOk && posStampedOk && S.sandbox === false && S.usedHint === true;
    } finally {
      window.setTimeout = origST;
      window.clearTimeout = origCT;
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_CB_JOB = null;
      exitWorkout(true);
      if (S.sandbox) exitSandbox(true);
    }

    return results;
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'M4 fix3 check failed: ' + k));
});

console.log('\n=== 8. Wave 2 Regression Tests (Core/SRS, Chess/RepMgr, Engine/Drill/UI, Native) ===');

test('Wave 2 core/srs/storage: sanitizePatchesObj, pr.theme, learnSteps/relearnSteps, prePartialD, due>8.64e15, mergePosMInto, sanitizeDailyStat, sanitizeRevlog, UNSAFE_MAP_KEYS, gameCache, overrideLastGrade', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    const now = Date.now();
    // 1. UNSAFE_MAP_KEYS expanded (H4-P2-10)
    const unsafeList = ['__proto__','constructor','prototype','toString','valueOf','hasOwnProperty',
      'toLocaleString','isPrototypeOf','propertyIsEnumerable','__defineGetter__','__defineSetter__','__lookupGetter__','__lookupSetter__'];
    const unsafeKeysOk = unsafeList.every(k => UNSAFE_MAP_KEYS.has(k) && !isSafeMapKey(k));

    // 2. sanitizePatchesObj (H4-P1-1)
    const sp = sanitizePatchesObj({
      groups: [
        { id: 'bad_side', side: 'x', lines: [] },
        { id: 'bad_lines', side: 'w', lines: 'nope' },
        { id: 'toLocaleString', side: 'w', lines: [] },
        { id: 'good_g', side: 'w', lines: [null, 'x', { id: '__proto__' }, { id: 'ok1', n: 'L1', m: '1.e4 e5' }] }
      ]
    });
    const spOk = sp.groups.length === 1 && sp.groups[0].id === 'good_g' &&
      sp.groups[0].lines.length === 1 && sp.groups[0].lines[0].id === 'ok1';

    // 3. pr.theme validation & applyTheme normalization (H4-P1-2)
    const thNeg = parsePrefsObj({ theme: -1 });
    const thFloat = parsePrefsObj({ theme: 1.5 });
    const thHigh = parsePrefsObj({ theme: THEMES.length });
    const thNaN = parsePrefsObj({ theme: NaN });
    const thGood = parsePrefsObj({ theme: 1 });
    const origSetProp = document.documentElement.style.setProperty;
    const themeProps = {};
    document.documentElement.style.setProperty = (k, v) => { themeProps[k] = v; };
    applyTheme(-1);
    const ltNeg = themeProps['--lt'];
    applyTheme(THEMES.length + 2.9);
    const ltWrap = themeProps['--lt'];
    document.documentElement.style.setProperty = origSetProp;
    const themeOk = !('theme' in thNeg) && !('theme' in thFloat) && !('theme' in thHigh) && !('theme' in thNaN) &&
      thGood.theme === 1 && ltNeg === THEMES[THEMES.length - 1].lt && ltWrap === THEMES[2 % THEMES.length].lt;

    // 4. learnSteps/relearnSteps & ankiCfg clamping & snapToStudyDay (H4-P1-3)
    const prAnki = parsePrefsObj({ anki: { learnSteps: [-5, 0, NaN, Infinity, 0.5, 10, 9999], relearnSteps: [] } });
    const stepsOk = JSON.stringify(prAnki.anki.learnSteps) === JSON.stringify([1, 10, 1440]) &&
      JSON.stringify(prAnki.anki.relearnSteps) === JSON.stringify(ANKI_DEFAULTS.relearnSteps);
    const origAnki = S.anki;
    S.anki = { learnSteps: [0, -1, 5000], relearnSteps: [NaN], gradIvl: 999, easyIvl: 1, maxIvl: 5, leechAt: 99, lapseMult: 5 };
    const cfg = ankiCfg();
    S.anki = origAnki;
    const cfgOk = cfg.learnSteps[0] === 1440 && cfg.relearnSteps[0] === ANKI_DEFAULTS.relearnSteps[0] &&
      cfg.gradIvl === 30 && cfg.easyIvl === 2 && cfg.maxIvl === 30 && cfg.leechAt === 50 && cfg.lapseMult === 0.9;
    const snapNaN = snapToStudyDay(now, NaN);
    const snapFallbackOk = Number.isFinite(snapNaN) && snapNaN > now;

    // 5. prePartialD validation in isValidStRec & gradeAnki (H4-P1-4)
    const preBadLow = isValidStRec({ state: 'review', due: now, prePartialD: -0.1 });
    const preBadHigh = isValidStRec({ state: 'review', due: now, prePartialD: 10.1 });
    const preBadNaN = isValidStRec({ state: 'review', due: now, prePartialD: NaN });
    const preGood = isValidStRec({ state: 'review', due: now, prePartialD: 6.2 });
    const lPre = ALL.find(x => isQueueLine(x));
    const origRec = ST[lPre.id];
    ST[lPre.id] = { reps: 3, ivl: 10, ease: 2.5, due: now - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 5.5, prePartialD: 99, partialTs: now - 3600 * 1000 };
    gradeAnki(lPre, 'good', { now });
    const dAfterBadPre = ST[lPre.id].D;
    if (origRec) ST[lPre.id] = origRec; else delete ST[lPre.id];
    const prePartialOk = !preBadLow && !preBadHigh && !preBadNaN && preGood && Number.isFinite(dAfterBadPre) && dAfterBadPre >= 1 && dAfterBadPre <= 10;

    // 6. Timestamps > 8.64e15 & invalid Date guards (H4-P1-5, H4-P2-8, H4-P2-11)
    const hugeTs = 8.65e15;
    const tsBadOk = !isValidStRec({ state: 'review', due: hugeTs }) &&
      !isValidStRec({ state: 'review', due: now, lastRev: hugeTs }) &&
      !isValidStRec({ state: 'review', due: now, modTs: hugeTs }) &&
      !isValidStRec({ state: 'review', due: now, learnTs: hugeTs }) &&
      !isValidStRec({ state: 'review', due: now, partialTs: hugeTs }) &&
      Number.isNaN(studyDayStart(NaN)) && Number.isNaN(studyDayStart(1e20)) &&
      localDayKey(NaN) === '' && localDayKey(1e20) === '' &&
      loadBalancedFuzzIvl(0, 365, now) === 0 && loadBalancedFuzzIvl(-3, 365, now) === 0;
    const lFc = ALL.filter(x => isQueueLine(x)).slice(0, 3);
    const savedSt = ST;
    ST = {};
    ST[lFc[0].id] = { state: 'review', reps: 2, ivl: 5, S: 5, D: 5, due: hugeTs };
    ST[lFc[1].id] = { state: 'review', reps: 2, ivl: 5, S: 5, D: 5, due: NaN };
    ST[lFc[2].id] = { state: 'review', reps: 2, ivl: 5, S: 5, D: 5, due: -Infinity };
    const fc = computeDueForecast7d(lFc, now);
    const lad = computeStabilityLadder(lFc, now);
    ST = savedSt;
    const fcOk = fc.days.every(d => d.count === 0) && fc.maxCount === 0 && lad.total === lFc.length;

    // 7. mergePosMInto (H4-P2-1 & H4-P2-2)
    const mBase = { pk1: { ok: 3, last: 1000, bad: 0, S: 5, mv: '12-28' }, pk2: { ok: 3, last: 1000, bad: 500, S: 10, mv: '12-28' }, pk3: { ok: 2, last: 1000, bad: 500, S: 5, mv: '12-28' } };
    const mInc = { pk1: { ok: 2, last: 1000, bad: 0, S: 4, mv: '12-20' }, pk2: { ok: 1, last: 900, bad: 1500, S: 1, mv: '12-20' }, pk3: { ok: 1, last: 1000, bad: 1000, S: 1, mv: '12-20' } };
    const mOut = mergePosMInto(mBase, mInc);
    const mergePosMOk = mOut.pk1.mv === '12-28' &&
      mOut.pk2.ok === 0 && mOut.pk2.S === 0 && !('mv' in mOut.pk2) && mOut.pk2.bad === 1500 &&
      mOut.pk3.ok === 0 && mOut.pk3.S === 0 && !('mv' in mOut.pk3) && mOut.pk3.bad === 1000;

    // 8. sanitizeDailyStat real-calendar isValidDayKey & snap arrays + applySavePayload REPLACE/MERGE (H4-P2-3, P2-5, P2-13)
    const dayValidOk = isValidDayKey('2026-02-28') && !isValidDayKey('2026-02-30') && !isValidDayKey('2026-13-01');
    const dsBad = sanitizeDailyStat({ day: '2026-02-30', lastGoalDay: '2026-02-29', bypassDay: '2026-04-31', bonusDay: '2026-02-28', snap: { v: 6, ids: 'bad' } });
    const dsOk = dsBad.day === '' && dsBad.lastGoalDay === '' && dsBad.bypassDay === '' && dsBad.bonusDay === '2026-02-28' && (dsBad.snap === undefined || dsBad.snap === null);
    const origConfirmSave = window.confirm;
    const origStSave = ST;
    let cIdx = 0;
    window.confirm = () => (cIdx++ === 0 ? false : true); // REPLACE + confirm
    ST = { [lPre.id]: { state: 'review', reps: 1, ivl: 1, S: 1, D: 5, due: now } };
    GAP_SKIP = new Set(['old_gap']);
    DAILY_STAT = sanitizeDailyStat({ day: '2026-02-28', streak: 5 });
    POS_ERR = {};
    await applySavePayload(JSON.stringify({ v: 4, st: {}, notes: {}, patches: { added: [], updated: {}, removed: [], groups: [] } }));
    const replaceResetOk = GAP_SKIP.size === 0 && DAILY_STAT.streak === 0 && DAILY_STAT.day !== '2026-02-28';
    ST = { [lPre.id]: { state: 'review', reps: 1, ivl: 1, S: 1, D: 5, due: now } };
    window.confirm = () => true; // MERGE
    POS_ERR = {};
    await applySavePayload(JSON.stringify({ v: 4, st: {}, posErr: { _migrated: 1 } }));
    const mergeMigOk = POS_ERR._migrated === 1;
    window.confirm = origConfirmSave;
    ST = origStSave;

    // 9. sanitizeRevlog & computeDailyReceipt NaN sec guard (H4-P2-4)
    const rl = sanitizeRevlog([
      { id: '__proto__', ts: now },
      { id: 'ok_ts', ts: hugeTs },
      { id: 'l1', ts: now, sec: 999999, maxSec: -1, ivl: Infinity, S: 40000, D: 12, mp: 1200.9, gf: -2, sk: 3.7 }
    ]);
    const rlOk = rl.length === 1 && rl[0].id === 'l1' &&
      !('sec' in rl[0]) && !('maxSec' in rl[0]) && !('ivl' in rl[0]) && !('S' in rl[0]) && !('D' in rl[0]) &&
      rl[0].mp === 999 && !('gf' in rl[0]) && rl[0].sk === 3;
    const origRl = REVLOG;
    REVLOG = [{ id: 'l1', ts: now, q: 'good', zone: 'clean', sec: NaN, mp: 0 }];
    const rcpt = computeDailyReceipt(now, { done: 1, target: 1, left: 0 });
    REVLOG = origRl;
    const rcptOk = !!rcpt && typeof rcpt.text === 'string' && !rcpt.text.includes('NaN') && !rcpt.text.includes('Infinity');

    // 10. gameCache excluded from hasDirtyProfileStores (H4-P2-9)
    const origDirty = new Set(DIRTY_STORE);
    DIRTY_STORE.clear();
    DIRTY_STORE.add('gameCache');
    const gcNotDirty = hasDirtyProfileStores() === false;
    DIRTY_STORE.add('st');
    const stStillDirty = hasDirtyProfileStores() === true;
    DIRTY_STORE.clear();
    origDirty.forEach(k => DIRTY_STORE.add(k));

    // 11. overrideLastGrade('shaky') on new & learning (H4-P2-6), relearning S clamp (H4-P2-7), migrateLineWmToPosErr unsafe guard (H4-P2-10), computeOpeningHorizon multi-move (H4-P2-12)
    const lSh = ALL.find(x => isQueueLine(x));
    S.lastFinish = { mode: 'drill', line: lSh, before: { state: 'new', reps: 0, ivl: 0, S: 0, D: 5, lapses: 0, s: 0, due: 0, step: 0, seen: 0 }, res: { grade: 'good' }, q: 'good' };
    ST[lSh.id] = { state: 'review', reps: 1, ivl: 1, S: 1, D: 3, due: now + DAY };
    overrideLastGrade('shaky', { now });
    const shNewOk = ST[lSh.id].state === 'learning' && ST[lSh.id].D === fsrsInitD(2);
    S.lastFinish = { mode: 'drill', line: lSh, before: { state: 'learning', reps: 1, ivl: 0.01, S: 0.5, D: 5, lapses: 0, s: 0, due: now + MIN, step: 0, seen: 1 }, res: { grade: 'good' }, q: 'good' };
    ST[lSh.id] = { state: 'review', reps: 2, ivl: 1, S: 1, D: 3, due: now + DAY };
    overrideLastGrade('shaky', { now });
    const shLrnOk = ST[lSh.id].state === 'learning' && ST[lSh.id].D === Math.max(5.0, fsrsNextD(5.0, 2));
    const origPE = POS_ERR; POS_ERR = {};
    const origStWm = ST['wm_unsafe_test'];
    ALL.push({ id: 'wm_unsafe_test', keys: ['__proto__', 'safe_wm_pk'] });
    ST['wm_unsafe_test'] = { state: 'review', wm: { 0: { e4: 2 }, 1: { constructor: 3, e4: 1 } } };
    migrateLineWmToPosErr();
    ALL.pop();
    if (origStWm) ST['wm_unsafe_test'] = origStWm; else delete ST['wm_unsafe_test'];
    const wmSafe = !Object.prototype.hasOwnProperty.call(POS_ERR, '__proto__') &&
      POS_ERR.safe_wm_pk && !Object.prototype.hasOwnProperty.call(POS_ERR.safe_wm_pk.moves, 'constructor') &&
      POS_ERR.safe_wm_pk.moves.e4 && POS_ERR.safe_wm_pk.moves.e4.cnt === 1;
    POS_ERR = origPE;
    POS_M = { multi_pk: { ok: 5, last: now - 1000, bad: 0, S: 30, mv: '12-28' } };
    const hzMulti = computeOpeningHorizon({ id: 'gm', side: 'w', ok: [
      { id: 'm1', t: 'core', keys: ['multi_pk', 'x'], moves: [{ from: 12, to: 20 }, 'x'] },
      { id: 'm2', t: 'core', keys: ['multi_pk', 'x'], moves: [{ from: 12, to: 28 }, 'x'] }
    ] }, now);
    const multiHzOk = hzMulti.segments[0].autoCnt === 1;

    return {
      unsafeKeysOk, spOk, themeOk, stepsOk, cfgOk, snapFallbackOk, prePartialOk,
      tsBadOk, fcOk, mergePosMOk, dayValidOk, dsOk, replaceResetOk, mergeMigOk,
      rlOk, rcptOk, gcNotDirty, stStillDirty, shNewOk, shLrnOk, wmSafe, multiHzOk
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Wave 2 core/srs/storage failed: ' + k));
});

test('Wave 2 chess/repertoire_mgr: parseFEN/parseSAN/NAG/OVERLAY_RE, importRepertoirePack move & deep __proto__, validateAIPatch order, analyzeGames dev===3, reconcilePatches 1-for-1 save, extractPgnGameId, transposition hubs', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    const origConfirm = window.confirm, origAlert = window.alert;
    window.alert = () => {};
    try {
      // 1. chess.js H5-P2-11 & H5-P2-25
      const fenConsec = parseFEN('44/8/8/8/8/8/8/4K2k w - - 0 1') === null;
      const fenNoRookCastle = parseFEN('4k3/8/8/8/8/8/8/4K3 w K - 0 1') === null;
      const fenOppInCheck = parseFEN('4k3/4R3/8/8/8/8/8/4K3 w - - 0 1') === null;
      const fenEpOccupied = parseFEN('8/8/8/4p3/8/4P3/8/4K2k w - e6 0 1') !== null;
      const fenEpSkipBusy = parseFEN('8/8/4p3/4p3/8/8/8/4K2k w - e6 0 1') === null;
      const promoP = parseFEN('k7/4P3/8/8/8/8/8/4K3 w - - 0 1');
      const lowerMv = { from: sqi('e7'), to: sqi('e8'), promo: 'q' };
      const promoUpOk = moveToSAN(promoP, lowerMv).includes('=Q') && makeMove(promoP, lowerMv).b[sqi('e8')] === 'Q';
      const sanTrimOk = parseSAN(startPos(), '  e4!  ') !== null && parseSAN(startPos(), 123) === null;
      const gluedToks = tokenizePgnBody('1.e4$1 e5$2');
      const gluedOk = gluedToks.some(t => t.t === 'san' && t.v === 'e4') && gluedToks.some(t => t.t === 'nag' && t.v === '$1');
      const badTree = parsePgnTree(tokenizePgnBody('1. e4?!?'));
      const badAnnotOk = badTree && badTree.children && badTree.children[0] && badTree.children[0].bad === true;
      const zeroArrowOk = !OVERLAY_RE.test('g:e4-e4') && !OVERLAY_RE.test('r:d5-d5') && OVERLAY_RE.test('g:e4-e5') && OVERLAY_RE.test('r:d5');
      const chessOk = fenConsec && fenNoRookCastle && fenOppInCheck && fenEpOccupied && fenEpSkipBusy &&
        promoUpOk && sanTrimOk && gluedOk && badAnnotOk && zeroArrowOk;

      // 2. importRepertoirePack REPLACE moving line from later group -> earlier group & deep __proto__ / dupe checks (H5-P1-1, H5-P1-5, H5-P2-9)
      const origPatches = JSON.stringify(PATCHES);
      const origActive = S.activeGids.slice();
      PATCHES = {
        groups: [
          { id: 'mv_g1', name: 'G1', side: 'w', lines: [] },
          { id: 'mv_g2', name: 'G2', side: 'w', lines: [] }
        ],
        added: [{ id: 'mv_line_1', gid: 'mv_g2', n: 'Moved', m: '1.e4 e5 2.Nf3 Nc6' }],
        updated: {},
        removed: []
      };
      S.activeGids = ['mv_g1', 'mv_g2'];
      rebuildRepertoire();
      let confirmIdx = 0;
      window.confirm = () => (confirmIdx++ === 0 ? false : true); // REPLACE + confirm
      const movedOk = await importRepertoirePack(JSON.stringify({
        type: 'nara-repertoire-pack',
        groups: [
          { id: 'mv_g1', name: 'G1', side: 'w', lines: [{ id: 'mv_line_1', n: 'Moved', m: '1.e4 e5 2.Nf3 Nc6' }] },
          { id: 'mv_g2', name: 'G2', side: 'w', lines: [] }
        ]
      }));
      const lineStillAdded = movedOk === true && PATCHES.added.some(a => a.id === 'mv_line_1' && a.gid === 'mv_g1');
      let threwProto = false, threwCommentType = false, threwDupe = false;
      try { await importRepertoirePack('{"type":"nara-repertoire-pack","groups":[{"id":"mv_g1","name":"G1","side":"w","lines":[{"id":"x1","n":"X","m":"1.e4","p":{"__proto__":{"polluted":1}}}]}]}'); } catch { threwProto = true; }
      try { await importRepertoirePack(JSON.stringify({ type: 'nara-repertoire-pack', groups: [{ id: 'mv_g1', name: 'G1', side: 'w', lines: [{ id: 'x2', n: 'X', m: '1.e4', c: { '0': 123 } }] }] })); } catch { threwCommentType = true; }
      try { await importRepertoirePack(JSON.stringify({ type: 'nara-repertoire-pack', groups: [{ id: 'mv_g1', name: 'G1', side: 'w', lines: [{ id: 'dup', n: 'A', m: '1.e4' }, { id: 'dup', n: 'B', m: '1.d4' }] }] })); } catch { threwDupe = true; }
      const packOk = lineStillAdded && threwProto && threwCommentType && threwDupe;

      // 3. validateAIPatch order (update BEFORE add) & strict checks (H5-P1-2, H5-P2-6, H5-P2-7)
      PATCHES = { groups: [], added: [{ id: 'va_upd_base', gid: 'sc', n: 'UpdBase', m: '1.e4 c5 2.Nf3 d6 3.d4', t: 'extra' }], updated: {}, removed: [] };
      S.activeGids = ['sc'];
      rebuildRepertoire();
      const vOrder = validateAIPatch(JSON.stringify({
        update: [{ id: 'va_upd_base', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 h6 5.Nc3', t: 'core' }],
        add: [{ gid: 'sc', id: 'va_add_cf', n: 'AddCf', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 h6 5.f4', t: 'core' }]
      }));
      const orderOk = !vOrder.patch.update[0]._conflict && !!vOrder.patch.add[0]._conflict;
      const vBadRoot = validateAIPatch(JSON.stringify({ add: 'nope' }));
      const vBadProto = validateAIPatch('{"add":[{"gid":"sc","id":"vp1","n":"P","m":"1.e4","p":{"__proto__":{"x":1}}}]}');
      const vBadTrapCore = validateAIPatch(JSON.stringify({ add: [{ gid: 'sc', id: 'vt1', n: 'T', m: '1.e4 e5', k: 'p', t: 'core' }] }));
      const vBadArrow = validateAIPatch(JSON.stringify({ add: [{ gid: 'sc', id: 'va1', n: 'A', m: '1.e4 e5', p: { a: ['g:e4-e4'] } }] }));
      const vCrossDup = validateAIPatch(JSON.stringify({ remove: ['va_upd_base'], update: [{ id: 'va_upd_base', n: 'Dup' }] }));
      const valOk = orderOk && vBadRoot.errs.length > 0 && vBadProto.errs.length > 0 &&
        vBadTrapCore.errs.length > 0 && vBadArrow.errs.length > 0 && vCrossDup.errs.length > 0;

      // 4. analyzeGames dev === 3 non-Core coverage does NOT leak into gaps / hubGapPks (H5-P1-3)
      PATCHES = { groups: [], added: [{ id: 'dev3_nc', gid: 'sc', n: 'Dev3Trap', m: '1.e4 e5 2.Nf3 Nc6 3.d4 Qf6', k: 'p', t: 'trap' }], updated: {}, removed: [] };
      S.activeGids = ['sc'];
      rebuildRepertoire();
      const gDev3 = { id: 'gd3', ts: Date.now() - 1000, side: 'w', speed: 'blitz', rated: true, oppElo: 1200, score: 0, initSec: 300, incSec: 0,
        sans: ['e4','e5','Nf3','Nc6','d4','Qf6','dxe5'], clk: null };
      const scDev3 = analyzeGames([gDev3], 'u', S.gmFilter);
      const dev3Ok = scDev3.gaps.size === 0 && scDev3.hubGapPks.size === 0 &&
        [...(scDev3.nonCoreHits || new Map()).values()].some(x => x.san === 'Qf6');

      // 5. reconcilePatchesAgainstData 1-for-1 added->updated save & stale prevU cleanup & canonical p/c (H4-P1-1)
      const baseLine = DATA[0].lines[0];
      const baseGid = DATA[0].id;
      DIRTY_STORE.delete('patches');
      PATCHES = {
        groups: [],
        added: [{ id: baseLine.id, gid: baseGid, n: 'NewName', m: baseLine.m, p: baseLine.p ? Object.fromEntries(Object.entries(baseLine.p).reverse()) : undefined }],
        updated: { [baseLine.id]: { m: '1.d4 d5' } },
        removed: []
      };
      reconcilePatchesAgainstData();
      const rec1to1Ok = DIRTY_STORE.has('patches') === true && PATCHES.added.length === 0 &&
        PATCHES.updated[baseLine.id] && PATCHES.updated[baseLine.id].n === 'NewName' &&
        !('m' in PATCHES.updated[baseLine.id]) && !('p' in PATCHES.updated[baseLine.id]);

      // 6. extractPgnGameId daily / query strip / reserved / unsafe GameId (H5-P2-10, H1-P2-21)
      const exDaily = extractPgnGameId({ Site: 'https://www.chess.com/game/daily/998877?tab=1#top/' }, ['e4']);
      const exSafeGameId = extractPgnGameId({ GameId: '__proto__' }, ['e4']);
      const exReserved = extractPgnGameId({ Site: 'https://lichess.org/games/?a=1#b' }, ['e4']);
      const exOk = exDaily === 'cc_daily_998877' && exSafeGameId.startsWith('g_') && exReserved.startsWith('g_');

      // 7. findCoreConflictRaw skips k==='p', verifyAltPrefixToKey rejects bad promo, collectTranspositionHubs Source 1 returnMoveKey & Source 2 cap (H5-P2-6, H5-P2-8, H1-P2-14, H1-P2-16)
      PATCHES = { groups: [], added: [{ id: 'cf_trap', gid: 'sc', n: 'Trap', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 h5', k: 'p', t: 'trap' }], updated: {}, removed: [] };
      S.activeGids = ['sc'];
      rebuildRepertoire();
      const tComp = compile({ id: 'tmp', n: 'tmp', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 h5' });
      const rawCfTrap = findCoreConflictRaw('w', tComp.keys, tComp.moves, 'cf_other', {});
      const trapIgnoredOk = !rawCfTrap || rawCfTrap.line.id !== 'cf_trap';
      const pEnd = parseFEN('k7/4P3/8/8/8/8/8/4K3 w - - 0 1');
      const mPromQ = parseSAN(pEnd, 'e8=Q');
      const badPromoAlt = verifyAltPrefixToKey([{ from: mPromQ.from, to: mPromQ.to, promo: 'K' }], posKey(makeMove(pEnd, mPromQ)));
      const badPromoOk = badPromoAlt === null;

      // Cleanup
      PATCHES = JSON.parse(origPatches);
      S.activeGids = origActive;
      rebuildRepertoire();
      return { chessOk, packOk, valOk, dev3Ok, rec1to1Ok, exOk, trapIgnoredOk, badPromoOk };
    } finally {
      window.confirm = origConfirm;
      window.alert = origAlert;
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Wave 2 chess/repertoire_mgr failed: ' + k));
});

test('Wave 2 engine/drill/ui: exploreGap workout exit, evalBefore undo/reset, MultiPV snapshot, depth 9/skill 0/mate 0, restartWorkoutCard, pauseWorkoutClock at 0, #dailyBar/#mvNoteBox/Shadow fullBlind spoilers, switchProfile & UI guards', () => {
  const env = createAppEnv({ protocol: 'file:' });
  const res = env.eval(`(() => {
    const origST = window.setTimeout, origCT = window.clearTimeout, origSf = window.STOCKFISH;
    const timers = [];
    let tSeq = 500;
    window.setTimeout = (fn, ms) => { const id = tSeq++; timers.push({ id, fn, ms }); return id; };
    window.clearTimeout = (id) => { const i = timers.findIndex(t => t.id === id); if (i >= 0) timers.splice(i, 1); };
    const cmds = [];
    let mockWorker = null;
    window.STOCKFISH = () => {
      mockWorker = { onmessage: null, postMessage(c) { cmds.push(c); if (c === 'isready' && this.onmessage) this.onmessage('readyok'); } };
      return mockWorker;
    };
    try {
      // 1. exploreGap exits active curveball & clears altBranch/lastWrong/firstWrong (H3-F1)
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_CB_JOB = null;
      startWorkout('curveball', { source: 'trap', targetPlies: 3 });
      S.altBranch = { fake: 1 }; S.lastWrong = { ply: 0 }; S.firstWrong = { ply: 0 };
      exploreGap(['e4', 'e5'], 'w', 'sc');
      const expGapOk = S.workout === null && S.sandbox === true && S.altBranch === null && S.lastWrong === null && S.firstWrong === null && SF_CB_JOB === null;
      exitSandbox(true);

      // 2. waitingEvalBefore keeps SF_CB_JOB alive across stopSandboxEngine(false), sbUndo, sbReset (H3-F2 / H2-5)
      SF_CB_JOB = null;
      startWorkout('curveball', { source: 'trap', targetPlies: 3 });
      S.workout.cb.waitingEvalBefore = true;
      SF_CB_JOB = { id: 77, fen: toFEN(sbCurrentPos(), S.sbBasePly + S.sbPly), pos: sbCurrentPos(), multipv: 1, done: false, cb() {} };
      stopSandboxEngine(false);
      const keptAfterStop = !!SF_CB_JOB;
      sbUndo();
      const keptAfterUndo = !!SF_CB_JOB;
      sbReset();
      const keptAfterReset = !!SF_CB_JOB;
      exitWorkout(true);
      const evalBeforeOk = keptAfterStop && keptAfterUndo && keptAfterReset && SF_CB_JOB === null;

      // 3. onSfLine MultiPV complete-depth snapshot preserved on partial depth+1 cutoff (H3-F3)
      const p0 = startPos();
      const p0Fen = toFEN(p0, 0);
      SF_WORKER = { onmessage: null, postMessage() {} };
      SF_SEARCH_ID = 10; SF_ACTIVE_ID = 10; SF_FEN = p0Fen;
      SF_EXPECTED_MULTIPV = 4;
      SF_CB_JOB = { id: 10, fen: p0Fen, pos: p0, multipv: 4, done: false, cb() {} };
      resetSfPv();
      onSfLine('info depth 8 multipv 1 score cp 30 pv e2e4');
      onSfLine('info depth 8 multipv 2 score cp 25 pv d2d4');
      onSfLine('info depth 8 multipv 3 score cp 20 pv g1f3');
      onSfLine('info depth 8 multipv 4 score cp 15 pv c2c4');
      onSfLine('info depth 9 multipv 1 score cp 40 pv e2e4');
      const snapMpv = getBestPvSnapshot(4);
      const mpvOk = snapMpv.depth === 8 && Object.keys(snapMpv.map).sort().join(',') === '1,2,3,4';
      SF_CB_JOB = null; SF_EXPECTED_MULTIPV = 1;
      S.sandbox = true; S.sbEngineOn = true; S.sbSpar = false; S.sbBasePos = p0; S.sbBasePly = 0; S.sbHist = []; S.sbPly = 0;
      resetSfPv();
      onSfLine('info depth 8 multipv 1 score cp 30 pv e2e4');
      onSfLine('info depth 9 multipv 1 score cp 60 pv e2e4');
      const snapSingle = getBestPvSnapshot(1);
      const singleOk = snapSingle.depth === 9 && snapSingle.map[1] && snapSingle.map[1].val === 60;

      // 4. engine.js misc: depth 9, skill 0, mate 0, blitz.over exit, sync postMessage throw (H3-F4, F5, F7, F8, F10, F11)
      cmds.length = 0;
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_CB_JOB = null;
      S.sandbox = true; S.sbEngineOn = true; S.sbSpar = false; S.sbBasePos = p0; S.sbBasePly = 0; S.sbHist = []; S.sbPly = 0;
      const tBeforeRun = timers.length;
      runSandboxEngine();
      while (timers.length > tBeforeRun) {
        const tm = timers.pop();
        if (tm && tm.ms < 1000) tm.fn();
      }
      const depth9Ok = cmds.some(c => c === 'go depth 9') && !cmds.some(c => c === 'go depth 10');
      cmds.length = 0;
      requestCurveballSfJob({ fen: p0Fen, pos: p0, multipv: 1, skill: 0, depthInline: 6, timeoutMs: 200 }, () => {});
      const skill0Ok = cmds.some(c => c === 'setoption name Skill Level value 0');
      SF_CB_JOB = null;
      const mate0UserCp = curveballScoreToUserCp({ kind: 'mate', val: 0 }, 'w', 'w');
      const mate0Ok = mate0UserCp === -9000 && !Object.is(mate0UserCp, -0);
      SF_WORKER = { onmessage: null, postMessage() { throw new Error('boom'); } };
      let throwErr = '';
      const throwRet = requestCurveballSfJob({ fen: p0Fen, pos: p0, multipv: 1, timeoutMs: 200 }, (_r, e) => { throwErr = e; });
      $('engDepth').textContent = 'd8';
      let readyThrowErr = '';
      SF_WORKER = { onmessage: onSfLine, postMessage(c) { if (c.startsWith('position fen ')) throw new Error('boom2'); if (c === 'isready' && this.onmessage) this.onmessage('readyok'); } };
      requestCurveballSfJob({ fen: p0Fen, pos: p0, multipv: 1, timeoutMs: 200 }, (_r, e) => { readyThrowErr = e; });
      const syncThrowOk = throwRet === false && throwErr === 'error' && readyThrowErr === 'error' &&
        $('engDepth').textContent === 'd0' && $('engPv').textContent === 'Engine unavailable';
      S.sandbox = false; S.mode = 'blitz'; S.blitz.active = false; S.blitz.over = true;
      enterSandbox(false);
      const blitzOverExitOk = S.blitz.over === false && S.sandbox === true;
      exitSandbox(true);

      // 5. restartWorkoutCard exploits & pauseWorkoutClock at 0 (H2-3, H2-4)
      startWorkout('pressure', { sub: 'blitz', limit: 3 });
      const card0 = S.workout.cur;
      const dlBefore = S.workout.deadlineAt;
      S.workout.deadlineAt = dlBefore - 2000;
      restartWorkoutCard();
      const restartBlockedClocked = S.workout.deadlineAt === dlBefore - 2000;
      S.workout.deadlineAt = Date.now() - 50;
      pauseWorkoutClock();
      const pauseAtZeroOk = S.workout.pausedRemMs === 1 && S.workout.deadlineAt === 0;
      handlePressureTimeout();
      const requeueMutOk = card0.requeueCnt === 1;
      exitWorkout(true);

      // 6. startWorkout resets Learn mode to drill (H6-F9) & #dailyBar hidden & #mvNoteBox suppresses cMap notes (H6-F1, H6-F2)
      S.mode = 'learn';
      const startedFromLearn = startWorkout('pressure', { sub: 'blitz', limit: 3 });
      const modeResetOk = startedFromLearn && S.mode === 'drill';
      S.line.c = { [S.ply]: 'SECRET_SPOILER_NOTE' };
      render();
      const dailyHiddenOk = $('dailyBar').style.display === 'none';
      const mvNoteNoSpoiler = !$('mvNoteBox').textContent.includes('SECRET_SPOILER_NOTE');
      exitWorkout(true);

      // 7. Shadow fullBlind suppresses weakHtml, BP m..., and disables #hintBtn (H6-F3, H2-10)
      startWorkout('shadow', { blindPlies: 2, limit: 2, fullBlind: true });
      render();
      const shadowBlindOk = $('submeta').textContent.includes('Blindfold') &&
        !$('submeta').textContent.includes('BP m') && !$('submeta').innerHTML.includes('weak-pill') &&
        $('hintBtn').disabled === true;
      exitWorkout(true);

      // 8. addProfBtn prefixes unsafe slug with p_ (H6-F11) & parsePlanQuizTokens rejects zero-length arrow (H2-15)
      const pqZeroOk = JSON.stringify(parsePlanQuizTokens({ p: { a: ['r:e4-e4', 'g:d1-d2'] } })) === JSON.stringify(['g:d1-d2']);
      $('newProfName').value = 'constructor';
      const prevProfLen = PROFILES.list.length;
      if ($('addProfBtn')) $('addProfBtn').onclick();
      const unsafeSlugOk = PROFILES.list.length === prevProfLen + 1 && PROFILES.list.some(p => p.id === 'p_constructor');

      return {
        expGapOk, evalBeforeOk, mpvOk, singleOk, depth9Ok, skill0Ok, mate0Ok, syncThrowOk,
        blitzOverExitOk, restartBlockedClocked, pauseAtZeroOk, requeueMutOk,
        modeResetOk, dailyHiddenOk, mvNoteNoSpoiler, shadowBlindOk, pqZeroOk, unsafeSlugOk
      };
    } finally {
      window.setTimeout = origST;
      window.clearTimeout = origCT;
      if (origSf !== undefined) window.STOCKFISH = origSf; else delete window.STOCKFISH;
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_CB_JOB = null;
      exitWorkout(true);
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Wave 2 engine/drill/ui failed: ' + k));
});

test('Wave 2 native MainActivity: DISK_LOCK, completeOriginMigration dump validation, handleExternalUri allowlist, normalizeAcceptMimeTypes, guessMime/mimeEncoding, isAppOriginUrl, isTransientMigrationBackUrl, SnapshotKvInspector, .bak fallback, saveFileWithCallback close order & recovery JS', () => {
  const javaPath = path.join(ROOT, 'src', 'com', 'nara', 'openingreps', 'MainActivity.java');
  const javaSrc = fs.readFileSync(javaPath, 'utf8');
  assert(!/\bdiskLock\b/.test(javaSrc), 'MainActivity.java must replace instance diskLock with static DISK_LOCK');
  const sfcStart = javaSrc.indexOf('public void saveFileWithCallback(');
  const sfcBody = javaSrc.slice(sfcStart, javaSrc.indexOf('pendingSaveFiles.put(reqCode, tmp);', sfcStart));
  assert(/try\s*\(\s*FileOutputStream\s+fos\s*=[\s\S]*?\}\s*$/.test(sfcBody.trim()),
    'saveFileWithCallback must close try(FileOutputStream fos) before publishing pendingSaveFiles');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'w2_native_test_'));
  let recoveryJs = '';
  let legacyHtml = '';
  try {
    const driverPath = path.join(tmpDir, 'Wave2NativeDriver.java');
    const driverSrc = `package com.nara.openingreps;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.lang.reflect.Field;
import java.lang.reflect.Modifier;
import java.nio.charset.StandardCharsets;

public class Wave2NativeDriver {
    private static void check(boolean cond, String msg) {
        if (!cond) throw new AssertionError("FAILED: " + msg);
    }
    public static void main(String[] args) throws Exception {
        // H8-01: DISK_LOCK is private static final
        Field fLock = MainActivity.class.getDeclaredField("DISK_LOCK");
        int mods = fLock.getModifiers();
        check(Modifier.isPrivate(mods) && Modifier.isStatic(mods) && Modifier.isFinal(mods), "DISK_LOCK must be private static final");

        // H8-03: isValidOriginMigrationDump rejects null/empty/non-object/malformed
        check(!MainActivity.isValidOriginMigrationDump(null), "dump null rejected");
        check(!MainActivity.isValidOriginMigrationDump(""), "dump empty rejected");
        check(!MainActivity.isValidOriginMigrationDump("   "), "dump ws rejected");
        check(!MainActivity.isValidOriginMigrationDump("[]"), "dump array rejected");
        check(!MainActivity.isValidOriginMigrationDump("null"), "dump literal null rejected");
        check(!MainActivity.isValidOriginMigrationDump("{bad"), "dump malformed rejected");
        check(MainActivity.isValidOriginMigrationDump("{}"), "dump explicit {} accepted");
        check(MainActivity.isValidOriginMigrationDump("{\\"a\\":\\"1\\"}"), "dump valid obj accepted");

        // H8-04: classifyNavigationUri strict allowlist
        check(MainActivity.classifyNavigationUri("about:blank", "about", null, -1, null, false) == 0, "about:blank allowed");
        check(MainActivity.classifyNavigationUri("about:srcdoc", "about", null, -1, null, false) == 2, "about:srcdoc blocked");
        check(MainActivity.classifyNavigationUri("https://appassets.androidplatform.net/index.html", "https", "appassets.androidplatform.net", 443, null, false) == 0, "app host allowed");
        check(MainActivity.classifyNavigationUri("https://appassets.androidplatform.net:8443/index.html", "https", "appassets.androidplatform.net", 8443, null, false) == 2, "app host 8443 blocked");
        check(MainActivity.classifyNavigationUri("https://lichess.org", "https", "lichess.org", -1, null, false) == 1, "external https");
        check(MainActivity.classifyNavigationUri("file:///android_asset/www/migrate.html", "file", null, -1, null, true) == 0, "active migrate allowed");
        check(MainActivity.classifyNavigationUri("file:///android_asset/www/migrate.html", "file", null, -1, null, false) == 2, "inactive migrate blocked");
        for (String s : new String[]{ "content", "intent", "javascript", "data", "blob", "filesystem", "ftp", "tel", "mailto", "market", "sms", "geo", "chrome", "view-source" }) {
            check(MainActivity.classifyNavigationUri(s + "://x", s, "x", -1, null, false) == 2, "scheme blocked: " + s);
        }

        // H1-P2-26: normalizeAcceptMimeTypes
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "text/plain\\n" }) == null, "LF rejected");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "text/plain\\0" }) == null, "NUL rejected");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ ";charset=utf-8" }) == null, "empty before semi rejected");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "text/a..b" }) == null, "dot-dot in subtype rejected");
        check(MainActivity.normalizeAcceptMimeTypes(new String[]{ "text/plain." }) == null, "trailing dot rejected");

        // H8-12: guessMime / mimeEncoding
        check("application/javascript".equals(MainActivity.guessMime("x.mjs")), "mjs mime");
        check("image/jpeg".equals(MainActivity.guessMime("x.jpg")), "jpg mime");
        check("image/jpeg".equals(MainActivity.guessMime("x.jpeg")), "jpeg mime");
        check("image/webp".equals(MainActivity.guessMime("x.webp")), "webp mime");
        check("font/woff2".equals(MainActivity.guessMime("x.woff2")), "woff2 mime");
        check("audio/mpeg".equals(MainActivity.guessMime("x.mp3")), "mp3 mime");
        check("audio/wav".equals(MainActivity.guessMime("x.wav")), "wav mime");
        check("audio/ogg".equals(MainActivity.guessMime("x.ogg")), "ogg mime");
        check("text/plain".equals(MainActivity.guessMime("x.txt")), "txt mime");
        check("text/plain".equals(MainActivity.guessMime("x.pgn")), "pgn mime");
        check(MainActivity.mimeEncoding("audio/mpeg") == null, "audio encoding null");
        check(MainActivity.mimeEncoding("video/mp4") == null, "video encoding null");
        check(MainActivity.mimeEncoding("font/woff2") == null, "font encoding null");

        // H8-14: isAppOriginUrl numeric port & isTransientMigrationBackUrl
        check(MainActivity.isAppOriginUrl("https://appassets.androidplatform.net:0443/index.html"), "0443 allowed");
        check(!MainActivity.isAppOriginUrl("https://appassets.androidplatform.net:+443/index.html"), "+443 rejected");
        check(!MainActivity.isAppOriginUrl("https://appassets.androidplatform.net:/index.html"), "empty port rejected");
        check(!MainActivity.isAppOriginUrl("https://appassets.androidplatform.net:999999999999/index.html"), "overflow port rejected");
        check(MainActivity.isTransientMigrationBackUrl("about:blank"), "about:blank transient");
        check(MainActivity.isTransientMigrationBackUrl("file:///android_asset/www/migrate.html"), "migrate transient");
        check(!MainActivity.isTransientMigrationBackUrl("https://appassets.androidplatform.net/index.html"), "app entry not transient");

        // H8-10: SnapshotKvInspector edge cases
        String emptyKv = "{\\"v\\":29,\\"kv\\":{}}";
        String wsSt = "{\\"v\\":29,\\"kv\\":{\\"reps.p.nara.st\\":\\"{ }\\"}}";
        String nullSt = "{\\"v\\":29,\\"kv\\":{\\"reps.p.nara.st\\":\\"null\\"}}";
        String arrSt = "{\\"v\\":29,\\"kv\\":{\\"reps.p.nara.st\\":\\"[]\\"}}";
        String dupKv = "{\\"v\\":29,\\"kv\\":{},\\"kv\\":{\\"reps.p.nara.st\\":\\"{\\\\\\"a\\\\\\":{\\\\\\"reps\\\\\\":1}}\\"}}";
        check(!MainActivity.shouldRejectSnapshotOverwrite(wsSt, emptyKv, false), "ws-only st is empty");
        check(!MainActivity.shouldRejectSnapshotOverwrite(nullSt, emptyKv, false), "null st is empty");
        check(!MainActivity.shouldRejectSnapshotOverwrite(arrSt, emptyKv, false), "array st is empty");
        check(MainActivity.shouldRejectSnapshotOverwrite(dupKv, emptyKv, false), "duplicate kv uses last key");

        // H8-09: existing valid .bak is NEVER overwritten in-place when rename(bakTmp, bak) fails
        File dir = new File(args[0], "bakwork");
        check(dir.mkdirs(), "mkdirs bakwork");
        final File target = new File(dir, "reps_atomic_v29.json");
        final File bak = MainActivity.backupFileFor(target);
        final String origTarget = "{\\"v\\":29,\\"kv\\":{\\"old\\":\\"1\\"}}";
        final String origBak = "{\\"v\\":29,\\"kv\\":{\\"bak\\":\\"1\\"}}";
        try (FileOutputStream fos = new FileOutputStream(target)) { fos.write(origTarget.getBytes(StandardCharsets.UTF_8)); }
        try (FileOutputStream fos = new FileOutputStream(bak)) { fos.write(origBak.getBytes(StandardCharsets.UTF_8)); }
        MainActivity.AtomicFileOps failRenameOps = new MainActivity.AtomicFileOps() {
            @Override public boolean rename(File src, File dst) { return false; }
            @Override public void copyAndSync(File src, File dst) throws IOException {
                try (FileOutputStream fos = new FileOutputStream(dst)) { fos.write("{half".getBytes(StandardCharsets.UTF_8)); }
                throw new IOException("simulated crash");
            }
        };
        boolean wrote = MainActivity.writeFileAtomicallyLocked(target, "{\\"v\\":29,\\"kv\\":{\\"new\\":\\"2\\"}}", failRenameOps);
        check(!wrote, "must fail closed when rename(bakTmp, bak) fails and bak exists");
        check(origBak.equals(MainActivity.readFileUtf8Locked(bak)), "existing valid .bak must remain intact");
        check(origTarget.equals(MainActivity.readFileUtf8Locked(target)), "existing valid target must remain intact");

        Field fLeg = MainActivity.class.getDeclaredField("LEGACY_MIGRATION_HTML");
        fLeg.setAccessible(true);
        System.out.println("LEG_START");
        System.out.println((String) fLeg.get(null));
        System.out.println("LEG_END");
        System.out.println("REC_START");
        System.out.println(MainActivity.buildMigrationRecoveryJs("Err </script> 'test'"));
        System.out.println("REC_END");
    }
}`;
    fs.writeFileSync(driverPath, driverSrc, 'utf8');
    const { classesDir, androidJar } = ensureMainActivityCompiled();
    const cp = `${tmpDir}:${classesDir}:${androidJar}`;
    execFileSync('javac', ['-cp', `${classesDir}:${androidJar}`, '-d', tmpDir, driverPath], { stdio: 'pipe', timeout: 15000 });
    const out = execFileSync('java', ['-cp', cp, 'com.nara.openingreps.Wave2NativeDriver', tmpDir], { encoding: 'utf8', timeout: 15000 });
    const mLeg = out.match(/LEG_START\n([\s\S]*?)\nLEG_END/);
    const mRec = out.match(/REC_START\n([\s\S]*?)\nREC_END/);
    assert(mLeg && mRec, 'failed to capture LEGACY_MIGRATION_HTML / buildMigrationRecoveryJs');
    legacyHtml = mLeg[1].trim();
    recoveryJs = mRec[1].trim();
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }

  // H8-03: LEGACY_MIGRATION_HTML skips null values
  const legScriptMatch = legacyHtml.match(/<script>([\s\S]*?)<\/script>/);
  assert(legScriptMatch, 'LEGACY_MIGRATION_HTML script missing');
  const legOut = [];
  vm.runInContext(legScriptMatch[1], vm.createContext({
    localStorage: { length: 2, key: i => ['k1', 'kNull'][i], getItem: k => k === 'k1' ? 'v1' : null },
    JSON,
    window: { AndroidBridge: { completeOriginMigration: s => legOut.push(s), fallbackFileUrlMigration() {} } }
  }));
  assert.deepStrictEqual(JSON.parse(legOut[0]), { k1: 'v1' });

  // H8-02: buildMigrationRecoveryJs safely escapes </script> and wires Retry/Continue buttons
  assert(!recoveryJs.includes('</script>'), 'buildMigrationRecoveryJs must escape </script>');
  const created = [];
  const makeNode = (tag) => ({ tag, style: {}, children: [], textContent: '', onclick: null, appendChild(c) { this.children.push(c); } });
  const body = makeNode('body');
  const bridgeCalls = [];
  vm.runInContext(recoveryJs, vm.createContext({
    document: {
      body,
      documentElement: makeNode('html'),
      getElementById: () => null,
      createElement: (t) => { const n = makeNode(t); created.push(n); return n; }
    },
    window: {
      AndroidBridge: {
        fallbackFileUrlMigration: () => bridgeCalls.push('retry'),
        continueWithoutOriginMigration: () => bridgeCalls.push('continue')
      }
    }
  }));
  const btns = created.filter(n => n.tag === 'button');
  assert.strictEqual(btns.length, 2, 'recovery UI must render Retry and Continue buttons');
  btns[0].onclick();
  btns[1].onclick();
  assert.deepStrictEqual(bridgeCalls, ['retry', 'continue']);
});

test('Commit A regressions: markStoreDirty backoff, split origin hydration, partial mergeMaps, applySavePayload PROFILE_ID fence & seedPosM re-purge', async () => {
  // bug-2 #1: 10s periodic markStoreDirty('time') during active retry backoff must NOT reset dirtyRetryCount or cancel backoff timer
  const env1 = createAppEnv();
  env1.flushAllTimers();
  env1.eval(`(() => {
    window.__origSet = localStorage.setItem;
    window.__persistErrMsg = '';
    window.showToast = (m) => { if (String(m).includes('Storage full')) window.__persistErrMsg = m; };
    localStorage.setItem = function(k, v) {
      if (String(k).endsWith('.st') || String(k).endsWith('.time')) throw new Error('quota');
      return window.__origSet.call(this, k, v);
    };
    save();
  })()`);
  // Trigger initial 150ms flush -> enters retry backoff (500ms)
  env1.advance(150);
  env1.flushTimers();
  // Fire periodic time writes during in-flight retries across the full backoff window
  let sawErr = false;
  for (let i = 0; i < 40; i++) {
    env1.advance(1000);
    env1.eval(`markStoreDirty('time');`);
    env1.flushTimers();
    if (env1.eval(`dirtyRetryCount >= DIRTY_RETRY_DELAYS.length && dirtyFlushTimer === 0`)) {
      sawErr = true;
      break;
    }
  }
  assert.strictEqual(sawErr, true, 'bug-2 #1: periodic markStoreDirty during in-flight retry must not starve retry cap');
  const errNotified = env1.eval(`(() => { const el = $('storageErrBanner'); return window.__persistErrMsg.length > 0 || (el && el.style && el.style.display === 'block'); })()`);
  assert.strictEqual(errNotified, true, 'bug-2 #1: reaching retry cap must surface persistence error');

  // bug-2 #2: Corrupt legacy dump must NOT skip readAtomicSnapshot(), and legacy loop must skip *.gameCache
  let snapReadCalled = false;
  const env2 = createAppEnv({
    androidBridge: {
      readLegacyOriginDump: () => '{bad json',
      readAtomicSnapshot: () => {
        snapReadCalled = true;
        return JSON.stringify({
          kv: {
            'reps.profiles.v1': JSON.stringify({ active: 'nara', list: [{ id: 'nara', name: 'Nara', icon: '♞', preset: 'nara' }] }),
            'reps.p.nara.st': JSON.stringify({ sc_3d6: { state: 'review', reps: 3, ivl: 5, S: 5, D: 5, due: 1800000000000 } })
          }
        });
      }
    }
  });
  assert.strictEqual(snapReadCalled, true, 'bug-2 #2: readAtomicSnapshot must still run when legacy dump throws');
  assert.strictEqual(env2.lsData.get('__v29_origin_migrated'), undefined, 'bug-2 #2: failed legacy dump must not set __v29_origin_migrated');
  assert.strictEqual(!!env2.lsData.get('reps.p.nara.st'), true, 'bug-2 #2: atomic snapshot ST must be hydrated');

  const env2b = createAppEnv({
    androidBridge: {
      readLegacyOriginDump: () => JSON.stringify({
        'reps.p.nara.gameCache': JSON.stringify({ user: 'u', games: [{ id: 'huge' }], newestTs: 1 }),
        'reps.p.nara.st': JSON.stringify({ sc_3d6: { state: 'review', reps: 2, ivl: 4, S: 4, D: 5, due: 1800000000000 } })
      }),
      readAtomicSnapshot: () => ''
    }
  });
  assert.strictEqual(env2b.lsData.has('reps.p.nara.gameCache'), false, 'bug-2 #2: legacy dump copy must skip *.gameCache');
  assert.strictEqual(env2b.lsData.has('reps.p.nara.st'), true, 'bug-2 #2: legacy dump copy must still restore *.st');

  // bug-2 #3 (reconciled bug-2 #1): Partial incoming record preserves omitted FSRS fields and m13/m15/m16/m18/m23; m17 only when S supplied or ivl omitted
  const env3 = createAppEnv();
  const mRes = env3.eval(`(() => {
    const t1 = 1700000000000, t2 = t1 + 50000;
    const base = {
      l_no_ivl: { state: 'review', reps: 4, ivl: 12, S: 12, D: 6.2, ease: 2.1, lapses: 1, seen: 1, leech: 0, prevIvl: 8, postRelearnS: 5, partialTs: t1, prePartialD: 5.5, pendingS: 14, partialRun: 1, dDay: '2026-12-20', dDayBump: 0.1, warmupPending: 0, learnTs: t1, m13: 1, m17: 1, modTs: t1 },
      l_new_ivl: { state: 'review', reps: 4, ivl: 12, S: 12, D: 6.2, lapses: 1, seen: 1, m17: 1, modTs: t1 }
    };
    const inc = {
      l_no_ivl: { reps: 6, due: t2 + 2*DAY, lastRev: t2 },
      l_new_ivl: { reps: 6, ivl: 25, due: t2 + 25*DAY, lastRev: t2 }
    };
    const out = mergeMaps(base, inc);
    return {
      keepState: out.l_no_ivl.state === 'review' && out.l_no_ivl.S === 12 && out.l_no_ivl.D === 6.2 && out.l_no_ivl.ivl === 12 && out.l_no_ivl.lapses === 1 && out.l_no_ivl.partialTs === t1 && out.l_no_ivl.prePartialD === 5.5 && out.l_no_ivl.pendingS === 14,
      flagsCarried: out.l_no_ivl.m13 === 1 && out.l_no_ivl.m17 === 1,
      noStaleSOverNewIvl: out.l_new_ivl.ivl === 25 && out.l_new_ivl.S === undefined && out.l_new_ivl.m17 === undefined && out.l_new_ivl.state === 'review' && out.l_new_ivl.D === 6.2
    };
  })()`);
  assert.strictEqual(mRes.keepState, true, 'bug-2 #3: omitted FSRS fields must carry forward on partial record');
  assert.strictEqual(mRes.flagsCarried, true, 'bug-2 #1: m13 & m17 must carry forward when incoming omits ivl');
  assert.strictEqual(mRes.noStaleSOverNewIvl, true, 'bug-2 #3: stale cur.S and cur.m17 must NOT copy when incoming supplies new ivl');

  // bug-2 #4: applySavePayload flushes derived state before await and aborts post-await if PROFILE_ID changed
  const env4 = createAppEnv();
  const apRes = await env4.eval(`(async () => {
    const origPersist = persistRepertoireToDisk;
    const origStartLine = startLine;
    let startLineCalled = false;
    let seededBeforeYield = false;
    startLine = () => { startLineCalled = true; };
    let resolvePersist;
    persistRepertoireToDisk = () => new Promise(res => {
      seededBeforeYield = DAILY_STAT.snap === null;
      resolvePersist = res;
    });
    const l0 = ALL.filter(isQueueLine)[0];
    DAILY_STAT.snap = { v: 6, ids: [l0.id], revIds: [l0.id], newIds: [], newAllow: 0, rolled: 0, rolledRev: 0, rolledLearn: 0 };
    const p = applySavePayload(JSON.stringify({
      v: 4,
      st: { [l0.id]: { state: 'review', reps: 3, ivl: 5, S: 5, D: 5, due: Date.now() + DAY } },
      patches: { groups: [], added: [], updated: { [l0.id]: { i: 'updated note' } }, removed: [] }
    }), () => false);
    const prevPid = PROFILE_ID;
    // Simulate mid-await profile switch
    PROFILE_ID = 'other_prof';
    resolvePersist(false);
    const ret = await p;
    PROFILE_ID = prevPid;
    persistRepertoireToDisk = origPersist;
    startLine = origStartLine;
    return { ret, seededBeforeYield, startLineCalled };
  })()`);
  assert.strictEqual(apRes.ret, false, 'bug-2 #4: applySavePayload must return false when PROFILE_ID changes mid-await');
  assert.strictEqual(apRes.seededBeforeYield, true, 'bug-2 #4: DAILY_STAT.snap must clear before async yield');
  assert.strictEqual(apRes.startLineCalled, false, 'bug-2 #4: post-await UI/state calls must abort on profile switch');

  // bug-2 #7: seedPosM purges re-imported mv-less diverged Scotch/Dragon keys even when _m33*Reconciled === 1
  const env5 = createAppEnv();
  const spRes = env5.eval(`(() => {
    const now = Date.now();
    const scKey = LEGACY_SC_DIVERGED_KEYS[0];
    const drKey = LEGACY_DR_DIVERGED_KEYS[0];
    ST = { sc_3d6: { reps: 3, ivl: 5, state: 'review' }, dr_yug_9bc4: { reps: 3, ivl: 5, state: 'review' } };
    POS_M = {
      _m33ScReconciled: 1,
      _m33DrReconciled: 1,
      [scKey]: { ok: 4, last: now - DAY, bad: 0, S: 12 },
      [drKey]: { ok: 4, last: now - DAY, bad: 0, S: 12 }
    };
    seedPosM();
    return { scPurged: !POS_M[scKey], drPurged: !POS_M[drKey] };
  })()`);
  assert.strictEqual(spRes.scPurged, true, 'bug-2 #7: seedPosM must purge re-imported mv-less Scotch diverged key even with _m33ScReconciled=1');
  assert.strictEqual(spRes.drPurged, true, 'bug-2 #7: seedPosM must purge re-imported mv-less Dragon diverged key even with _m33DrReconciled=1');
});

test('Commit B regressions: P0 altBranch/posKey, requestRestartLine, blur/focus, board-tap resume, 0.1s filter, resetAllSrsData, switchProfile #repModal, Back order, extractPgnGameId & 5 cherry-picks', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const now = Date.now();
    // 1. P0 bug-3 #1: canAutoSwitch clears S.altBranch; #switchBranchBtn validates posKey(S.pos)
    const sc3d6 = ALL.find(l => l.id === 'sc_3d6');
    const ph3nc6 = ALL.find(l => l.id === 'ph_3nc6');
    const divPly = 6;
    const altMv = ph3nc6.moves[divPly];
    // Add a 3rd sibling branch so we can set S.altBranch to C then auto-switch to B
    const origAdded = JSON.parse(JSON.stringify(PATCHES.added || []));
    const fakeC = { id: 'tmp_alt_c', gid: 'sc', n: 'Temp C', m: '1.e4 e5 2.Nf3 Nc6 3.d4 exd4 4.Nxd4 d6 5.Nc3 Nf6 6.g3', t: 'alt' };
    PATCHES.added.push(fakeC);
    rebuildRepertoire();
    const lB = ALL.find(l => l.id === 'ph_3nc6');
    const lA = ALL.find(l => l.id === 'sc_3d6');
    const lC = ALL.find(l => l.id === 'tmp_alt_c');
    ST[lB.id] = { state: 'review', reps: 4, ivl: 10, S: 10, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 11*DAY, lapses: 0, s: 2, seen: 1 };
    S.tab = TABS.length - 1; S.filt = 'all';
    S.mode = 'drill'; S.sel = 'random'; S.hideName = false; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.done = false; S.graded = false;
    S.line = lA; S.ply = divPly; S.pos = startPos();
    for (let p = 0; p < divPly; p++) S.pos = makeMove(S.pos, lA.moves[p]);
    S.altBranch = { line: lC, move: lC.moves[divPly], nextPly: divPly + 1, transposed: false };
    attemptMove(altMv.from, altMv.to, altMv.promo);
    const autoClearedAlt = S.line.id === lB.id && S.altBranch === null;
    S.tab = 0; S.filt = 'core';
    // Direct stale posKey guard on #switchBranchBtn
    S.line = lA; S.pos = startPos(); S.ply = 0; S.done = false; S.graded = false; S.hideName = false;
    S.altBranch = { line: lB, move: altMv, nextPly: divPly + 1, transposed: false };
    render();
    const sw = $('switchBranchBtn');
    const posBeforeBad = posKey(S.pos);
    if (sw && sw.onclick) sw.onclick();
    const posGuardOk = posKey(S.pos) === posBeforeBad && S.line.id === lA.id && S.altBranch === null;
    PATCHES.added = origAdded;
    rebuildRepertoire();

    // 2. bug-3 #3 narrowed: requestRestartLine with orphaned S.usedHint=true & empty touched does NOT set ungradedReplay or claim miss logged
    S.mode = 'drill'; S.spotDrill = false; S.intro = false; S.extIntro = false; S.done = false; S.graded = false; S.ungradedReplay = false;
    S.line = sc3d6; S.ply = 1; S.usedHint = true; S.mistakes = 0; S.plyMissed = new Set(); S.plyHinted = new Set();
    S.restartArmedUntil = now + 5000;
    requestRestartLine(true);
    const restartNoFalseMiss = S.ungradedReplay === false && !/Miss logged to FSRS/i.test(S.msg || '');

    // 3. bug-4 #1: window blur pauses, window focus resumes
    S.sandbox = false; S.uiPauseOverride = false;
    ['repModal','helpModal','profileModal','workoutSheet','promoModal','treePanel','statsPanel','filterPanel'].forEach(id => { $(id).style.display = 'none'; });
    S.moveT0 = now - 5000; S.moveHiddenAt = 0; S.lineT0 = now - 5000; S.lineHiddenAt = 0;
    window.dispatchEvent({ type: 'blur' });
    const pausedOnBlur = S.moveHiddenAt > 0;
    window.dispatchEvent({ type: 'focus' });
    const resumedOnFocus = S.moveHiddenAt === 0;

    // 4. Soft panel/drawer pause + #board pointerdown override (hard modal stays paused)
    const origQs = document.querySelector;
    let fakeDrawerOpen = true;
    document.querySelector = (sel) => (sel === '.drawer.open' && fakeDrawerOpen) ? {} : origQs.call(document, sel);
    S.uiPauseOverride = false;
    const softPausedInitially = isDrillUiPaused() === true;
    S.uiPauseOverride = true;
    const softResumedByBoard = isDrillUiPaused() === false;
    $('helpModal').style.display = 'flex';
    const hardStillPaused = isDrillUiPaused() === true;
    $('helpModal').style.display = 'none';
    syncDrillPauseState(true);
    const forceClearsOverride = S.uiPauseOverride === false && isDrillUiPaused() === true;
    fakeDrawerOpen = false;
    document.querySelector = origQs;

    // 5. 0.1s pause-bug artifact filter in computeReflexStats (entries with sec<=1 && maxSec<=0.15 skipped; entries without sec kept)
    const savedRl = REVLOG;
    REVLOG = [
      { ts: now - 3*DAY, id: sc3d6.id, st: 'review', q: 'good', sec: 1, maxSec: 0.1 },
      { ts: now - 2*DAY, id: sc3d6.id, st: 'review', q: 'good', sec: 1, maxSec: 0.15 },
      { ts: now - 1*DAY, id: sc3d6.id, st: 'review', q: 'good', sec: 18, maxSec: 5.5 },
      { ts: now - 5000, id: sc3d6.id, st: 'review', q: 'good', maxSec: 0.1 }
    ];
    const rfxFilt = computeReflexStats(now);
    const reflexFilterOk = rfxFilt.sampleCnt === 2 && rfxFilt.points.some(p => p.raw === 5.5) && rfxFilt.points.some(p => p.raw === 0.1);
    REVLOG = savedRl;

    // 6. bug-4 #4: resetAllSrsData cancels Blitz, clears DAILY_STAT fields, closes #statsPanel/#treePanel
    S.mode = 'blitz'; S.blitz.active = true;
    DAILY_STAT.bypassDay = '2026-12-31'; DAILY_STAT.streak = 9; DAILY_STAT.bonusNew = 3; DAILY_STAT.avgSec = 99; DAILY_STAT.done = 5;
    $('statsPanel').style.display = 'block'; $('statsTogBtn').classList.add('on');
    $('treePanel').style.display = 'block';
    resetAllSrsData();
    const resetOk = S.mode === 'drill' && !S.blitz.active && DAILY_STAT.bypassDay === '' && DAILY_STAT.streak === 0 &&
      DAILY_STAT.bonusNew === 0 && DAILY_STAT.done === 0 && DAILY_STAT.avgSec === 50 &&
      $('statsPanel').style.display === 'none' && !$('statsTogBtn').classList.contains('on') &&
      $('treePanel').style.display === 'none';

    // 7. bug-4 #5: switchProfile closes #repModal and resets REP_UI
    $('repModal').style.display = 'flex';
    REP_UI.open = true; REP_UI.isNewProfile = true;
    const swProfOk = switchProfile('yatta') !== false && $('repModal').style.display === 'none' && REP_UI.open === false && REP_UI.isNewProfile === false;
    switchProfile('nara');

    // 8. bug-4 #9: __handleAndroidBack closes #workoutSheet before #repModal
    $('repModal').style.display = 'flex';
    $('workoutSheet').style.display = 'flex';
    const backOrderOk = window.__handleAndroidBack() === true && $('workoutSheet').style.display === 'none' && $('repModal').style.display === 'flex';
    $('repModal').style.display = 'none';

    // 9. bug-1 #4: extractPgnGameId rejects __proto__/constructor/prototype on non-Lichess URL segments
    const protoId = extractPgnGameId({ Site: 'https://example.com/games/__proto__' }, ['e4','e5']);
    const ctorId = extractPgnGameId({ Site: 'https://example.com/games/constructor' }, ['e4','e5']);
    const extIdOk = protoId !== '__proto__' && ctorId !== 'constructor' && protoId.startsWith('g_');

    // 10. Cherry-picks: pack v15 doc, GAME_REPLAY_CACHE.clear(), resetSrs not persisted, licUrl parity, OVERLAY_RE fallback, old·old badge
    const specHasV15 = buildAISpecText().includes('"v": 15');
    let replayCleared = false;
    if (typeof GAME_REPLAY_CACHE !== 'undefined' && GAME_REPLAY_CACHE && GAME_REPLAY_CACHE.set) {
      GAME_REPLAY_CACHE.set('k_test', ['e4']);
      clearGameCache();
      replayCleared = GAME_REPLAY_CACHE.size === 0;
    }
    const oldBadgeOk = (() => {
      const uiSrcCheck = ${JSON.stringify(fs.readFileSync(path.join(WWW, 'ui.js'), 'utf8'))};
      const drSrcCheck = ${JSON.stringify(fs.readFileSync(path.join(WWW, 'drill.js'), 'utf8'))};
      const fallRe = ${JSON.stringify('/^([gbr]:(?!([a-h][1-8])-\\2$)[a-h][1-8]-[a-h][1-8]|r:[a-h][1-8])$/')};
      const oldBadgeLine = ${JSON.stringify("return '<span class=\"pe-b old\">'+escHtml(st.label)+'</span>';")};
      return uiSrcCheck.includes('delete cleanU.resetSrs;') &&
        uiSrcCheck.includes('buildLichessAnalysisUrl(fen, S.line.side)') &&
        uiSrcCheck.includes(oldBadgeLine) &&
        (uiSrcCheck.split(fallRe).length - 1) === 2 &&
        drSrcCheck.includes(fallRe);
    })();

    return {
      autoClearedAlt, posGuardOk, restartNoFalseMiss,
      pausedOnBlur, resumedOnFocus,
      softPausedInitially, softResumedByBoard, hardStillPaused, forceClearsOverride,
      reflexFilterOk, resetOk, swProfOk, backOrderOk, extIdOk,
      specHasV15, replayCleared, oldBadgeOk
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Commit B regression failed: ' + k));
});

test('Commit C regressions: retryQueuedAt spacing, learn/review interleave, age-fair learningWorkingSet, cooldown fill, global new cap, trunk diversity & active-only loadBalancedFuzzIvl', () => {
  const env = createAppEnv({ deterministicRandom: true });
  const res = env.eval(`(() => {
    const now = Date.now();
    const core = ALL.filter(isQueueLine);
    const scCore = core.filter(l => l.gid === 'sc');
    const drCore = core.filter(l => l.gid === 'dr');

    // 1. Per-card retryQueuedAt spacing (no A -> B -> A ping-pong)
    ST = {}; DAILY_STAT = { day:'', streak:0, lastGoalDay:'', bypassDay:'', bonusDay:'', bonusNew:0, snap:null, avgSec:50 };
    S.tab = 0; S.sel = 'random'; S.subtreeFilter = null; S.struct = 'all'; S.mode = 'drill';
    S.retryQ = []; S.retryQueuedAt = {}; S.runSeq = 10; S.runsSinceRetry = 5; S.lastId = null; S.learnStreak = 0;
    const rA = core[0], rB = core[1], rC = core[2], rD = core[3];
    ST[rA.id] = { state:'learning', reps:1, ivl:10/1440, due: now + 10*MIN, S:0, D:5, step:0, seen:1, learnTs:now };
    ST[rB.id] = { state:'review', reps:3, ivl:4, due: now - DAY, S:4, D:5, step:0, seen:1, lastRev: now - 5*DAY };
    ST[rC.id] = { state:'review', reps:3, ivl:4, due: now - DAY, S:4, D:5, step:0, seen:1, lastRev: now - 5*DAY };
    ST[rD.id] = { state:'review', reps:3, ivl:4, due: now - DAY, S:4, D:5, step:0, seen:1, lastRev: now - 5*DAY };
    ensureDailySnap(now);
    enqueueRetry(rA.id); // stamped at runSeq=10
    S.runSeq = 11; S.lastId = rB.id; // only 1 other card finished since A failed
    const pickAfter1 = pickLine(now); // even though S.runsSinceRetry is 5, per-card gap is 11-10=1 < 2
    S.runSeq = 12; S.lastId = rC.id; // 2nd other card finished -> gap 12-10=2 >= 2
    const pickAfter2 = pickLine(now);
    const retryGapOk = (!!pickAfter1 && pickAfter1.id !== rA.id) &&
      (!!pickAfter2 && pickAfter2.id === rA.id) &&
      !S.retryQ.includes(rA.id) &&
      !Object.prototype.hasOwnProperty.call(S.retryQueuedAt, rA.id);

    // 2. learnTier <-> normalRevTier 2:1 interleave + sister-line tie-break into normalRevTier
    ST = {}; DAILY_STAT = { day:'', streak:0, lastGoalDay:'', bypassDay:'', bonusDay:'', bonusNew:0, snap:null, avgSec:50 };
    S.retryQ = []; S.retryQueuedAt = {}; S.lastId = null; S.runSeq = 0; S.runsSinceRetry = 0;
    let sisA = null, sisB = null;
    for (let i = 0; i < scCore.length && !sisA; i++) {
      for (let j = i + 1; j < scCore.length; j++) {
        if (isSisterLine(scCore[i], scCore[j])) { sisA = scCore[i]; sisB = scCore[j]; break; }
      }
    }
    const revNonSis = drCore[0];
    ST[sisB.id] = { state:'learning', reps:1, ivl:10/1440, due: now - 10*MIN, S:0, D:5, step:0, seen:1, learnTs: now - 20*MIN };
    ST[revNonSis.id] = { state:'review', reps:4, ivl:6, due: now - DAY, S:6, D:5, step:0, seen:1, lastRev: now - 7*DAY };
    ensureDailySnap(now);
    S.learnStreak = 0; S.lastId = null;
    const pLearn0 = pickLine(now);
    S.learnStreak = 2; S.lastId = null;
    const pRevBreak = pickLine(now);
    S.learnStreak = 0; S.lastId = sisA.id;
    const pSisBreak = pickLine(now);
    const interleaveOk = !!sisA && !!sisB &&
      (!!pLearn0 && pLearn0.id === sisB.id) &&
      (!!pRevBreak && pRevBreak.id === revNonSis.id) &&
      (!!pSisBreak && pSisBreak.id === revNonSis.id);

    // 3. Age-fair learningWorkingSet bucket 1 (stale >=2d learnTs or >=1.5d overdue beats newer lower-D)
    ST = {};
    const lFreshLowD = core[0], lStaleLearn = core[1], lStaleDue = core[2], lMidStep = core[3];
    ST[lFreshLowD.id] = { state:'learning', reps:1, ivl:10/1440, due: now - 10*MIN, S:0, D:1.5, step:0, seen:1, learnTs: now - 3600000 };
    ST[lStaleLearn.id] = { state:'learning', reps:1, ivl:10/1440, due: now - 10*MIN, S:0, D:9.5, step:0, seen:1, learnTs: now - 3*DAY };
    ST[lStaleDue.id] = { state:'learning', reps:1, ivl:10/1440, due: now - 2*DAY, S:0, D:9.2, step:0, seen:1, learnTs: now - 2*DAY - 1000 };
    ST[lMidStep.id] = { state:'learning', reps:1, ivl:10/1440, due: now - 5*MIN, S:0, D:8.0, step:1, seen:1, learnTs: now - 3600000 };
    const wsRes = learningWorkingSet([lFreshLowD, lStaleLearn, lStaleDue, lMidStep], now, 4);
    const wsOrder = wsRes.wsDueLearn.map(l => l.id);
    const ageFairOk = wsOrder[0] === lMidStep.id && wsOrder[1] === lStaleLearn.id && wsOrder[2] === lStaleDue.id && wsOrder[3] === lFreshLowD.id;

    // 4. Cooldown slot fill admits overdue rolled learning card without mutating DAILY_STAT.snap.ids
    ST = {}; DAILY_STAT = { day:'', streak:0, lastGoalDay:'', bypassDay:'', bonusDay:'', bonusNew:0, snap:null, avgSec:50 };
    S.retryQ = []; S.retryQueuedAt = {}; S.lastId = null; S.learnStreak = 0;
    const snapLearn = core[4], rolledLearn = core[5];
    ST[snapLearn.id] = { state:'learning', reps:1, ivl:10/1440, due: now + 10*MIN, S:0, D:5, step:0, seen:1, learnTs: now };
    ST[rolledLearn.id] = { state:'learning', reps:1, ivl:10/1440, due: now - 30*MIN, S:0, D:5, step:0, seen:1, learnTs: now - 40*MIN };
    DAILY_STAT.day = localDayKey(new Date(now));
    DAILY_STAT.snap = { v:6, ids:[snapLearn.id], revIds:[], newIds:[], newAllow:0, rolled:1, rolledRev:0, rolledLearn:1 };
    const snapIdsBefore = DAILY_STAT.snap.ids.slice();
    const filledPick = pickLine(now);
    const snapUnmutated = JSON.stringify(DAILY_STAT.snap.ids) === JSON.stringify(snapIdsBefore);
    // When snap has NO open work (snapLearn already graduated to tomorrow), do NOT pull rolledLearn
    ST[snapLearn.id] = { state:'review', reps:2, ivl:1, due: nextStudyDayStart(now) + DAY, S:2, D:5, step:0, seen:1, lastRev: now };
    const closedPick = pickLine(now);
    const cooldownFillOk = (!!filledPick && filledPick.id === rolledLearn.id) &&
      snapUnmutated &&
      (!closedPick || closedPick.id !== rolledLearn.id);

    // 5. tabLocalNewCap throttles single-opening tab on global dueRev > 30 OR global learning >= 6
    const scTab = TABS.findIndex(tb => tb && !tb.isDueTab && tb.gid === 'sc');
    ST = {}; DAILY_STAT = { day:'', streak:0, lastGoalDay:'', bypassDay:'', bonusDay:'', bonusNew:0, snap:null, avgSec:50 };
    const baseCap0 = tabLocalNewCap(scTab, now);
    // 6 active learning lines in non-sc opening throttle scTab -> 0 (plus bonus)
    drCore.slice(0, 6).forEach(l => {
      ST[l.id] = { state:'learning', reps:1, ivl:10/1440, due: now - 10*MIN, S:0, D:5, step:0, seen:1, learnTs: now };
    });
    const capLearn6 = tabLocalNewCap(scTab, now);
    DAILY_STAT.bonusDay = localDayKey(new Date(now)); DAILY_STAT.bonusNew = 2;
    const capLearn6Bonus = tabLocalNewCap(scTab, now);
    // 31 global due reviews in non-sc openings throttle scTab -> 0
    ST = {}; DAILY_STAT.bonusDay = ''; DAILY_STAT.bonusNew = 0;
    core.filter(l => l.gid !== 'sc').slice(0, 31).forEach(l => {
      ST[l.id] = { state:'review', reps:3, ivl:5, due: now - DAY, S:5, D:5, step:0, seen:1, lastRev: now - 6*DAY };
    });
    const capRev31 = tabLocalNewCap(scTab, now);
    const globalCapOk = scTab > 0 && baseCap0 > 0 && capLearn6 === 0 && capLearn6Bonus === 2 && capRev31 === 0;

    // 6. Per-gid anti-sister pickNewLine spreads consecutive new lines across trunks while keeping urgent hits first
    ST = {}; POS_M = {}; GAME_SCAN = null; S.lastNewByGid = {};
    const firstDr = pickNewLine(drCore, false, now);
    noteNewLineRotation(firstDr);
    const remDr = drCore.filter(l => l.id !== firstDr.id);
    const secondDr = pickNewLine(remDr, false, now);
    const hasDiffTrunkDr = remDr.some(l => !isSisterLine(l, firstDr) && sharedPlies(l, firstDr) < 6);
    const trunkSpreadOk = !!firstDr && !!secondDr && hasDiffTrunkDr &&
      !isSisterLine(secondDr, firstDr) && sharedPlies(secondDr, firstDr) < 6;
    // Urgent unseen hit overrides trunk diversity
    const twinUrgent = remDr.find(l => isSisterLine(l, firstDr)) || remDr[0];
    GAME_SCAN = { unseenByLineId: new Map([[twinUrgent.id, { count: 3, urgent: true, score: 9.9, lastTs: now, dev: 8, pk: twinUrgent.keys[8] }]]) };
    const urgentPick = pickNewLine(remDr, false, now);
    GAME_SCAN = null;
    const urgentPreservedOk = !!urgentPick && urgentPick.id === twinUrgent.id;

    // 7. loadBalancedFuzzIvl active-only filter + equidistant tie picks smaller k
    const am2 = new Date(2026, 11, 27, 2, 0, 0).getTime();
    ST = {};
    const eqTie = loadBalancedFuzzIvl(10.5, 180, am2, '');
    const inact = ALL.find(l => !isQueueLine(l));
    if (inact) ST[inact.id] = { state:'review', reps:2, ivl:10, S:10, D:5, due: snapToStudyDay(am2, 10), lapses:0, seen:1 };
    ST['dead_orphan_10'] = { state:'review', reps:2, ivl:10, S:10, D:5, due: snapToStudyDay(am2, 10), lapses:0, seen:1 };
    const stillExact10 = loadBalancedFuzzIvl(10, 180, am2, '');
    const loadBalOk = eqTie === 10 && stillExact10 === 10;

    return { retryGapOk, interleaveOk, ageFairOk, cooldownFillOk, globalCapOk, trunkSpreadOk, urgentPreservedOk, loadBalOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Commit C regression failed: ' + k));
});

test('Audit fixup regressions: mergeMaps legacy flag guard & step/s, seedPosM diverged skip & ok===0 preserve, off-snap relearn fill, uiPauseOverride & restart copy', () => {
  const env = createAppEnv({ deterministicRandom: true });
  const res = env.eval(`(() => {
    const now = Date.now();
    const t1 = now - 50000, t2 = now - 10000;

    // 1. P1: complete newer legacy record (hasState && !hasModTs) must NOT resurrect transient FSRS flags,
    //    while keeping extPending/extFromPly; genuine partial (!hasState) DOES carry step & s.
    const base = {
      leg_complete: {
        state: 'review', reps: 4, ivl: 10, S: 10, D: 5, step: 0, s: 2,
        partialTs: t1, prePartialD: 4.8, pendingS: 12, partialRun: 1, hardRun: 1,
        dDay: '2026-12-20', dDayBump: 0.1, warmupPending: 1, postRelearnS: 6, prevIvl: 8, learnTs: t1,
        extPending: 1, extFromPly: 10, lastRev: t1, modTs: t1
      },
      partial_only: {
        state: 'learning', reps: 2, ivl: 10/1440, S: 0, D: 5.5, step: 1, s: 3, lastRev: t1, modTs: t1
      }
    };
    const inc = {
      leg_complete: { state: 'review', reps: 5, ivl: 14, S: 14, D: 5.4, lastRev: t2, due: t2 + 14*DAY },
      partial_only: { reps: 3, due: t2 + 10*MIN, lastRev: t2 }
    };
    const merged = mergeMaps(base, inc);
    const lc = merged.leg_complete;
    const po = merged.partial_only;
    const mergeNoResurrect = lc.ivl === 14 && lc.S === 14 &&
      lc.partialTs === undefined && lc.prePartialD === undefined && lc.pendingS === undefined &&
      lc.partialRun === undefined && lc.hardRun === undefined && lc.dDay === undefined &&
      lc.dDayBump === undefined && lc.warmupPending === undefined && lc.postRelearnS === undefined &&
      lc.prevIvl === undefined && lc.learnTs === undefined &&
      lc.extPending === 1 && lc.extFromPly === 10;
    const partialKeepsStepAndS = po.state === 'learning' && po.step === 1 && po.s === 3 && po.D === 5.5;

    // 2. seedPosM skips diverged keys when seeding from POS_ERR and preserves fresh ok===0 wrong-move records
    const scKey = LEGACY_SC_DIVERGED_KEYS[0];
    const drKey = LEGACY_DR_DIVERGED_KEYS[0];
    ST = { sc_3d6: { reps: 3, ivl: 5, state: 'review' }, dr_yug_9bc4: { reps: 3, ivl: 5, state: 'review' } };
    POS_ERR = { _migrated: 1, [scKey]: { streak: 4, lastOk: now - DAY, moves: {} } };
    POS_M = { _m33ScReconciled: 1, _m33DrReconciled: 1, [drKey]: { ok: 0, S: 0.5, bad: now - 1000, last: now - 1000 } };
    seedPosM();
    const seedSkipChurnOk = !Object.prototype.hasOwnProperty.call(POS_M, scKey);
    const preserveBadNoMvOk = !!POS_M[drKey] && POS_M[drKey].ok === 0 && POS_M[drKey].bad === now - 1000;

    // 3. pickLine does NOT pull rolled learning cards when snap has 0 open work and only an off-snap relearning card is due
    const core = ALL.filter(isQueueLine);
    ST = {}; DAILY_STAT = { day: localDayKey(new Date(now)), streak:0, lastGoalDay:'', bypassDay:'', bonusDay:'', bonusNew:0, snap:null, avgSec:50 };
    S.tab = 0; S.sel = 'random'; S.subtreeFilter = null; S.struct = 'all'; S.mode = 'drill';
    S.retryQ = []; S.retryQueuedAt = {}; S.lastId = null; S.learnStreak = 0;
    const offRelearn = core[0], rolledLearn = core[1], doneSnap = core[2];
    ST[doneSnap.id] = { state:'review', reps:3, ivl:5, due: nextStudyDayStart(now) + DAY, S:5, D:5, step:0, seen:1, lastRev:now };
    ST[offRelearn.id] = { state:'relearning', reps:3, ivl:10/1440, due: now - 5*MIN, S:2, D:6, step:0, lapses:1, seen:1, prevIvl:5, postRelearnS:2, lastRev:now - 10*MIN };
    ST[rolledLearn.id] = { state:'learning', reps:1, ivl:10/1440, due: now - 30*MIN, S:0, D:5, step:0, seen:1, learnTs: now - 40*MIN };
    DAILY_STAT.snap = { v:6, ids:[doneSnap.id], revIds:[doneSnap.id], newIds:[], newAllow:0, rolled:1, rolledRev:0, rolledLearn:1 };
    const snapRelPick1 = pickLine(now);
    const offSnapRelearnDidNotPullRolled = !!snapRelPick1 && snapRelPick1.id === offRelearn.id;
    // Even if offRelearn is excluded as lastId, rolledLearn must NOT fill when snap itself has no open work
    S.lastId = offRelearn.id;
    const snapRelPick2 = pickLine(now);
    const noRolledAfterRelearn = !snapRelPick2 || snapRelPick2.id !== rolledLearn.id;

    // 4. startLine() and finish() clear S.uiPauseOverride; requestRestartLine(false) copy when !S.graded
    S.uiPauseOverride = true;
    S.lastId = null; S.line = core[3]; S.mode = 'drill';
    startLine(false);
    const clearedOnStart = S.uiPauseOverride === false;
    S.uiPauseOverride = true;
    finish();
    const clearedOnFinish = S.uiPauseOverride === false;
    S.mode = 'drill'; S.spotDrill = false; S.intro = false; S.extIntro = false; S.done = false; S.graded = false; S.ungradedReplay = false;
    S.line = core[3]; S.ply = 1; S.usedHint = true; S.mistakes = 0; S.plyMissed = new Set(); S.plyHinted = new Set();
    S.restartArmedUntil = now + 5000;
    requestRestartLine(false);
    const smartRestartCopyOk = S.msg === 'Restarted line.';

    return {
      mergeNoResurrect, partialKeepsStepAndS,
      seedSkipChurnOk, preserveBadNoMvOk,
      offSnapRelearnDidNotPullRolled, noRolledAfterRelearn,
      clearedOnStart, clearedOnFinish, smartRestartCopyOk
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Audit fixup regression failed: ' + k));
});

test('v36 Phase 1: Bet B Sibling Contrast + A0 Blockers + 5 Cherry-Picks', async () => {
  // 1. bug-2 #1: mergeMaps + migrateSt15..23 preserves carried lapses/leech/relearning step/learning D & recomputes S on new ivl
  const envMerge = createAppEnv();
  const mergeRes = envMerge.eval(`(() => {
    const t1 = 1700000000000, t2 = t1 + 50000;
    const base = {
      l_no_ivl: { state: 'learning', reps: 4, ivl: 10/1440, S: 0, D: 7.5, ease: 1.8, lapses: 8, seen: 1, leech: 1, m13: 1, m15: 1, m16: 1, m17: 1, m18: 1, m23: 1, modTs: t1 },
      l_relearn: { state: 'relearning', reps: 5, ivl: 10/1440, S: 2, D: 6.2, step: 1, lapses: 3, seen: 1, m13: 1, m15: 1, m16: 1, m17: 1, m18: 1, m23: 1, modTs: t1 },
      l_new_ivl: { state: 'review', reps: 4, ivl: 12, S: 12, D: 6.2, lapses: 1, seen: 1, m17: 1, modTs: t1 },
      l_new_s: { state: 'review', reps: 4, ivl: 12, S: 12, D: 6.2, lapses: 1, seen: 1, m17: 1, modTs: t1 }
    };
    const inc = {
      l_no_ivl: { reps: 4, due: t2 + 10*MIN, lastRev: t2 },
      l_relearn: { reps: 5, due: t2 + 10*MIN, lastRev: t2 },
      l_new_ivl: { reps: 6, ivl: 25, due: t2 + 25*DAY, lastRev: t2 },
      l_new_s: { reps: 6, ivl: 25, S: 24, due: t2 + 25*DAY, lastRev: t2 }
    };
    ST = mergeMaps(base, inc);
    migrateSt15(); migrateSt16(); migrateSt17(); migrateSt18(); migrateSt23();
    return {
      noIvlPreserved: ST.l_no_ivl.lapses === 8 && ST.l_no_ivl.leech === 1 && ST.l_no_ivl.D === 7.5 &&
        ST.l_no_ivl.m13 === 1 && ST.l_no_ivl.m15 === 1 && ST.l_no_ivl.m16 === 1 && ST.l_no_ivl.m17 === 1 && ST.l_no_ivl.m18 === 1 && ST.l_no_ivl.m23 === 1,
      relearnStepPreserved: ST.l_relearn.state === 'relearning' && ST.l_relearn.step === 1,
      newIvlRecomputedS: ST.l_new_ivl.ivl === 25 && ST.l_new_ivl.S === 25 && ST.l_new_ivl.m17 === 1,
      newSKeepsM17: ST.l_new_s.S === 24 && ST.l_new_s.m17 === 1
    };
  })()`);
  Object.entries(mergeRes).forEach(([k, v]) => assert.strictEqual(v, true, 'bug-2 #1 failed: ' + k));

  // 2. bug-2 #2: mergePosMInto 6-order associativity/commutativity + tie-break + clean rep at t=6000
  const envPosM = createAppEnv();
  const posMRes = envPosM.eval(`(() => {
    const e2e4 = moveKeyOf({ from: sqi('e2'), to: sqi('e4') });
    const c = { ok: 2, S: 4, last: 2000, bad: 0, mv: e2e4 };
    const a = { ok: 0, S: 0, last: 1000, bad: 5000 };
    const b = { ok: 3, S: 8, last: 3000, bad: 0, mv: e2e4 };
    const clone = x => Object.assign({}, x);
    const perms = [[c,a,b],[c,b,a],[a,c,b],[a,b,c],[b,c,a],[b,a,c]];
    const all6Ok = perms.every(p => {
      const m1 = mergePosMInto({ pk: clone(p[0]) }, { pk: clone(p[1]) });
      const m2 = mergePosMInto(m1, { pk: clone(p[2]) });
      const e = m2.pk;
      return !!e && e.ok === 0 && e.S === 0 && e.mv === undefined && e.bad === 5000 && e.last === 5000;
    });
    const tieRes = mergePosMInto(
      { pk: { ok: 0, S: 0, last: 4000, bad: 5000 } },
      { pk: { ok: 3, S: 8, last: 5000, bad: 0, mv: e2e4 } }
    ).pk;
    const tieOk = tieRes.ok === 0 && tieRes.S === 0 && tieRes.mv === undefined && tieRes.bad === 5000 && tieRes.last === 5000;
    const afterFail = mergePosMInto({ pk: clone(c) }, { pk: clone(a) });
    const afterClean = mergePosMInto(afterFail, { pk: { ok: 1, S: 1.5, last: 6000, bad: 0, mv: e2e4 } });
    POS_M = afterClean;
    const eClean = POS_M.pk;
    const cleanRepOk = eClean.ok === 1 && eClean.mv === e2e4 && eClean.last === 6000 && eClean.bad === 5000 &&
      isAutoPos('pk', 6000, { from: sqi('e2'), to: sqi('e4') }) === false;
    return { all6Ok, tieOk, cleanRepOk };
  })()`);
  Object.entries(posMRes).forEach(([k, v]) => assert.strictEqual(v, true, 'bug-2 #2 failed: ' + k));

  // 3. bug-3 #1 & #2: timed Blitz pause/hidden skip, beep() hidden no-op, Spot/Blitz/Transpose deferred advance, SF_PLAY_TIMER hidden deferral
  const envTimers = createAppEnv();
  const timerRes = envTimers.eval(`(() => {
    const origSI = window.setInterval, origCI = window.clearInterval;
    const origST = window.setTimeout, origCT = window.clearTimeout;
    const origAC = window.AudioContext, origWAC = window.webkitAudioContext;
    const origVisDesc = Object.getOwnPropertyDescriptor(document, 'visibilityState');
    const origStartLine = startLine;
    let visState = 'visible';
    const ivs = new Map();
    const tos = new Map();
    let seq = 1;
    let oscCount = 0;
    let startLineCalls = 0;

    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visState });
    window.setInterval = (fn) => { const id = seq++; ivs.set(id, fn); return id; };
    window.clearInterval = (id) => { ivs.delete(id); };
    window.setTimeout = (fn, ms) => { const id = seq++; tos.set(id, { fn, ms }); return id; };
    window.clearTimeout = (id) => { tos.delete(id); };
    window.AudioContext = class {
      constructor() { this.state = 'running'; this.currentTime = 0; this.destination = {}; }
      resume() { return Promise.resolve(); }
      createOscillator() {
        oscCount++;
        return { type: '', frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {}, start() {}, stop() {} };
      }
      createGain() { return { gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, connect() {} }; }
    };
    window.webkitAudioContext = undefined;
    audioCtx = null;

    const fireByMs = (ms) => {
      const hits = [...tos.entries()].filter(([, v]) => v.ms === ms);
      hits.forEach(([id, v]) => { tos.delete(id); v.fn(); });
      return hits.length;
    };

    try {
      SHOW_FIRST_LAUNCH = false;
      $('profileModal').style.display = 'none';
      $('workoutSheet').style.display = 'none';
      $('statsPanel').style.display = 'none';
      $('filterPanel').style.display = 'none';
      $('treePanel').style.display = 'none';
      $('repModal').style.display = 'none';
      $('helpModal').style.display = 'none';
      $('promoModal').style.display = 'none';

      // beep() hidden no-op vs visible
      S.muted = false;
      visState = 'hidden';
      beep('ok');
      const beepHiddenNoop = oscCount === 0;
      visState = 'visible';
      beep('ok');
      const beepVisibleOk = oscCount === 3;

      // bug-3 #1: Timed Blitz interval skips tick when paused or hidden
      S.mode = 'blitz'; S.tab = 0;
      $('bhDur').value = '30';
      $('bhPool').value = 'all';
      startBlitzRun();
      const blitzIv = [...ivs.values()][0];
      const t0 = S.blitz.timeLeft;
      $('statsPanel').style.display = 'block';
      blitzIv();
      const skippedWhilePaused = S.blitz.timeLeft === t0;
      $('statsPanel').style.display = 'none';
      visState = 'hidden';
      blitzIv();
      const skippedWhileHidden = S.blitz.timeLeft === t0;
      visState = 'visible';
      blitzIv();
      const tickedWhenVisible = S.blitz.timeLeft === t0 - 1;
      cancelBlitzRun();

      // bug-3 #2: Spot Drill deferred advance while hidden
      const core = ALL.filter(isQueueLine);
      startLine = () => { startLineCalls++; };
      S.mode = 'drill'; S.spotDrill = true; S.spotQueue = [{ l: core[0], ply: 1, pk: core[0].keys[1] }];
      S.spotCur = S.spotQueue[0]; S.spotTotal = 1; S.spotCleared = 0;
      S.line = core[0]; S.done = false; S.graded = false; S.mistakes = 0; S.usedHint = false; S.plyMissed = new Set(); S.plyHinted = new Set();
      visState = 'hidden';
      tos.clear();
      finish();
      fireByMs(650);
      const spotDeferred = startLineCalls === 0;
      visState = 'visible';
      syncDrillPauseState();
      const spotResumed = startLineCalls === 1;
      exitSpotDrill();

      // bug-3 #2: Blitz deferred advance while paused
      startLineCalls = 0;
      S.mode = 'blitz'; S.blitz.active = true; S.blitz.over = false; S.blitz.lineMistake = false;
      S.line = core[0]; S.done = false; S.graded = false; S.mistakes = 0; S.usedHint = false;
      $('statsPanel').style.display = 'block';
      tos.clear();
      finish();
      fireByMs(420);
      const blitzDeferred = startLineCalls === 0;
      $('statsPanel').style.display = 'none';
      syncDrillPauseState();
      const blitzResumed = startLineCalls === 1;
      cancelBlitzRun();
      startLine = origStartLine;

      // bug-3 #2: Transpose deferred prefix step while hidden
      tos.clear();
      visState = 'visible';
      const trStarted = startWorkout('transpose', { limit: 2 });
      let transposeDeferred = false, transposeResumed = false;
      if (trStarted && S.workout) {
        const w = S.workout;
        w.altIdx = 0;
        w.playedAltSans = [];
        S.pos = startPos();
        if (w.msgTimerId) { clearTimeout(w.msgTimerId); w.msgTimerId = 0; }
        tos.clear();
        playTransposePrefixStep();
        const afterStep0 = w.altIdx;
        visState = 'hidden';
        fireByMs(170);
        transposeDeferred = w.altIdx === afterStep0;
        visState = 'visible';
        syncDrillPauseState();
        transposeResumed = w.altIdx > afterStep0 || !w.transposePlaying;
        exitWorkout(true);
      }

      return {
        beepHiddenNoop, beepVisibleOk,
        skippedWhilePaused, skippedWhileHidden, tickedWhenVisible,
        spotDeferred, spotResumed,
        blitzDeferred, blitzResumed,
        transposeDeferred, transposeResumed
      };
    } finally {
      startLine = origStartLine;
      window.setInterval = origSI; window.clearInterval = origCI;
      window.setTimeout = origST; window.clearTimeout = origCT;
      window.AudioContext = origAC; window.webkitAudioContext = origWAC;
      if (origVisDesc) Object.defineProperty(document, 'visibilityState', origVisDesc);
      else delete document.visibilityState;
    }
  })()`);
  const visRes = envTimers.docListeners.get('visibilitychange') || [];
  assert(visRes.length > 0, 'visibilitychange listener must be registered');
  assert.strictEqual(timerRes.beepHiddenNoop, true, 'bug-3 #2: beep() must be no-op while hidden');
  assert.strictEqual(timerRes.beepVisibleOk, true, 'bug-3 #2: beep() must fire when visible');
  assert.strictEqual(timerRes.skippedWhilePaused, true, 'bug-3 #1: Blitz interval must skip tick while paused');
  assert.strictEqual(timerRes.skippedWhileHidden, true, 'bug-3 #1: Blitz interval must skip tick while hidden');
  assert.strictEqual(timerRes.tickedWhenVisible, true, 'bug-3 #1: Blitz interval must tick when visible & unpaused');
  assert.strictEqual(timerRes.spotDeferred, true, 'bug-3 #2: Spot timer must defer while hidden');
  assert.strictEqual(timerRes.spotResumed, true, 'bug-3 #2: Spot timer must resume on syncDrillPauseState()');
  assert.strictEqual(timerRes.blitzDeferred, true, 'bug-3 #2: Blitz advance timer must defer while paused');
  assert.strictEqual(timerRes.blitzResumed, true, 'bug-3 #2: Blitz advance timer must resume on syncDrillPauseState()');
  assert.strictEqual(timerRes.transposeDeferred, true, 'bug-3 #2: Transpose step timer must defer while hidden');
  assert.strictEqual(timerRes.transposeResumed, true, 'bug-3 #2: Transpose step timer must resume on syncDrillPauseState()');

  // Re-run SF_PLAY_TIMER deferred flush via envTimers.docListeners (separate clean block)
  const sparFlushOk = (() => {
    const e = createAppEnv();
    const origVis = Object.getOwnPropertyDescriptor(e.win.document, 'visibilityState');
    let vis = 'hidden';
    Object.defineProperty(e.win.document, 'visibilityState', { configurable: true, get: () => vis });
    e.eval(`(() => {
      SF_WORKER = { postMessage() {}, terminate() {} };
      S.sandbox = true; S.sbSpar = true; S.sbEngineOn = false; S.sbSide = 'w';
      S.sbBasePos = startPos(); S.sbHist = []; S.sbBasePly = 0; S.sbPly = 0;
      sbPlayMove(userMove(S.sbBasePos, sqi('e2'), sqi('e4')));
      SF_FEN = toFEN(sbCurrentPos(), 1);
      SF_ACTIVE_ID = SF_SEARCH_ID;
      onSfLine('bestmove e7e5');
    })()`);
    e.advance(200);
    e.flushTimers();
    const stayedAt1 = e.eval('S.sbPly === 1');
    vis = 'visible';
    (e.docListeners.get('visibilitychange') || []).forEach(fn => fn());
    const movedTo2 = e.eval('S.sbPly === 2');
    if (origVis) Object.defineProperty(e.win.document, 'visibilityState', origVis);
    return stayedAt1 && movedTo2;
  })();
  assert.strictEqual(sparFlushOk, true, 'bug-3 #2: SF_DEFERRED_SPAR must flush on visibilitychange to visible');

  // 4. bug-3 #4: tabLocalNewCap matches effectiveNewCap on workedRev, globalDueRev>15, >30, globalLearning>=6, and bonusNew
  const envCap = createAppEnv();
  const capRes = envCap.eval(`(() => {
    const now = Date.now();
    const today = localDayKey(new Date(now));
    const base = getDailyNewCap();
    const scIdx = TABS.findIndex(t => t.gid === 'sc');
    const drLines = ALL.filter(l => isQueueLine(l) && l.gid === 'dr');
    const makeDueRev = id => { ST[id] = { state: 'review', reps: 3, ivl: 5, S: 5, D: 5, due: now - 60000, lastRev: now - 5*DAY, seen: 1 }; };
    const makeWorkedRev = id => { ST[id] = { state: 'review', reps: 3, ivl: 5, S: 5, D: 5, due: nextStudyDayStart(now) + DAY, lastRev: now - 60000, seen: 1 }; };
    const makeLearn = id => { ST[id] = { state: 'learning', reps: 1, ivl: 10/1440, S: 0, D: 5, step: 0, due: now + 5*MIN, learnTs: now - MIN, seen: 1 }; };

    // A. workedRev (16 worked review lines in DAILY_STAT.snap, 0 currently due)
    ST = {}; DAILY_STAT = { day: today, streak: 0, lastGoalDay: '', bypassDay: '', bonusDay: '', bonusNew: 0, snap: null, avgSec: 50 };
    const workedIds = drLines.slice(0, 16).map(l => { makeWorkedRev(l.id); return l.id; });
    DAILY_STAT.snap = { v: 6, ids: workedIds, revIds: workedIds, newIds: [], newAllow: 0, rolled: 0, rolledRev: 0, rolledLearn: 0 };
    const workedOk = scIdx >= 0 && effectiveNewCap(now) === Math.ceil(base / 2) && tabLocalNewCap(scIdx, now) === effectiveNewCap(now);

    // B. globalDueRev > 15 (16 due reviews in dr, 0 in sc)
    ST = {}; DAILY_STAT = { day: today, streak: 0, lastGoalDay: '', bypassDay: '', bonusDay: '', bonusNew: 0, snap: null, avgSec: 50 };
    drLines.slice(0, 16).forEach(l => makeDueRev(l.id));
    const due16Ok = effectiveNewCap(now) === Math.ceil(base / 2) && tabLocalNewCap(scIdx, now) === effectiveNewCap(now);

    // C. globalDueRev > 30 (31 due reviews in dr, 0 in sc)
    ST = {}; DAILY_STAT = { day: today, streak: 0, lastGoalDay: '', bypassDay: '', bonusDay: '', bonusNew: 0, snap: null, avgSec: 50 };
    drLines.slice(0, 31).forEach(l => makeDueRev(l.id));
    const due31Ok = effectiveNewCap(now) === 0 && tabLocalNewCap(scIdx, now) === 0;

    // D. globalLearning >= 6 (6 learning lines in dr, 0 due reviews)
    ST = {}; DAILY_STAT = { day: today, streak: 0, lastGoalDay: '', bypassDay: '', bonusDay: '', bonusNew: 0, snap: null, avgSec: 50 };
    drLines.slice(0, 6).forEach(l => makeLearn(l.id));
    const learn6Ok = effectiveNewCap(now) === 0 && tabLocalNewCap(scIdx, now) === 0;

    // E. bonusNew added on top of throttled 0
    DAILY_STAT.bonusDay = today; DAILY_STAT.bonusNew = 3;
    const bonusOk = effectiveNewCap(now) === 3 && tabLocalNewCap(scIdx, now) === 3;

    return { workedOk, due16Ok, due31Ok, learn6Ok, bonusOk };
  })()`);
  Object.entries(capRes).forEach(([k, v]) => assert.strictEqual(v, true, 'bug-3 #4 failed: ' + k));

  // 5. bug-4 #2, #7, #4: Shadow fullBlind suppresses tacDiff/hint escalation; closeRepCustomizer clears spot/tree/lesson; closeRepAndRefresh calls refresh once
  const envUi = createAppEnv();
  const uiRes = envUi.eval(`(() => {
    const buildLine = (id, sans) => {
      let pos = startPos();
      const moves = [], keys = [posKey(pos)];
      for (const s of sans) {
        const m = parseSAN(pos, s);
        moves.push(m);
        pos = makeMove(pos, m);
        keys.push(posKey(pos));
      }
      return { id, gid: 'sc', gname: 'Scotch', n: id, side: 'w', t: 'core', k: '', moves, sans, keys, p: null, c: {} };
    };
    const loadShadow = (line, fullBlind) => {
      const targetPly = line.moves.length - 1;
      const freezePly = targetPly - 2;
      let frozen = startPos(), vp = startPos(), last = null;
      for (let i = 0; i < targetPly; i++) {
        vp = makeMove(vp, line.moves[i]);
        if (i < freezePly) { frozen = makeMove(frozen, line.moves[i]); last = line.moves[i]; }
      }
      S.mode = 'drill'; S.done = false; S.graded = false; S.sandbox = false; S.intro = false; S.extIntro = false;
      S.line = line; S.pos = frozen; S.ply = targetPly; S.last = last;
      S.mistakes = 0; S.hint = 0; S.tacDiff = ''; S.lastWrong = null; S.firstWrong = null; S.selSq = -1;
      S.workout = {
        kind: 'shadow', sub: '2', total: 1, idx: 0, cleared: 0, missed: 0, streak: 0, maxStreak: 0, over: false,
        fullBlind: !!fullBlind, fullBlindRun: !!fullBlind, shadowRevealed: false, virtualPos: vp,
        queue: [{ l: line, targetPly, freezePly }], cur: { l: line, targetPly, freezePly },
        flashTimerId: 0, msgTimerId: 0
      };
    };

    // fullBlind: true — 2 wrong moves suppress tacDiff, hint escalation, and msg suffixes
    const shLine = buildLine('sh_blind_t', ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']);
    loadShadow(shLine, true);
    attemptWorkoutMove(sqi('f3'), sqi('e5'));
    attemptWorkoutMove(sqi('f3'), sqi('e5'));
    const blindSuppressed = S.tacDiff === '' && S.hint === 0 &&
      !S.msg.includes('(green square = piece)') && !S.msg.includes('(move shown)') &&
      !($('mvNoteBox').children || []).some(c => c && c.className === 'mv-tac');
    exitWorkout(true);

    // fullBlind: false — still produces tacDiff and escalates hint
    loadShadow(shLine, false);
    attemptWorkoutMove(sqi('f3'), sqi('e5'));
    attemptWorkoutMove(sqi('f3'), sqi('e5'));
    const nonBlindKept = S.tacDiff.length > 0 && S.hint === 1 && S.msg.includes('(green square = piece)');
    exitWorkout(true);

    // bug-4 #7: closeRepCustomizer exits active S.spotDrill and clears treeView/treeContrast/lesson
    const core0 = ALL.filter(isQueueLine)[0];
    S.spotDrill = true; S.spotQueue = [{ l: core0, ply: 1, pk: core0.keys[1] }]; S.spotCur = S.spotQueue[0];
    S.treeView = 'contrast'; S.treeContrast = { hubPk: 'h' }; S.lesson = { readOnly: true };
    closeRepCustomizer();
    const closeCleared = S.spotDrill === false && S.spotQueue.length === 0 &&
      S.treeView === 'tree' && S.treeContrast === null && S.lesson === null;

    // bug-4 #4: closeRepAndRefresh calls refreshGameScanAfterChange() at most once
    const origRefresh = refreshGameScanAfterChange;
    let refreshCalls = 0;
    refreshGameScanAfterChange = () => { refreshCalls++; };
    $('gmOut').style.display = 'block';
    $('repModal').style.display = 'flex';
    $('repCloseBtn').click();
    refreshGameScanAfterChange = origRefresh;
    $('gmOut').style.display = 'none';
    const refreshOnce = refreshCalls === 1;

    return { blindSuppressed, nonBlindKept, closeCleared, refreshOnce };
  })()`);
  Object.entries(uiRes).forEach(([k, v]) => assert.strictEqual(v, true, 'bug-4 UI check failed: ' + k));

  // 6. Bet B Phase 1: buildSiblingContrast on sc/dr/ck/it + 6-store isolation + B-S1 + ephemeral exclusion
  const envBetB = createAppEnv();
  const betBRes = await envBetB.eval(`(async () => {
    const snap6 = () => JSON.stringify({ ST, POS_M, POS_ERR, DAILY_STAT, REVLOG, PATCHES });
    const hubFor = (gid, prefixSans) => {
      let pos = startPos();
      for (const s of prefixSans) pos = makeMove(pos, parseSAN(pos, s));
      return posKey(pos);
    };
    const scHubPk = hubFor('sc', ['e4', 'e5', 'Nf3', 'Nc6', 'd4']);
    const drHubPk = hubFor('dr', ['e4', 'c5']);
    const ckHubPk = hubFor('ck', ['e4', 'c6']);
    const itHubPk = hubFor('it', ['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']);

    const scCt = buildSiblingContrast(scHubPk, 'w', '', '', { gid: 'sc', lines: ALL.filter(l => l.gid === 'sc') });
    const scOk = !!scCt && scCt.replies.length >= 2 && scCt.a.mk !== scCt.b.mk &&
      Array.isArray(scCt.arrows.shared) && Array.isArray(scCt.arrows.onlyA) && Array.isArray(scCt.arrows.onlyB) &&
      !JSON.stringify({ a: scCt.a.oppSan, b: scCt.b.oppSan, stA: scCt.a.st, stB: scCt.b.st }).includes('undefined');

    // Explicit pairing on Scotch Nf6 vs f5 (shared arrows)
    const nf6Mk = moveKeyOf(parseSAN((() => { let p = startPos(); ['e4','e5','Nf3','Nc6','d4'].forEach(s => p = makeMove(p, parseSAN(p, s))); return p; })(), 'Nf6'));
    const f5Mk = moveKeyOf(parseSAN((() => { let p = startPos(); ['e4','e5','Nf3','Nc6','d4'].forEach(s => p = makeMove(p, parseSAN(p, s))); return p; })(), 'f5'));
    const scSharedCt = buildSiblingContrast(scHubPk, 'w', nf6Mk, f5Mk, { gid: 'sc', lines: ALL.filter(l => l.gid === 'sc') });
    const scSharedOk = !!scSharedCt && scSharedCt.a.mk === nf6Mk && scSharedCt.b.mk === f5Mk && scSharedCt.arrows.shared.length >= 1;

    const drCt = buildSiblingContrast(drHubPk, 'b', '', '', { gid: 'dr', lines: ALL.filter(l => l.gid === 'dr') });
    const drOk = !!drCt && drCt.replies.length >= 2 && drCt.a.mk !== drCt.b.mk;

    // p-less ck hub
    const ckNoPLines = ALL.filter(l => l.gid === 'ck' && !l.p);
    const ckCt = buildSiblingContrast(ckHubPk, 'b', '', '', { gid: 'ck', lines: ckNoPLines });
    const ckOk = !!ckCt && ckCt.a.plan === null && ckCt.b.plan === null &&
      typeof ckCt.a.fallbackNote === 'string' && typeof ckCt.b.fallbackNote === 'string';

    // c-less it hub
    const itLines = ALL.filter(l => l.gid === 'it');
    const itCt = buildSiblingContrast(itHubPk, 'w', '', '', { gid: 'it', lines: itLines });
    const itOk = !!itCt && itCt.a.moveNote === '' && itCt.b.moveNote === '';

    // 6-store byte-identical check across buildSiblingContrast(), step(), jumpToPly() with S.lesson.readOnly
    const studied = ALL.find(l => l.gid === 'sc' && l.moves.length >= 4);
    ST[studied.id] = { state: 'review', reps: 3, ivl: 5, S: 5, D: 5, due: Date.now() + 2*DAY, lastRev: Date.now() - DAY, learnTs: 1234, warmupPending: 0, seen: 1 };
    const before6 = snap6();
    buildSiblingContrast(scHubPk, 'w', '', '', { gid: 'sc', lines: ALL.filter(l => l.gid === 'sc') });
    S.mode = 'learn'; S.line = studied; S.pos = startPos(); S.ply = 0; S.done = false; S.graded = false; S.workout = null;
    S.lesson = { readOnly: true };
    step();
    jumpToPly(2);
    const after6 = snap6();
    const sixStoreIsolated = before6 === after6 && ST[studied.id].learnTs === 1234 && ST[studied.id].warmupPending === 0;

    // resetDrillTransientState keepLesson vs clear
    resetDrillTransientState({ keepLesson: true });
    const keepLessonOk = !!(S.lesson && S.lesson.readOnly === true);
    resetDrillTransientState();
    const clearLessonOk = S.lesson === null;

    // B-S1: check/mate crumb normalization round-trip (Qxe5+ / Qxf7#)
    PATCHES.groups.push({
      id: 'bs1_t', name: 'BS1', side: 'w',
      lines: [
        { id: 'bs1_m1', n: 'Mate', m: '1.e4 e5 2.Qh5 Nc6 3.Bc4 Nf6 4.Qxf7#', k: '', t: 'core', i: 'mate' },
        { id: 'bs1_c1', n: 'Check', m: '1.e4 e5 2.Qh5 g6 3.Qxe5+', k: '', t: 'core', i: 'check' }
      ]
    });
    S.activeGids.push('bs1_t');
    rebuildRepertoire(); buildTabs();
    S.tab = TABS.findIndex(t => t.gid === 'bs1_t');
    S.filt = 'all'; S.struct = 'all';
    S.treePath = ['e4', 'e5', 'Qh5', 'Nc6', 'Bc4', 'Nf6', 'Qxf7'];
    window.renderTreePanel();
    const bs1MateOk = S.treePath.length === 7 && S.treePath[6] === 'Qxf7#';
    S.treePath = ['e4', 'e5', 'Qh5', 'g6', 'Qxe5'];
    window.renderTreePanel();
    const bs1CheckOk = S.treePath.length === 5 && S.treePath[4] === 'Qxe5+';
    const bs1Ok = bs1MateOk && bs1CheckOk;
    PATCHES.groups.pop();
    S.activeGids = S.activeGids.filter(id => id !== 'bs1_t');
    rebuildRepertoire(); buildTabs();

    // Ephemeral state excluded from serializePrefs() / encodeSave() and reset on applySavePayload(replacing)
    S.treeView = 'contrast'; S.treeContrast = { hubPk: scHubPk }; S.lesson = { readOnly: true };
    const prefObj = JSON.parse(serializePrefs());
    const encRaw = encodeSave();
    const decObj = JSON.parse(decodeURIComponent(escape(atob(encRaw.slice('REPS_V4:'.length)))));
    const exclOk = !('treeView' in prefObj) && !('treeContrast' in prefObj) && !('lesson' in prefObj) &&
      !('treeView' in decObj) && !('treeContrast' in decObj) && !('lesson' in decObj) &&
      !('treeView' in decObj.prefs) && !('treeContrast' in decObj.prefs) && !('lesson' in decObj.prefs);
    const origConfirm = window.confirm;
    let cIdx = 0;
    window.confirm = () => (cIdx++ === 0 ? false : true); // Cancel merge -> OK replace
    await applySavePayload(encRaw);
    window.confirm = origConfirm;
    const resetOnReplace = S.treeView === 'tree' && S.treeContrast === null && S.lesson === null;

    return { scOk, scSharedOk, drOk, ckOk, itOk, sixStoreIsolated, keepLessonOk, clearLessonOk, bs1Ok, exclOk, resetOnReplace };
  })()`);
  Object.entries(betBRes).forEach(([k, v]) => assert.strictEqual(v, true, 'Bet B Phase 1 failed: ' + k));

  // 7. Cherry-Picks CP2, CP3, CP4, CP5
  const envCp = createAppEnv();
  const cpRes = envCp.eval(`(() => {
    const now = Date.now();
    const activeL = ALL.find(l => isActiveLine(l) && tierOf(l) !== 'off');
    const inactL = ALL.find(l => !isActiveLine(l) || tierOf(l) === 'off') || { id: 'dead_inactive_line_xyz', keys: ['dead_pk_xyz'] };
    const activePk = activeL.keys[activeL.side === 'w' ? 0 : 1];

    // CP2: computeReflexStats(now, { activeOnly: true }) filters REVLOG & GAME_SCAN.hesitations; 1-arg call unchanged
    REVLOG = [
      { ts: now - 3*DAY, id: activeL.id, st: 'review', q: 'good', sec: 10, maxSec: 6.0 },
      { ts: now - 2*DAY, id: activeL.id, st: 'review', q: 'good', sec: 9, maxSec: 5.0 },
      { ts: now - DAY, id: inactL.id, st: 'review', q: 'good', sec: 20, maxSec: 18.0 }
    ];
    GAME_SCAN = {
      hesitations: new Map([
        ['h1', { pk: activePk, resolved: true }],
        ['h2', { pk: 'inactive_pk_only_999', resolved: false }]
      ]),
      lapses: new Map(), errs: new Map(), unseenHits: new Map(), gaps: new Map(), horizons: new Map()
    };
    const rAll = computeReflexStats(now);
    const rAct = computeReflexStats(now, { activeOnly: true });
    const cp2Ok = rAll.points.length === 3 && rAll.pausesTotal === 2 && rAll.pausesFixed === 1 &&
      rAct.points.length === 2 && rAct.pausesTotal === 1 && rAct.pausesFixed === 1;

    // CP3 & CP4: buildCoachContextText survives null/primitive/NaN/proto keys & skips resolved lapses
    const badPk = activeL.keys[activeL.side === 'w' ? 0 : 1];
    POS_ERR = Object.assign({}, {
      [badPk]: {
        cnt: 3, last: now, lastOk: 0, streak: 0,
        moves: Object.assign(Object.create(null), {
          __proto__: { cnt: 99 },
          constructor: { cnt: 88 },
          badNull: null,
          badNeg: { cnt: -2 },
          badNaN: { cnt: NaN },
          goodBad: { cnt: 2 }
        })
      },
      constructor: { cnt: 5, last: now, moves: { a: { cnt: 1 } } },
      toString: { cnt: 5, last: now, moves: null }
    });
    const primPk = activeL.keys[(activeL.side === 'w' ? 0 : 1) + 2];
    if (primPk) POS_ERR[primPk] = { cnt: 2, last: now, lastOk: 0, streak: 0, moves: 'not-an-object' };
    GAME_SCAN.lapses = new Map([
      ['lap_res', { gid: activeL.gid, resolved: true, count: 9, k: 4, book: ['d4'], played: { Nf6: 9 }, line: activeL }],
      ['lap_null', { gid: activeL.gid, resolved: false, count: 2, k: 4, book: ['d4'], played: null, line: activeL }],
      ['lap_arr', { gid: activeL.gid, resolved: false, count: 1, k: 4, book: ['d4'], played: ['Nf3'], line: activeL }],
      ['lap_num', { gid: activeL.gid, resolved: false, count: 1, k: 4, book: ['d4'], played: 42, line: activeL }]
    ]);
    const coachTxt = buildCoachContextText(DATA.filter(g => g.id === activeL.gid));
    const cp3Ok = typeof coachTxt === 'string' && coachTxt.includes('goodBad (2x)') &&
      !coachTxt.includes('badNull') && !coachTxt.includes('badNeg') &&
      !coachTxt.includes('badNaN') && !coachTxt.includes('__proto__') &&
      !coachTxt.includes('constructor') && !coachTxt.includes('toString');
    const cp4Ok = typeof coachTxt === 'string' && !coachTxt.includes('9x at') &&
      coachTxt.includes('2x at') && !coachTxt.includes('Nf3') &&
      !coachTxt.includes('played 42') && !coachTxt.includes('played null');

    // CP5: GAME_REPLAY_CACHE LRU keeps hot entry across insert #301 while evicting oldest unaccessed entry
    GAME_REPLAY_CACHE.clear();
    const k0Arr = ['e4', 'e5'];
    GAME_REPLAY_CACHE.set('e4 e5', { moves: [1], sans: ['e4', 'e5'], keys: ['k0'] });
    for (let i = 1; i < 300; i++) {
      GAME_REPLAY_CACHE.set('sig_' + i, { moves: [], sans: [], keys: [] });
    }
    // Promote 'e4 e5' as hot before inserting #301
    const hotHit = replayCompactSans(k0Arr);
    // Insert #301 via replayCompactSans with a real legal 3-ply sequence
    replayCompactSans(['d4', 'd5', 'c4']);
    const cp5Ok = !!hotHit && hotHit.keys[0] === 'k0' &&
      GAME_REPLAY_CACHE.size === 300 &&
      GAME_REPLAY_CACHE.has('e4 e5') &&
      !GAME_REPLAY_CACHE.has('sig_1') &&
      GAME_REPLAY_CACHE.has('d4 d5 c4');

    return { cp2Ok, cp3Ok, cp4Ok, cp5Ok };
  })()`);
  Object.entries(cpRes).forEach(([k, v]) => assert.strictEqual(v, true, 'Cherry-pick failed: ' + k));
});

test('Wave 1 P0/P1/CP-1..5 & Yatta: circular PATCHES.groups, scoped DISK_MODE, native hydration, SRS/drill/rep fixes, cold-start & cross-profile REPS_V4', async () => {
  // 1. P0 ys-bug-1 #1: PATCHES.groups never gains circular .ok/.peers; encodeSave() / JSON.stringify(PATCHES) succeed
  const env1 = createAppEnv();
  const p01 = env1.eval(`(() => {
    PATCHES.groups.push({ id: 'circ_g', name: 'Circ', side: 'w', ok: ['stale'], peers: ['stale'], lines: [{ id: 'circ_l1', n: 'L1', m: '1.e4 e5 2.Nf3', k: '', t: 'core', i: 'ok' }] });
    reconcilePatchesAgainstData();
    rebuildRepertoire();
    const rawG = PATCHES.groups.find(g => g.id === 'circ_g');
    const jsonOk = (() => { try { JSON.stringify(PATCHES); encodeSave(); return true; } catch(e) { return false; } })();
    const noOkPeers = !!rawG && !Object.prototype.hasOwnProperty.call(rawG, 'ok') && !Object.prototype.hasOwnProperty.call(rawG, 'peers');
    const san = sanitizePatchesObj({ groups: [{ id: 's_g', name: 'S', side: 'bad', ok: [1], lines: [] }, { id: 's_g2', name: 'S2', side: 'b', ok: [1], peers: [2], lines: [{ id: 'sl', n: 'SL', m: '1.e4', peers: [3] }] }] });
    const sanOk = san.groups.length === 1 && san.groups[0].id === 's_g2' && !('ok' in san.groups[0]) && !('peers' in san.groups[0]) && !('peers' in san.groups[0].lines[0]);
    const rtG = allGroups().find(g => g.id === 'circ_g');
    const rtOk = !!rtG && Array.isArray(rtG.ok) && rtG.ok.length === 1 && rtG !== rawG;
    return { jsonOk, noOkPeers, sanOk, rtOk };
  })()`);
  Object.entries(p01).forEach(([k, v]) => assert.strictEqual(v, true, 'ys-bug-1 #1 failed: ' + k));

  // 2. P0 ys-bug-4 #1: DISK_MODE scopes GET/POST /api/progress?profile=, cancelDiskSaveTimer(), rejects mismatched disk.profile.id, keeps private PATCHES.groups out of global DATA
  const diskCalls = [];
  const envDisk = createAppEnv({
    protocol: 'http:',
    hostname: 'localhost',
    fetch: async (url, opts) => {
      const u = String(url);
      diskCalls.push({ url: u, method: (opts && opts.method) || 'GET', body: opts && opts.body });
      if (u === '/api/ping') return { ok: true, json: async () => ({ ok: true }) };
      if (u.startsWith('/api/progress')) {
        if ((opts && opts.method) === 'POST') return { ok: true, json: async () => ({ ok: true }) };
        return { ok: true, json: async () => ({ profile: { id: 'nara' }, st: { sc_3d6: { state: 'review', reps: 5, ivl: 10, S: 10, D: 5, ease: 2.5, due: Date.now() + DAY, lastRev: Date.now() - DAY, lapses: 0, s: 2, seen: 1 } } }) };
      }
      if (u.startsWith('/api/repertoire')) return { ok: true, json: async () => ({ ok: true }) };
      return { ok: false };
    }
  });
  envDisk.eval(`PROFILE_ID = 'yatta'; ST = {};`);
  await envDisk.eval(`initDiskSync()`);
  const ignoredMismatch = envDisk.eval(`!ST.sc_3d6`);
  assert.strictEqual(ignoredMismatch, true, 'ys-bug-4 #1: initDiskSync must ignore disk payload with mismatched profile.id');
  assert(diskCalls.some(c => c.url === '/api/progress?profile=yatta' && c.method === 'GET'), 'ys-bug-4 #1: GET /api/progress must include ?profile=');
  const cancelRes = envDisk.eval(`(() => {
    DISK_MODE = true;
    PROFILE_ID = 'yatta';
    scheduleDiskSave();
    const hadTimer = diskTimer !== null;
    cancelDiskSaveTimer();
    const cleared = diskTimer === null;
    return { hadTimer, cleared };
  })()`);
  assert.strictEqual(cancelRes.hadTimer && cancelRes.cleared, true, 'cancelDiskSaveTimer must clear scheduled diskTimer');
  const repKeep = await envDisk.eval(`(async () => {
    DISK_MODE = true;
    PROFILE_ID = 'yatta';
    PATCHES = { added: [], updated: {}, removed: [], groups: [{ id: 'priv_g', name: 'Priv', side: 'w', lines: [{ id: 'priv_l', n: 'PL', m: '1.e4 e5 2.Nf3' }] }] };
    const ok = await persistRepertoireToDisk();
    return { ok, keptInPatches: PATCHES.groups.some(g => g.id === 'priv_g'), notInData: !window.DATA.some(g => g.id === 'priv_g') };
  })()`);
  assert.strictEqual(repKeep.ok && repKeep.keptInPatches && repKeep.notInData, true, 'ys-bug-4 #1: multi-profile persistRepertoireToDisk must not bake private PATCHES.groups into window.DATA');

  // 3. P0 ys-bug-5 #1 + #7: flushNativeMirrorNow(force) + hydrateAndroidOriginAndSnapshot allowlist & per-profile restore
  const lsMap = new Map([
    ['reps.profiles.v1', JSON.stringify({ active: 'nara', list: [{ id: 'nara', name: 'Nara', preset: 'nara' }, { id: 'yatta', name: 'Yatta', preset: 'yatta' }] })],
    ['reps.p.nara.st', JSON.stringify({ sc_3d6: { state: 'review', reps: 3 } })]
  ]);
  const bridgeCalls = [];
  const winNat = {
    localStorage: {
      getItem: k => lsMap.has(k) ? lsMap.get(k) : null,
      setItem: (k, v) => {
        if (k === 'reps.p.nara.notes') throw new Error('quota');
        lsMap.set(String(k), String(v));
      },
      removeItem: k => lsMap.delete(k),
      clear: () => lsMap.clear(),
      key: i => [...lsMap.keys()][i] || null,
      get length() { return lsMap.size; }
    },
    location: { protocol: 'https:', hostname: 'appassets.androidplatform.net', href: 'https://appassets.androidplatform.net/index.html' },
    document: { hidden: false, head: makeEl('head', 'head'), body: makeEl('body', 'body'), documentElement: makeEl('html', 'html'), getElementById: () => makeEl('x'), createElement: t => makeEl('', t), addEventListener: () => {}, removeEventListener: () => {}, querySelector: () => null, querySelectorAll: () => [] },
    navigator: { userAgent: 'NodeVM' },
    addEventListener: () => {}, removeEventListener: () => {}, setTimeout: () => 1, clearTimeout: () => {}, setInterval: () => 1, clearInterval: () => {},
    AndroidBridge: {
      readLegacyOriginDump: () => JSON.stringify({ 'evil.key': 'bad', 'reps.p.nara.notes': 'n1', 'reps.p.nara.revlog': '[]' }),
      readAtomicSnapshot: () => JSON.stringify({ v: 29, kv: { 'reps.profiles.v1': '{}', 'reps.p.yatta.st': JSON.stringify({ it_main: { state: 'review', reps: 2 } }), 'reps.p.yatta.notes': '{"y":1}', 'reps.p.nara.notes': '{"stale":1}' } }),
      writeAtomicSnapshot: (p) => bridgeCalls.push(['normal', p]),
      writeAtomicSnapshotForce: (p) => bridgeCalls.push(['force', p])
    },
    console, Math, Date, JSON, Object, Array, Set, Map, RegExp, Error, Number, String, Boolean, Promise, encodeURIComponent, decodeURIComponent, escape, unescape, btoa, atob
  };
  winNat.window = winNat; winNat.self = winNat;
  const ctxNat = vm.createContext(winNat);
  for (const f of ['repertoire.js', 'chess.js', 'storage.js']) {
    vm.runInContext(fs.readFileSync(path.join(WWW, f), 'utf8'), ctxNat, { filename: f });
  }
  assert.strictEqual(lsMap.has('evil.key'), false, 'ys-bug-5 #7: legacy dump copy must allowlist reps.profiles.v1 / reps.p.*');
  assert.strictEqual(lsMap.get('__v29_origin_migrated'), undefined, 'ys-bug-5 #7: copy failure must not set __v29_origin_migrated=1');
  assert.strictEqual(lsMap.has('reps.p.yatta.st'), true, 'ys-bug-5 #1: missing yatta.st must hydrate from snapshot');
  assert.strictEqual(lsMap.has('reps.p.nara.notes'), false, 'ys-bug-5 #1: selective yatta restore must not resurrect nara secondary keys');
  vm.runInContext('flushNativeMirrorNow(true); flushNativeMirrorNow(false);', ctxNat);
  assert.strictEqual(bridgeCalls.length === 2 && bridgeCalls[0][0] === 'force' && bridgeCalls[1][0] === 'normal', true, 'flushNativeMirrorNow must route force=true to writeAtomicSnapshotForce');

  // 4. Cold-start SHOW_FIRST_LAUNCH (zero reps.profiles.v1 / reps.p.nara.* keys written even after timer flush, and switchProfile('yatta') leaves zero reps.p.nara.* keys)
  const coldEnv = createAppEnv({ storage: {} });
  coldEnv.flushAllTimers();
  const coldRes = coldEnv.eval(`(() => {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    return {
      showFirst: SHOW_FIRST_LAUNCH,
      keys,
      dirtyCount: DIRTY_STORE.size,
      pendingCount: DIRTY_PENDING_BY_PROFILE.size,
      posErrMigrated: POS_ERR._migrated,
      metaYatta: getProfilePresetMeta('yatta'),
      metaObj: getProfilePresetMeta({ id: 'custom', preset: 'yatta' }),
      yattaFocus: getProfilePresetMeta('yatta').focusGids
    };
  })()`);
  assert.strictEqual(coldRes.showFirst, true, 'cold start with empty storage must set SHOW_FIRST_LAUNCH=true');
  assert.strictEqual(coldRes.keys.length, 0, 'cold start must write zero localStorage keys even after timer flush (got ' + coldRes.keys.join(',') + ')');
  assert.strictEqual(coldRes.dirtyCount, 0, 'cold start must leave DIRTY_STORE empty');
  assert.strictEqual(coldRes.pendingCount, 0, 'cold start must leave DIRTY_PENDING_BY_PROFILE empty');
  assert.strictEqual(coldRes.posErrMigrated, 1, 'migrateLineWmToPosErr must still set POS_ERR._migrated=1 in memory');
  assert.deepStrictEqual(Array.from(coldRes.yattaFocus), [], 'PROFILE_PRESET_META.yatta.focusGids must be []');
  assert.strictEqual(coldRes.metaObj.defaultAdvTools, false, 'getProfilePresetMeta must resolve profile.preset');
  const coldYattaOk = coldEnv.eval(`switchProfile('yatta')`);
  coldEnv.flushAllTimers();
  const coldYattaKeys = coldEnv.eval(`(() => {
    const keys = [];
    for (let i = 0; i < localStorage.length; i++) keys.push(localStorage.key(i));
    return { pid: PROFILE_ID, naraKeys: keys.filter(k => k.startsWith('reps.p.nara.')), dirty: DIRTY_STORE.size };
  })()`);
  assert.strictEqual(coldYattaOk && coldYattaKeys.pid === 'yatta' && coldYattaKeys.naraKeys.length === 0 && coldYattaKeys.dirty === 0, true, 'cold start switchProfile(yatta) must leave zero reps.p.nara.* keys');

  // 5. SRS P1s + CP-1..CP-5
  const envSrs = createAppEnv();
  const srsRes = envSrs.eval(`(() => {
    const now = new Date(2026, 11, 20, 10, 0, 0).getTime();
    const l = ALL.find(isQueueLine);
    // CP-1: future sameDayAnchor + !wasDue partialTs + isReviewWarm before awaitingPartialConfirm
    ST[l.id] = { state: 'review', reps: 4, ivl: 6, S: 6, D: 5, ease: 2.5, due: now + 2 * DAY, lastRev: now - 2 * DAY, partialTs: now + 1000, prePartialD: 5, pendingS: 6, lapses: 0, s: 2, seen: 1 };
    const rFut = gradeAnki(l, 'good', { now });
    const cp1FutOk = rFut.sameDayRepeat === true && rFut.early === true;

    ST[l.id] = { state: 'review', reps: 4, ivl: 6, S: 6, D: 5, ease: 2.5, due: now - MIN, lastRev: now - 3 * DAY, partialTs: now - 2 * DAY, prePartialD: 5, pendingS: 7, learnTs: now - MIN, lapses: 0, s: 0, seen: 1 };
    const rWarmP = gradeAnki(l, 'partial', { now });
    const cp1WarmOk = rWarmP.warmup === true && ST[l.id].state === 'review' && ST[l.id].lapses === 0;

    // CP-2 (updated Phase 2): overdue extPending+partialTs resolves immediately; same-day preserves partialTs/prePartialD/pendingS/lastRev/s and sets due=snapToStudyDay(partialTs,1)
    const pTs = now - 2 * DAY;
    ST[l.id] = { state: 'review', extPending: 1, extFromPly: 4, reps: 4, ivl: 6, S: 6, D: 5, ease: 2.5, due: now - MIN, lastRev: pTs - DAY, partialTs: pTs, prePartialD: 4.5, pendingS: 7.2, lapses: 0, s: 2, seen: 1 };
    gradeAnki(l, 'good', { now });
    const cp2OverdueOk = !ST[l.id].extPending && !ST[l.id].partialTs && !ST[l.id].prePartialD && !ST[l.id].pendingS && ST[l.id].lastRev === now && ST[l.id].due >= nextStudyDayStart(now) && ST[l.id].s === 3;
    const pTsSame = now - MIN;
    ST[l.id] = { state: 'review', extPending: 1, extFromPly: 4, reps: 4, ivl: 6, S: 6, D: 5, ease: 2.5, due: now - 1000, lastRev: now - 2 * DAY, partialTs: pTsSame, prePartialD: 4.5, pendingS: 7.2, lapses: 0, s: 2, seen: 1 };
    gradeAnki(l, 'good', { now });
    const cp2ExtOk = cp2OverdueOk && !ST[l.id].extPending && ST[l.id].partialTs === pTsSame && ST[l.id].prePartialD === 4.5 && ST[l.id].pendingS === 7.2 && ST[l.id].due === snapToStudyDay(pTsSame, 1) && ST[l.id].s === 2;

    // ys-bug-2 #2: seedPosM uses pre-today sentinel (never now)
    POS_ERR = { 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq': { streak: 3, lastOk: 0, moves: {} } };
    POS_M = { 'rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq': { ok: 3, last: 0, bad: 0, S: 6 } };
    seedPosM();
    const sToday = studyDayStart(Date.now());
    const seedPreOk = POS_M['rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq'].last < sToday &&
      POS_M['rnbqkbnr/pppppppp/8/8/3P4/8/PPP1PPPP/RNBQKBNR b KQkq'].last < sToday;

    // ys-bug-2 #4: mergePosMInto strips mv on !c && aFailedLatest and handles both failedLatest
    const mpOut = mergePosMInto(
      { pkBoth: { ok: 2, last: 100, bad: 100, S: 0.4, mv: '12-28' } },
      { pkNew: { ok: 2, last: 100, bad: 100, S: 1.0, mv: '12-28' }, pkBoth: { ok: 3, last: 100, bad: 100, S: 2.0, mv: '12-20' } }
    );
    const mpOk = !mpOut.pkNew.mv && mpOut.pkBoth.ok === 0 && mpOut.pkBoth.S === 0.5 && !mpOut.pkBoth.mv;

    // CP-3: sanitizeDailyStat cleans snap v6 fields & disjointness
    const ds = sanitizeDailyStat({ day: '2026-12-20', snap: { v: 6, ids: ['a', 'a', '__proto__'], revIds: ['b', 'b'], newIds: ['a', 'n1', 'n1', 'constructor'], newAllow: -5, rolled: 'x', rolledRev: 3, rolledLearn: NaN } });
    const cp3SnapOk = JSON.stringify(ds.snap.ids) === '["a"]' && JSON.stringify(ds.snap.newIds) === '["n1"]' && ds.snap.newAllow === 0 && ds.snap.rolled === 0 && ds.snap.rolledRev === 3 && ds.snap.rolledLearn === 0;

    // ys-bug-2 #6: 4 AM warm-deferral not counted done at 03:55
    const t355 = new Date(2026, 11, 20, 3, 55, 0).getTime();
    ST = { [l.id]: { state: 'review', reps: 3, ivl: 5, S: 5, D: 5, ease: 2.5, due: t355 + 5 * MIN, learnTs: t355, lapses: 0, s: 1, seen: 1 } };
    DAILY_STAT = { day: localDayKey(new Date(t355)), streak: 0, lastGoalDay: '', bypassDay: '', bonusDay: '', bonusNew: 0, snap: { v: 6, ids: [l.id], revIds: [l.id], newIds: [], newAllow: 0, rolled: 0, rolledRev: 0, rolledLearn: 0 }, avgSec: 50 };
    const dp355 = dailyProgress(t355);
    const warm355Ok = dp355.done === 0 && dp355.left === 1;

    // ys-bug-2 #8: computeStructureStats ignores horizon for line outside input set
    const scLines = ALL.filter(x => x.gid === 'sc' && x.p && x.p.st);
    const tag = scLines[0].p.st;
    GAME_SCAN = { horizons: new Map([['h_ext', { lineId: 'nonexistent_line_id', struct: tag, scored: 0, scoreN: 5 }], ['h_ok', { lineId: scLines[0].id, struct: tag, scored: 2, scoreN: 2 }]]) };
    const stStats = computeStructureStats(scLines, now);
    const row = stStats.find(x => x.tag === tag);
    const structOk = !!row && row.scoreN === 2 && row.otbPct === 100;

    // ys-bug-2 #7: reviewPriority excludes terminal post-move key at l.keys[l.moves.length]
    const termPk = l.keys[l.moves.length];
    ST[l.id] = { state: 'review', reps: 3, ivl: 5, S: 5, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 6 * DAY, lapses: 0, s: 2, seen: 1 };
    GAME_SCAN = { lapseByLineId: new Map(), lapsePks: new Set(), hubGapPks: new Map(), gaps: new Map() };
    const basePri = reviewPriority(l, now);
    GAME_SCAN = { lapseByLineId: new Map(), lapsePks: new Set([termPk]), hubGapPks: new Map([[termPk, 3]]), gaps: new Map() };
    const termPri = reviewPriority(l, now);
    const termOk = Math.abs(termPri - basePri) < 1e-9;

    return { cp1FutOk, cp1WarmOk, cp2ExtOk, seedPreOk, mpOk, cp3SnapOk, warm355Ok, structOk, termOk };
  })()`);
  Object.entries(srsRes).forEach(([k, v]) => assert.strictEqual(v, true, 'SRS P1/CP failed: ' + k));

  // 6. Repertoire Manager P1s + ys-bug-4 #5, #8, #10 + Yatta pickNewLine/cross-profile REPS_V4
  const envRep = createAppEnv();
  const repRes = await envRep.eval(`(async () => {
    const now = Date.now();
    // ys-bug-1 #4 + #7: hasUnsafeKeyDeep, pack rejects k=p+t=core / non-string i / non-string p.st, validateAIPatch rejects update∩add & auto-coerces u.k=p
    const unsafeOk = hasUnsafeKeyDeep({ a: { toString: 1 } }) === true;
    const badPack1 = JSON.stringify({ type: 'nara-repertoire-pack', groups: [{ id: 'sc', name: 'Scotch', side: 'w', lines: [{ id: 'bp1', n: 'Bad', m: '1.e4 e5', k: 'p', t: 'core' }] }] });
    const badPack2 = JSON.stringify({ type: 'nara-repertoire-pack', groups: [{ id: 'sc', name: 'Scotch', side: 'w', lines: [{ id: 'bp2', n: 'Bad', m: '1.e4 e5', i: 123 }] }] });
    const badPack3 = JSON.stringify({ type: 'nara-repertoire-pack', groups: [{ id: 'sc', name: 'Scotch', side: 'w', lines: [{ id: 'bp3', n: 'Bad', m: '1.e4 e5', p: { st: 42 } }] }] });
    let rej1 = false, rej2 = false, rej3 = false;
    try { await importRepertoirePack(badPack1); } catch(e) { rej1 = true; }
    try { await importRepertoirePack(badPack2); } catch(e) { rej2 = true; }
    try { await importRepertoirePack(badPack3); } catch(e) { rej3 = true; }
    const exId = ALL.find(l => l.gid === 'sc' && l.t === 'core').id;
    const vUpdAdd = validateAIPatch(JSON.stringify({ update: [{ id: exId, n: 'Upd' }], add: [{ id: exId, gid: 'sc', n: 'Add', m: '1.e4 e5' }] }));
    const updAddErr = vUpdAdd.errs.some(e => e.includes('update'));
    const vCoerce = validateAIPatch(JSON.stringify({ update: [{ id: exId, k: 'p' }] }));
    const coerceOk = !vCoerce.errs.length && vCoerce.patch.update[0].t === 'trap';

    // ys-bug-1 #5: isLiveSpotResolvedAfter blocks ST.lastRev bypass on newer pm failure/mismatch
    const scL = ALL.find(l => l.gid === 'sc' && l.keys && l.moves);
    const pk0 = scL.keys[0];
    POS_ERR = { [pk0]: { streak: 0, lastOk: 0, moves: { bad: { last: 'NaN' } } } };
    POS_M = { [pk0]: { ok: 0, last: now - 1000, bad: now - 500, S: 0, mv: '0-1' } };
    ST[scL.id] = { state: 'review', reps: 4, ivl: 6, S: 6, D: 5, due: now + DAY, lastRev: now - 600, s: 2, seen: 1 };
    const spotBlocked = isLiveSpotResolvedAfter(pk0, now - 5000, [scL]) === false;

    // ys-bug-4 #5: mergeMaps drops extPending when merged.state !== 'review'
    const mm = mergeMaps(
      { k1: { state: 'review', extPending: 1, extFromPly: 4, reps: 2, ivl: 3, lastRev: 100, modTs: 100 } },
      { k1: { state: 'learning', reps: 3, ivl: 0.01, due: 200, modTs: 200 } }
    );
    const mmOk = !mm.k1.extPending && !mm.k1.extFromPly;

    // ys-bug-4 #8: parsePrefsObj rejects non-number strings for maxRevDay & anki.fsrsRet
    const pp = parsePrefsObj({ maxRevDay: '20', anki: { fsrsRet: '0.85' } });
    const ppOk = pp.maxRevDay === undefined && pp.anki.fsrsRet === ANKI_DEFAULTS.fsrsRet;

    // ys-bug-4 #10: buildSiblingContrast gives 0 false structDiffers on empty/missing p
    PATCHES.groups.push({
      id: 'pl_t', name: 'PLess', side: 'w',
      lines: [
        { id: 'pl_1', n: 'L1', m: '1.e4 e5 2.Nf3 Nc6 3.Bc4', k: '', t: 'core', i: 'goal1', p: {} },
        { id: 'pl_2', n: 'L2', m: '1.e4 d5 2.exd5 Qxd5', k: '', t: 'core', i: 'goal2' }
      ]
    });
    rebuildRepertoire();
    const plG = allGroups().find(g => g.id === 'pl_t');
    const cPl = buildSiblingContrast(plG.ok[0].keys[1], 'w', null, null, { lines: plG.ok });
    const side1 = cPl && (cPl.a.line.id === 'pl_1' ? cPl.a : (cPl.b.line.id === 'pl_1' ? cPl.b : null));
    const noFalseDiff = !!cPl && cPl.structDiffers === false && !!side1 && side1.plan === null && side1.fallbackNote === 'goal1';
    PATCHES.groups.pop();
    rebuildRepertoire();

    // ys-bug-3 #10: startLine clears S.lesson unless keepLesson
    S.lesson = { readOnly: true };
    startLine(true);
    const clearedLesson = S.lesson === null;

    // ys-bug-3 #6: urgent unseen gid beats focusStreak and recNew/recAny inside active color pool (Yatta: it vs focused si)
    S.activeGids = PROFILE_PRESETS.yatta.slice();
    S.focusGids = ['si'];
    S.newRot = { lastSide: 'b', focusStreak: { w: 0, b: 0 }, recentNewGids: ['it'], lastLineId: '' };
    const itL = ALL.find(l => l.gid === 'it' && isQueueLine(l));
    const siL = ALL.find(l => l.gid === 'si' && isQueueLine(l));
    GAME_SCAN = { unseenByLineId: new Map([[itL.id, { urgent: true, score: 5.0 }]]) };
    ST = {};
    const pickedUrg = pickNewLine([siL, itL], true, now);
    const urgOk = !!pickedUrg && pickedUrg.gid === 'it';

    // ys-bug-3 #2: Due Now must NOT auto-switch into extra line ph_3nc6
    S.activeGids = PROFILE_PRESETS.nara.slice();
    S.focusGids = ['sc', 'dr'];
    rebuildRepertoire(); buildTabs();
    const lScD = ALL.find(l => l.id === 'sc_3d6');
    const lPhD = ALL.find(l => l.id === 'ph_3nc6');
    ST[lPhD.id] = { state: 'review', reps: 4, ivl: 10, S: 10, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 11*DAY, lapses: 0, s: 2, seen: 1 };
    S.tab = 0; S.filt = 'core'; S.struct = 'all'; S.mode = 'drill'; S.sel = 'random'; S.hideName = false; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.done = false; S.graded = false;
    S.line = lScD; S.ply = 6; S.pos = startPos();
    for (let p = 0; p < 6; p++) S.pos = makeMove(S.pos, lScD.moves[p]);
    attemptMove(lPhD.moves[6].from, lPhD.moves[6].to, lPhD.moves[6].promo);
    const dueBlocksExtraSwitch = S.line.id === lScD.id;

    // ys-bug-3 #3: !alt.transposed auto-switch preserves runUndo.posM/posErr/addedTodayAuto & switching move think time
    PATCHES.added.push({ id: 'br_sw_a', gid: 'sc', n: 'Sw A', m: '1.e4 e5 2.Nf3 Nc6 3.h3 Bc5 4.a3 Nf6', t: 'core' });
    PATCHES.added.push({ id: 'br_sw_b', gid: 'sc', n: 'Sw B', m: '1.e4 e5 2.Nf3 Nc6 3.h3 Bc5 4.b4 Bxb4', t: 'extra' });
    rebuildRepertoire(); buildTabs();
    const swA = ALL.find(l => l.id === 'br_sw_a'), swB = ALL.find(l => l.id === 'br_sw_b');
    ST[swB.id] = { state: 'review', reps: 4, ivl: 10, S: 10, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 11*DAY, lapses: 0, s: 2, seen: 1 };
    S.tab = TABS.length - 1; S.filt = 'all'; S.struct = 'all'; S.mode = 'drill'; S.sel = 'random'; S.hideName = false; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.done = false; S.graded = false;
    S.line = swA; S.ply = 6; S.pos = startPos();
    for (let p = 0; p < 6; p++) S.pos = makeMove(S.pos, swA.moves[p]);
    S.moveT0 = now - 2500; S.movePausedMs = 0; S.moveHiddenAt = 0; S.moveTimes = []; S.plyTimeRecorded = new Set();
    S.runUndo = { lineId: swA.id, posM: new Map([['k_keep', { ok: 1 }]]), posErr: new Map([['e_keep', { cnt: 1 }]]), pm: new Map([['pm_drop', 1]]), addedTodayAuto: new Set(['a_keep']), stExisted: true };
    attemptMove(swB.moves[6].from, swB.moves[6].to, swB.moves[6].promo);
    const mt6 = (S.moveTimes || []).find(t => t.ply === 6);
    const branchUndoOk = S.line.id === swB.id && S.runUndo.posM.has('k_keep') && S.runUndo.posErr.has('e_keep') && S.runUndo.addedTodayAuto.has('a_keep') && !S.runUndo.pm.has('pm_drop') && !!mt6 && mt6.san === swB.sans[6] && S.plyTimeRecorded.has(6);
    PATCHES.added = PATCHES.added.filter(x => x.id !== 'br_sw_a' && x.id !== 'br_sw_b');
    rebuildRepertoire(); buildTabs();

    // applyProfilePreset confirmOnTiers cancel/accept
    PROFILE_TIERS = { it_main: 'extra' };
    const origCPre = window.confirm;
    window.confirm = () => false;
    const preCanceled = applyProfilePreset('yatta', { resetTiers: 'preset', confirmOnTiers: true }) === false && PROFILE_TIERS.it_main === 'extra';
    window.confirm = () => true;
    const preAccepted = applyProfilePreset('yatta', { resetTiers: 'preset', confirmOnTiers: true }) === true && Object.keys(PROFILE_TIERS).length === 0 && S.focusGids.length === 0;
    window.confirm = origCPre;
    const presetOk = preCanceled && preAccepted;

    // Cross-profile REPS_V4 import: cancel leaves untouched; confirm keeps activeGids/focusGids/tiers/advTools/theme
    applyProfilePreset('nara', { resetTiers: 'keep' });
    const naraRaw = encodeSave();
    PROFILE_ID = 'yatta';
    PROFILES.active = 'yatta';
    S.activeGids = PROFILE_PRESETS.yatta.slice();
    S.focusGids = [];
    S.advTools = false;
    S.theme = 2;
    PROFILE_TIERS = { it_main: 'extra' };
    ST = {};
    const origC = window.confirm;
    window.confirm = () => false;
    const cancelImp = await applySavePayload(naraRaw);
    window.confirm = () => true;
    const okImp = await applySavePayload(naraRaw);
    window.confirm = origC;
    const crossOk = cancelImp === false && okImp === true &&
      JSON.stringify(S.activeGids) === JSON.stringify(PROFILE_PRESETS.yatta) &&
      S.focusGids.length === 0 && S.advTools === false && S.theme === 2 &&
      PROFILE_TIERS.it_main === 'extra';

    return { unsafeOk, rej1, rej2, rej3, updAddErr, coerceOk, spotBlocked, mmOk, ppOk, noFalseDiff, clearedLesson, urgOk, dueBlocksExtraSwitch, branchUndoOk, presetOk, crossOk };
  })()`);
  Object.entries(repRes).forEach(([k, v]) => assert.strictEqual(v, true, 'Rep/Storage/Drill/Yatta check failed: ' + k));
});

test('Phase 2 F1: overdue partialTs+extPending, 4AM warm-deferral, auto-switch pm/transposed, capped-day copy, full cross-profile prefs, Curveball sentinel/timers/exit, yatta_starter & round_yatta', async () => {
  const env = createAppEnv();
  const res = await env.eval(`(async () => {
    // 1. Overdue partialTs + extPending (good & hard) + same-day / clock-skew guard
    const l1 = ALL.find(x => x.gid === 'sc' && x.t === 'core');
    const day1 = new Date(2026, 11, 20, 12, 0, 0).getTime();
    const day1Later = day1 + 2 * 3600000;
    const day3 = new Date(2026, 11, 22, 12, 0, 0).getTime();
    const baseExtPartial = (due, pTs) => ({
      state: 'review', reps: 4, ivl: 5, S: 5, D: 5, ease: 2.5,
      due, lastRev: day1 - 6 * DAY, partialTs: pTs, prePartialD: 5, pendingS: 6,
      extPending: 1, extFromPly: 4, lapses: 0, s: 0, seen: 1
    });
    ST[l1.id] = baseExtPartial(snapToStudyDay(day1, 1), day1);
    const rGoodOverdue = gradeAnki(l1, 'good', { now: day3 });
    const extPartialGoodOverdueOk = !rGoodOverdue.extPending && !rGoodOverdue.partialTs &&
      !rGoodOverdue.prePartialD && !rGoodOverdue.pendingS && !rGoodOverdue.partialConfirm &&
      rGoodOverdue.lastRev === day3 && rGoodOverdue.due >= nextStudyDayStart(day3);
    ST[l1.id] = baseExtPartial(snapToStudyDay(day1, 1), day1);
    const rHardOverdue = gradeAnki(l1, 'hard', { now: day3 });
    const extPartialHardOverdueOk = !rHardOverdue.extPending && !rHardOverdue.partialTs &&
      !rHardOverdue.prePartialD && !rHardOverdue.pendingS && !rHardOverdue.partialConfirm &&
      rHardOverdue.lastRev === day3 && rHardOverdue.due >= nextStudyDayStart(day3);
    const pDay1Due = snapToStudyDay(day1, 1);
    ST[l1.id] = baseExtPartial(day1Later - MIN, day1);
    const rSameDayGood = gradeAnki(l1, 'good', { now: day1Later });
    ST[l1.id] = baseExtPartial(day1Later - MIN, day1);
    const rSameDayHard = gradeAnki(l1, 'hard', { now: day1Later });
    const extPartialSameDayOk = !rSameDayGood.extPending && rSameDayGood.partialTs === day1 &&
      rSameDayGood.due === pDay1Due && rSameDayGood.due > day1Later &&
      !rSameDayHard.extPending && rSameDayHard.partialTs === day1 &&
      rSameDayHard.due === pDay1Due && rSameDayHard.due > day1Later;
    const skewDue = Math.max(snapToStudyDay(day3, 1), snapToStudyDay(day1, 1));
    ST[l1.id] = baseExtPartial(day1 - MIN, day3);
    const rSkew = gradeAnki(l1, 'good', { now: day1 });
    const extPartialSkewOk = rSkew.partialTs === day3 && rSkew.due === skewDue && rSkew.due > day1;

    // 2. 4 AM warm-deferral (03:58 -> due = 04:03) retained in DAILY_STAT.snap.ids
    const t358 = new Date(2026, 11, 20, 3, 58, 0).getTime();
    const t359 = t358 + MIN;
    const t403 = t358 + 5 * MIN;
    ST = { [l1.id]: { state: 'review', reps: 3, ivl: 5, S: 5, D: 5, ease: 2.5, due: t403, learnTs: t358, lapses: 0, s: 1, seen: 1 } };
    DAILY_STAT = {
      day: localDayKey(new Date(t358)), streak: 0, lastGoalDay: '', bypassDay: '', bonusDay: '', bonusNew: 0,
      snap: { v: 6, ids: [l1.id], revIds: [l1.id], newIds: [], newAllow: 0, rolled: 0, rolledRev: 0, rolledLearn: 0 }, avgSec: 50
    };
    refreshDailySnap(t359);
    const warmSnapRetainOk = isWarmDeferredReview(ST[l1.id], t359) && DAILY_STAT.snap && DAILY_STAT.snap.ids.includes(l1.id);

    // 3. canAutoSwitch: early trunk miss restores ST[lineA].pm & transfers to lineB (+ rollback); dirty blocks transposed; clean transposed preserves prevUndo.posM
    const now = Date.now();
    PATCHES.added.push({ id: 'f1_sw_a', gid: 'sc', n: 'F1 Sw A', m: '1.e4 e5 2.Nf3 Nc6 3.h3 Bc5 4.a3 Nf6', t: 'core' });
    PATCHES.added.push({ id: 'f1_sw_b', gid: 'sc', n: 'F1 Sw B', m: '1.e4 e5 2.Nf3 Nc6 3.h3 Bc5 4.b4 Bxb4', t: 'extra' });
    PATCHES.added.push({ id: 'f1_tr_a', gid: 'sc', n: 'F1 Tr A', m: '1.e4 e5 2.Nf3 Nc6 3.h3 Bc5 4.d3 Nf6', t: 'extra' });
    PATCHES.added.push({ id: 'f1_tr_b', gid: 'sc', n: 'F1 Tr B', m: '1.e4 e5 2.h3 Bc5 3.Nf3 Nc6 4.a4 Nf6', t: 'extra' });
    rebuildRepertoire(); buildTabs();
    const swA = ALL.find(x => x.id === 'f1_sw_a'), swB = ALL.find(x => x.id === 'f1_sw_b');
    const trA = ALL.find(x => x.id === 'f1_tr_a'), trB = ALL.find(x => x.id === 'f1_tr_b');
    ST[swA.id] = { state: 'review', reps: 4, ivl: 10, S: 10, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 11*DAY, lapses: 0, s: 2, seen: 1, pm: { 2: 3 } };
    ST[swB.id] = { state: 'review', reps: 4, ivl: 10, S: 10, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 11*DAY, lapses: 0, s: 2, seen: 1 };
    S.tab = TABS.length - 1; S.filt = 'all'; S.struct = 'all'; S.mode = 'drill'; S.sel = 'random'; S.hideName = false; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.done = false; S.graded = false;
    S.line = swA; S.ply = 6; S.pos = startPos();
    for (let p = 0; p < 6; p++) S.pos = makeMove(S.pos, swA.moves[p]);
    S.plyMissed = new Set([2]); S.plyFailCnt = { 2: 2 }; S.mistakes = 1; S.usedHint = false;
    S.runUndo = { lineId: swA.id, posM: new Map([['k_m', { ok: 1 }]]), posErr: new Map(), pm: new Map([['2', 1]]), addedTodayAuto: new Set(), stExisted: true };
    attemptMove(swB.moves[6].from, swB.moves[6].to, swB.moves[6].promo);
    const pmTransferredOk = S.line.id === swB.id && ST[swA.id].pm[2] === 1 && ST[swB.id].pm[2] === 2 && S.runUndo.lineId === swB.id && S.runUndo.pm.get('2') === null;
    rollbackRunUndo();
    const pmRollbackOk = !ST[swB.id].pm;

    ST[trA.id] = { state: 'review', reps: 4, ivl: 10, S: 10, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 11*DAY, lapses: 0, s: 2, seen: 1 };
    ST[trB.id] = { state: 'review', reps: 4, ivl: 10, S: 10, D: 5, ease: 2.5, due: now - DAY, lastRev: now - 11*DAY, lapses: 0, s: 2, seen: 1 };
    S.line = trA; S.ply = 6; S.pos = startPos();
    for (let p = 0; p < 6; p++) S.pos = makeMove(S.pos, trA.moves[p]);
    const trAltCheck = altLine(trB.moves[6]);
    const trIsRealTransposed = !!trAltCheck && trAltCheck.line.id === trB.id && trAltCheck.transposed === true;
    S.done = false; S.graded = false; S.plyMissed = new Set([0]); S.mistakes = 1; S.usedHint = false;
    S.runUndo = { lineId: trA.id, posM: new Map([['tr_k', { ok: 1 }]]), posErr: new Map(), pm: new Map(), addedTodayAuto: new Set(), stExisted: true };
    attemptMove(trB.moves[6].from, trB.moves[6].to, trB.moves[6].promo);
    const dirtyBlocksTrOk = trIsRealTransposed && S.line.id === trA.id;
    // Now clean transposed switches and preserves prevUndo.posM
    S.line = trA; S.ply = 6; S.pos = startPos();
    for (let p = 0; p < 6; p++) S.pos = makeMove(S.pos, trA.moves[p]);
    S.done = false; S.graded = false; S.plyMissed = new Set(); S.plyHinted = new Set(); S.mistakes = 0; S.usedHint = false;
    S.runUndo = { lineId: trA.id, posM: new Map([['tr_k', { ok: 1 }]]), posErr: new Map(), pm: new Map(), addedTodayAuto: new Set(), stExisted: true };
    attemptMove(trB.moves[6].from, trB.moves[6].to, trB.moves[6].promo);
    const cleanTrOk = trIsRealTransposed && S.line.id === trB.id && S.runUndo.posM.has('tr_k');
    PATCHES.added = PATCHES.added.filter(x => !x.id.startsWith('f1_'));
    rebuildRepertoire(); buildTabs();

    // 4. Capped-day empty-state copy (new_cap and budget_cap vs empty custom group)
    S.filt = 'core'; S.struct = 'all'; S.mode = 'drill'; S.sel = 'random'; S.spotDrill = false;
    S.activeGids = ['sc'];
    PATCHES.groups.push({ id: 'f1_empty', name: 'EmptyG', side: 'w', lines: [] });
    rebuildRepertoire(); buildTabs();
    ST = {};
    const setNewDayCnt = (cnt, ts) => {
      pendingNewDayByProfile.delete(PROFILE_ID);
      localStorage.setItem(pKey('newDay'), JSON.stringify({ date: localDayKey(new Date(ts)), count: cnt }));
    };
    const scTab = TABS.findIndex(t => t.gid === 'sc');
    const emptyTab = TABS.findIndex(t => t.gid === 'f1_empty');
    S.tab = scTab;
    setNewDayCnt(effectiveNewCap(now), now);
    startLine(true);
    const newCapMsg = $('msg').textContent;
    const newCapCopyOk = newCapMsg.includes('Daily new-line cap reached');
    S.tab = 0; S.budgetMin = 1;
    STUDY_TIME = { totalSec: 600, days: { [localDayKey(new Date(now))]: 600 } };
    DAILY_STAT.snap = null;
    setNewDayCnt(0, now);
    startLine(true);
    const budgetMsg = $('msg').textContent;
    const budgetCapCopyOk = budgetMsg.includes("Today's study time goal is reached");
    S.tab = emptyTab; S.budgetMin = 0;
    startLine(true);
    const emptyMsg = $('msg').textContent;
    const emptyTabCopyOk = emptyMsg.includes('No lines in this tab yet');
    PATCHES.groups = PATCHES.groups.filter(g => g.id !== 'f1_empty');
    rebuildRepertoire(); buildTabs();

    // 5. Full cross-profile REPS_V4 import isolation
    PROFILE_ID = 'nara'; PROFILES.active = 'nara';
    S.anki = Object.assign({}, ANKI_DEFAULTS, { fsrsRet: 0.93 });
    S.budgetMin = 30; S.maxRevDay = 40; S.sparDiff = 1800; S.hideName = true; S.autoNext = true; S.haptics = false;
    S.activeGids = PROFILE_PRESETS.nara.slice(); S.focusGids = ['sc', 'dr']; S.advTools = true; S.theme = 1;
    const naraFull = encodeSave();
    PROFILE_ID = 'yatta'; PROFILES.active = 'yatta';
    S.anki = Object.assign({}, ANKI_DEFAULTS, { fsrsRet: 0.85 });
    S.budgetMin = 10; S.maxRevDay = 15; S.sparDiff = 1100; S.hideName = false; S.autoNext = false; S.haptics = true;
    S.activeGids = PROFILE_PRESETS.yatta.slice(); S.focusGids = []; S.advTools = false; S.theme = 2;
    PROFILE_TIERS = { it_main: 'extra' };
    const origC = window.confirm; window.confirm = () => true;
    const impFullOk = await applySavePayload(naraFull);
    window.confirm = origC;
    const crossIsoOk = impFullOk === true &&
      S.anki.fsrsRet === 0.85 && S.budgetMin === 10 && S.maxRevDay === 15 && S.sparDiff === 1100 &&
      S.hideName === false && S.autoNext === false && S.haptics === true &&
      JSON.stringify(S.activeGids) === JSON.stringify(PROFILE_PRESETS.yatta) &&
      S.focusGids.length === 0 && S.advTools === false && S.theme === 2 &&
      PROFILE_TIERS.it_main === 'extra';

    // 6. Curveball cbBestCp -9999 sentinel, cbOppTimerId defer/re-arm, early exitWorkout commit
    const origSetTimeout = window.setTimeout;
    const origClearTimeout = window.clearTimeout;
    const origVisDesc = Object.getOwnPropertyDescriptor(document, 'visibilityState');
    const origProto = location.protocol;
    const origSf = window.STOCKFISH;
    let nextTid = 50000;
    const cbTimers = new Map();
    let visState = 'visible';
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => visState });
    window.setTimeout = (fn, ms) => { const id = nextTid++; cbTimers.set(id, { id, fn, ms }); return id; };
    window.clearTimeout = (id) => { cbTimers.delete(id); };
    location.protocol = 'file:';
    let cbSentinelOk = false, cbTimerDeferOk = false, cbExitCommitOk = false;
    try {
      WORKOUT_REC = defaultWorkoutRec();
      const unavailW = { total: 3, cleared: 3, pbNew: false, cb: { held: true, evalSource: 'unavailable', deltaCp: null } };
      commitCurveballRec(unavailW);
      const step1Ok = WORKOUT_REC.cbRuns === 1 && WORKOUT_REC.cbHeldBest === 3 && WORKOUT_REC.cbBestCp === -9999 && hasCurveballCpPb(WORKOUT_REC) === false;
      const sfW = { total: 3, cleared: 2, pbNew: false, cb: { held: true, evalSource: 'stockfish', deltaCp: -25 } };
      commitCurveballRec(sfW);
      const step2Ok = WORKOUT_REC.cbRuns === 2 && WORKOUT_REC.cbHeldBest === 3 && WORKOUT_REC.cbBestCp === -25 && hasCurveballCpPb(WORKOUT_REC) === true && sfW.pbNew === true;
      cbSentinelOk = step1Ok && step2Ok;

      // cbOppTimerId defers while waitingEvalBefore && SF_CB_JOB, re-arms on evalBefore completion and on hidden
      let fireEvalBefore = null;
      window.STOCKFISH = () => {
        const api = { onmessage: null };
        api.postMessage = (cmd) => {
          if (cmd === 'isready' && api.onmessage) api.onmessage('readyok');
          if (cmd.startsWith('go ') && api.onmessage) {
            fireEvalBefore = () => {
              const cur = sbCurrentPos();
              const lm = pickCurveballFallbackOppMove(cur);
              const u = lm ? (sqNameOf(lm.from) + sqNameOf(lm.to) + (lm.promo ? lm.promo.toLowerCase() : '')) : 'e2e4';
              api.onmessage('info depth 8 multipv 1 score cp 20 pv ' + u);
              api.onmessage('bestmove ' + u);
            };
          }
        };
        return api;
      };
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_CB_JOB = null;
      cbTimers.clear();
      startWorkout('curveball', { source: 'trap', targetPlies: 3, sfTimeoutMs: 500 });
      const wo = S.workout;
      // Case A: real evalBefore job sets waitingEvalBefore && SF_CB_JOB -> playing user move leaves cbOppTimerId === 0
      const userMv = pickCurveballFallbackOppMove(sbCurrentPos());
      if (userMv) sbPlayMove(userMv);
      const blockedWhileJob = wo.cb.waitingEvalBefore === true && !!SF_CB_JOB && wo.cbOppTimerId === 0 && !!fireEvalBefore;
      // Completing evalBefore clears waitingEvalBefore and automatically re-arms cbOppTimerId on opponent's turn
      if (fireEvalBefore) fireEvalBefore();
      const rearmedOnDone = wo.cb.waitingEvalBefore === false && wo.cbOppTimerId !== 0;
      // Case B: when visibilityState === 'hidden' (with no modal open), firing timer re-arms instead of playing
      $('profileModal').style.display = 'none';
      const plyBeforeHidden = S.sbPly;
      visState = 'hidden';
      const tHid = wo.cbOppTimerId;
      const entryHid = cbTimers.get(tHid);
      if (entryHid) entryHid.fn();
      const deferredWhenHidden = S.sbPly === plyBeforeHidden && wo.cbOppTimerId !== 0 && wo.cbOppTimerId !== tHid;
      // Case C: when visible (and no modal open) & !SF_CB_JOB, firing timer plays opponent move
      visState = 'visible';
      const entryVis = cbTimers.get(wo.cbOppTimerId);
      if (entryVis) entryVis.fn();
      const playedWhenVisible = S.sbPly > plyBeforeHidden;
      cbTimerDeferOk = blockedWhileJob && rearmedOnDone && deferredWhenHidden && playedWhenVisible;
      exitWorkout(true);

      // Early exitWorkout() on w.over && w.cb.waitingEval commits run as unavailable
      WORKOUT_REC = defaultWorkoutRec();
      SF_LOAD_FAILED = false; SF_CB_JOB = null;
      startWorkout('curveball', { source: 'trap', targetPlies: 3, sfTimeoutMs: 500 });
      S.workout.cb.evalBefore = 0;
      S.workout.cb.userMoves = ['a3', 'b3', 'c3'];
      S.workout.cb.matDeltaCp = 0;
      finishCurveballRound();
      const pendingBeforeExit = S.workout.over === true && S.workout.cb.waitingEval === true && WORKOUT_REC.cbRuns === 0;
      exitWorkout(true);
      cbExitCommitOk = pendingBeforeExit && WORKOUT_REC.cbRuns === 1 && WORKOUT_REC.cbHeldBest === 3 &&
        WORKOUT_REC.cbBestCp === -9999 && hasCurveballCpPb(WORKOUT_REC) === false;
    } finally {
      location.protocol = origProto;
      if (origSf !== undefined) window.STOCKFISH = origSf; else delete window.STOCKFISH;
      SF_WORKER = null; SF_LOAD_FAILED = false; SF_INLINE_LOADING = false; SF_CB_JOB = null;
      window.setTimeout = origSetTimeout;
      window.clearTimeout = origClearTimeout;
      if (origVisDesc) Object.defineProperty(document, 'visibilityState', origVisDesc);
      else delete document.visibilityState;
    }

    // 7. yatta_starter preset, yatta focusGids untouched, applyRoundOutOpenings(), core_only preserves extra/alt as off
    PROFILE_TIERS = {};
    const yattaFocusUntouched = Array.isArray(PROFILE_PRESET_META.yatta.focusGids) && PROFILE_PRESET_META.yatta.focusGids.length === 0;
    const ysOk = applyProfilePreset('yatta_starter', { resetTiers: 'preset' });
    rebuildRepertoire();
    const ysActCore = ALL.filter(l => isActiveLine(l) && tierOf(l) === 'core');
    const ysW = ysActCore.filter(l => l.side === 'w').length;
    const ysB = ysActCore.filter(l => l.side === 'b').length;
    const ysDrCore = ALL.filter(l => l.gid === 'dr' && tierOf(l) === 'core');
    const ysDrExtra = ALL.filter(l => l.gid === 'dr' && (l.t || (l.k === 'p' ? 'trap' : 'core')) === 'core' && tierOf(l) === 'extra');
    const ysHasYug = ['dr_yug_9bc4_11kb1', 'dr_yug_9ooo_10nxc6_exd5', 'dr_yug_9g4_10ooo'].every(id => ysDrCore.some(l => l.id === id));
    const ysConflicts = findActiveConflicts().conflicts.length;
    const yattaStarterOk = ysOk && yattaFocusUntouched && ysActCore.length === 148 && ysW === 95 && ysB === 53 &&
      ysDrCore.length === 33 && ysDrExtra.length === 52 && ysHasYug && ysConflicts === 0;

    const addedGids = applyRoundOutOpenings();
    rebuildRepertoire();
    const roundConflicts = findActiveConflicts().conflicts.length;
    const roundAgain = applyRoundOutOpenings();
    const roundOutOk = JSON.stringify(addedGids) === JSON.stringify(['pe', 'ph', 'ot', 'ret']) &&
      roundConflicts === 0 && roundAgain.length === 0;

    // Test core_only button preserves extra & alt demotions as off
    PROFILE_TIERS['eng_2nc3_d5'] = 'alt';
    const repPresetsEl = $('repPresets');
    const origRepQsa = repPresetsEl.querySelectorAll;
    const coreOnlyBtn = { dataset: { rp: 'core_only' }, onclick: null };
    repPresetsEl.querySelectorAll = (sel) => sel === '[data-rp]' ? [coreOnlyBtn] : [];
    let coreOnlyPreservesOk = false;
    try {
      renderRepCustomizer();
      const hasBtns = (repPresetsEl.innerHTML || '').includes('data-rp="yatta_starter"') && (repPresetsEl.innerHTML || '').includes('data-rp="round_yatta"');
      if (coreOnlyBtn.onclick) coreOnlyBtn.onclick();
      const sampleDrExtraId = ysDrExtra[0].id;
      coreOnlyPreservesOk = hasBtns && PROFILE_TIERS[sampleDrExtraId] === 'off' && PROFILE_TIERS['eng_2nc3_d5'] === 'off';
    } finally {
      repPresetsEl.querySelectorAll = origRepQsa;
    }

    return {
      extPartialGoodOverdueOk, extPartialHardOverdueOk, extPartialSameDayOk, extPartialSkewOk,
      warmSnapRetainOk, pmTransferredOk, pmRollbackOk, dirtyBlocksTrOk, cleanTrOk,
      newCapCopyOk, budgetCapCopyOk, emptyTabCopyOk, crossIsoOk,
      cbSentinelOk, cbTimerDeferOk, cbExitCommitOk,
      yattaStarterOk, roundOutOk, coreOnlyPreservesOk
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Phase 2 F1 failed: ' + k));
});

test('Phase 3 Step 2 JVM: StreakWidgetProvider DST-safe 4 AM rollover, decay, amber window & CSP api.chess.com', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'or_widget_test_'));
  try {
    const driverPath = path.join(tmpDir, 'WidgetDriver.java');
    const driverSrc = `package com.nara.openingreps;

import java.util.Calendar;

public class WidgetDriver {
    private static void check(boolean cond, String msg) {
        if (!cond) throw new AssertionError("FAILED: " + msg);
    }
    private static long localMs(int y, int m1, int d, int h, int min) {
        Calendar c = Calendar.getInstance();
        c.clear();
        c.set(y, m1 - 1, d, h, min, 0);
        return c.getTimeInMillis();
    }
    public static void main(String[] args) {
        check(MainActivity.APP_CSP.contains("https://api.chess.com"), "CSP must include api.chess.com");
        check(MainActivity.APP_CSP.contains("connect-src 'self' https://lichess.org"), "CSP must keep lichess.org");

        long t0359 = localMs(2026, 12, 31, 3, 59);
        long t0400 = localMs(2026, 12, 31, 4, 0);
        check("2026-12-30".equals(StreakWidgetProvider.formatOperationalYmd(t0359)), "03:59 -> prev day");
        check("2026-12-29".equals(StreakWidgetProvider.formatPrevOperationalYmd(t0359)), "03:59 prev -> Dec 29");
        check("2026-12-31".equals(StreakWidgetProvider.formatOperationalYmd(t0400)), "04:00 -> Dec 31");
        check("2026-12-30".equals(StreakWidgetProvider.formatPrevOperationalYmd(t0400)), "04:00 prev -> Dec 30");

        // Effective streak: locked today, yesterday, or 2-day decay
        check(StreakWidgetProvider.computeEffectiveStreak(7, "2026-12-31", t0400) == 7, "locked today keeps 7");
        check(StreakWidgetProvider.computeEffectiveStreak(7, "2026-12-30", t0400) == 7, "locked yesterday keeps 7");
        check(StreakWidgetProvider.computeEffectiveStreak(7, "2026-12-29", t0400) == 0, "2-day gap decays to 0");
        check(StreakWidgetProvider.computeEffectiveStreak(7, "", t0400) == 0, "empty decays to 0");
        check(StreakWidgetProvider.computeEffectiveStreak(-2, "2026-12-31", t0400) == 0, "negative clamped to 0");

        // Amber danger window boundaries (18:00..03:59)
        check(!StreakWidgetProvider.isInAmberDangerWindow(17), "17:59 not amber");
        check(StreakWidgetProvider.isInAmberDangerWindow(18), "18:00 amber");
        check(StreakWidgetProvider.isInAmberDangerWindow(23), "23:00 amber");
        check(StreakWidgetProvider.isInAmberDangerWindow(3), "03:59 amber");
        check(!StreakWidgetProvider.isInAmberDangerWindow(4), "04:00 not amber");
        check(!StreakWidgetProvider.isInAmberDangerWindow(12), "12:00 not amber");
        System.out.println("WIDGET_JVM_OK");
    }
}
`;
    fs.writeFileSync(driverPath, driverSrc, 'utf8');
    const { classesDir, androidJar } = ensureMainActivityCompiled();
    execFileSync('javac', ['-cp', `${classesDir}:${androidJar}`, '-d', tmpDir, driverPath], { stdio: 'pipe', timeout: 15000 });
    const out = execFileSync('java', ['-cp', `${tmpDir}:${classesDir}:${androidJar}`, 'com.nara.openingreps.WidgetDriver'], { encoding: 'utf8', timeout: 15000 });
    assert(out.includes('WIDGET_JVM_OK'), 'WidgetDriver did not print WIDGET_JVM_OK');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Phase 3 Step 1: pentatonic combo, 250ms tempo, misclick restore, 4-ply rewind isolation & 5-Pip Lock-In', () => {
  const env = createAppEnv({ profile: 'nara' });
  const res = env.eval(`(() => {
    const timers = new Map();
    let tSeq = 500;
    const origST = window.setTimeout, origCT = window.clearTimeout;
    window.setTimeout = (fn, ms) => { const id = tSeq++; timers.set(id, { fn, ms }); return id; };
    window.clearTimeout = (id) => { timers.delete(id); };
    const bridgeCalls = [];
    window.AndroidBridge = {
      hapticTap() { bridgeCalls.push('tap'); },
      hapticLongPress() { bridgeCalls.push('long'); },
      onStreakLockedIn(days, ymd) { bridgeCalls.push('lock:' + days + ':' + ymd); }
    };

    try {
      SHOW_FIRST_LAUNCH = false;
      if ($('profileModal')) $('profileModal').style.display = 'none';
      // 1. beepCombo clamps cleanly across streak counts without throwing
      let comboAudioOk = true;
      try {
        beepCombo(0); beepCombo(1); beepCombo(5); beepCombo(99);
        comboAudioOk = Array.isArray(COMBO_PENTATONIC_HZ) && COMBO_PENTATONIC_HZ.length >= 6;
      } catch (e) { comboAudioOk = false; }

      // 2. Find a White Core line with >= 6 user turns so 3 clean moves hit comboStreak=3 (250ms tempo) and a slip at ply 6 triggers 4-ply Lock-It-In rewind
      const stepGameplayTimers = () => {
        const batch = [...timers.entries()].filter(([, v]) => v.ms !== 380 && v.ms < 4000);
        batch.forEach(([id, v]) => { timers.delete(id); v.fn(); });
        return batch.length;
      };
      const longLine = ALL.find(l => isActiveLine(l) && tierOf(l) === 'core' && l.side === 'w' && l.moves.length >= 12);
      if (!longLine) return { foundLine: false };
      const now = Date.now();
      ST[longLine.id] = { reps: 3, ivl: 6, S: 6, D: 5, ease: 2.5, due: now - 3600 * 1000, lastRev: now - 6 * DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };
      S.tab = Math.max(0, TABS.findIndex(t => t.gid === longLine.gid));
      S.mode = 'drill'; S.startMode = 'full'; S.sel = longLine.id; S.comboStreak = 0;
      startLine(true);
      const loadedLongOk = S.line && S.line.id === longLine.id && !S.intro;

      // Play 3 clean user moves (ply 0, 2, 4) -> comboStreak hits 3 and opponent reply timer uses 250ms
      let sawFastTempo = false;
      while ((S.ply < 6 || !userTurn()) && !S.done) {
        if (userTurn()) {
          const m = S.line.moves[S.ply];
          attemptMove(m.from, m.to, m.promo);
          if (S.comboStreak >= 3) {
            for (const t of timers.values()) { if (t.ms === 250) sawFastTempo = true; }
          }
        }
        if (!stepGameplayTimers() && !userTurn()) break;
      }
      const pickWrongNonAlt = () => {
        for (let r = 0; r < 64; r++) {
          const p = S.pos.b[r];
          if (p && colorOf(p) === S.pos.turn) {
            for (let t = 0; t < 64; t++) {
              const mv = userMove(S.pos, r, t);
              if (mv && moveKeyOf(mv) !== moveKeyOf(S.line.moves[S.ply]) && !altLine(mv)) return mv;
            }
          }
        }
        return null;
      };
      // Force comboStreak=4 before making a wrong move + verifying applyMisclickUndo restores it
      S.comboStreak = 4;
      const badSq = pickWrongNonAlt();
      if (!badSq || !userTurn()) return { foundBad: false, loadedLongOk, ply: S.ply, isUserTurn: userTurn() };
      attemptMove(badSq.from, badSq.to, badSq.promo);
      const droppedToZero = S.comboStreak === 0;
      applyMisclickUndo();
      const undoOk = S.misclickSnap === null && S.misclickUsed === true && S.mistakes === 0;
      const restoredCombo = S.comboStreak === 4;

      // Re-make the slip without undo, then play through the end of the line
      attemptMove(badSq.from, badSq.to, badSq.promo);
      while (S.ply < S.line.moves.length && !S.done) {
        if (userTurn()) {
          const em = S.line.moves[S.ply];
          attemptMove(em.from, em.to, em.promo);
        }
        if (!stepGameplayTimers() && !userTurn()) break;
      }

      // Should NOT auto-hijack with 380ms rewind timer; #fcRepairBtn is opt-in on Finish Card
      const stSnap = JSON.stringify(ST);
      const pmSnap = JSON.stringify(POS_M);
      const peSnap = JSON.stringify(POS_ERR);
      const rlLen = REVLOG.length;
      const rehLen0 = REHEARSAL_LOG.length;
      const noAutoHijack = ![...timers.values()].some(t => t.ms === 380) && S.done === true &&
        typeof buildFinishCardHtml === 'function' && buildFinishCardHtml().includes('id="fcRepairBtn"');
      const startedOptIn = typeof startRewindPhase === 'function' && startRewindPhase({ guided: false });
      const enteredRewind = startedOptIn && S.inRewindPhase === true && S.ungradedReplay === true && S.done === false;

      // Complete the 4-ply ungraded repair
      let guard = 0;
      while (S.inRewindPhase && guard++ < 30) {
        if (userTurn()) {
          const rm = S.line.moves[S.ply];
          attemptMove(rm.from, rm.to, rm.promo);
        }
        if (!stepGameplayTimers() && !userTurn()) break;
      }
      const rewindDoneOk = !S.inRewindPhase && S.done === true &&
        !!(S.lastFinish && S.lastFinish.rewindDone === true) &&
        REHEARSAL_LOG.length === rehLen0 + 1;
      const rewindIsolatedOk = JSON.stringify(ST) === stSnap &&
        JSON.stringify(POS_M) === pmSnap &&
        JSON.stringify(POS_ERR) === peSnap &&
        REVLOG.length === rlLen;

      // REHEARSAL_LOG excluded from REPS_V4
      const v4Str = encodeSave();
      const rehExcluded = !v4Str.includes('rehearsal') && !v4Str.includes('ccSync');

      // 3. Test 5-Pip Lock-In queue deduplication, safe skip, and recordDailyStreakLockIn
      const dueLine = ALL.find(l => isActiveLine(l) && tierOf(l) === 'core' && l.id !== longLine.id);
      ST[dueLine.id] = { reps: 2, ivl: 3, S: 3, D: 5, ease: 2.5, due: now - 3600 * 1000, lastRev: now - 3 * DAY, lapses: 0, s: 1, state: 'review', step: 0, seen: 1 };
      const q = buildFivePipLockInQueue();
      const qIds = q.map(it => it.lineId);
      const qUniqueOk = q.length >= 2 && q.length <= 5 && new Set(qIds).size === qIds.length;
      const lockRes = recordDailyStreakLockIn(now);
      const bridgeLockOk = bridgeCalls.some(c => c.startsWith('lock:'));

      // 4. Test slip + undo on a fresh line does NOT trigger rewind
      const line2 = ALL.find(l => isActiveLine(l) && tierOf(l) === 'core' && l.side === 'w' && l.moves.length >= 10 && l.id !== longLine.id && l.id !== dueLine.id);
      ST[line2.id] = { reps: 3, ivl: 6, S: 6, D: 5, ease: 2.5, due: now - 3600 * 1000, lastRev: now - 6 * DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };
      S.tab = Math.max(0, TABS.findIndex(t => t.gid === line2.gid));
      S.sel = line2.id; S.startMode = 'full'; S.comboStreak = 0; startLine(true);
      const loadedLine2Ok = S.line && S.line.id === line2.id && !S.intro;
      while ((S.ply < 4 || !userTurn()) && !S.done) {
        if (userTurn()) { const m = S.line.moves[S.ply]; attemptMove(m.from, m.to, m.promo); }
        if (!stepGameplayTimers() && !userTurn()) break;
      }
      const bad2 = pickWrongNonAlt();
      if (bad2 && userTurn()) { attemptMove(bad2.from, bad2.to, bad2.promo); applyMisclickUndo(); }
      const undid2 = S.misclickUsed === true && S.mistakes === 0;
      while (S.ply < S.line.moves.length && !S.done) {
        if (userTurn()) { const m = S.line.moves[S.ply]; attemptMove(m.from, m.to, m.promo); }
        if (!stepGameplayTimers() && !userTurn()) break;
      }
      const noRewindAfterUndo = ![...timers.values()].some(t => t.ms === 380) && !S.inRewindPhase;

      return {
        comboAudioOk, loadedLongOk, sawFastTempo, droppedToZero, undoOk, restoredCombo,
        noAutoHijack, enteredRewind, rewindDoneOk, rewindIsolatedOk,
        rehExcluded, qUniqueOk, lockOk: !!(lockRes && lockRes.lastGoalDay && lockRes.streak >= 1), bridgeLockOk,
        loadedLine2Ok, undid2, noRewindAfterUndo
      };
    } finally {
      window.setTimeout = origST;
      window.clearTimeout = origCT;
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Phase 3 Step 1 failed: ' + k));
});

test('Phase 3 Step 3: Chess.com monthly sealed cache, 0 custom headers, BOOK_LAPSE reps>=1, BOOK_KILL & REPS_V4 exclusion', async () => {
  const env = createAppEnv({ profile: 'nara' });
  const res = await env.eval(`(async () => {
    const fetchCalls = [];
    const scLine = ALL.find(l => l.gid === 'sc' && l.side === 'w' && l.sans.length >= 14 && tierOf(l) === 'core');
    if (!scLine) return { foundLine: false };
    // Mark line as studied (reps >= 1)
    ST[scLine.id] = { reps: 2, ivl: 5, S: 5, D: 5, ease: 2.5, due: Date.now() - 1000, lastRev: Date.now() - 5 * DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };

    const toPgnMoves = sans => {
      const parts = [];
      for (let i = 0; i < sans.length; i += 2) {
        parts.push((Math.floor(i / 2) + 1) + '. ' + sans[i] + (sans[i + 1] ? (' ' + sans[i + 1]) : ''));
      }
      return parts.join(' ');
    };
    const findLegalDeviatingMove = (pos, disallowMks) => {
      for (let r = 0; r < 64; r++) {
        const pc = pos.b[r];
        if (pc && colorOf(pc) === pos.turn) {
          for (let t = 0; t < 64; t++) {
            const mv = userMove(pos, r, t);
            if (mv && !disallowMks.has(moveKeyOf(mv))) return mv;
          }
        }
      }
      return null;
    };
    // Build a >=12-ply legal PGN where White deviates at ply 6 (move 4) from ALL active book moves
    const lapseSans = scLine.sans.slice(0, 6);
    let lp = startPos();
    for (let i = 0; i < lapseSans.length; i++) lp = makeMove(lp, parseSAN(lp, lapseSans[i]));
    const lpKey = posKey(lp);
    const bookMks = new Set();
    ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off' && l.side === 'w' && l.keys && l.keys[6] === lpKey && l.moves && l.moves[6])
      .forEach(l => bookMks.add(moveKeyOf(l.moves[6])));
    const devMv = findLegalDeviatingMove(lp, bookMks);
    lapseSans.push(moveToSAN(lp, devMv));
    lp = makeMove(lp, devMv);
    while (lapseSans.length < 12) {
      const nextMv = findLegalDeviatingMove(lp, new Set());
      if (!nextMv) break;
      lapseSans.push(moveToSAN(lp, nextMv));
      lp = makeMove(lp, nextMv);
    }
    const lapsePgn = '[Event "Live Chess"]\\n[White "BroUser"]\\n[Black "StrongOpp"]\\n[Result "0-1"]\\n[WhiteElo "1150"]\\n[BlackElo "1420"]\\n[TimeControl "300"]\\n[UTCDate "2026.12.20"]\\n[UTCTime "12:00:00"]\\n\\n' +
      toPgnMoves(lapseSans) + ' 0-1\\n';
    // Build a >=12-ply legal PGN where White plays >= 4 clean book moves and wins (BOOK_KILL)
    const ks = scLine.sans.slice(0, 12);
    const killPgn = '[Event "Live Chess"]\\n[White "BroUser"]\\n[Black "VictimOpp"]\\n[Result "1-0"]\\n[WhiteElo "1150"]\\n[BlackElo "1180"]\\n[TimeControl "300"]\\n[UTCDate "2026.12.21"]\\n[UTCTime "14:00:00"]\\n\\n' +
      toPgnMoves(ks) + ' 1-0\\n';

    const t0 = Date.UTC(2026, 11, 25, 12, 0, 0); // Dec 25, 2026 (prev month = 2026/11 sealed, cur = 2026/12 TTL)
    window.fetch = async (url, init) => {
      fetchCalls.push({ url: String(url), hasHeaders: !!(init && init.headers) });
      if (String(url).includes('/2026/11')) {
        return { ok: true, status: 200, async json() { return { games: [{ uuid: 'cc-nov-1', rules: 'chess', end_time: 1794000000, pgn: lapsePgn, white: { username: 'BroUser', rating: 1150, result: 'resigned' }, black: { username: 'StrongOpp', rating: 1420, result: 'win' } }] }; } };
      }
      return { ok: true, status: 200, async json() { return { games: [{ uuid: 'cc-dec-1', rules: 'chess', end_time: 1797800000, pgn: killPgn, white: { username: 'BroUser', rating: 1150, result: 'win' }, black: { username: 'VictimOpp', rating: 1180, result: 'resigned' } }] }; } };
    };

    const s1 = await syncChessComGames('BroUser', { nowMs: t0 });
    const zeroHeadersOk = fetchCalls.length === 2 && fetchCalls.every(c => !c.hasHeaders);
    const hasBounty = s1.bounties.length >= 1 && s1.bounties[0].type === 'BOOK_LAPSE';
    const hasKill = s1.kills.length >= 1 && s1.kills[0].type === 'BOOK_KILL';

    // Second sync within 15m TTL: 0 new fetches (sealed past month + fresh current month)
    fetchCalls.length = 0;
    const s2 = await syncChessComGames('BroUser', { nowMs: t0 + 5 * 60 * 1000 });
    const ttlCacheOk = fetchCalls.length === 0 && s2.cachedOnly === true;

    // Third sync after 16m: fetches ONLY 2026/12 (never re-fetches sealed 2026/11)
    fetchCalls.length = 0;
    await syncChessComGames('BroUser', { nowMs: t0 + 16 * 60 * 1000 });
    const sealedNeverRefetched = fetchCalls.length === 1 && fetchCalls[0].url.includes('/2026/12') && !fetchCalls[0].url.includes('/2026/11');

    // Unstudied line (reps === 0) must NOT generate BOOK_LAPSE
    const oldSt = ST[scLine.id];
    ST[scLine.id] = { reps: 0, ivl: 0, S: 0, D: 5, ease: 2.5, due: 0, lastRev: 0, lapses: 0, s: 0, state: 'new', step: 0, seen: 0 };
    const noLapseUnstudied = extractChessComBountiesAndKills(GAME_CACHE.games, 'BroUser').bounties.length === 0;
    ST[scLine.id] = oldSt;

    // Resolve bounty & verify excluded from REPS_V4
    const b0 = s1.bounties[0];
    CC_SYNC.resolvedIds.push(b0.id);
    recomputeCcBountiesFromCache();
    const resolvedRemoved = !CC_SYNC.bounties.some(b => b.id === b0.id);
    const v4 = encodeSave();
    const exclV4 = !v4.includes('StrongOpp') && !v4.includes('cc-nov-1') && !v4.includes('ccSync');

    // clearGameCache also wipes CC_SYNC
    clearGameCache();
    const clearWipesCc = CC_SYNC.bounties.length === 0 && CC_SYNC.kills.length === 0 && CC_SYNC.user === '';

    return { zeroHeadersOk, hasBounty, hasKill, ttlCacheOk, sealedNeverRefetched, noLapseUnstudied, resolvedRemoved, exclV4, clearWipesCc };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Phase 3 Step 3 failed: ' + k));
});

test('Phase 3 Step 4: Daily Seeded Blitz cross-profile determinism, OR1 FNV-1a round-trip/tamper/inactive & self-copy suppress', () => {
  const envNara = createAppEnv({ profile: 'nara' });
  const envYatta = createAppEnv({ profile: 'yatta' });

  const deckNara = envNara.eval(`buildDailySeededBlitzDeck('2026-12-31').map(l => l.id + ':' + l.moves.length).join('|')`);
  const deckYatta = envYatta.eval(`buildDailySeededBlitzDeck('2026-12-31').map(l => l.id + ':' + l.moves.length).join('|')`);
  assert.strictEqual(deckNara.length > 10, true, 'Daily seed deck must be non-empty');
  assert.strictEqual(deckNara, deckYatta, 'Daily seed deck must be identical across nara and yatta');

  const res = envYatta.eval(`(() => {
    const ch = parseDailyBlitzChallengeCode('OR-20261231-14');
    const badCh = parseDailyBlitzChallengeCode('OR-20261399-14');
    const rcpt = buildDailyBlitzShareReceipt({ ymd: '2026-12-31', score: 12, maxStreak: 5, results: ['clean', 'miss', 'clean'] });
    const rcptOk = !!(ch && ch.ymd === '2026-12-31' && ch.broScore === 14 && badCh === null && rcpt.includes('OR-20261231-12') && rcpt.includes('🟩🟥🟩'));

    // OR1 encode/decode on an opening NOT in yatta's active mix (e.g. Scotch 'sc')
    const scLine = getAllCompiledBaseLines().find(l => l.gid === 'sc' && l.moves.length >= 6);
    const code = encodeOr1GhostCode({ line: scLine, slips: 1, elapsedMs: 6420, nowMs: Date.UTC(2026, 11, 31) });
    const dec = decodeOr1GhostCode(code);
    const roundTripOk = !!(code.startsWith('OR1:') && code.length <= 36 && dec && dec.slips === 1 && Math.abs(dec.elapsedMs - 6420) <= 10 && dec.matchedLine && dec.matchedLine.id === scLine.id);

    // Tamper 1 char inside payload -> checksum rejects
    const chars = code.split('');
    chars[8] = chars[8] === 'A' ? 'B' : 'A';
    const tamperRejected = decodeOr1GhostCode(chars.join('')) === null;

    // Self-copy suppression on window.onGhostClipDetected
    SHOW_FIRST_LAUNCH = false;
    if ($('profileModal')) $('profileModal').style.display = 'none';
    S.lastOwnSharedCode = code;
    const selfSuppressed = window.onGhostClipDetected(code) === false;
    S.lastOwnSharedCode = '';
    const externalAccepted = window.onGhostClipDetected(code) === true && $('duelClipBar').style.display === 'flex';
    hideDuelClipBar();

    // Daily seeded Blitz isolates BLITZ_REC, POS_M, POS_ERR
    const brSnap = JSON.stringify(BLITZ_REC);
    const pmSnap = JSON.stringify(POS_M);
    const peSnap = JSON.stringify(POS_ERR);
    const started = startDailySeedBlitz(ch);
    const isDailyFlag = !!(S.blitz && S.blitz.isDailySeed && S.blitz.broScore === 14 && S.blitz.timeLeft === 60);
    endBlitzRun('Time!');
    const dailyIsoOk = started && isDailyFlag && JSON.stringify(BLITZ_REC) === brSnap && JSON.stringify(POS_M) === pmSnap && JSON.stringify(POS_ERR) === peSnap;

    return { rcptOk, roundTripOk, tamperRejected, selfSuppressed, externalAccepted, dailyIsoOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'Phase 3 Step 4 failed: ' + k));
});

test('v38 JVM: StreakWidgetProvider profile subtitle & MainActivity clip prefs, OR2 label, cold-launch & API<26 helpers', () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'or_v38_jvm_'));
  try {
    const driverPath = path.join(tmpDir, 'V38NativeDriver.java');
    const driverSrc = `package com.nara.openingreps;

import android.content.Context;
import java.lang.reflect.Method;

public class V38NativeDriver {
    private static void check(boolean cond, String msg) {
        if (!cond) throw new AssertionError("FAILED: " + msg);
    }
    public static void main(String[] args) throws Exception {
        // StreakWidgetProvider profile key, sanitizer, subtitle formatter, and 3/4-arg overloads
        check("profile_name".equals(StreakWidgetProvider.KEY_PROFILE), "KEY_PROFILE constant");
        check("".equals(StreakWidgetProvider.sanitizeProfileName(null)), "null profile -> empty");
        check("Nara".equals(StreakWidgetProvider.sanitizeProfileName("  Nara  ")), "trim profile");
        String longName = "VeryLongChessProfileName12345";
        String sanLong = StreakWidgetProvider.sanitizeProfileName(longName);
        check(sanLong.length() <= 16 && sanLong.endsWith("\\u2026"), "long profile capped with ellipsis");
        check("90s Lock-In Ready".equals(StreakWidgetProvider.formatWidgetSub("90s Lock-In Ready", "")), "empty profile omits separator");
        check("Streak safe until 4 AM \\u00B7 Yatta".equals(StreakWidgetProvider.formatWidgetSub("Streak safe until 4 AM", "Yatta")), "profile appended to subtitle");
        Method m3 = StreakWidgetProvider.class.getMethod("saveStreakAndRefresh", Context.class, int.class, String.class);
        Method m4 = StreakWidgetProvider.class.getMethod("saveStreakAndRefresh", Context.class, int.class, String.class, String.class);
        check(m3 != null && m4 != null, "3-arg and 4-arg saveStreakAndRefresh must exist");

        // MainActivity clip prefs, OR2 label recognition, cold external suppression, API < 26 skip logic
        check("or_clip_prefs".equals(MainActivity.clipPrefsName()), "PREFS_CLIP must be or_clip_prefs");
        check(MainActivity.isOwnDuelClipLabel("OR1_GHOST"), "OR1 recognized");
        check(MainActivity.isOwnDuelClipLabel("OR2_CLASH"), "OR2 recognized");
        check(MainActivity.isOwnDuelClipLabel("OR_BLITZ_DAILY"), "OR_BLITZ recognized");
        check(!MainActivity.isOwnDuelClipLabel("https://lichess.org"), "external label not own duel");
        check(!MainActivity.isOwnDuelClipLabel(null), "null label not own duel");

        check(MainActivity.shouldSuppressColdExternalClip(-1L, false), "cold external clip must be suppressed");
        check(!MainActivity.shouldSuppressColdExternalClip(-1L, true), "cold OR1/OR2/OR_BLITZ clip must NOT be suppressed");
        check(!MainActivity.shouldSuppressColdExternalClip(0L, false), "warm external clip must NOT be suppressed");
        check(!MainActivity.shouldSuppressColdExternalClip(12345L, false), "seeded external clip must NOT be suppressed");

        check(MainActivity.shouldSkipLegacyClip("a", "a"), "same API<26 sig skipped");
        check(!MainActivity.shouldSkipLegacyClip("a", "b"), "changed API<26 sig fires");
        check(!MainActivity.shouldSkipLegacyClip("", "a"), "post-onPause empty sig fires");
        check(MainActivity.shouldSkipLegacyClip("a", ""), "empty current sig skipped");

        // Bridge exposes both onStreakLockedIn and onStreakLockedInForProfile
        Class<?> bridgeCls = Class.forName("com.nara.openingreps.MainActivity$AndroidBridge");
        Method bm2 = bridgeCls.getMethod("onStreakLockedIn", int.class, String.class);
        Method bm3 = bridgeCls.getMethod("onStreakLockedInForProfile", int.class, String.class, String.class);
        check(bm2 != null && bm3 != null, "both streak bridge methods must exist");

        System.out.println("V38_JVM_OK");
    }
}
`;
    fs.writeFileSync(driverPath, driverSrc, 'utf8');
    const { classesDir, androidJar } = ensureMainActivityCompiled();
    execFileSync('javac', ['-cp', `${classesDir}:${androidJar}`, '-d', tmpDir, driverPath], { stdio: 'pipe', timeout: 15000 });
    const out = execFileSync('java', ['-cp', `${tmpDir}:${classesDir}:${androidJar}`, 'com.nara.openingreps.V38NativeDriver'], { encoding: 'utf8', timeout: 15000 });
    assert(out.includes('V38_JVM_OK'), 'V38NativeDriver did not print V38_JVM_OK');
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('v38 Storage: dual-platform GAME_CACHE (150 li + 150 cc), sanitization, RIVAL_REC schema/exclusion/quota-skip, REPLACE & profile widget sync', async () => {
  const env = createAppEnv({ profile: 'nara' });
  const res = await env.eval(`(async () => {
    const baseTs = Date.UTC(2026, 11, 20, 12, 0, 0);
    const mk = (id, src, ts, extra) => Object.assign({
      id, src, ts, endTimeSec: Math.floor(ts / 1000), side: 'w', speed: 'blitz', rated: true,
      oppName: 'Opp_' + id, oppElo: 1400, score: 1, isWin: true, initSec: 300, incSec: 0,
      sans: ['e4', 'e5', 'Nf3', 'Nc6'], clk: null
    }, extra || {});

    // 1. Cross-platform retention: 160 li + 160 cc -> 150 li + 150 cc = 300 total
    clearGameCache();
    const liBatch = Array.from({ length: 160 }, (_, i) => mk('li_' + i, 'li', baseTs + i * 1000));
    const ccBatch = Array.from({ length: 160 }, (_, i) => mk('cc_' + i, 'cc', baseTs + 500000 + i * 1000));
    const mLi = mergeGamesIntoCache(liBatch, 'LiAlice', { src: 'li' });
    const mCc = mergeGamesIntoCache(ccBatch, 'CcBob', { src: 'cc' });
    const dualCountsOk = mLi.total === 150 && mLi.srcTotal === 150 &&
      mCc.total === 300 && mCc.srcTotal === 150 && mCc.added === 150 &&
      GAME_CACHE.users.li === 'LiAlice' && GAME_CACHE.users.cc === 'CcBob' &&
      GAME_CACHE.newestTsBySrc.li === baseTs + 159000 &&
      GAME_CACHE.newestTsBySrc.cc === baseTs + 500000 + 159000;

    // 2. Switching cc username replaces ONLY cc games, preserving all 150 li games
    const mCcSwitch = mergeGamesIntoCache([mk('cc_new_1', 'cc', baseTs + 900000)], 'CcCarol', { src: 'cc' });
    const liPreserved = GAME_CACHE.games.filter(g => g.src === 'li').length === 150 &&
      GAME_CACHE.games.filter(g => g.src === 'cc').length === 1 &&
      mCcSwitch.total === 151 && mCcSwitch.srcTotal === 1 &&
      GAME_CACHE.users.li === 'LiAlice' && GAME_CACHE.users.cc === 'CcCarol' &&
      GAME_CACHE.newestTsBySrc.li === baseTs + 159000;

    // 3. loadStorage() sanitization on GAME_CACHE + gmFilter.platform validation
    const dirtyCache = {
      user: 'LiAlice',
      users: { li: 'LiAlice', cc: 'CcCarol' },
      newestTs: 0,
      games: [
        mk('bad_src', 'bogus', baseTs + 1000, {
          oppName: 'X'.repeat(90),
          uuid: 'U'.repeat(140),
          endTimeSec: 'not_a_num',
          isWin: 1
        })
      ]
    };
    localStorage.setItem(pKey('gameCache'), JSON.stringify(dirtyCache));
    localStorage.setItem(pKey('prefs'), JSON.stringify({ gmFilter: { platform: 'cc', speeds: ['blitz'] } }));
    loadPrefsForProfile();
    const platPrefOk = S.gmFilter.platform === 'cc';
    localStorage.setItem(pKey('prefs'), JSON.stringify({ gmFilter: { platform: 'invalid_plat' } }));
    loadPrefsForProfile();
    const badPlatRejected = S.gmFilter.platform === 'all';
    loadStorage();
    const sg = GAME_CACHE.games[0];
    const cacheSanOk = GAME_CACHE.games.length === 1 && sg.src === 'li' &&
      sg.oppName.length === 48 && sg.uuid.length === 100 && sg.endTimeSec === 0 && sg.isWin === true;

    // 4. RIVAL_REC schema (<= 512B), sanitization, REPS_V4 & native snapshot exclusion
    const defR = defaultRivalRec();
    const sanR = sanitizeRivalRec({ duelW: 5.9, duelL: -2, seedLastYmd: '2027-02-31', seedBest: 11, extraEvil: 'x', lastRivalTs: 1790000000123 });
    const rivalSchemaOk = defR.v === 1 && JSON.stringify(defR).length <= 512 &&
      sanR.duelW === 5 && sanR.duelL === 0 && sanR.seedLastYmd === '' &&
      sanR.seedBest === 11 && sanR.lastRivalTs === 1790000000123 &&
      !Object.prototype.hasOwnProperty.call(sanR, 'extraEvil') &&
      Object.keys(sanR).length === 17;
    RIVAL_REC = Object.assign(defaultRivalRec(), { duelW: 9, seedBest: 14, clashW: 2 });
    saveRivalRec();
    flushDirtyStorageNow();
    const v4 = encodeSave();
    const snap = buildNativeSnapshotPayload();
    const rivalExclOk = !v4.includes('duelW') && !v4.includes('rivalRec') && !snap.includes('.rivalRec');

    // 5. Quota-skip + warning toast on gameCache, ccSync, rehearsal, and rivalRec
    const toasts = [];
    const origToast = window.showToast;
    const origSet = localStorage.setItem.bind(localStorage);
    window.showToast = msg => { toasts.push(String(msg)); };
    localStorage.setItem = (k, v) => {
      if (k.endsWith('.gameCache') || k.endsWith('.ccSync') || k.endsWith('.rehearsal') || k.endsWith('.rivalRec')) {
        throw new Error('QuotaExceededError');
      }
      return origSet(k, v);
    };
    let quotaSkipOk = false;
    try {
      saveGameCache(); saveCcSync(); saveRehearsal(); saveRivalRec();
      flushDirtyStorageNow();
      quotaSkipOk = !DIRTY_STORE.has('gameCache') && !DIRTY_STORE.has('ccSync') &&
        !DIRTY_STORE.has('rehearsal') && !DIRTY_STORE.has('rivalRec') &&
        toasts.length >= 4 && toasts.every(t => t.includes('Warning:'));
    } finally {
      localStorage.setItem = origSet;
      window.showToast = origToast;
    }

    // 6. syncNativeStreakWidget prefers onStreakLockedInForProfile(streak, ymd, profName)
    const widgetCalls = [];
    SHOW_FIRST_LAUNCH = false;
    const ymdToday = localDayKey(new Date());
    DAILY_STAT = { day: ymdToday, streak: 7, lastGoalDay: ymdToday, bypassDay: '', bonusDay: '', bonusNew: 0, snap: null, avgSec: 50 };
    window.AndroidBridge = {
      onStreakLockedIn(st, ymd) { widgetCalls.push({ fn: 'legacy', st, ymd }); },
      onStreakLockedInForProfile(st, ymd, pn) { widgetCalls.push({ fn: 'prof', st, ymd, pn }); }
    };
    syncNativeStreakWidget(Date.now());
    const profWidgetOk = widgetCalls.length === 1 && widgetCalls[0].fn === 'prof' &&
      widgetCalls[0].st === 7 && widgetCalls[0].pn === 'Nara';

    // 7. applySavePayload() REPLACE resets REHEARSAL_LOG, resets/recomputes CC_SYNC, and calls syncNativeStreakWidget()
    REHEARSAL_LOG = [{ id: 'x', slipPly: 2, clean: true, ts: Date.now() }];
    CC_SYNC = Object.assign(defaultCcSync(), { user: 'OldCc', resolvedIds: ['stale_id'] });
    GAME_CACHE = defaultGameCache();
    ST = { sc_potter_bb4: { reps: 2, ivl: 3, ease: 2.5, due: Date.now(), lapses: 0, s: 1, state: 'review', step: 0, seen: 1, S: 3, D: 5, lastRev: Date.now() - DAY } };
    const origConfirm = window.confirm;
    window.confirm = (msg) => String(msg).includes('Confirm REPLACE');
    widgetCalls.length = 0;
    const replacePayload = 'REPS_V4:' + btoa(unescape(encodeURIComponent(JSON.stringify({
      v: 4, profile: currentProfile(), ts: Date.now(), st: {}, daily: { day: ymdToday, streak: 12, lastGoalDay: ymdToday }
    }))));
    let replaceOk = false;
    try {
      await applySavePayload(replacePayload);
      replaceOk = REHEARSAL_LOG.length === 0 && CC_SYNC.resolvedIds.length === 0 &&
        widgetCalls.some(c => c.fn === 'prof' && c.st === 12);
    } finally {
      window.confirm = origConfirm;
    }

    return { dualCountsOk, liPreserved, platPrefOk, badPlatRejected, cacheSanOk, rivalSchemaOk, rivalExclOk, quotaSkipOk, profWidgetOk, replaceOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'v38 Storage failed: ' + k));
});

test('v38 Games/PGN: parseClkSec validation, Daily 1/259200, 60-ply cap, draws, reps.cc.* cleanup/6-mo cap/force/6h seal & Lichess bounties', async () => {
  const env = createAppEnv({ profile: 'nara' });
  const res = await env.eval(`(async () => {
    // 1. parseClkSec supports H:MM:SS(.d) and MM:SS(.d) with mm<60 && ss<60 validation
    const clkOk = parseClkSec('[%clk 4:32]') === 272 &&
      parseClkSec('[%clk 1:04:32.5]') === 3872.5 &&
      parseClkSec('[%clk 0:04:59.5]') === 299.5 &&
      parseClkSec('[%clk 99:99]') === null &&
      parseClkSec('[%clk 0:60:00]') === null &&
      parseClkSec('[%clk 0:05:60]') === null;

    // 2. Daily 1/259200 -> speed: 'daily' and no false hesitations
    const tcDaily = parsePgnTimeControl('1/259200', 'Daily Game');
    const dailyTcOk = tcDaily.speed === 'daily' && tcDaily.initSec === 0 && tcDaily.incSec === 0;

    // 3. 60-ply PGN compact game + replayCompactSans 60-ply cap + src/oppName/endTimeSec/isWin
    const legalSans = [];
    const cycle = ['Nf3', 'Nf6', 'Ng1', 'Ng8'];
    for (let i = 0; i < 64; i++) legalSans.push(cycle[i % 4]);
    const moveParts = [];
    for (let i = 0; i < legalSans.length; i += 2) {
      moveParts.push((Math.floor(i / 2) + 1) + '. ' + legalSans[i] + (legalSans[i + 1] ? ' ' + legalSans[i + 1] : ''));
    }
    const pgn60 = '[Event "Rated Blitz"]\\n[Site "https://lichess.org/Ab12Cd34"]\\n[White "LiHero"]\\n[Black "OppName42"]\\n[Result "1-0"]\\n[TimeControl "300+0"]\\n[UTCDate "2026.12.20"]\\n[UTCTime "10:00:00"]\\n\\n' + moveParts.join(' ') + ' 1-0\\n';
    const parsed60 = parsePgnToCompactGames(pgn60, 'LiHero');
    const rep60 = replayCompactSans(legalSans);
    const ply60Ok = parsed60.length === 1 && parsed60[0].sans.length === 60 &&
      rep60.moves.length === 60 && parsed60[0].src === 'li' &&
      parsed60[0].oppName === 'OppName42' && parsed60[0].isWin === true && parsed60[0].endTimeSec > 0;

    // 4. Chess.com 6-month pruning, force refresh on sealed month, 6h seal grace, draw results, rated:false
    const ccSamplePgn = '[Event "Daily Chess"]\\n[Site "https://www.chess.com/game/daily/123"]\\n[White "CcUser"]\\n[Black "DrawOpp"]\\n[Result "1/2-1/2"]\\n[TimeControl "1/259200"]\\n[UTCDate "2026.11.15"]\\n[UTCTime "12:00:00"]\\n\\n1. e4 e5 2. Nf3 Nc6 3. d4 exd4 4. Nxd4 Bc5 5. Nb3 Bb6 6. Nc3 Nf6 1/2-1/2\\n';
    // Seed 7 old months
    for (let m = 1; m <= 7; m++) {
      const mm = String(m).padStart(2, '0');
      localStorage.setItem('reps.cc.ccuser.2026_' + mm, JSON.stringify({ sealed: true, fetchedAtMs: 1000 + m, games: [] }));
    }
    let ccFetchCnt = 0;
    window.fetch = async (url, init) => {
      ccFetchCnt++;
      if (init && init.headers) throw new Error('Custom headers forbidden');
      return {
        ok: true, status: 200,
        async json() {
          return {
            games: [{
              uuid: 'cc-draw-1', rules: 'chess', rated: false, end_time: 1794744000, pgn: ccSamplePgn,
              white: { username: 'CcUser', rating: 1200, result: 'repetition' },
              black: { username: 'DrawOpp', rating: 1210, result: 'repetition' }
            }]
          };
        }
      };
    };
    const monthEndNov = Date.UTC(2026, 11, 1) - 1;
    // Within 6h grace period -> NOT sealed yet
    const withinGrace = await fetchChessComMonthArchive('ccuser', 2026, 11, { nowMs: monthEndNov + 2 * 3600 * 1000 });
    const graceOk = withinGrace.sealed === false &&
      withinGrace.games[0].speed === 'daily' &&
      withinGrace.games[0].rated === false &&
      withinGrace.games[0].score === 0.5 &&
      withinGrace.games[0].isWin === false;
    // After 6h grace period -> sealed
    const afterGrace = await fetchChessComMonthArchive('ccuser', 2026, 11, { nowMs: monthEndNov + 7 * 3600 * 1000, force: true });
    const sealedOk = afterGrace.sealed === true;
    // Force refreshes sealed month
    const cBeforeForce = ccFetchCnt;
    await fetchChessComMonthArchive('ccuser', 2026, 11, { nowMs: monthEndNov + 8 * 3600 * 1000, force: true });
    const forceRefreshedOk = ccFetchCnt === cBeforeForce + 1;
    // 6-month cache cap
    let ccKeysCount = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('reps.cc.')) ccKeysCount++;
    }
    const sixMonthCapOk = ccKeysCount <= 6;

    // 5. clearGameCache deletes all reps.cc.* keys
    clearGameCache();
    let ccKeysAfterClear = 0;
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('reps.cc.')) ccKeysAfterClear++;
    }
    const clearDeletesCcKeys = ccKeysAfterClear === 0;

    // 6. Lichess-only player gets bounties & kills + platform filter + bySrc counts
    const scLine = ALL.find(l => l.gid === 'sc' && l.side === 'w' && l.sans.length >= 14 && tierOf(l) === 'core');
    ST[scLine.id] = { reps: 2, ivl: 5, S: 5, D: 5, ease: 2.5, due: Date.now() - 1000, lastRev: Date.now() - 5 * DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };
    const liKillGame = {
      id: 'li_kill_1', uuid: 'li_kill_1', src: 'li', ts: Date.now() - 3600000, endTimeSec: Math.floor((Date.now() - 3600000) / 1000),
      side: 'w', speed: 'daily', rated: true, oppName: 'LiVictim', oppElo: 1300, score: 1, isWin: true,
      initSec: 0, incSec: 0, sans: scLine.sans.slice(0, 12), clk: [100, 100, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1]
    };
    const ccOtherGame = Object.assign({}, liKillGame, { id: 'cc_other_1', uuid: 'cc_other_1', src: 'cc', speed: 'blitz' });
    GAME_CACHE = defaultGameCache();
    mergeGamesIntoCache([liKillGame], 'LiOnlyUser', { src: 'li' });
    recomputeCcBountiesFromCache();
    const liOnlyKillsOk = CC_SYNC.kills.length >= 1 && CC_SYNC.kills[0].src === 'li';
    const scanAll = analyzeGames([liKillGame, ccOtherGame], 'LiOnlyUser', { speeds: ['blitz', 'rapid'], platform: 'all' });
    const scanLi = analyzeGames([liKillGame, ccOtherGame], 'LiOnlyUser', { speeds: ['blitz', 'rapid'], platform: 'li' });
    const platFilterOk = scanAll.games === 2 && scanAll.bySrc.li === 1 && scanAll.bySrc.cc === 1 &&
      scanAll.hesitations.size === 0 && scanLi.games === 1 && scanLi.bySrc.cc === 0;

    return { clkOk, dailyTcOk, ply60Ok, graceOk, sealedOk, forceRefreshedOk, sixMonthCapOk, clearDeletesCcKeys, liOnlyKillsOk, platFilterOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'v38 Games/PGN failed: ' + k));
});

test('v38 Bounties: pure Core win hitTrapNode=false, trap-exclusive=true, transposition anchorPly, Core priority & isBountyResolved live proof', () => {
  const env = createAppEnv({ profile: 'nara' });
  const res = env.eval(`(() => {
    const nowMs = Date.now();
    const endSec = Math.floor((nowMs - 86400000) / 1000);
    const endMs = endSec * 1000;

    // 1. Find a trap line sharing early opening moves with a Core line
    const coreLine = ALL.find(l => isActiveLine(l) && tierOf(l) === 'core' && l.k !== 'p' && l.side === 'w' && l.sans.length >= 12);
    if (!coreLine) return { foundCore: false };
    const pureCoreWin = {
      id: 'core_win_1', uuid: 'core_win_1', src: 'cc', ts: endMs, endTimeSec: endSec,
      side: 'w', oppName: 'OppA', oppElo: 1200, score: 1, isWin: true,
      sans: coreLine.sans.slice(0, 12)
    };
    const coreRes = extractBountiesAndKills([pureCoreWin], 'Player', nowMs);
    const pureCoreNotTrap = coreRes.kills.length === 1 && coreRes.kills[0].hitTrapNode === false;

    // 2. Trap-exclusive move win sets hitTrapNode = true
    const trapLine = ALL.find(l => isActiveLine(l) && (tierOf(l) === 'trap' || l.k === 'p') && l.sans.length >= 12 && (() => {
      const parity = l.side === 'b' ? 1 : 0;
      for (let ply = parity; ply < Math.min(12, l.moves.length); ply += 2) {
        const pk = l.keys[ply], mk = moveKeyOf(l.moves[ply]);
        const hasCoreSameMove = ALL.some(c => isActiveLine(c) && tierOf(c) === 'core' && c.k !== 'p' && c.side === l.side && c.keys && c.keys[ply] === pk && c.moves && moveKeyOf(c.moves[ply]) === mk);
        if (!hasCoreSameMove) return true;
      }
      return false;
    })());
    let trapExclusiveOk = false;
    if (trapLine) {
      const trapWin = {
        id: 'trap_win_1', uuid: 'trap_win_1', src: 'cc', ts: endMs, endTimeSec: endSec,
        side: trapLine.side, oppName: 'TrapVictim', oppElo: 1200, score: 1, isWin: true,
        sans: trapLine.sans.slice(0, 12)
      };
      const tRes = extractBountiesAndKills([trapWin], 'Player', nowMs);
      trapExclusiveOk = tRes.kills.length === 1 && tRes.kills[0].hitTrapNode === true;
    }

    // 3. Transposition anchorPly (7) vs gamePly (11), Core priority, and no false ST.lastRev resolution
    ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; CC_SYNC = defaultCcSync();
    const qgCore = ALL.find(l => isActiveLine(l) && l.id === 'qg_5bf4' && l.side === 'b' && tierOf(l) === 'core' && l.moves.length >= 8);
    if (!qgCore) return { foundQgCore: false };
    // lastRev is AFTER endMs to explicitly guard against bare ST.lastRev resolving game bounties!
    ST[qgCore.id] = { reps: 3, ivl: 5, S: 5, D: 5, ease: 2.5, due: nowMs - 1000, lastRev: nowMs - 1000, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };
    const trSans = ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'd4', 'd5', 'c4', 'e6', 'Nf3', 'Nf6', 'Nc3'];
    let tp = startPos();
    for (let i = 0; i < trSans.length; i++) tp = makeMove(tp, parseSAN(tp, trSans[i]));
    const tpKey = posKey(tp);
    const expMks = new Set();
    ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off' && l.side === 'b' && l.keys && l.keys.includes(tpKey))
      .forEach(l => {
        const idx = l.keys.indexOf(tpKey);
        if (idx >= 0 && l.moves[idx]) expMks.add(moveKeyOf(l.moves[idx]));
      });
    let devMv = null;
    for (let r = 0; r < 64 && !devMv; r++) {
      const pc = tp.b[r];
      if (!pc || colorOf(pc) !== 'b') continue;
      for (let t = 0; t < 64 && !devMv; t++) {
        const mv = userMove(tp, r, t);
        if (mv && !expMks.has(moveKeyOf(mv))) devMv = mv;
      }
    }
    trSans.push(moveToSAN(tp, devMv));
    tp = makeMove(tp, devMv);
    while (trSans.length < 14) {
      let nx = null;
      for (let r = 0; r < 64 && !nx; r++) {
        const pc = tp.b[r];
        if (!pc || colorOf(pc) !== tp.turn) continue;
        for (let t = 0; t < 64 && !nx; t++) {
          const mv = userMove(tp, r, t);
          if (mv) nx = mv;
        }
      }
      if (!nx) break;
      trSans.push(moveToSAN(tp, nx));
      tp = makeMove(tp, nx);
    }
    const trGame = { id: 'tr_b_1', uuid: 'tr_b_1', src: 'cc', ts: endMs, endTimeSec: endSec, side: 'b', oppName: 'TrOpp', oppElo: 1400, score: 0, isWin: false, sans: trSans };
    const trRes = extractBountiesAndKills([trGame], 'Player', nowMs);
    const hasCoreAnchor = trRes.bounties.length === 1 &&
      tierOf(ALL.find(l => l.id === trRes.bounties[0].anchorLineId)) === 'core' &&
      trRes.bounties[0].ply === 7 &&
      trRes.bounties[0].gamePly === 11;

    // 4. isBountyResolved rejects bare ST.lastRev, rejects mismatched POS_M / newer POS_ERR, accepts 3/3 POS_ERR
    const b = trRes.bounties[0];
    const rejectsBareStLastRev = b ? (isBountyResolved(b) === false) : false;
    POS_M[b.pk] = { ok: 1, last: endMs + 1000, bad: 0, mv: '0-1' }; // wrong move key!
    const rejectsMismatchedPm = isBountyResolved(b) === false;
    POS_M[b.pk] = { ok: 1, last: endMs + 1000, bad: 0 };
    POS_ERR[b.pk] = { streak: 0, lastOk: 0, moves: { [b.playedSan]: { cnt: 1, last: endMs + 2000, first: endMs + 2000 } } };
    const rejectsNewerDrillErr = isBountyResolved(b) === false;
    delete POS_M[b.pk];
    POS_ERR[b.pk] = { streak: 3, lastOk: endMs + 5000, moves: { [b.playedSan]: { cnt: 1, last: endMs + 2000, first: endMs + 2000 } } };
    const acceptsThreeStreak = isBountyResolved(b) === true;

    return { pureCoreNotTrap, trapExclusiveOk, hasCoreAnchor, rejectsBareStLastRev, rejectsMismatchedPm, rejectsNewerDrillErr, acceptsThreeStreak };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'v38 Bounties failed: ' + k));
});

test('v38 Rivalry & Synthesis: OR2 codec validation, OR1 compat, OR-20270231-5 null, synthesizeMovePurpose pins & synthesizeFallbackPlan', () => {
  const env = createAppEnv({ profile: 'yatta' });
  const res = env.eval(`(() => {
    // 1. Calendar validation rejects Feb 31
    const feb31Null = parseDailyBlitzChallengeCode('OR-20270231-5') === null;
    const validLeap = parseDailyBlitzChallengeCode('OR-20280229-5');
    const leapOk = !!(validLeap && validLeap.ymd === '2028-02-29');

    // 2. OR2 encode/decode across 3 distinct lines (including inactive Scotch 'sc' line)
    const base = getAllCompiledBaseLines();
    const l1 = base.find(l => l.gid === 'sc' && l.moves.length >= 6);
    const l2 = base.find(l => l.gid === 'dr' && l.moves.length >= 6);
    const l3 = base.find(l => l.gid === 'qg' && l.moves.length >= 6);
    const or2 = encodeOr2ClashCode({
      items: [
        { line: l1, slips: 0, elapsedMs: 4120 },
        { line: l2, slips: 1, elapsedMs: 6530 },
        { line: l3, slips: 0, elapsedMs: 3200 }
      ],
      isReply: true,
      nowMs: Date.UTC(2027, 0, 1)
    });
    const dec = decodeOr2ClashCode(or2);
    const or2RoundTripOk = !!(or2.startsWith('OR2:') && dec && dec.version === 2 &&
      dec.isClash === true && dec.isReply === true && dec.allMatched === true &&
      dec.totalSlips === 1 && Math.abs(dec.totalElapsedMs - 13850) <= 30 &&
      dec.matchedLines[0].id === l1.id && dec.matchedLines[1].id === l2.id && dec.matchedLines[2].id === l3.id);

    // 3. OR2 tamper, trailing bytes, dup hash, and unmatched-3rd-line rejection
    const tampered = or2.split('');
    tampered[10] = tampered[10] === 'A' ? 'B' : 'A';
    const tamperNull = decodeOr2ClashCode(tampered.join('')) === null;

    const fullBytes = base64UrlToBytesOr(or2.slice(4));
    const bodyWithExtra = new Uint8Array(fullBytes.length - 2 + 1);
    bodyWithExtra.set(fullBytes.subarray(0, fullBytes.length - 2), 0);
    bodyWithExtra[bodyWithExtra.length - 1] = 0x00;
    const sumEx = fnv1a16Or(bodyWithExtra);
    const fullEx = new Uint8Array(bodyWithExtra.length + 2);
    fullEx.set(bodyWithExtra, 0);
    fullEx[bodyWithExtra.length] = (sumEx >>> 8) & 0xFF;
    fullEx[bodyWithExtra.length + 1] = sumEx & 0xFF;
    const trailingNull = decodeOr2ClashCode('OR2:' + bytesToBase64UrlOr(fullEx)) === null;

    const dupRejectedOnEncode = encodeOr2ClashCode({
      items: [{ line: l1, slips: 0, elapsedMs: 1000 }, { line: l1, slips: 0, elapsedMs: 1000 }, { line: l2, slips: 0, elapsedMs: 1000 }]
    }) === '';

    const fakeLine = { side: 'w', moves: [{ from: 12, to: 28 }, { from: 52, to: 36 }, { from: 1, to: 18 }, { from: 57, to: 42 }, { from: 11, to: 27 }] };
    const or2Unmatched = encodeOr2ClashCode({
      items: [{ line: l1, slips: 0, elapsedMs: 2000 }, { line: l2, slips: 0, elapsedMs: 2000 }, { line: fakeLine, slips: 0, elapsedMs: 2000 }]
    });
    const decUnmatched = decodeOr2ClashCode(or2Unmatched);
    const unmatchedRejected = !!(decUnmatched && decUnmatched.allMatched === false && decUnmatched.matchedLines[2] === null);

    // 4. OR1 backward compatibility
    const or1 = encodeOr1GhostCode({ line: l1, slips: 0, elapsedMs: 5000, nowMs: Date.UTC(2027, 0, 1) });
    const dec1 = decodeOr1GhostCode(or1);
    const or1CompatOk = !!(dec1 && dec1.version === 1 && dec1.matchedLine && dec1.matchedLine.id === l1.id);

    // 5. synthesizeMovePurpose() pin accuracy, castling, straight ASCII <= 90 chars
    const pinPos = parseFEN('rnbqk2r/pppp1ppp/5n2/2b1p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 4');
    // Move not a pin (e.g. Bc4)
    const bc4Msg = synthesizeMovePurpose(pinPos, parseSAN(pinPos, 'Bc4'), null, 6);
    // True king pin: White Bb5 pinning Black Nc6 to Ke8
    const pinPos2 = parseFEN('r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3');
    const bb5Msg = synthesizeMovePurpose(pinPos2, parseSAN(pinPos2, 'Bb5'), null, 4);
    const pinPos3 = parseFEN('r1bqkbnr/ppp2ppp/2np4/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 0 4');
    const truePinMsg = synthesizeMovePurpose(pinPos3, parseSAN(pinPos3, 'Bb5'), null, 6);
    const castlePos = parseFEN('rnbqk2r/pppp1ppp/5n2/2b1p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4');
    const ooMsg = synthesizeMovePurpose(castlePos, parseSAN(castlePos, 'O-O'), null, 6);
    const nonAsciiRe = /[^\\x20-\\x7E]/;
    const synthOk = !bc4Msg.toLowerCase().includes('pin') &&
      !bb5Msg.toLowerCase().includes('pins') &&
      truePinMsg.toLowerCase().includes('pin') &&
      ooMsg.toLowerCase().includes('castles kingside') &&
      [bc4Msg, bb5Msg, truePinMsg, ooMsg].every(s => s.length > 0 && s.length <= 90 && !nonAsciiRe.test(s));

    // 6. synthesizeFallbackPlan() is read-only & produces 4 straight-ASCII fields
    const noPlanLine = Object.assign({}, l1);
    delete noPlanLine.p;
    const beforeStr = JSON.stringify(noPlanLine);
    const fp = synthesizeFallbackPlan(noPlanLine);
    const planOk = JSON.stringify(noPlanLine) === beforeStr &&
      !Object.prototype.hasOwnProperty.call(noPlanLine, 'p') &&
      ['g', 'b', 'r', 'w'].every(k => typeof fp[k] === 'string' && fp[k].length > 0 && !nonAsciiRe.test(fp[k]));

    return { feb31Null, leapOk, or2RoundTripOk, tamperNull, trailingNull, dupRejectedOnEncode, unmatchedRejected, or1CompatOk, synthOk, planOk };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'v38 Rivalry/Synthesis failed: ' + k));
});

test('v38 Runners & Blind Spots: S.sub/isUngradedRun 6-store isolation, overrideLastGrade windows, #next/jumpToPly/altLine/Back guards, 5-Pip Lock-In receipt, switchProfile & ghostDuel Draw', () => {
  const env = createAppEnv({ profile: 'nara' });
  const res = env.eval(`(() => {
    const timers = new Map();
    let tSeq = 900;
    const origST = window.setTimeout, origCT = window.clearTimeout;
    const origNow = Date.now;
    let fakeNow = Date.UTC(2027, 0, 1, 12, 0, 0);
    window.setTimeout = (fn, ms) => { const id = tSeq++; timers.set(id, { fn, ms }); return id; };
    window.clearTimeout = (id) => { timers.delete(id); };
    Date.now = () => fakeNow;

    const snap6 = () => JSON.stringify({ ST, POS_M, POS_ERR, REVLOG, BLITZ_REC, WORKOUT_REC });
    const stepGameplayTimers = () => {
      const batch = [...timers.entries()].filter(([, v]) => v.ms !== 380 && v.ms !== 520 && v.ms < 4000);
      batch.forEach(([id, v]) => { timers.delete(id); v.fn(); });
      return batch.length;
    };
    const pickWrongNonAlt = () => {
      for (let r = 0; r < 64; r++) {
        const p = S.pos.b[r];
        if (p && colorOf(p) === S.pos.turn) {
          for (let t = 0; t < 64; t++) {
            const mv = userMove(S.pos, r, t);
            if (mv && moveKeyOf(mv) !== moveKeyOf(S.line.moves[S.ply]) && !altLine(mv)) return mv;
          }
        }
      }
      return null;
    };
    const playLineToEnd = (makeOneSlipAtPly) => {
      let slipped = false;
      let guard = 0;
      while (S.ply < S.line.moves.length && !S.done && guard++ < 80) {
        if (userTurn()) {
          if (!slipped && makeOneSlipAtPly >= 0 && S.ply >= makeOneSlipAtPly) {
            const bad = pickWrongNonAlt();
            if (bad) { attemptMove(bad.from, bad.to, bad.promo); slipped = true; continue; }
          }
          const m = S.line.moves[S.ply];
          attemptMove(m.from, m.to, m.promo);
        }
        if (!stepGameplayTimers() && !userTurn()) break;
      }
      return slipped;
    };

    try {
      SHOW_FIRST_LAUNCH = false;
      if ($('profileModal')) $('profileModal').style.display = 'none';
      RIVAL_REC = defaultRivalRec();

      // 1. Setup lines for 5-Pip Lock-In (graded due line at >= 10 plies so slip at ply >= 4 triggers rewind!)
      const longCore = ALL.find(l => isActiveLine(l) && tierOf(l) === 'core' && l.side === 'w' && l.moves.length >= 10);
      ST[longCore.id] = { reps: 3, ivl: 6, S: 6, D: 5, ease: 2.5, due: fakeNow - 3600000, lastRev: fakeNow - 6 * DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };
      S.tab = Math.max(0, TABS.findIndex(t => t.gid === longCore.gid));
      const origTab = S.tab;

      // 2. Start 5-Pip Lock-In; verify prevTab saved, S.sub synced, #next blocked on allowSkip:false pip, jumpToPly blocked
      startFivePipLockIn();
      const liActiveOk = !!(S.lockIn && S.lockIn.active && S.sub && S.sub.kind === 'lockIn' && S.lockIn.prevTab === origTab);
      const jumpBlockedInLockIn = (() => {
        const pBefore = S.ply;
        jumpToPly(Math.max(0, S.ply - 2));
        return S.ply === pBefore;
      })();
      let nextBlockedOk = true;
      const curPip = S.lockIn.queue[S.lockIn.idx];
      if (curPip && curPip.allowSkip === false) {
        const idxBefore = S.lockIn.idx;
        advanceNextLine();
        nextBlockedOk = S.lockIn.idx === idxBefore;
      }

      // 3. Play through all 5-Pip Lock-In pips, making 1 slip on the graded due line (ply >= 4)
      let pipGuard = 0;
      while (S.lockIn && S.lockIn.active && pipGuard++ < 10) {
        const p = S.lockIn.queue[S.lockIn.idx];
        const shouldSlip = p && p.graded && S.line && S.line.moves.length >= 10;
        playLineToEnd(shouldSlip ? 4 : -1);
        const advT = [...timers.entries()].find(([, v]) => v.ms === 520);
        if (advT) { timers.delete(advT[0]); advT[1].fn(); }
        else if (S.lockIn && S.lockIn.active) break;
      }
      const fivePipReceiptOk = !!(S.lastFinish && S.lastFinish.mode === 'fivePip' &&
        Array.isArray(S.lastFinish.results) && S.lastFinish.results.length >= 1 &&
        S.lastFinish.prevTab === origTab);
      if (S.lockIn) exitFivePipLockIn();
      else {
        if (typeof render === 'function') render();
        const doneBtn = $('fcFivePipDoneBtn');
        if (doneBtn && typeof doneBtn.onclick === 'function') doneBtn.onclick();
      }
      const prevTabRestoredOk = S.tab === origTab;

      // 3b. Standalone graded Drill: verify opt-in rewind sets rewindClean===false on wrong move & Back cancels cleanly with 0 runaway moves
      const resetLongCore = () => {
        ST[longCore.id] = { reps: 3, ivl: 6, S: 6, D: 5, ease: 2.5, due: fakeNow - 3600000, lastRev: fakeNow - 6 * DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1 };
      };
      let sawRewindCleanFalse = false;
      let backCancelsRewindOk = false;
      S.mode = 'drill'; S.startMode = 'full'; S.sel = longCore.id;
      resetLongCore();
      startLine(true);
      const slippedStandalone = playLineToEnd(4);
      if (slippedStandalone && typeof startRewindPhase === 'function' && startRewindPhase({ guided: false })) {
        let rwGuard = 0, didWrong = false;
        while (S.inRewindPhase && rwGuard++ < 30) {
          if (userTurn()) {
            if (!didWrong) {
              const wb = pickWrongNonAlt();
              if (wb) { attemptMove(wb.from, wb.to, wb.promo); didWrong = true; continue; }
            }
            const rm = S.line.moves[S.ply];
            attemptMove(rm.from, rm.to, rm.promo);
          }
          if (!stepGameplayTimers() && !userTurn()) break;
        }
        sawRewindCleanFalse = !!(S.lastFinish && S.lastFinish.rewindClean === false);
        if (startRewindPhase({ guided: false })) {
          const backRes = window.__handleAndroidBack();
          const plyAfterBack = S.ply;
          stepGameplayTimers();
          stepGameplayTimers();
          backCancelsRewindOk = backRes === true && !S.inRewindPhase && S.done === true && S.ply === plyAfterBack;
        }
      }

      // 4. overrideLastGrade() during active opt-in rewind clears rewind state
      S.mode = 'drill'; S.startMode = 'full'; S.sel = longCore.id;
      resetLongCore();
      startLine(true);
      playLineToEnd(4);
      const noAuto380 = ![...timers.values()].some(v => v.ms === 380);
      const startedRwForOvr = typeof startRewindPhase === 'function' && startRewindPhase({ guided: false }) && S.inRewindPhase === true;
      overrideLastGrade('easy', { now: fakeNow });
      const ovrClearsRewindOk = noAuto380 && startedRwForOvr && !S.inRewindPhase && !(S.sub && S.sub.kind === 'rewind');

      // 5. Daily Seed altLine() blocked & 6-store byte-equality across ungraded runners
      const before6Seed = snap6();
      const ch = parseDailyBlitzChallengeCode('OR-20270101-5');
      startDailySeedBlitz(ch);
      const seedUngradedOk = isUngradedRun() === true;
      const seedAltBlocked = (() => {
        if (!S.line || !S.line.moves.length) return false;
        while (!userTurn() && S.ply < S.line.moves.length) stepGameplayTimers();
        if (!userTurn()) return false;
        const pk = posKey(S.pos);
        const expMk = moveKeyOf(S.line.moves[S.ply]);
        const ents = (ACTIVE_POS_INDEX && ACTIVE_POS_INDEX[S.line.side] && ACTIVE_POS_INDEX[S.line.side].get(pk)) || [];
        const altEnt = ents.find(e => moveKeyOf(e.move) !== expMk);
        let altMv = altEnt ? altEnt.move : null;
        if (!altMv) altMv = pickWrongNonAlt();
        if (!altMv) return false;
        const origId = S.line.id;
        const m0 = S.mistakes;
        attemptMove(altMv.from, altMv.to, altMv.promo);
        return S.line.id === origId && !S.altBranch && S.mistakes === m0 + 1;
      })();
      endBlitzRun('Time!');
      const seedIsolatedOk = snap6() === before6Seed;

      // 6. ghostDuel full playthrough + <= 200ms Draw + 6-store isolation (except RIVAL_REC)
      const duelLine = getAllCompiledBaseLines().find(l => l.gid === 'sc' && l.side === 'w' && l.moves.length >= 6);
      const before6Duel = snap6();
      const rDuelBefore = RIVAL_REC.duelD || 0;
      const duelStart = startGhostDuel({
        matchedLine: duelLine, slips: 0, elapsedMs: 5000, side: duelLine.side, rawCode: 'OR1:TEST'
      });
      const duelSubOk = duelStart && isUngradedRun() === true && S.sub && S.sub.kind === 'ghostDuel';
      const duelJumpBlocked = (() => { const p0 = S.ply; jumpToPly(0); return S.ply === p0; })();
      fakeNow += 5120; // +120ms delta -> within <= 200ms Draw band!
      playLineToEnd(-1);
      const duelDrawOk = !!(S.lastFinish && S.lastFinish.tie === true && (RIVAL_REC.duelD || 0) === rDuelBefore + 1);
      const duelIsolatedOk = snap6() === before6Duel;
      if (S.ghostDuel) exitGhostDuel(true);

      // 7. revengeBounty 6-store isolation
      const bLine = ALL.find(l => isActiveLine(l) && tierOf(l) === 'core' && l.side === 'w' && l.moves.length >= 6);
      const before6Bounty = snap6();
      const bStarted = startRevengeBounty({
        id: 'b_test_1', gameUuid: 'g_b_1', pk: bLine.keys[2], ply: 2, anchorLineId: bLine.id,
        side: 'w', opponentName: 'BountyOpp', opponentRating: 1300, expectedSan: bLine.sans[2], playedSan: 'h3', endTimeSec: Math.floor(fakeNow / 1000) - 3600
      });
      const bountyUngradedOk = bStarted && isUngradedRun() === true && S.sub && S.sub.kind === 'revenge';
      if (S.revengeBounty) exitRevengeBounty(true);
      const bountyIsolatedOk = snap6() === before6Bounty;

      // 8. switchProfile() clears S.lastOwnSharedCode
      S.lastOwnSharedCode = 'OR2:OWNTESTCODE1234567890123456';
      switchProfile('yatta');
      const clearedShareOnSwitch = S.lastOwnSharedCode === '';
      switchProfile('nara');

      return {
        liActiveOk, jumpBlockedInLockIn, nextBlockedOk, fivePipReceiptOk, prevTabRestoredOk,
        sawRewindCleanFalse, backCancelsRewindOk,
        ovrClearsRewindOk, seedUngradedOk, seedAltBlocked, seedIsolatedOk,
        duelSubOk, duelJumpBlocked, duelDrawOk, duelIsolatedOk,
        bountyUngradedOk, bountyIsolatedOk, clearedShareOnSwitch
      };
    } finally {
      window.setTimeout = origST;
      window.clearTimeout = origCT;
      Date.now = origNow;
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'v38 Runners/BlindSpots failed: ' + k));
});

test('SRS Phase 1: D-firewall, Auto-Easy, Day-1 floor, elapsedDays floor, migrateSt38, Nara snap reconcile, CORE_PK_MV, POS_M.S, budget governor & Park', () => {
  const naraPath = path.join(__dirname, 'fixtures', 'progress-v37-day1.json');
  assert.ok(fs.existsSync(naraPath), 'missing fixture: ' + naraPath);
  const naraJson = fs.readFileSync(naraPath, 'utf8');
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const t0 = new Date('2027-01-02T12:00:00Z').getTime();
    const core = ALL.filter(isQueueLine);
    const [l0, l1, l2, l3, l4, l5] = core;
    const longL = core.find(x => getUserTurnPlies(x).length >= 10);
    const longUp = getUserTurnPlies(longL);
    const longTail = longUp[longUp.length - 1];

    // 1. First-class easy, autoEasy 1.35x, symmetric fsrsNextD downward damping, Good-streak D recovery, 6-gate Auto-Easy
    const dDown = fsrsNextD(9.0, 4);
    const dDownOk = dDown <= 7.8 && dDown >= 1;
    ST[l0.id] = { reps: 4, ivl: 10, ease: 2.5, due: t0 - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 6.5, lastRev: t0 - 11*DAY };
    const rManEasy = gradeAnki(l0, 'easy', { now: t0 });
    ST[l1.id] = { reps: 4, ivl: 10, ease: 2.5, due: t0 - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 6.5, lastRev: t0 - 11*DAY };
    const rAutoEasy = gradeAnki(l1, 'easy', { now: t0, autoEasy: true });
    const easyOk = rManEasy.grade === 'easy' && rAutoEasy.autoEasy === true && rManEasy.S > rAutoEasy.S && rAutoEasy.S > 10;

    ST[l2.id] = { reps: 4, ivl: 10, ease: 2.5, due: t0 - DAY, lapses: 1, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 7.0, lastRev: t0 - 11*DAY };
    const dRecBefore = ST[l2.id].D;
    const rawGoodD = fsrsNextD(dRecBefore, 3);
    gradeAnki(l2, 'good', { now: t0 });
    const goodStreakDRecoverOk = ST[l2.id].D < rawGoodD && ST[l2.id].D >= 4.5;

    const revGoodRec = { state: 'review', reps: 4, ivl: 10, S: 10, D: 5, s: 2, due: t0 - DAY, lastRev: t0 - 11*DAY };
    const cfg = ankiCfg();
    const aePass = evaluateDrillGrade(longL, new Set(), new Set(), { ply: longUp[0], sec: 2.0 }, revGoodRec, cfg, {
      attemptedCount: longUp.length, testedUserMoves: 6, autoTo: 0, usedHint: false, misclickUsed: false, fromRetry: false,
      elapsedSec: 9, validTiming: true, minPlayedSec: 0.8, slowestPlayedSec: 3.1, avgPlayedSec: 1.5, now: t0
    });
    const aeFrozen = evaluateDrillGrade(longL, new Set(), new Set(), { ply: longUp[0], sec: 0.1 }, revGoodRec, cfg, {
      attemptedCount: longUp.length, testedUserMoves: 6, autoTo: 0, usedHint: false, misclickUsed: false, fromRetry: false,
      elapsedSec: 0.5, validTiming: false, minPlayedSec: 0.1, slowestPlayedSec: 0.1, avgPlayedSec: 0.1, now: t0
    });
    const aeHint = evaluateDrillGrade(longL, new Set(), new Set(), { ply: longUp[0], sec: 2.0 }, revGoodRec, cfg, {
      attemptedCount: longUp.length, testedUserMoves: 6, autoTo: 0, usedHint: true, misclickUsed: false, fromRetry: false,
      elapsedSec: 9, validTiming: true, minPlayedSec: 0.8, slowestPlayedSec: 3.1, avgPlayedSec: 1.5, now: t0
    });
    const aeMisclick = evaluateDrillGrade(longL, new Set(), new Set(), { ply: longUp[0], sec: 2.0 }, revGoodRec, cfg, {
      attemptedCount: longUp.length, testedUserMoves: 6, autoTo: 0, usedHint: false, misclickUsed: true, fromRetry: false,
      elapsedSec: 9, validTiming: true, minPlayedSec: 0.8, slowestPlayedSec: 3.1, avgPlayedSec: 1.5, now: t0
    });
    const aeRetry = evaluateDrillGrade(longL, new Set(), new Set(), { ply: longUp[0], sec: 2.0 }, revGoodRec, cfg, {
      attemptedCount: longUp.length, testedUserMoves: 6, autoTo: 0, usedHint: false, misclickUsed: false, fromRetry: true,
      elapsedSec: 9, validTiming: true, minPlayedSec: 0.8, slowestPlayedSec: 3.1, avgPlayedSec: 1.5, now: t0
    });
    const autoEasyGatesOk = aePass.q === 'easy' && aePass.autoEasy === true &&
      aeFrozen.q === 'good' && !aeFrozen.autoEasy &&
      aeHint.q === 'good' && !aeHint.autoEasy &&
      aeMisclick.q === 'good' && !aeMisclick.autoEasy &&
      aeRetry.q === 'good' && !aeRetry.autoEasy;

    // 2. 4-point D-firewall: intro stamps dDay; abandoned review lapses + stamps dDay w/o D hike; learning D<=6.2; relearning D frozen; early/retry/warm no D bump; early miss no-op
    const dk0 = localDayKey(new Date(t0));
    const origNow = Date.now;
    let introDDayOk = false;
    try {
      Date.now = () => t0;
      delete ST[l3.id];
      S.mode = 'drill'; S.line = l3; S.intro = true; S.extIntro = false; S.graded = false; S.done = false;
      S.plyMissed = new Set(); S.plyHinted = new Set(); S.moveTimes = []; S.autoTo = 0; S.ply = l3.moves.length;
      finish();
      introDDayOk = ST[l3.id] && ST[l3.id].dDay === dk0 && ST[l3.id].dDayBump === 0 && ST[l3.id].m38 === 1;
    } finally { Date.now = origNow; }

    ST[l4.id] = { reps: 4, ivl: 10, ease: 2.5, due: t0 - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 5.5, lastRev: t0 - 11*DAY };
    gradeAnki(l4, 'again', { now: t0, abandoned: true });
    const abRevOk = ST[l4.id].state === 'relearning' && ST[l4.id].lapses === 1 && ST[l4.id].D === 5.5 && ST[l4.id].dDay === dk0;
    const dAfterAb = ST[l4.id].D;
    gradeAnki(l4, 'again', { now: t0 + 15*MIN }); // relearning follow-up
    const relearnDFrozenOk = ST[l4.id].D === dAfterAb;

    ST[l5.id] = { reps: 1, ivl: 10/1440, ease: 2.0, due: t0 - MIN, lapses: 0, s: 0, state: 'learning', step: 0, seen: 1, S: 0, D: 6.1, lastRev: 0, dDay: '2026-12-30' };
    gradeAnki(l5, 'again', { now: t0 });
    const learnCapOk = ST[l5.id].D <= 6.2;
    const dBeforeGuards = ST[l5.id].D;
    const dueBeforeEarly = t0 + 30*MIN;
    ST[l5.id].due = dueBeforeEarly;
    gradeAnki(l5, 'again', { now: t0 + 1*MIN }); // early miss -> no-op
    const earlyLearnNoopOk = ST[l5.id].D === dBeforeGuards && ST[l5.id].due === dueBeforeEarly;
    ST[l5.id].due = t0 - MIN;
    gradeAnki(l5, 'again', { now: t0 + 2*MIN, fromRetry: true });
    const retryNoDBumpOk = ST[l5.id].D === dBeforeGuards;

    // 3. Mandatory Day-1 consolidation floor even at fsrsRet = 0.85
    const prevRet = S.anki.fsrsRet;
    S.anki.fsrsRet = 0.85;
    const lDay1 = core[6];
    ST[lDay1.id] = { reps: 1, ivl: 10/1440, ease: 2.5, due: t0 - MIN, lapses: 0, s: 0, state: 'learning', step: 0, seen: 1, S: 1.2, D: 5.0, lastRev: t0 - 15*MIN };
    const rDay1 = gradeAnki(lDay1, 'good', { now: t0 });
    const day1FloorOk = rDay1.state === 'review' && rDay1.S <= 1.5 && rDay1.ivl === 1;

    // 4. elapsedDays rollover floor (!isSameStudyDay && wasDue && revAnchor>0) + snapToStudyDay <3h kept
    const lRoll = core[7];
    // Late night 23:30 day 1 -> early morning 05:30 day 2 (only 6h raw, but next study day boundary elapsed!)
    const tLate = new Date(2027, 0, 2, 23, 30, 0).getTime();
    const tNextAm = new Date(2027, 0, 3, 5, 30, 0).getTime();
    ST[lRoll.id] = { reps: 3, ivl: 1, ease: 2.5, due: snapToStudyDay(tLate, 1), lapses: 0, s: 1, state: 'review', step: 0, seen: 1, S: 1.5, D: 5.0, lastRev: tLate };
    const rRoll = gradeAnki(lRoll, 'good', { now: tNextAm });
    const expectedRawR = fsrsR((tNextAm - tLate) / DAY, 1.5);
    const expectedFloorR = fsrsR(0.80 * safeDayDiff(tNextAm, tLate), 1.5);
    const elapsedFloorOk = rRoll.R < expectedRawR && Math.abs(rRoll.R - expectedFloorR) < 0.002;
    const t030am = new Date(2027, 0, 3, 0, 30, 0).getTime();
    const t2am = new Date(2027, 0, 3, 2, 0, 0).getTime();
    const t4am = new Date(2027, 0, 3, 4, 0, 0).getTime();
    const snap3hKeptOk = snapToStudyDay(t030am, 1) === t4am && snapToStudyDay(t2am, 1) > t4am;
    S.anki.fsrsRet = prevRet;

    // 5. Fair awaitingPartialConfirm: capped 1.85x, fail uses partialTs, 1-time tail re-confirm then lapse
    const lPart = core[8];
    ST[lPart.id] = { reps: 4, ivl: 10, ease: 2.5, due: t0 - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 5.0, lastRev: t0 - 11*DAY };
    gradeAnki(lPart, 'partial', { now: t0, zone: 'tail' });
    const pRe = gradeAnki(lPart, 'partial', { now: t0 + DAY, zone: 'tail', maxFail: 1 });
    const partialRetryOnceOk = pRe.state === 'review' && pRe.partialConfirm === true && ST[lPart.id].partialConfirmRetry === 1;
    const pFail = gradeAnki(lPart, 'partial', { now: t0 + 2*DAY, zone: 'tail', maxFail: 1 });
    const partialSecondLapseOk = pFail.state === 'relearning' && pFail.lapses === 1 && !ST[lPart.id].partialConfirmRetry;

    const lPartCap = core[9];
    ST[lPartCap.id] = { reps: 4, ivl: 10, ease: 2.5, due: t0 - DAY, lapses: 0, s: 2, state: 'review', step: 0, seen: 1, S: 10, D: 5.0, lastRev: t0 - 11*DAY };
    gradeAnki(lPartCap, 'partial', { now: t0, zone: 'tail' });
    ST[lPartCap.id].pendingS = 10;
    const pCapOk = gradeAnki(lPartCap, 'good', { now: t0 + 60*DAY });
    const partialCap185Ok = pCapOk.S <= 18.51 && pCapOk.S >= 18.4;

    // 6. migrateSt38 non-destructive D-heal + REPS_V4/mergeMaps round-trip + effectiveNewCap 7d recency filter
    const lOldLearn = core[10], lFreshLearn = core[11];
    ST = {};
    ST[lOldLearn.id] = { state: 'learning', reps: 1, ivl: 10/1440, due: t0 - 10*DAY, lastRev: t0 - 10*DAY, learnTs: t0 - 10*DAY, D: 9.0, S: 0, seen: 1, depthPly: 12, stageIntroFromPly: 10, partialConfirmRetry: 1 };
    ST[lFreshLearn.id] = { state: 'learning', reps: 1, ivl: 10/1440, due: t0 - DAY, lastRev: t0 - DAY, learnTs: t0 - DAY, D: 7.5, S: 0, seen: 1 };
    // Add 5 more >7d old learning cards (total 6 old + 1 fresh = 7 total, only 1 recent!)
    core.slice(12, 17).forEach(xl => { ST[xl.id] = { state: 'learning', reps: 1, ivl: 10/1440, due: t0 - 9*DAY, lastRev: t0 - 9*DAY, learnTs: t0 - 9*DAY, D: 5.0, S: 0, seen: 1 }; });
    migrateSt38(t0);
    const migNonDestructiveOk = !!ST[lOldLearn.id] && ST[lOldLearn.id].D === 6.0 && ST[lFreshLearn.id].D === 6.0 && ST[lOldLearn.id].m38 === 1;
    const recencyCapOk = effectiveNewCap(t0) > 0;
    const enc4 = encodeSave();
    const dec4 = JSON.parse(decodeURIComponent(escape(atob(enc4.slice('REPS_V4:'.length)))));
    const st4 = dec4.st[lOldLearn.id];
    const rtOk = !!(st4 && st4.m38 === 1 && st4.depthPly === 12 && st4.stageIntroFromPly === 10 && st4.partialConfirmRetry === 1);
    const mMap = mergeMaps({}, { [lOldLearn.id]: { state: 'review', reps: 3, ivl: 5, S: 5, D: 5, due: t0 + DAY, modTs: t0, m38: 1, depthPly: 12, stageIntroFromPly: 10, partialConfirmRetry: 1 } });
    const mergeCarryOk = mMap[lOldLearn.id].m38 === 1 && mMap[lOldLearn.id].depthPly === 12 && mMap[lOldLearn.id].stageIntroFromPly === 10 && mMap[lOldLearn.id].partialConfirmRetry === 1;

    // 7. CORE_PK_MV side|pk, POS_M.S seed 1.2, isAutoPos 0.88 hysteresis at ok>=5
    const sampleCore = core[0];
    const scPk = sampleCore.keys[0];
    const scMv = moveKeyOf(sampleCore.moves[0]);
    const corePkOk = CORE_PK_MV.get(sampleCore.side + '|' + scPk) === scMv &&
      !CORE_PK_MV.has((sampleCore.side === 'w' ? 'b' : 'w') + '|' + scPk) &&
      isNonCorePosConflict({ id: 'fake_noncore', t: 'extra', side: sampleCore.side }, scPk, { from: 'a2', to: 'a3' }) === true &&
      isNonCorePosConflict(sampleCore, scPk, sampleCore.moves[0]) === false;
    const pkTest = 'TEST_PK_HYST';
    POS_M[pkTest] = { ok: 4, last: t0 - 1.5*DAY, bad: 0, S: 12 };
    const rHyst = posR(POS_M[pkTest], t0);
    const hyst4 = rHyst >= 0.88 && rHyst < 0.93 ? !isAutoPos(pkTest, t0) : true;
    POS_M[pkTest] = { ok: 5, last: t0 - 1.5*DAY, bad: 0, S: 12 };
    const rHyst5 = posR(POS_M[pkTest], t0);
    // Use an explicit dt where R is between 0.88 and 0.93 for S=10 (fsrsR(10,10)=0.90)
    POS_M[pkTest] = { ok: 4, last: t0 - 10*DAY, bad: 0, S: 10 };
    const rMid = posR(POS_M[pkTest], t0);
    const auto4 = isAutoPos(pkTest, t0);
    POS_M[pkTest].ok = 5;
    const auto5 = isAutoPos(pkTest, t0);
    delete POS_M[pkTest];
    const hystOk = hyst4 && rMid >= 0.88 && rMid < 0.93 && auto4 === false && auto5 === true;
    // play() FSRS-lite POS_M.S seed 1.2 when curS <= 0
    const playL = core[1];
    const playPly = getUserTurnPlies(playL)[0];
    const playPk = playL.keys[playPly];
    delete POS_M[playPk];
    S.mode = 'drill'; S.line = playL; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.spotDrill = false; S.workout = null; S.inRewindPhase = false; S.ghostDuel = null; S.revengeBounty = null; S.lockIn = null;
    S.ply = playPly; S.autoTo = 0; S.plyMissed = new Set(); S.plyHinted = new Set(); S.hint = 0; S.pos = startPos();
    for (let k = 0; k < playPly; k++) S.pos = makeMove(S.pos, playL.moves[k]);
    play(playL.moves[playPly], true);
    const posMSeedOk = POS_M[playPk] && POS_M[playPk].S === 1.2 && POS_M[playPk].ok === 1;

    // 8. effectiveReviewCap (12..35 + return-from-break <=20), pickBacklogReviews 80/20, 2d->3d spillover & sibling +2.5 load
    S.maxRevDay = 0; S.budgetMin = 45;
    STUDY_TIME.days = { [prevStudyDayKey(t0)]: 100, [prevStudyDayKey(studyDayStart(t0) - 1000)]: 120 };
    const rampCapOk = effectiveReviewCap(t0, 0, 0) <= 20 && effectiveReviewCap(t0, 0, 0) >= 12;
    STUDY_TIME.days = { [prevStudyDayKey(t0)]: 1200, [prevStudyDayKey(studyDayStart(t0) - 1000)]: 1200 };
    const normCap = effectiveReviewCap(t0, 0, 0);
    const normCapOk = normCap >= 12 && normCap <= 35;

    ST = {};
    const blLines = core.slice(0, 30);
    blLines.forEach((xl, idx) => {
      if (idx < 18) ST[xl.id] = { state: 'review', reps: 4, ivl: 10, S: 10, D: 5, due: t0 - 1*DAY, lastRev: t0 - 11*DAY, seen: 1 };
      else ST[xl.id] = { state: 'review', reps: 4, ivl: 5, S: 5, D: 5, due: t0 - 40*DAY, lastRev: t0 - 45*DAY, seen: 1 };
    });
    const picked20 = pickBacklogReviews(blLines, 20, t0);
    const drainCnt = picked20.filter(xl => ST[xl.id].due <= t0 - 30*DAY).length;
    const backlogSplitOk = picked20.length === 20 && drainCnt >= 3 && drainCnt <= 8;

    // 2d -> 3d spillover when day 2 >= ceil(ceiling * 1.15)
    ST = {};
    core.slice(0, 14).forEach(xl => { ST[xl.id] = { state: 'review', reps: 3, ivl: 2, S: 2, D: 5, due: snapToStudyDay(t0, 2), seen: 1 }; });
    const spillRes = loadBalancedFuzzIvl(2, 180, t0, core[15].id, { allowShortSpill: true, curS: 2.0, ceiling: 12 });
    const spillOk = spillRes === 3;

    // 9. REVLOG 'e' flag + countsForSession exclusion on early learning + fcParkBtn renders when lapses>=4
    const lEarly = core[16];
    ST[lEarly.id] = { state: 'learning', reps: 1, ivl: 10/1440, S: 0, D: 5, step: 0, due: t0 + 30*MIN, learnTs: t0 - 20*MIN, seen: 1 };
    const sessBefore = S.sessionStats.done;
    try {
      Date.now = () => t0;
      S.mode = 'drill'; S.line = lEarly; S.intro = false; S.extIntro = false; S.ungradedReplay = false; S.spotDrill = false; S.graded = false; S.done = false;
      S.plyMissed = new Set(); S.plyHinted = new Set(); S.moveTimes = []; S.autoTo = 0; S.ply = lEarly.moves.length;
      finish();
    } finally { Date.now = origNow; }
    const lastRl = REVLOG[REVLOG.length - 1];
    const earlyFlagOk = lastRl.flag === 'e' && S.sessionStats.done === sessBefore;

    const lPark = core[17];
    ST[lPark.id] = { state: 'relearning', reps: 3, ivl: 10/1440, S: 1, D: 7, step: 0, lapses: 4, leech: 1, due: t0 - MIN, seen: 1 };
    S.mode = 'drill'; S.line = lPark; S.done = true; S.graded = true;
    S.lastFinish = { mode: 'drill', line: lPark, before: { state: 'review', ivl: 5, S: 5, D: 7, lapses: 3, s: 0, reps: 3 }, res: { ...ST[lPark.id] }, elapsedSec: 12, cleanCnt: 3, totalUser: 5, q: 'again', highlights: [], newAuto: 0 };
    const fcHtml = buildFinishCardHtml();
    const parkHtmlOk = typeof fcHtml === 'string' && fcHtml.includes('id="fcParkBtn"') && fcHtml.includes('Park to Sideline');

    // 10. Real Nara backup migrateSt38 + reconcileAutoSnapCap smoke test
    let naraOk = false;
    const rawNara = ${JSON.stringify(naraJson)};
    if (rawNara) {
      const bak = JSON.parse(rawNara);
      ST = JSON.parse(JSON.stringify(bak.st || {}));
      const countBefore = Object.keys(ST).length;
      DAILY_STAT = JSON.parse(JSON.stringify(bak.daily || { day: '2027-01-01', snap: null }));
      STUDY_TIME = JSON.parse(JSON.stringify(bak.time || { days: {} }));
      PATCHES = JSON.parse(JSON.stringify(bak.patches || { groups: [], added: [], updated: {}, removed: [] }));
      POS_M = JSON.parse(JSON.stringify(bak.posM || {}));
      POS_ERR = JSON.parse(JSON.stringify(bak.posErr || { _migrated: 1 }));
      REVLOG = JSON.parse(JSON.stringify(bak.revlog || []));
      S.maxRevDay = 0;
      if (bak.prefs && bak.prefs.budgetMin) S.budgetMin = bak.prefs.budgetMin;
      if (bak.prefs && bak.prefs.anki) {
        Object.keys(bak.prefs.anki).forEach(k => { if (k in S) S[k] = bak.prefs.anki[k]; });
      }
      rebuildRepertoire();
      const snapBefore = (DAILY_STAT.snap && DAILY_STAT.snap.revIds) ? DAILY_STAT.snap.revIds.length : 0;
      const tNara = new Date('2027-01-01T15:00:00Z').getTime();
      const doneBefore = dailyProgress(tNara).done;
      migrateSt38(tNara);
      reconcileAutoSnapCap(tNara);
      const doneAfter = dailyProgress(tNara).done;
      const countAfter = Object.keys(ST).length;
      const snapAfter = (DAILY_STAT.snap && DAILY_STAT.snap.revIds) ? DAILY_STAT.snap.revIds.length : 0;
      const allM38 = Object.keys(ST).every(k => ST[k] && ST[k].m38 === 1);
      naraOk = countAfter === countBefore && allM38 && doneBefore === 4 && doneAfter === 4 && (snapBefore <= 35 || snapAfter <= 35) && snapAfter < snapBefore;
    }

    return {
      dDownOk, easyOk, goodStreakDRecoverOk, autoEasyGatesOk,
      introDDayOk, abRevOk, relearnDFrozenOk, learnCapOk, earlyLearnNoopOk, retryNoDBumpOk,
      day1FloorOk, elapsedFloorOk, snap3hKeptOk,
      partialRetryOnceOk, partialSecondLapseOk, partialCap185Ok,
      migNonDestructiveOk, recencyCapOk, rtOk, mergeCarryOk,
      corePkOk, hystOk, posMSeedOk,
      rampCapOk, normCapOk, backlogSplitOk, spillOk,
      earlyFlagOk, parkHtmlOk, naraOk
    };
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'SRS Phase 1 failed: ' + k));
});

test('SRS Phase 2: progressive depth scaffolding (r.depthPly), decoupled unlock, stageIntro, override atomicity, sub-runner bypass, Young cap & sibling guard', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const t0 = new Date('2027-01-05T12:00:00Z').getTime();
    const origNow = Date.now;
    try {
      Date.now = () => t0;
      const core = ALL.filter(isQueueLine);
      const longCore = core.find(l => l.k !== 'p' && tierOf(l) === 'core' && getUserTurnPlies(l).length >= 13);
      const shortCore = core.find(l => l.k !== 'p' && tierOf(l) === 'core' && getUserTurnPlies(l).length >= 5 && getUserTurnPlies(l).length <= 8);
      const microTailCore = core.find(l => {
        if (l.k === 'p' || tierOf(l) !== 'core') return false;
        const u = getUserTurnPlies(l);
        const bpIdx = l.bp > 0 ? Math.max(0, u.findIndex(p => p >= l.bp)) : 0;
        const tc = Math.max(bpIdx + 2, 6);
        return u.length >= 9 && (u.length - tc) >= 1 && (u.length - tc) <= 3;
      });
      const trapLine = ALL.find(l => isActiveLine(l) && (l.k === 'p' || tierOf(l) === 'trap') && getUserTurnPlies(l).length >= 9) || ALL.find(l => l.k === 'p');

      // 1. Chunking math + micro-tail snap + short/trap untouched
      POS_M = {};
      const initLong = computeInitialDepthPly(longCore, t0);
      const initLongOk = initLong > 0 && initLong < longCore.moves.length;
      const initShortOk = computeInitialDepthPly(shortCore, t0) === shortCore.moves.length;
      const initMicroOk = !microTailCore || computeInitialDepthPly(microTailCore, t0) === microTailCore.moves.length;
      const initTrapOk = !trapLine || computeInitialDepthPly(trapLine, t0) === trapLine.moves.length;
      const nextPly = computeNextStageDepthPly(longCore, initLong);
      const nextAdvancesOk = nextPly > initLong && nextPly <= longCore.moves.length;
      const meta1 = stageMetaForLine(longCore, initLong);
      const metaOk = meta1.isStaged === true && meta1.stageNum === 1 && meta1.totalStages >= 2;

      // 2. S.intro persists r.depthPly & effectiveEndPly isolates strictly to graded Drill
      ST = {};
      S.mode = 'drill'; S.sel = longCore.id; S.line = longCore; S.spotDrill = false; S.workout = null; S.ungradedReplay = false; S.stageFullOverride = false;
      S.inRewindPhase = false; S.ghostDuel = null; S.revengeBounty = null; S.lockIn = null; S.sandbox = null;
      startLine(false);
      const introStagedOk = S.intro === true && S.stageIntroEndPly === initLong && effectiveEndPly(longCore, recOf(longCore)) === initLong;
      S.ply = initLong; S.plyMissed = new Set(); S.plyHinted = new Set(); S.moveTimes = [];
      finish();
      const introPersistedOk = ST[longCore.id].depthPly === initLong && S.lastFinish.stageEndPly === initLong;

      // Sub-runner bypass checks
      S.mode = 'learn'; const bypassLearn = effectiveEndPly(longCore, ST[longCore.id]) === longCore.moves.length;
      S.mode = 'drill'; S.spotDrill = true; const bypassSpot = effectiveEndPly(longCore, ST[longCore.id]) === longCore.moves.length;
      S.spotDrill = false; S.ungradedReplay = true; const bypassUngraded = effectiveEndPly(longCore, ST[longCore.id]) === longCore.moves.length;
      S.ungradedReplay = false; S.mode = 'blitz'; const bypassBlitz = effectiveEndPly(longCore, ST[longCore.id]) === longCore.moves.length;
      S.mode = 'drill'; S.workout = { kind: 'cram', over: false }; const bypassWorkout = effectiveEndPly(longCore, ST[longCore.id]) === longCore.moves.length;
      S.workout = null; S.ghostDuel = { active: true }; const bypassDuel = effectiveEndPly(longCore, ST[longCore.id]) === longCore.moves.length;
      S.ghostDuel = null; S.revengeBounty = { id: 'b1' }; const bypassRev = effectiveEndPly(longCore, ST[longCore.id]) === longCore.moves.length;
      S.revengeBounty = null; S.lockIn = { active: true }; const bypassLock = effectiveEndPly(longCore, ST[longCore.id]) === longCore.moves.length;
      S.lockIn = null;
      const bypassAllOk = bypassLearn && bypassSpot && bypassUngraded && bypassBlitz && bypassWorkout && bypassDuel && bypassRev && bypassLock;

      // 3. Decoupled Stage k->k+1 unlock (NO extPending, future due kept) + S.stageIntro reload safety + stageIntroMissOnly no-lapse + confirm
      ST[longCore.id] = { state: 'review', reps: 4, ivl: 4, S: 4, D: 5.0, due: t0 - DAY, lastRev: t0 - 5*DAY, lapses: 0, s: 2, seen: 1, depthPly: initLong, m38: 1 };
      const rUnl = gradeAnki(longCore, 'good', { now: t0 });
      const decoupledUnlockOk = rUnl.stageUnlocked === true &&
        rUnl.stageIntroFromPly === initLong &&
        !ST[longCore.id].extPending &&
        ST[longCore.id].due >= t0 + DAY &&
        (nextPly >= longCore.moves.length ? !ST[longCore.id].depthPly : ST[longCore.id].depthPly === nextPly);

      // Simulate due arrival for stageIntro guided pass
      const tDue = ST[longCore.id].due + MIN;
      Date.now = () => tDue;
      S.mode = 'drill'; S.sel = longCore.id; S.line = longCore; S.isFromRetry = false; S.ungradedReplay = false;
      startLine(false);
      const enteredStageIntroOk = S.stageIntro === true && S.autoTo === initLong;
      S.ply = effectiveEndPly(longCore, ST[longCore.id]); S.plyMissed = new Set(); S.plyHinted = new Set(); S.moveTimes = [];
      finish();
      const stageIntroDoneOk = S.lastFinish.mode === 'stageIntro' && ST[longCore.id].stageIntroFromPly === initLong && ST[longCore.id].learnTs > ST[longCore.id].lastRev;
      // Reload safety: learnTs > lastRev prevents re-entering stageIntro
      S.isFromRetry = false;
      startLine(false);
      const noReenterStageIntroOk = S.stageIntro === false;

      // stageIntroMissOnly retries +10m with zero lapse, zero D hike, zero S reset
      const sBeforeMiss = ST[longCore.id].S, dBeforeMiss = ST[longCore.id].D, lapBeforeMiss = ST[longCore.id].lapses;
      const tCheck = tDue + 12*MIN;
      const rSiMiss = gradeAnki(longCore, 'again', { now: tCheck, stageIntroMissOnly: true });
      const stageMissNoLapseOk = rSiMiss.stageIntroRetry === true &&
        ST[longCore.id].state === 'review' &&
        ST[longCore.id].S === sBeforeMiss &&
        ST[longCore.id].D === dBeforeMiss &&
        ST[longCore.id].lapses === lapBeforeMiss &&
        ST[longCore.id].stageIntroFromPly === initLong;

      // Clean confirm clears stageIntroFromPly
      const tConfirm = tDue + 25*MIN;
      gradeAnki(longCore, 'good', { now: tConfirm + DAY });
      const stageConfirmClearedOk = !ST[longCore.id].stageIntroFromPly;

      // 4. overrideLastGrade('shaky') rolls back premature stage unlock; 'easy' keeps/grants it
      Date.now = () => t0;
      ST[longCore.id] = { state: 'review', reps: 4, ivl: 4, S: 4, D: 5.0, due: t0 - DAY, lastRev: t0 - 5*DAY, lapses: 0, s: 2, seen: 1, depthPly: initLong, m38: 1 };
      S.mode = 'drill'; S.line = longCore; S.intro = false; S.extIntro = false; S.stageIntro = false; S.ungradedReplay = false; S.spotDrill = false; S.graded = false; S.done = false;
      S.autoTo = 0; S.ply = initLong; S.plyMissed = new Set(); S.plyHinted = new Set(); S.moveTimes = [];
      finish();
      const unlockedBeforeOvr = S.lastFinish.stageUnlocked === true && ST[longCore.id].stageIntroFromPly === initLong;
      overrideLastGrade('shaky', { now: t0 });
      const shakyRollbackOk = unlockedBeforeOvr && ST[longCore.id].depthPly === initLong && !ST[longCore.id].stageIntroFromPly && S.lastFinish.stageUnlocked === false;
      overrideLastGrade('easy', { now: t0 });
      const easyGrantOk = ST[longCore.id].stageIntroFromPly === initLong && S.lastFinish.stageUnlocked === true;

      // 5. computeStabilityLadder caps active staged review cards at Young
      const stagedFirmLine = longCore;
      ST = { [stagedFirmLine.id]: { state: 'review', reps: 8, ivl: 45, S: 45, D: 4.5, due: t0 + 30*DAY, lastRev: t0 - 2*DAY, seen: 1, depthPly: initLong } };
      const lad = computeStabilityLadder([stagedFirmLine], t0);
      const youngCapOk = lad.buckets.young === 1 && lad.buckets.firm === 0 && lad.buckets.deep === 0;

      // 6. Sibling active-prefix guard in learningWorkingSet (ranked.length > lim) and pickNewLine
      let sisA = null, sisB = null, nonSis = null;
      for (let i = 0; i < core.length && !sisA; i++) {
        for (let j = i + 1; j < core.length; j++) {
          if (isSisterLine(core[i], core[j])) { sisA = core[i]; sisB = core[j]; break; }
        }
      }
      nonSis = core.find(x => sisA && sisB && x.gid === sisA.gid && x.id !== sisA.id && x.id !== sisB.id && !isSisterLine(x, sisA) && !isSisterLine(x, sisB));
      let sibLearnGuardOk = true;
      if (sisA && sisB && nonSis) {
        ST = {};
        ST[sisA.id] = { state: 'learning', reps: 1, ivl: 10/1440, due: t0 - 5*MIN, S: 0, D: 4.0, step: 1, seen: 1, learnTs: t0 - MIN };
        ST[sisB.id] = { state: 'learning', reps: 1, ivl: 10/1440, due: t0 - 5*MIN, S: 0, D: 4.1, step: 1, seen: 1, learnTs: t0 - MIN };
        ST[nonSis.id] = { state: 'learning', reps: 1, ivl: 10/1440, due: t0 - 5*MIN, S: 0, D: 7.0, step: 0, seen: 1, learnTs: t0 - MIN };
        const ws = learningWorkingSet([sisA, sisB, nonSis], t0, 2);
        const wsGuard = ws.wsIds.has(sisA.id) && ws.wsIds.has(nonSis.id) && !ws.wsIds.has(sisB.id);
        // pickNewLine avoids sister of active learning line sisA in same gid
        delete ST[sisB.id];
        delete ST[nonSis.id];
        const picked = pickNewLine([sisB, nonSis], false, t0);
        const pickGuard = picked && picked.id === nonSis.id;
        sibLearnGuardOk = wsGuard && pickGuard;
      }

      // 7. Straight ASCII Stage badge on Finish Card & #turnProg (no curly quotes)
      ST = { [longCore.id]: { state: 'review', reps: 4, ivl: 4, S: 4, D: 5, due: t0 + 3*DAY, lastRev: t0 - DAY, seen: 1, depthPly: initLong } };
      S.mode = 'drill'; S.line = longCore; S.done = true; S.graded = true; S.intro = false; S.stageIntro = false; S.ungradedReplay = false; S.spotDrill = false; S.workout = null; S.stageFullOverride = false;
      S.lastFinish = {
        mode: 'drill', line: longCore, before: { state: 'review', ivl: 4, S: 4, D: 5, lapses: 0, s: 1, reps: 3 },
        res: { ...ST[longCore.id] }, elapsedSec: 10, cleanCnt: 6, totalUser: 6, q: 'good', highlights: [], newAuto: 0,
        stageEndPly: initLong, stageUnlocked: true, stageNextPly: nextPly
      };
      const fcHtml = buildFinishCardHtml();
      const badgeOk = fcHtml.includes('Stage 1 · ply ' + initLong + '/' + longCore.moves.length) &&
        !fcHtml.includes('fc-cue">Stage 1') &&
        (fcHtml.includes('Next stage unlocked') || fcHtml.includes('Full line unlocked on next review')) &&
        !/[\u2018\u2019\u201C\u201D]/.test(fcHtml);

      // 8. altLine auto-switch blocks pending stageIntroFromPly via real attemptMove call
      let swSrc = null, swTgt = null, swPly = -1;
      const activePool = ALL.filter(l => isActiveLine(l) && tierOf(l) !== 'off' && l.moves && l.keys);
      for (let i = 0; i < activePool.length && !swSrc; i++) {
        const a = activePool[i];
        const aPlies = getUserTurnPlies(a);
        for (const p of aPlies) {
          const pkA = a.keys[p];
          const mkA = moveKeyOf(a.moves[p]);
          const b = activePool.find(x => x.id !== a.id && x.side === a.side && x.gid === a.gid && x.keys[p] === pkA && x.moves[p] && moveKeyOf(x.moves[p]) !== mkA && x.moves.length >= p + 2 && isQueueLine(x));
          if (b) { swSrc = a; swTgt = b; swPly = p; break; }
        }
      }
      let altCheckBlocked = false;
      if (swSrc && swTgt && swPly >= 0) {
        const oldTab = S.tab;
        S.tab = tabIndexForGid(swSrc.gid);
        ST[swTgt.id] = { state: 'review', reps: 4, ivl: 4, S: 4, D: 5, due: t0 - DAY, lastRev: t0 - 5*DAY, seen: 1, depthPly: Math.max(2, swPly), stageIntroFromPly: Math.max(2, swPly) };
        S.mode = 'drill'; S.sel = 'random'; S.line = swSrc; S.ply = swPly; S.autoTo = 0; S.done = false;
        S.intro = false; S.extIntro = false; S.stageIntro = false; S.stageFullOverride = false; S.ungradedReplay = false;
        S.workout = null; S.spotDrill = false; S.sandbox = false; S.hideName = false;
        S.pos = startPos();
        for (let k = 0; k < swPly; k++) S.pos = makeMove(S.pos, swSrc.moves[k]);
        const mvB = swTgt.moves[swPly];
        attemptMove(mvB.from, mvB.to, mvB.promo || undefined);
        altCheckBlocked = S.line.id === swSrc.id && !(S.altBranch && S.altBranch.autoSwitched);
        S.tab = oldTab;
      }

      // 9. #switchBranchBtn clears stage flags and sets stageFullOverride if S.ply >= targetEffEnd
      ST[longCore.id] = { state: 'review', reps: 4, ivl: 4, S: 4, D: 5, due: t0 + DAY, lastRev: t0 - DAY, seen: 1, depthPly: initLong };
      S.mode = 'drill'; S.sandbox = false; S.workout = null; S.hideName = false; S.sel = 'random'; S.done = false;
      S.stageIntro = true; S.stageFullOverride = false;
      S.pos = startPos();
      for (let k = 0; k < initLong; k++) S.pos = makeMove(S.pos, longCore.moves[k]);
      S.altBranch = { line: longCore, nextPly: initLong + 1, move: longCore.moves[initLong], transposed: false };
      render();
      const swBtn = $('switchBranchBtn');
      let swBtnStageOk = false;
      if (swBtn && typeof swBtn.onclick === 'function') {
        swBtn.onclick();
        swBtnStageOk = S.stageIntro === false && S.stageFullOverride === true;
      }

      // 10. REPS_V4 round-trip preserves depthPly & stageIntroFromPly
      ST = { [longCore.id]: { state: 'review', reps: 4, ivl: 4, S: 4, D: 5, due: t0 + DAY, lastRev: t0 - DAY, seen: 1, depthPly: initLong, stageIntroFromPly: 10, m38: 1 } };
      const enc = encodeSave();
      const dec = JSON.parse(decodeURIComponent(escape(atob(enc.slice('REPS_V4:'.length)))));
      const rtStageOk = dec.st[longCore.id].depthPly === initLong && dec.st[longCore.id].stageIntroFromPly === 10 && dec.st[longCore.id].m38 === 1;

      return {
        initLongOk, initShortOk, initMicroOk, initTrapOk, nextAdvancesOk, metaOk,
        introStagedOk, introPersistedOk, bypassAllOk,
        decoupledUnlockOk, enteredStageIntroOk, stageIntroDoneOk, noReenterStageIntroOk, stageMissNoLapseOk, stageConfirmClearedOk,
        shakyRollbackOk, easyGrantOk, youngCapOk, sibLearnGuardOk, badgeOk, altCheckBlocked, swBtnStageOk, rtStageOk
      };
    } finally {
      Date.now = origNow;
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'SRS Phase 2 failed: ' + k));
});

test('SRS v39 audit hardening (#1-#9): stageIntro warm-up shield, Auto-Easy stats, staged eval, UI guards, _m38CoreReconciled, override & syncSrs hygiene, fcParkBtn', () => {
  const env = createAppEnv();
  const res = env.eval(`(() => {
    const origNow = Date.now;
    const t0 = new Date(2027, 0, 2, 12, 0, 0).getTime();
    try {
      Date.now = () => t0;
      const core = ALL.filter(isQueueLine);
      const longCore = core.find(l => l.k !== 'p' && getUserTurnPlies(l).length >= 12);
      const up = getUserTurnPlies(longCore);
      const initDepth = up[5] + 1;
      const nextDepth = computeNextStageDepthPly(longCore, initDepth);

      // 1a. stageIntroMissOnly protects brand-new stage moves during <5m warm-up retry
      ST = {};
      ST[longCore.id] = {
        state: 'review', reps: 4, ivl: 4, S: 4, D: 5.0, due: t0 + 10*MIN, lastRev: t0 - 5*DAY,
        learnTs: t0 - MIN, lapses: 0, s: 2, seen: 1, depthPly: nextDepth, stageIntroFromPly: initDepth, m38: 1
      };
      const rSiWarm = gradeAnki(longCore, 'again', { now: t0, stageIntroMissOnly: true });
      const siWarmShieldOk = rSiWarm.stageIntroRetry === true &&
        ST[longCore.id].state === 'review' &&
        ST[longCore.id].lapses === 0 &&
        ST[longCore.id].S === 4 &&
        ST[longCore.id].D === 5.0 &&
        ST[longCore.id].stageIntroFromPly === initDepth;

      // 1b. General isReviewWarm 'again' defers with warmup=true and zero lapse
      const lWarm = core.find(l => l.id !== longCore.id);
      ST[lWarm.id] = {
        state: 'review', reps: 4, ivl: 6, S: 6, D: 5.0, due: t0 - MIN, lastRev: t0 - 7*DAY,
        learnTs: t0 - MIN, lapses: 0, s: 2, seen: 1, m38: 1
      };
      const rGenWarm = gradeAnki(lWarm, 'again', { now: t0 });
      const genWarmDeferOk = rGenWarm.warmup === true &&
        ST[lWarm.id].state === 'review' &&
        ST[lWarm.id].lapses === 0 &&
        ST[lWarm.id].due >= t0 + 5*MIN;

      // 1c. isWarmDeferredReview covers 10m post-stageIntro deferral across 4 AM rollover
      const t355 = new Date(2027, 0, 2, 3, 55, 0).getTime();
      ST[longCore.id] = {
        state: 'review', reps: 4, ivl: 4, S: 4, D: 5.0, due: t355 + 10*MIN, lastRev: t355 - 5*DAY,
        learnTs: t355, lapses: 0, s: 2, seen: 1, depthPly: nextDepth, stageIntroFromPly: initDepth, m38: 1
      };
      DAILY_STAT = {
        day: localDayKey(new Date(t355)), streak: 0, lastGoalDay: '', bypassDay: '', bonusDay: '', bonusNew: 0,
        snap: { v: 6, ids: [longCore.id], revIds: [longCore.id], newIds: [], newAllow: 0, rolled: 0, rolledRev: 0, rolledLearn: 0 }, avgSec: 50
      };
      const dp355 = dailyProgress(t355);
      const warmRolloverOk = isWarmDeferredReview(ST[longCore.id], t355) === true && dp355.done === 0 && dp355.left === 1;

      // 2. Auto-Easy (q === 'easy') parity across pickBreakthroughCue, computeReflexStats, computeConquestStats, 30d Clean %
      const cueEasy = pickBreakthroughCue({
        mode: 'drill', q: 'easy', overridden: null, line: longCore,
        before: { state: 'review', S: 5, ivl: 5, D: 5, leech: 0 },
        res: { state: 'review', S: 8.5, ivl: 9, D: 4.5, leech: 0, warmup: false, retryCleared: false, sameDayRepeat: false, partialConfirm: false },
        highlights: [], newAuto: 0, cleanCnt: 6, totalUser: 6, elapsedSec: 8, priorCleanCnt: 0, priorCleanBestSec: 0
      });
      REVLOG = [];
      for (let i = 0; i < 10; i++) {
        REVLOG.push({ ts: t0 - (i + 1) * 3600000, id: longCore.id, gid: longCore.gid, q: 'easy', zone: 'mid', st: 'review', ivl: 9, S: 9, D: 4.5, sec: 6, maxSec: 1.8, mp: 0 });
      }
      const conq = computeConquestStats(t0, { activeOnly: false });
      const refl = computeReflexStats(t0, { activeOnly: false });
      const uiPanel = $('statsPanel');
      let clean30Ok = false;
      if (uiPanel && typeof renderStatsPanel === 'function') {
        uiPanel.style.display = 'block';
        renderStatsPanel();
        clean30Ok = (uiPanel.innerHTML || '').includes('30d Clean: 100%');
        uiPanel.style.display = 'none';
      } else {
        clean30Ok = true;
      }
      const autoEasyStatsOk = !!(cueEasy && cueEasy.kind === 'firm') &&
        conq.zoneTotal === 0 &&
        refl.sampleCnt === 10 &&
        clean30Ok;

      // 3. evaluateDrillGrade respects effectiveEndPly on staged lines (no 10+-move leniency on 6-move Stage 1)
      const stgRec = { state: 'review', reps: 4, ivl: 4, S: 4, D: 5.0, lapses: 0, s: 2, depthPly: initDepth };
      const midPly = up[3];
      const critPly = up[0];
      const grMidBlank = evaluateDrillGrade(longCore, new Set([midPly]), new Set(), null, stgRec, ankiCfg(), {
        attemptedCount: 6, testedUserMoves: 6, endPly: initDepth, plyFailCnt: { [midPly]: 3 }, plyHintLevel: {}
      });
      const grCrit1 = evaluateDrillGrade(longCore, new Set([critPly]), new Set(), null, stgRec, ankiCfg(), {
        attemptedCount: 6, testedUserMoves: 6, endPly: initDepth, plyFailCnt: { [critPly]: 1 }, plyHintLevel: {}
      });
      const stagedEvalOk = grMidBlank.q === 'again' && grCrit1.q === 'again';

      // 4. S.stageIntro UI & engine parity (#startHintBar/#shFrom1Btn hidden, #submeta unmasked, cMap shown, enterSandbox & #hintBtn don't taint plyHinted)
      let cLine = null, uPly0 = 0;
      for (const l of ALL) {
        if (!isQueueLine(l) || !l.c || !l.moves || l.moves.length < 6) continue;
        const upL = getUserTurnPlies(l);
        const cp = upL.find(p => l.c[p]);
        if (cp !== undefined) { cLine = l; uPly0 = cp; break; }
      }
      if (!cLine) { cLine = core.find(l => l.side === 'w' && l.moves.length >= 6) || longCore; uPly0 = cLine.side === 'w' ? 0 : 1; }
      const hadC = !!(cLine.c && cLine.c[uPly0]);
      S.mode = 'drill'; S.sandbox = false; S.workout = null; S.spotDrill = false; S.done = false; S.graded = false;
      S.intro = false; S.extIntro = false; S.stageIntro = true; S.ungradedReplay = false;
      S.hideName = true; S.line = cLine; S.pos = startPos();
      for (let k = 0; k < uPly0; k++) S.pos = makeMove(S.pos, cLine.moves[k]);
      S.ply = uPly0; S.autoTo = uPly0; S.startReason = 'New stage (from m1)';
      S.mistakes = 0; S.usedHint = false; S.plyHinted = new Set(); S.plyHintLevel = {}; S.plyMissed = new Set(); S.hint = 0;
      S.side = cLine.side;
      render();
      const shHidden = $('startHintBar').style.display === 'none' && !($('startHintBar').innerHTML || '').includes('shFrom1Btn');
      const submetaUnmasked = ($('submeta').innerHTML || '').length > 0 && !$('submeta').textContent.includes('Blind Recall');
      const mvNoteShown = !hadC || $('mvNoteBox').style.display === 'block';
      // #hintBtn skips plyHinted/plyHintLevel during stageIntro
      const hb = $('hintBtn');
      if (hb && typeof hb.dispatchEvent === 'function') hb.dispatchEvent({ type: 'click' });
      else if (hb && typeof hb.click === 'function') hb.click();
      const hintUntainted = S.hint === 1 && S.plyHinted.size === 0 && Object.keys(S.plyHintLevel).length === 0;
      S.usedHint = false; S.hint = 0;
      enterSandbox(false);
      const sbUntainted = !S.usedHint && S.plyHinted.size === 0 && Object.keys(S.plyHintLevel).length === 0;
      exitSandbox(true);
      S.stageIntro = false; S.hideName = false; S.startReason = '';
      const stageIntroUiOk = shHidden && submetaUnmasked && mvNoteShown && hintUntainted && sbUntainted;

      // 5. Finish Card shows 'clean · slow recall' when q==='good' && isHesitation===true
      S.mode = 'drill'; S.line = longCore; S.done = true; S.graded = true;
      S.lastFinish = {
        mode: 'drill', line: longCore,
        before: { state: 'review', ivl: 5, S: 5, D: 5, lapses: 0, s: 2, reps: 3 },
        res: { state: 'review', ivl: 9, S: 9, D: 4.9, lapses: 0, s: 3, reps: 4 },
        elapsedSec: 18, cleanCnt: 6, totalUser: 6, q: 'good', isHesitation: true,
        gradeReason: 'Slow recall at 1.e4 (14.2s)', highlights: [], newAuto: 0, overridden: null
      };
      const fcHesHtml = buildFinishCardHtml();
      const hesLabelOk = fcHesHtml.includes('clean · slow recall') && !fcHesHtml.includes('clean · 100%');

      // 6. sanitizePosMMap and mergePosMInto preserve _m38CoreReconciled
      const sanM = sanitizePosMMap({ _m38CoreReconciled: 1, _m33ScReconciled: 1 });
      const mrgM = mergePosMInto({}, { _m38CoreReconciled: 1, _m33DrReconciled: 1 });
      const m38FlagOk = sanM._m38CoreReconciled === 1 && mrgM._m38CoreReconciled === 1;

      // 7. overrideLastGrade('shaky') clears stageIntroFromPly; startLine refuses stageIntro on relearning;
      //    overrideLastGrade('easy') refuses unlock on same-day review; 3-stage line consolidates before Stage 3
      const l3st = core.find(l => {
        if (l.k === 'p') return false;
        const lUp = getUserTurnPlies(l);
        if (lUp.length < 15) return false;
        const d1 = lUp[5] + 1;
        const d2 = computeNextStageDepthPly(l, d1);
        return d2 > d1 && d2 < l.moves.length;
      }) || longCore;
      const d1 = getUserTurnPlies(l3st)[5] + 1;
      const d2 = computeNextStageDepthPly(l3st, d1);
      ST[l3st.id] = {
        state: 'review', reps: 4, ivl: 4, S: 4, D: 5.0, due: t0 - DAY, lastRev: t0 - 5*DAY,
        lapses: 0, s: 2, seen: 1, depthPly: d2, stageIntroFromPly: d1, m38: 1
      };
      const rConsolidate = gradeAnki(l3st, 'good', { now: t0 });
      const consolidateOk = rConsolidate.stageUnlocked === false && !ST[l3st.id].stageIntroFromPly && (d2 >= l3st.moves.length || ST[l3st.id].depthPly === d2);

      // Same-day/early review overrideLastGrade('easy') must NOT unlock stage
      ST[longCore.id] = { state: 'review', reps: 4, ivl: 4, S: 4, D: 5.0, due: t0 + 3*DAY, lastRev: t0, lapses: 0, s: 2, seen: 1, depthPly: initDepth, m38: 1 };
      S.lastFinish = {
        mode: 'drill', line: longCore,
        before: { ...ST[longCore.id] }, res: { ...ST[longCore.id] },
        q: 'good', elapsedSec: 10, cleanCnt: 6, totalUser: 6, highlights: [], newAuto: 0, overridden: null, revlogIdx: null
      };
      overrideLastGrade('easy', { now: t0 });
      const easySameDayBlocked = !ST[longCore.id].stageIntroFromPly && ST[longCore.id].depthPly === initDepth && S.lastFinish.stageUnlocked === false;

      // overrideLastGrade('shaky') clears stageIntroFromPly on relearning and startLine refuses stageIntro on relearning
      ST[longCore.id] = { state: 'review', reps: 4, ivl: 4, S: 4, D: 5.0, due: t0 - DAY, lastRev: t0 - 5*DAY, lapses: 0, s: 2, seen: 1, depthPly: nextDepth, stageIntroFromPly: initDepth, m38: 1 };
      S.lastFinish = {
        mode: 'drill', line: longCore,
        before: { ...ST[longCore.id] }, res: { ...ST[longCore.id] },
        q: 'good', elapsedSec: 10, cleanCnt: 6, totalUser: 6, highlights: [], newAuto: 0, overridden: null, revlogIdx: null
      };
      overrideLastGrade('shaky', { now: t0 });
      const shakyClearedStageIntro = ST[longCore.id].state === 'relearning' && !ST[longCore.id].stageIntroFromPly;
      ST[longCore.id].stageIntroFromPly = initDepth;
      ST[longCore.id].due = t0 - MIN;
      ST[longCore.id].learnTs = 0;
      S.mode = 'drill'; S.sel = longCore.id; S.line = longCore; S.isFromRetry = false; S.ungradedReplay = false; S.forceFullOnce = false;
      startLine(false);
      const relearnBlockedStageIntro = S.stageIntro === false;
      const stageOvrHygieneOk = consolidateOk && easySameDayBlocked && shakyClearedStageIntro && relearnBlockedStageIntro;

      // 8. syncSrsOnLineMoveChange handles pure tail extend on Stage 1 (no extPending) & edit/shorten (clears depthPly/stageIntroFromPly)
      const oldMoves = longCore.moves.slice(0, longCore.moves.length - 2);
      const oldM = longCore.sans.slice(0, oldMoves.length).join(' ');
      const newM = longCore.sans.join(' ');
      ST[longCore.id] = { state: 'review', reps: 4, ivl: 4, S: 4, D: 5.0, due: t0 + 3*DAY, lastRev: t0 - DAY, lapses: 0, s: 2, seen: 1, depthPly: initDepth, stageIntroFromPly: 4, m38: 1 };
      const extRes = syncSrsOnLineMoveChange(longCore.id, oldM, newM, false);
      const extStageOk = extRes === 'extended' && !ST[longCore.id].extPending && !ST[longCore.id].extFromPly && ST[longCore.id].depthPly === initDepth;
      const editM = longCore.sans.slice(0, 6).join(' ');
      const editRes = syncSrsOnLineMoveChange(longCore.id, newM, editM, false);
      const editClearsStageOk = editRes === 'edited' && !ST[longCore.id].depthPly && !ST[longCore.id].stageIntroFromPly;
      const syncStageOk = extStageOk && editClearsStageOk;

      // 9. #fcParkBtn resets pinned S.sel, drops retryQ, and refreshes CORE_PK_MV
      let parkLine = null, parkKey = '';
      for (const l of core) {
        if (l.id === longCore.id || !l.keys || !l.moves) continue;
        const uPlies = getUserTurnPlies(l).filter(p => p >= 0 && p < l.moves.length);
        const uniqP = uPlies.find(p => {
          const pk = l.keys[p];
          if (!pk || !CORE_PK_MV.has(l.side + '|' + pk)) return false;
          return !core.some(o => o.id !== l.id && o.side === l.side && o.keys && getUserTurnPlies(o).some(op => op >= 0 && op < o.moves.length && o.keys[op] === pk));
        });
        if (uniqP !== undefined) { parkLine = l; parkKey = l.side + '|' + l.keys[uniqP]; break; }
      }
      if (!parkLine) parkLine = core[1];
      const origTier = PROFILE_TIERS[parkLine.id];
      const hadParkKeyBefore = !!(parkKey && CORE_PK_MV.has(parkKey));
      ST[parkLine.id] = { state: 'review', reps: 6, ivl: 2, S: 2, D: 7.0, due: t0 - DAY, lastRev: t0 - 3*DAY, lapses: 4, leech: 0, s: 0, seen: 1 };
      S.mode = 'drill'; S.line = parkLine; S.sel = parkLine.id; S.done = true; S.graded = true;
      S.retryQ = [parkLine.id]; S.retryPly = { [parkLine.id]: 2 }; S.retryLeft = { [parkLine.id]: 1 }; S.spotOnly = new Set([parkLine.id]);
      S.lastFinish = {
        mode: 'drill', line: parkLine,
        before: { state: 'review', ivl: 2, S: 2, D: 7.0, lapses: 4, leech: 0, s: 0, reps: 6 },
        res: { ...ST[parkLine.id] }, elapsedSec: 12, cleanCnt: 3, totalUser: 5, q: 'again', highlights: [], newAuto: 0, overridden: null
      };
      render();
      const parkBtn = $('fcParkBtn');
      let parkOk = false;
      if (parkBtn && typeof parkBtn.onclick === 'function') {
        parkBtn.onclick();
        parkOk = hadParkKeyBefore &&
          PROFILE_TIERS[parkLine.id] === 'extra' &&
          S.sel === 'random' &&
          !S.retryQ.includes(parkLine.id) &&
          !S.spotOnly.has(parkLine.id) &&
          !CORE_PK_MV.has(parkKey);
      }
      if (origTier === undefined) delete PROFILE_TIERS[parkLine.id];
      else PROFILE_TIERS[parkLine.id] = origTier;

      return {
        siWarmShieldOk, genWarmDeferOk, warmRolloverOk,
        autoEasyStatsOk, stagedEvalOk, stageIntroUiOk,
        hesLabelOk, m38FlagOk, stageOvrHygieneOk, syncStageOk, parkOk
      };
    } finally {
      Date.now = origNow;
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'SRS v39 audit failed: ' + k));
});

test('SRS swarm audit hardening (V-1..V-30)', async () => {
  const naraJan1Path = path.join(__dirname, 'fixtures', 'progress-v37-day1.json');
  const naraJan2Path = path.join(__dirname, 'fixtures', 'progress-v37-day2a.json');
  assert.ok(fs.existsSync(naraJan1Path), 'missing fixture: ' + naraJan1Path);
  assert.ok(fs.existsSync(naraJan2Path), 'missing fixture: ' + naraJan2Path);
  const naraJan1Raw = fs.readFileSync(naraJan1Path, 'utf8');
  const naraJan2Raw = fs.readFileSync(naraJan2Path, 'utf8');
  const env = createAppEnv();
  env.eval('window.__n1 = ' + JSON.stringify(naraJan1Raw) + '; window.__n2 = ' + JSON.stringify(naraJan2Raw) + ';');

  const res = await env.eval(`(async () => {
    const origNow = Date.now;
    const t0 = new Date('2027-01-02T12:00:00Z').getTime();
    Date.now = () => t0;
    try {
      const core = ALL.filter(isQueueLine);
      const [l0, l1, l2, l3, l4, l5] = core;

      // Group 1: Peek 1d confirm (5m..18h review peek vs >=18h normal)
      ST[l0.id] = { state:'review', reps:5, ivl:10, S:10, D:5.0, lapses:1, due:t0 - DAY, lastRev:t0 - 11*DAY, peekTs:t0 - 30*MIN, learnTs:t0 - 30*MIN, seen:1 };
      const rPeek = gradeAnki(l0, 'good', { now: t0, totalUser: 5, acc: 1.0 });
      const peek1dOk = rPeek.peekConfirm === true && ST[l0.id].S === 10 && ST[l0.id].D === 5.0 &&
        ST[l0.id].due > t0 && localDayKey(new Date(ST[l0.id].due)) === localDayKey(new Date(t0 + DAY)) &&
        isEasyOverrideBlocked({ before: rPeek.before, res: rPeek }, t0) === true;
      S.mode = 'drill'; S.done = true; S.line = l0; S.sandbox = false;
      S.lastFinish = { mode:'drill', line:l0, before:rPeek.before, res:rPeek, elapsedSec:8, cleanCnt:5, totalUser:5, q:'good', highlights:[], newAuto:0, overridden:null };
      const fcPeekHtml = buildFinishCardHtml();
      const peekBtnHiddenOk = !fcPeekHtml.includes('id="fcEasyBtn"') && fcPeekHtml.includes('1d peek confirm');
      // overrideLastGrade('easy') blocked on peekConfirm
      overrideLastGrade('easy');
      const peekOvrBlockedOk = S.lastFinish.overridden === null && ST[l0.id].S === 10;
      // >=18h peek behaves normally
      ST[l1.id] = { state:'review', reps:5, ivl:10, S:10, D:5.0, lapses:0, due:t0 - DAY, lastRev:t0 - 11*DAY, peekTs:t0 - 19*60*MIN, learnTs:t0 - 19*60*MIN, seen:1 };
      const rOldPeek = gradeAnki(l1, 'good', { now: t0, totalUser: 5, acc: 1.0 });
      const oldPeekNormalOk = !rOldPeek.peekConfirm && ST[l1.id].S > 10;
      const g1Ok = peek1dOk && peekBtnHiddenOk && peekOvrBlockedOk && oldPeekNormalOk;

      // Group 2: Monotonic evaluateDrillGrade, overrideLastGrade unknown mode, learning shaky D cap 6.2, computePostRelearnS
      let brLine = null, brPly = -1;
      for (const l of core) {
        const u = getUserTurnPlies(l);
        if (u.length < 5) continue;
        const p = u.find(x => evaluateDrillGrade(l, new Set([x]), new Set(), { sec: 1 }, { state:'review', ivl:10, S:10, D:5, reps:4 }, ankiCfg(), { endPly: l.moves.length, plyFailCnt: { [x]: 2 } }).zone === 'branch');
        if (p !== undefined) { brLine = l; brPly = p; break; }
      }
      const longLine = core.find(l => getUserTurnPlies(l).length >= 10) || brLine || l2;
      const longPlies = getUserTurnPlies(longLine);
      const gBranch = brLine ? evaluateDrillGrade(brLine, new Set([brPly]), new Set(), { sec: 1 }, { state:'review', ivl:10, S:10, D:5, reps:4 }, ankiCfg(), { endPly: brLine.moves.length, plyFailCnt: { [brPly]: 2 } }) : null;
      const long2Slip = evaluateDrillGrade(longLine, new Set([longPlies[1], longPlies[2]]), new Set(), { sec: 1 }, { state:'review', ivl:10, S:10, D:5, reps:4 }, ankiCfg(), { endPly: longLine.moves.length, plyFailCnt: { [longPlies[1]]: 1, [longPlies[2]]: 1 } });
      const long3Slip = evaluateDrillGrade(longLine, new Set([longPlies[1], longPlies[2], longPlies[3]]), new Set(), { sec: 1 }, { state:'review', ivl:10, S:10, D:5, reps:4 }, ankiCfg(), { endPly: longLine.moves.length, plyFailCnt: { [longPlies[1]]: 1, [longPlies[2]]: 1, [longPlies[3]]: 1 } });
      const g2MonoOk = !!gBranch && gBranch.zone === 'branch' && gBranch.q === 'again' &&
        (longPlies.length < 10 || (long2Slip.q !== 'good' && (long2Slip.q === 'partial' || long2Slip.q === 'again') && long3Slip.q === 'again'));
      // unknown mode no-op
      ST[l2.id] = { state:'review', reps:4, ivl:8, S:8, D:5.0, lapses:0, due:t0 - DAY, lastRev:t0 - 9*DAY, seen:1 };
      const rUnk = gradeAnki(l2, 'good', { now: t0, totalUser: 5, acc: 1.0 });
      const sAfterGood = ST[l2.id].S;
      S.lastFinish = { mode:'drill', line:l2, before:rUnk.before, res:rUnk, elapsedSec:8, cleanCnt:5, totalUser:5, q:'good', highlights:[], newAuto:0, overridden:null };
      overrideLastGrade('bogus_mode');
      const unkNoopOk = ST[l2.id].S === sAfterGood && S.lastFinish.overridden === null;
      // learning shaky D cap 6.2
      ST[l3.id] = { state:'learning', reps:1, ivl:0, S:0, D:5.0, step:0, lapses:0, due:t0 - MIN, lastRev:t0 - 15*MIN, learnTs:t0 - 15*MIN, seen:1 };
      const rLrn = gradeAnki(l3, 'good', { now: t0, totalUser: 5, acc: 1.0 });
      S.lastFinish = { mode:'drill', line:l3, before:rLrn.before, res:rLrn, elapsedSec:8, cleanCnt:5, totalUser:5, q:'good', highlights:[], newAuto:0, overridden:null };
      overrideLastGrade('shaky');
      const shakyCapOk = ST[l3.id].D <= 6.2;
      // computePostRelearnS parity
      const prS = computePostRelearnS(20, 4, { totalUser: 12, acc: 0.90 });
      const g2Ok = g2MonoOk && unkNoopOk && shakyCapOk && prS > 4 && prS <= 10;

      // Group 3: stageIntro early cap, stageIntroMissOnly, Learn peek decoupled, isWarmDeferredReview stageIntroTs
      const stagedL = core.find(l => l.moves.length >= 10) || l4;
      S.mode = 'drill'; S.sandbox = false; S.spotDrill = false; S.workout = null; S.ungradedReplay = false; S.stageFullOverride = false; S.intro = false; S.stageIntro = false; S.stageIntroEndPly = 0; S.done = false; S.line = stagedL;
      ST[stagedL.id] = { state:'review', reps:3, ivl:4, S:4, D:5.0, due:t0 + 2*DAY, lastRev:t0 - DAY, seen:1, depthPly:6, stageIntroFromPly:6 };
      const earlyEffOk = effectiveEndPly(stagedL, ST[stagedL.id]) === 6;
      ST[stagedL.id].due = t0 - DAY;
      const rSiMiss = gradeAnki(stagedL, 'again', { now: t0, stageIntroMissOnly: true, totalUser: 5, acc: 0.8 });
      const siMissOk = rSiMiss.stageIntroRetry === true && ST[stagedL.id].stageIntroFromPly === 6 && ST[stagedL.id].stageIntroTs === t0 && ST[stagedL.id].due > t0;
      const warmDefSiOk = isWarmDeferredReview(ST[stagedL.id], t0) === true;
      // Learn peek (peekTs === learnTs) does not trigger warm deferral for stageIntro
      const fakePeek = { state:'review', reps:3, ivl:4, S:4, D:5.0, due:t0 + 10*MIN, lastRev:t0 - DAY, learnTs:t0, peekTs:t0, stageIntroFromPly:6 };
      const learnPeekDecoupledOk = isWarmDeferredReview(fakePeek, t0) === false;
      // isReviewWarm abandoned shield
      ST[l4.id] = { state:'review', reps:4, ivl:10, S:10, D:5.0, due:t0 - DAY, lastRev:t0 - 11*DAY, learnTs:t0 - MIN, seen:1 };
      const rAbWarm = gradeAnki(l4, 'again', { now: t0, abandoned: true, totalUser: 5, acc: 0.4 });
      const abWarmOk = rAbWarm.warmup === true && ST[l4.id].S === 10 && ST[l4.id].due > t0;
      const g3Ok = earlyEffOk && siMissOk && warmDefSiOk && learnPeekDecoupledOk && abWarmOk;

      // Group 4: Sub-runner cleanup, buildFivePipLockInQueue excludes staged/ext, lockIn overrideLastGrade sync, dirty restart clears forceFullOnce, #switchBranchBtn restoreUndoLinePm
      const savedLock = S.lockIn, savedLine4 = S.line, savedUndo4 = S.runUndo;
      ST[stagedL.id] = { state:'review', reps:4, ivl:4, S:4, D:5.0, due:t0 - DAY, lastRev:t0 - 5*DAY, seen:1, depthPly:6, stageIntroFromPly:6 };
      const extL = core.find(l => l.id !== stagedL.id) || l5;
      ST[extL.id] = { state:'review', reps:4, ivl:4, S:4, D:5.0, due:t0 - DAY, lastRev:t0 - 5*DAY, seen:1, extFromPly:4, extPending:1 };
      const q5 = buildFivePipLockInQueue(t0);
      const q5ExclOk = q5.every(it => it.line && it.line.id !== stagedL.id && it.line.id !== extL.id);
      S.lockIn = { active: true, idx: 0, queue: [{ line: l0, graded: true }] };
      exitActiveSubRunner(true);
      const exitSubOk = S.lockIn === null;
      // bug-3 #7: overrideLastGrade('shaky'|'easy') syncs S.lockIn.results[idx].ok
      ST[l0.id] = { state:'review', reps:4, ivl:8, S:8, D:5.0, lapses:0, due:t0 - DAY, lastRev:t0 - 9*DAY, seen:1 };
      const rLi = gradeAnki(l0, 'good', { now: t0, totalUser: 5, acc: 1.0 });
      S.lockIn = { active: true, idx: 0, completed: 1, queue: [{ line: l0, graded: true }], results: [{ ok: true, id: l0.id }] };
      S.lastFinish = { mode:'drill', line:l0, before:rLi.before, res:rLi, elapsedSec:5, cleanCnt:5, totalUser:5, q:'good', highlights:[], newAuto:0, overridden:null };
      overrideLastGrade('shaky', { now: t0 });
      const liShakySyncOk = S.lockIn.results[0].ok === false && S.lockIn.completed === 0;
      overrideLastGrade('easy', { now: t0 });
      const liEasySyncOk = S.lockIn.results[0].ok === true && S.lockIn.completed === 1;
      // bug-3 #8: dirty restart on graded S.lockIn pip marks penalized=true & clears S.forceFullOnce
      S.lockIn = { active: true, idx: 0, completed: 0, queue: [{ line: l0, graded: true, penalized: false }], results: [] };
      S.mode = 'drill'; S.line = l0; S.done = false; S.graded = false; S.mistakes = 1; S.plyMissed = new Set([getUserTurnPlies(l0)[0]]); S.ply = getUserTurnPlies(l0)[0] + 1;
      S.forceFullOnce = true;
      requestRestartLine();
      const liRestartPenOk = S.lockIn.queue[0].penalized === true && S.forceFullOnce === false;
      // #switchBranchBtn restoreUndoLinePm restores pm snapshot cleanly
      ST[l1.id] = { state:'review', reps:3, ivl:5, S:5, D:5.0, lapses:0, due:t0 + DAY, lastRev:t0 - 2*DAY, seen:1, pm: { '0': 100 } };
      const pmUndoMap = new Map([['0', 50], ['2', null]]);
      ST[l1.id].pm['2'] = 200;
      restoreUndoLinePm(l1.id, pmUndoMap, true);
      const pmRestoreOk = ST[l1.id].pm['0'] === 50 && !('2' in ST[l1.id].pm);
      S.lockIn = savedLock; S.line = savedLine4; S.runUndo = savedUndo4; S.mistakes = 0; S.plyMissed = new Set(); S.forceFullOnce = false;
      const g4Ok = q5ExclOk && exitSubOk && liShakySyncOk && liEasySyncOk && liRestartPenOk && pmRestoreOk;

      // Group 5: reconcileAutoSnapCap preserves done, refreshDailySnap cooling reserve, pickBacklogReviews clamp & partialTs rescue, forecast ceiling
      let g5NaraOk = false;
      if (window.__n1) {
        const b1 = JSON.parse(window.__n1);
        const t1 = b1.ts || Date.parse(b1.exported);
        Date.now = () => t1;
        ST = JSON.parse(JSON.stringify(b1.st || {}));
        DAILY_STAT = JSON.parse(JSON.stringify(b1.daily || {}));
        STUDY_TIME = JSON.parse(JSON.stringify(b1.time || { days: {} }));
        PATCHES = JSON.parse(JSON.stringify(b1.patches || { groups:[], added:[], updated:{}, removed:[] }));
        POS_M = JSON.parse(JSON.stringify(b1.posM || {}));
        POS_ERR = JSON.parse(JSON.stringify(b1.posErr || { _migrated:1 }));
        REVLOG = JSON.parse(JSON.stringify(b1.revlog || []));
        S.maxRevDay = 0; S.budgetMin = (b1.prefs && b1.prefs.budgetMin) || 45;
        if (b1.prefs && b1.prefs.anki) Object.keys(b1.prefs.anki).forEach(k => { if (k in S) S[k] = b1.prefs.anki[k]; });
        rebuildRepertoire();
        const dBefore = dailyProgress(t1).done;
        reconcileAutoSnapCap(t1);
        const dAfter = dailyProgress(t1).done;
        const fc1 = computeDueForecast7d(ALL.filter(isQueueLine), t1);
        g5NaraOk = dBefore === 4 && dAfter === 4 && fc1.ceiling === effectiveReviewCap(t1);
        Date.now = () => t0;
      }
      const mkBl = (id, s, extra) => {
        ST[id] = Object.assign({ state:'review', ivl:10, s, D:5, lapses:0, due:t0 - 100*DAY, lastRev:t0 - 110*DAY }, extra || {});
        return { id, side:'w', gid:'cg', moves:['e4'], keys:['k'], tier:'core' };
      };
      const bl = [mkBl('__b0', 1), mkBl('__b1', 1), mkBl('__b2', 1), mkBl('__b3', 1, { partialTs: t0 - 2*DAY }), mkBl('__b4', 50)];
      const pbLensOk = [0,1,2,3].every((c, i) => pickBacklogReviews(bl, c, t0).length === i);
      const pbRescueOk = pickBacklogReviews(bl, 1, t0)[0].id === '__b3';
      delete ST['__b0']; delete ST['__b1']; delete ST['__b2']; delete ST['__b3']; delete ST['__b4'];
      // cooling reserve
      const dk0 = localDayKey(new Date(t0));
      DAILY_STAT = { day: dk0, streak:1, avgSec:50, snap:null, bonusDay:dk0, bonusNew:0, bypassDay:'' };
      ST = {};
      core.slice(0, 6).forEach(l => { ST[l.id] = { state:'learning', step:0, due:t0 + 10*MIN, lastRev:t0 - MIN, learnTs:t0 - MIN, s:1, D:5 }; });
      core.slice(6, 8).forEach(l => { ST[l.id] = { state:'relearning', step:0, due:t0 + 10*MIN, lastRev:t0 - MIN, learnTs:t0 - MIN, s:2, D:6, lapses:1 }; });
      core.slice(8, 50).forEach(l => { ST[l.id] = { state:'review', ivl:10, s:10, D:5, lapses:0, due:t0 - DAY, lastRev:t0 - 11*DAY }; });
      ensureDailySnap(t0);
      DAILY_STAT.snap.ids = core.slice(0, 8).map(l => l.id).concat(DAILY_STAT.snap.ids.slice(0, 10));
      refreshDailySnap(t0);
      const coolResOk = DAILY_STAT.snap.revIds.length === effectiveReviewCap(t0, 6, 2);
      const g5Ok = g5NaraOk && pbLensOk && pbRescueOk && coolResOk;

      // Group 6: effectiveNewCap null-snap workedRev & addTodayNewBonus without bypassDay
      const savedSnap6 = DAILY_STAT.snap;
      DAILY_STAT.snap = null;
      const nullSnapNewOk = effectiveNewCap(t0) === 0;
      DAILY_STAT.snap = savedSnap6;
      setDailyNewCap(5);
      setNewDayCount(dk0, 4);
      addTodayNewBonus(3);
      const bonusNoBypassOk = DAILY_STAT.bonusNew === 7 && DAILY_STAT.bypassDay === '' && effectiveNewCap(t0) === 7;
      // verify pickLine handles non-matching S.struct via tabLines fallback and filters accurately on l.p.st
      const oldStruct = S.struct, oldSel = S.sel;
      S.sel = 'random';
      S.struct = 'non_matching_struct_xyz';
      const structNoneOk = filtLines(S.tab).length === 0 && pickLine(t0) !== null;
      const stLine = core.find(l => l.p && typeof l.p.st === 'string' && l.p.st.trim());
      if (stLine) {
        ST[stLine.id] = { state:'review', ivl:10, S:10, D:5, lapses:0, due:t0 - DAY, lastRev:t0 - 11*DAY, seen:1 };
        S.struct = stLine.p.st.trim();
      } else {
        S.struct = 'all';
      }
      const pickedSt = pickLine(t0);
      const structMatchOk = !!pickedSt && passStruct(pickedSt) === true;
      S.struct = oldStruct; S.sel = oldSel;
      const g6Ok = nullSnapNewOk && bonusNoBypassOk && structNoneOk && structMatchOk;

      // Group 7: V-10 isNonCorePosConflict uses isQueueLine, V-11 setLineTier/seedPosM purge, V-22 POS_ERR streak reset & _m38CoreReconciled, V-11 computeOpeningHorizon mv check, V-30 buildSpotQueue skip, V-25A play() post-forget S
      const inactiveG = allGroups().find(g => !S.activeGids.includes(g.id));
      const fakeInactiveCore = { id: '__inact', gid: inactiveG ? inactiveG.id : '__none', side: 'w', t: 'core', moves: [{ from:12, to:28 }], keys: ['__inact_pk'] };
      CORE_PK_MV.set('w|__inact_pk', '12-20');
      const v10Ok = isNonCorePosConflict(fakeInactiveCore, '__inact_pk', { from:12, to:28 }) === true;
      CORE_PK_MV.delete('w|__inact_pk');
      // V-22 invalidateDivergingPosOnMoveChange resets POS_ERR.streak
      const oldL = '1.e4 e5 2.Nf3 Nc6 3.Bc4 Bc5';
      const newL = '1.e4 e5 2.Nf3 Nc6 3.Bb5 a6';
      const oldC = compile({ id:'_a', n:'_a', m:oldL });
      const divPk = oldC.keys[4];
      POS_M[divPk] = { ok: 4, last: t0 - DAY, bad: 0, S: 12, mv: moveKeyOf(oldC.moves[4]) };
      POS_ERR[divPk] = { streak: 4, lastOk: t0 - DAY, moves: {} };
      invalidateDivergingPosOnMoveChange(oldL, newL, false);
      const v22InvOk = !POS_M[divPk] && POS_ERR[divPk].streak === 0;
      // _m38CoreReconciled blocks legacy POS_ERR resurrection
      POS_M._m38CoreReconciled = 1;
      POS_ERR[divPk] = { streak: 5, lastOk: t0 - DAY, moves: {} };
      seedPosM();
      const v22NoResurrectOk = !POS_M[divPk];
      delete POS_ERR[divPk];
      // V-11 seedPosM purges conflicting POS_M.mv even when _m38CoreReconciled is set
      const cL = core[0];
      const cPly = getUserTurnPlies(cL)[0];
      const cPk = cL.keys[cPly];
      POS_M[cPk] = { ok: 4, last: t0 - DAY, bad: 0, S: 12, mv: '0-63' };
      seedPosM();
      const v11PurgeOk = !POS_M[cPk];
      // V-11 computeOpeningHorizon checks pm.mv
      const grp0 = allGroups().find(g => g.id === cL.gid);
      POS_M[cPk] = { ok: 2, last: t0 - DAY, bad: 0, S: 2, mv: '0-63' };
      const hzBad = computeOpeningHorizon(grp0, t0);
      delete POS_M[cPk];
      const hzClean = computeOpeningHorizon(grp0, t0);
      const mIdx = Math.floor(cPly / 2);
      const v11HzOk = hzBad.segments[mIdx].practicedCnt === hzClean.segments[mIdx].practicedCnt;
      // V-30 buildSpotQueue skips conflicting non-core move
      const ncLine = ALL.find(l => isActiveLine(l) && tierOf(l) !== 'core' && tierOf(l) !== 'off' && l.keys && l.moves && getUserTurnPlies(l).some(p => isNonCorePosConflict(l, l.keys[p], l.moves[p])));
      let v30SpotOk = true;
      if (ncLine) {
        const cfPly = getUserTurnPlies(ncLine).find(p => isNonCorePosConflict(ncLine, ncLine.keys[p], ncLine.moves[p]));
        const cfPk = ncLine.keys[cfPly];
        POS_ERR[cfPk] = { streak: 0, lastOk: 0, moves: { '??': { c: 3, t: t0 } } };
        const sq = buildSpotQueue('all');
        v30SpotOk = !sq.items.some(it => it.key === cfPk);
        delete POS_ERR[cfPk];
      }
      // V-25A play() preserves post-forget curS (0.6) instead of overwriting with 1.2
      const pL = core[1];
      const pPly = getUserTurnPlies(pL)[0];
      const pPk = pL.keys[pPly];
      POS_M[pPk] = { ok: 0, S: 0.6, last: t0 - DAY, bad: t0 - DAY, mv: moveKeyOf(pL.moves[pPly]) };
      S.mode = 'drill'; S.line = pL; S.intro = false; S.extIntro = false; S.stageIntro = false; S.ungradedReplay = false;
      S.spotDrill = false; S.workout = null; S.inRewindPhase = false; S.ghostDuel = null; S.revengeBounty = null; S.lockIn = null;
      S.ply = pPly; S.autoTo = 0; S.plyMissed = new Set(); S.plyHinted = new Set(); S.hint = 0; S.pos = startPos();
      for (let k = 0; k < pPly; k++) S.pos = makeMove(S.pos, pL.moves[k]);
      play(pL.moves[pPly], true);
      const v25aOk = POS_M[pPk] && POS_M[pPk].S === 0.6 && POS_M[pPk].ok === 1;
      const g7Ok = v10Ok && v22InvOk && v22NoResurrectOk && v11PurgeOk && v11HzOk && v30SpotOk && v25aOk;

      // Group 8: sanitizePosMEntry bounds, encodeSave/applySavePayload newCap/newDay/avgSec/updateTiers, resetAllSrsData newRot, Jan 2 Nara backup
      const sanFutureOk = sanitizePosMEntry({ ok: 2, last: 9e15, bad: 0, S: 5 }) === null &&
        sanitizePosMEntry({ ok: 2, last: t0, bad: 9e15, S: 5 }) === null;
      const sanClampS = sanitizePosMEntry({ ok: 5, last: t0, bad: 0, S: 999999 });
      const sanClampOk = sanClampS && sanClampS.S === 36500;
      setDailyNewCap(9);
      setNewDayCount(dk0, 3);
      ST = { [l0.id]: { state:'review', reps:2, ivl:3, S:3, D:5, due:t0 + DAY, lastRev:t0 - DAY, seen:1, m38:1 } };
      DAILY_STAT = { day: dk0, streak: 2, lastGoalDay: dk0, avgSec: 34.5, bonusDay: '', bonusNew: 0, bypassDay: '', snap: null };
      const encV4 = encodeSave();
      const decV4 = JSON.parse(decodeURIComponent(escape(atob(encV4.slice('REPS_V4:'.length)))));
      const encHasNewOk = decV4.newCap === 9 && decV4.newDay && decV4.newDay.date === dk0 && decV4.newDay.count === 3;
      // fresh import via applySavePayload
      ST = {}; DAILY_STAT = { day: dk0, streak: 0, lastGoalDay: '', avgSec: 50, bonusDay: '', bonusNew: 0, bypassDay: '', snap: null };
      setDailyNewCap(5); setNewDayCount(dk0, 0);
      await applySavePayload(encV4);
      const impRtOk = getDailyNewCap() === 9 && getNewToday(t0) === 3 && DAILY_STAT.avgSec === 34.5;
      // resetAllSrsData clears S.newRot
      S.newRot = { lastSide:'w', focusStreak:{w:2, b:0}, recentNewGids:['sc'], lastLineId:'sc_3d6' };
      resetAllSrsData();
      const resetRotOk = S.newRot.lastSide === '' && S.newRot.lastLineId === '' && S.newRot.recentNewGids.length === 0;
      // Jan 2 Nara backup import on fresh env
      let jan2Ok = false;
      if (window.__n2) {
        const b2 = JSON.parse(window.__n2);
        const t2 = b2.ts || Date.parse(b2.exported);
        Date.now = () => t2;
        ST = {}; POS_M = {}; POS_ERR = { _migrated: 1 }; REVLOG = []; PROFILE_TIERS = {};
        PATCHES = { groups:[], added:[], updated:{}, removed:[] };
        DAILY_STAT = { day: '', streak: 0, lastGoalDay: '', avgSec: 50, bonusDay: '', bonusNew: 0, bypassDay: '', snap: null };
        const enc2 = 'REPS_V4:' + btoa(unescape(encodeURIComponent(window.__n2)));
        await applySavePayload(enc2);
        const vals = Object.values(ST);
        const maxD = vals.reduce((m, r) => Math.max(m, r && typeof r.D === 'number' ? r.D : 0), 0);
        const anyNaN = vals.some(r => r && (Number.isNaN(r.S) || Number.isNaN(r.D) || Number.isNaN(r.ivl) || Number.isNaN(r.due)));
        jan2Ok = vals.length === 151 && maxD <= 8.2 && DAILY_STAT.avgSec === 31.8 && !anyNaN;
        Date.now = () => t0;
      }
      const g8Ok = sanFutureOk && sanClampOk && encHasNewOk && impRtOk && resetRotOk && jan2Ok;

      // Group 9: recordRivalOutcome('seed', ...) consecutive study-day streak via prevStudyDayKey(now)
      const d1 = new Date('2027-01-01T15:00:00Z').getTime();
      const d2 = new Date('2027-01-02T15:00:00Z').getTime();
      RIVAL_REC = defaultRivalRec();
      recordRivalOutcome('seed', { score: 10, ymd: localDayKey(new Date(d1)), nowMs: d1 });
      recordRivalOutcome('seed', { score: 12, ymd: localDayKey(new Date(d2)), nowMs: d2 });
      const g9Ok = RIVAL_REC.seedStreak === 2;

      return { g1Ok, g2Ok, g3Ok, g4Ok, g5Ok, g6Ok, g7Ok, g8Ok, g9Ok };
    } finally {
      Date.now = origNow;
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'SRS swarm audit failed: ' + k));

  // Group 10: Hygiene invariants
  const srsSrc = fs.readFileSync(path.join(WWW, 'srs.js'), 'utf8');
  const fuzzCount = (srsSrc.match(/loadBalancedFuzzIvl\(/g) || []).length;
  assert.strictEqual(fuzzCount, 8, 'loadBalancedFuzzIvl( count must stay exact 8, got ' + fuzzCount);
  const uiSrc = fs.readFileSync(path.join(WWW, 'ui.js'), 'utf8');
  const swMatch = uiSrc.match(/function\s+switchProfile\s*\(pid\)\s*\{[\s\S]{0,700}penalizeIfDirty\(\)/);
  assert(swMatch, 'switchProfile(pid) must reach penalizeIfDirty() within 700 chars');
  assert(/querySelectorAll\('\[data-st-gid\]'\)[\s\S]{0,500}el\.onclick\s*=\s*\(\)\s*=>\s*\{\s*penalizeIfDirty\(\)/.test(uiSrc), '[data-st-gid] handler must call penalizeIfDirty()');
  for (const f of CODE_SCRIPTS) {
    const src = fs.readFileSync(path.join(WWW, f), 'utf8');
    assert(!/[\u2018\u2019\u201C\u201D]/.test(src), f + ' contains smart/curly quotes');
  }
});

test('v40 Phase 1 & Bucket A regressions (merges, bug-2/3 guards, v3 cleanup, confusion cues, cherry-picks #1-#4)', async () => {
  const f1Path = path.join(__dirname, 'fixtures', 'progress-v37-day1.json');
  const f2Path = path.join(__dirname, 'fixtures', 'progress-v37-day2a.json');
  const f3Path = path.join(__dirname, 'fixtures', 'progress-v37-day2b.json');
  assert.ok(fs.existsSync(f1Path) && fs.existsSync(f2Path) && fs.existsSync(f3Path), 'missing anonymized v37 fixtures');
  const f1 = fs.readFileSync(f1Path, 'utf8');
  const f2 = fs.readFileSync(f2Path, 'utf8');
  const f3 = fs.readFileSync(f3Path, 'utf8');
  const env = createAppEnv();
  env.eval('window.__f1=' + JSON.stringify(f1) + '; window.__f2=' + JSON.stringify(f2) + '; window.__f3=' + JSON.stringify(f3) + ';');

  const res = await env.eval(`(async () => {
    const origNow = Date.now;
    const t0 = new Date('2027-01-03T12:00:00Z').getTime();
    Date.now = () => t0;
    try {
      const b1 = JSON.parse(window.__f1);
      const b2 = JSON.parse(window.__f2);
      const b3 = JSON.parse(window.__f3);
      const core = ALL.filter(isQueueLine);
      const [l0, l1, l2] = core;

      // 1. Pairwise mergePosMInto commutativity & idempotence (bug-2 #2)
      const m12 = mergePosMInto(b1.posM || {}, b2.posM || {});
      const m21 = mergePosMInto(b2.posM || {}, b1.posM || {});
      const m22 = mergePosMInto(b2.posM || {}, b2.posM || {});
      const b2San = sanitizePosMMap(b2.posM || {});
      const posCommOk = JSON.stringify(Object.keys(m12).sort()) === JSON.stringify(Object.keys(m21).sort()) &&
        Object.keys(m12).every(k => JSON.stringify(m12[k]) === JSON.stringify(m21[k]));
      const posIdemOk = JSON.stringify(m22) === JSON.stringify(b2San);
      // Also b2 <-> b3
      const m23 = mergePosMInto(b2.posM || {}, b3.posM || {});
      const m32 = mergePosMInto(b3.posM || {}, b2.posM || {});
      const pos23CommOk = Object.keys(m23).every(k => JSON.stringify(m23[k]) === JSON.stringify(m32[k]));

      // 2. applySavePayload MERGE daily.day/avgSec commutativity (bug-2 #7) + same-day snap (bug-2 #3) + newDay clear on replace (bug-2 #4)
      const enc = obj => 'REPS_V4:' + btoa(unescape(encodeURIComponent(JSON.stringify(obj))));
      const tSave = b3.ts || Date.parse(b3.exported);
      Date.now = () => tSave;
      await applySavePayload(enc(b1));
      await applySavePayload(enc(b2), { mode: 'merge' });
      const d12 = { day: DAILY_STAT.day, avgSec: DAILY_STAT.avgSec };
      await applySavePayload(enc(b2));
      await applySavePayload(enc(b1), { mode: 'merge' });
      const d21 = { day: DAILY_STAT.day, avgSec: DAILY_STAT.avgSec };
      const dailyMergeOk = d12.day === d21.day && d12.day === b2.daily.day;
      // Same-day snap preservation + replace clears newDay
      const dkS = localDayKey(new Date(tSave));
      setNewDayCount(dkS, 4);
      const b3Snap = JSON.parse(JSON.stringify(b3));
      b3Snap.profile = currentProfile();
      b3Snap.daily.day = dkS;
      b3Snap.daily.snap = { v: 6, ids: [l0.id], revIds: [l0.id], newIds: [], newAllow: 2, rolled: 0, rolledRev: 0, rolledLearn: 0 };
      delete b3Snap.newDay;
      const origConfirm = window.confirm;
      let confirmStep = 0;
      window.confirm = () => (++confirmStep === 1 ? false : true);
      try {
        await applySavePayload(enc(b3Snap));
      } finally {
        window.confirm = origConfirm;
      }
      const snapPreservedOk = !!(DAILY_STAT.snap && DAILY_STAT.snap.v === 6);
      const newDayClearedOk = getNewToday(tSave) === 0;
      Date.now = () => t0;

      // 3. bug-2 #1: prePartialD clamped to ceilD even when r.m38 already set
      ST = { sc_nxd4_b6: { state:'review', reps:4, ivl:6, S:6, D:7.0, prePartialD:9.8, m38:1, due:t0 + DAY, lastRev:t0 - DAY, seen:1 } };
      migrateSt38(t0);
      const prePartClampOk = ST.sc_nxd4_b6.prePartialD <= 8.2;

      // 4. bug-2 #5: recTs picks newer learnTs/peekTs/stageIntroTs/partialTs even when mt > 0
      const recTsOk = recTs({ mt: t0 - 10000, lastRev: t0 - 9000, learnTs: t0 - 1000 }) === t0 - 1000 &&
        recTs({ mt: t0 - 10000, peekTs: t0 - 500 }) === t0 - 500 &&
        recTs({ mt: t0 - 10000, stageIntroTs: t0 - 200 }) === t0 - 200 &&
        recTs({ mt: t0 - 10000, partialTs: t0 - 100 }) === t0 - 100;

      // 5. bug-3 #1, #3, #4, #5, #6, #14, #15
      const longCore = core.find(l => l.k !== 'p' && tierOf(l) === 'core' && getUserTurnPlies(l).length >= 10);
      const stagedL = longCore || l0;
      // #1: stageIntroFromPly + partialTs + !wasDue + same-day stageIntroMissOnly -> sameDayRepeat & early
      ST = {};
      ST[stagedL.id] = { state:'review', reps:4, ivl:6, S:6, D:5.0, due:t0 + 2*DAY, lastRev:t0 - 10*MIN, seen:1, depthPly:8, stageIntroFromPly:6, partialTs:t0 - 10*MIN };
      const rB31 = gradeAnki(stagedL, 'again', { now: t0, stageIntroMissOnly: true, totalUser: 5, acc: 0.8 });
      const b31Ok = rB31.sameDayRepeat === true && rB31.early === true && ST[stagedL.id].stageIntroFromPly === 6;
      // #3: isReviewWarm excludes isStageIntroPending from recent learnTs < 5m (without warmupPending/peekTs)
      ST[stagedL.id] = { state:'review', reps:4, ivl:10, S:10, D:5.0, due:t0 - MIN, lastRev:t0 - 11*DAY, learnTs:t0 - MIN, stageIntroTs:t0 - MIN, stageIntroFromPly:6, depthPly:8, seen:1 };
      const rB33 = gradeAnki(stagedL, 'good', { now: t0, totalUser: 5, acc: 1.0 });
      const b33Ok = !rB33.warmup && !ST[stagedL.id].stageIntroFromPly;
      // #4: genuine peekTs > stageIntroTs triggers peekConfirm on (a) due review & (b) early unlocked stage review
      ST[stagedL.id] = { state:'review', reps:4, ivl:10, S:10, D:5.0, due:t0 - DAY, lastRev:t0 - 11*DAY, stageIntroTs:t0 - 40*MIN, learnTs:t0 - 30*MIN, peekTs:t0 - 20*MIN, stageIntroFromPly:6, depthPly:8, seen:1 };
      const rB34a = gradeAnki(stagedL, 'good', { now: t0, totalUser: 5, acc: 1.0 });
      ST[stagedL.id] = { state:'review', reps:4, ivl:10, S:10, D:5.0, due:t0 + 3*DAY, lastRev:t0 - 11*DAY, peekTs:t0 - 20*MIN, stageIntroFromPly:6, depthPly:8, seen:1 };
      const rB34b = gradeAnki(stagedL, 'good', { now: t0, totalUser: 5, acc: 1.0 });
      const b34Ok = rB34a.peekConfirm === true && rB34b.peekConfirm === true && ST[stagedL.id].due >= t0 + 2*DAY;
      // #5: unseen Stage 2 lapse & overrideLastGrade('shaky') restore depthPly = stageIntroFromPly
      ST[stagedL.id] = { state:'review', reps:4, ivl:8, S:8, D:5.0, due:t0 - DAY, lastRev:t0 - 9*DAY, seen:1, depthPly:8, stageIntroFromPly:6 };
      gradeAnki(stagedL, 'again', { now: t0, totalUser: 5, acc: 0.4 });
      const b35LapseOk = ST[stagedL.id].depthPly === 6;
      ST[stagedL.id] = { state:'review', reps:4, ivl:8, S:8, D:5.0, due:t0 - DAY, lastRev:t0 - 9*DAY, seen:1, depthPly:8, stageIntroFromPly:6 };
      const rB35g = gradeAnki(stagedL, 'good', { now: t0, totalUser: 5, acc: 1.0 });
      S.lastFinish = { mode:'drill', line:stagedL, before:rB35g.before, res:rB35g, elapsedSec:8, cleanCnt:5, totalUser:5, q:'good', highlights:[], newAuto:0, overridden:null };
      overrideLastGrade('shaky', { now: t0 });
      const b35ShakyOk = ST[stagedL.id].depthPly === 6;
      // #6: isStagedRecord excludes staged line from isMastered
      ST[stagedL.id] = { state:'review', reps:8, ivl:60, S:60, D:4.0, due:t0 + 60*DAY, lastRev:t0 - DAY, seen:1, depthPly:6, stageIntroFromPly:6 };
      const b36Ok = isStagedRecord(stagedL, ST[stagedL.id]) === true && isMastered(stagedL) === false;
      // #14: syncSrsOnLineMoveChange preserves unseen stageIntroFromPly on pure extension
      const oldM = stagedL.sans.slice(0, stagedL.sans.length - 1).join(' ');
      const newM = stagedL.sans.join(' ');
      ST[stagedL.id] = { state:'review', reps:4, ivl:8, S:8, D:5.0, due:t0 + DAY, lastRev:t0 - DAY, seen:1, depthPly:8, stageIntroFromPly:6 };
      syncSrsOnLineMoveChange(stagedL.id, oldM, newM, false);
      const b314Ok = ST[stagedL.id].stageIntroFromPly === 6;
      // #15: isEasyOverrideBlocked on review && partialTs && due > t
      const b315Ok = isEasyOverrideBlocked({ before: { state:'review', partialTs: t0 - MIN, due: t0 + DAY }, res: {} }, t0) === true;

      // 6. bug-3 #11: enterSandbox stamps learnTs/peekTs when !userTurn() while keeping S.plyHinted empty
      const bLine = ALL.find(l => isActiveLine(l) && l.side === 'b' && l.moves.length >= 4);
      let b311Ok = false;
      if (bLine) {
        ST[bLine.id] = { state:'review', reps:3, ivl:6, S:6, D:5, due:t0 - DAY, lastRev:t0 - 7*DAY, seen:1 };
        S.mode = 'drill'; S.line = bLine; S.ply = 0; S.pos = startPos(); S.done = false; S.graded = false;
        S.intro = false; S.extIntro = false; S.stageIntro = false; S.spotDrill = false; S.ungradedReplay = false; S.workout = null; S.sandbox = false;
        S.usedHint = false; S.plyHinted = new Set();
        enterSandbox(false);
        b311Ok = S.sandbox === true && S.usedHint === true && S.plyHinted.size === 0 && ST[bLine.id].learnTs >= t0 && ST[bLine.id].peekTs >= t0;
        exitSandbox(true);
      }

      // 7. v3 Post-Miss Cleanup & Stage Restaging + Walkthrough isolation
      S.retryQ = []; S.retryPly = {}; S.retryLeft = {}; S.spotOnly = new Set(); S.isFromRetry = false;
      // Zero dead zone: mp=3, acc=0.75 (9/12) -> !isCollapse -> 1-shot retryQ
      const cmZeroDead = computeCollapseMeta(new Set([2,4,8]), new Set(), {}, 9, 12, l0.id, t0);
      const zeroDeadOk = cmZeroDead.isCollapse === false;
      const cmCol = computeCollapseMeta(new Set([2,4,6,8]), new Set(), {}, 8, 12, l0.id, t0);
      const colTrueOk = cmCol.isCollapse === true;
      // S.retryPly anchor math
      const bpLine = { id: '__bp_t', bp: 8, moves: new Array(16).fill(null) };
      applyPostMissRetryPolicy(bpLine, 'again', { state:'learning' }, [4], 1, false, false);
      const ancEarlyOk = S.retryPly['__bp_t'] === undefined;
      applyPostMissRetryPolicy(bpLine, 'again', { state:'learning' }, [9], 1, false, false);
      const ancBpOk = S.retryPly['__bp_t'] === 9;
      applyPostMissRetryPolicy(bpLine, 'again', { state:'learning' }, [12], 1, false, false);
      const ancSlipOk = S.retryPly['__bp_t'] === 12;
      // isCollapse clears retryQ
      applyPostMissRetryPolicy(bpLine, 'again', { state:'learning' }, [12], 4, false, true);
      const colClearsRetryOk = !S.retryQ.includes('__bp_t');
      // Stage restaging on unstaged >=9-user-move active Core learning line + overrideLastGrade('easy') rollback
      const restageL = core.find(l => {
        if (l.k === 'p' || tierOf(l) !== 'core' || getUserTurnPlies(l).length < 10) return false;
        const d = computeInitialDepthPly(l);
        return d > 0 && d < l.moves.length;
      });
      let restageOk = false;
      if (restageL) {
        ST[restageL.id] = { state:'learning', reps:1, ivl:0, S:0, D:5.0, step:0, lapses:0, due:t0 - MIN, lastRev:t0 - 20*MIN, seen:1, depthPly:0 };
        const rRs = gradeAnki(restageL, 'again', { now: t0, isCollapse: true, firstSlipPly: 2, totalUser: getUserTurnPlies(restageL).length, acc: 0.3 });
        const didRestage = rRs.stageRestaged === true && ST[restageL.id].depthPly > 0 && ST[restageL.id].depthPly < restageL.moves.length;
        S.lastFinish = { mode:'drill', line:restageL, before:rRs.before, res:rRs, elapsedSec:10, cleanCnt:3, totalUser:10, q:'again', highlights:[], newAuto:0, overridden:null, stageRestaged:true };
        overrideLastGrade('easy', { now: t0 });
        const rolledBack = (ST[restageL.id].depthPly || 0) === 0 && S.lastFinish.stageRestaged === false;
        restageOk = didRestage && rolledBack;
      }
      // Guided walkthrough (#fcWalkthroughBtn / startRewindPhase({guided:true})) stamps learnTs, skips logRehearsalRun, restores Finish Card
      S.mode = 'drill'; S.line = stagedL; S.done = true; S.graded = true; S.ungradedReplay = false;
      ST[stagedL.id] = { state:'learning', reps:1, ivl:0, S:0, D:5.0, step:0, lapses:0, due:t0 + 10*MIN, seen:1, learnTs: t0 - 10*MIN };
      S.lastFinish = { mode:'drill', line:stagedL, before:{}, res:{}, elapsedSec:5, cleanCnt:2, totalUser:6, q:'again', highlights:[], newAuto:0, isCollapse:true, firstSlipPly:2 };
      const rehBefore = REHEARSAL_LOG.length;
      const wtStarted = startRewindPhase({ guided: true });
      const wtStampOk = wtStarted && S.rewindGuided === true && ST[stagedL.id].learnTs >= t0;
      completeRewindPhase();
      const wtFinishOk = !S.inRewindPhase && S.done === true && S.lastFinish.walkthroughDone === true && REHEARSAL_LOG.length === rehBefore;

      // 8. diagnoseConfusionSlip all 4 priorities + ply-0 safe + hubPk only on Priority 3
      const dPly0 = diagnoseConfusionSlip(l0, 0, { from:0, to:1 }, 'h3');
      const ply0SafeOk = dPly0 && typeof dPly0.text === 'string';
      let p2Ok = false, p3Ok = false, p4Ok = false, hubOnlyP3Ok = true;
      for (const l of core) {
        const up = getUserTurnPlies(l);
        // P2: premature same-line move
        for (let i = 0; i < up.length - 1; i++) {
          const p = up[i], pk = up[i + 1];
          if (pk - p >= 2 && pk - p <= 6 && l.sans[pk] !== l.sans[p]) {
            const d2 = diagnoseConfusionSlip(l, p, l.moves[pk], l.sans[pk]);
            if (d2 && d2.confusion && d2.confusion.kind === 'order') {
              p2Ok = d2.confusion.hubPk === '' && !d2.text.includes(l.sans[p]);
              if (d2.confusion.hubPk) hubOnlyP3Ok = false;
              break;
            }
          }
        }
        // P3: 1-ply sister fork
        if (!p3Ok && ACTIVE_POS_INDEX && ACTIVE_POS_INDEX[l.side]) {
          for (const p of up) {
            if (p < 1) continue;
            const hub = l.keys[p - 1];
            const ents = ACTIVE_POS_INDEX[l.side].get(hub) || [];
            for (const oe of ents) {
              if (!oe || oe.san === l.sans[p - 1] || !Array.isArray(oe.lines)) continue;
              const other = oe.lines.find(x => x && x.l && x.l.id !== l.id && isActiveLine(x.l) && tierOf(x.l) !== 'off' && x.nextPly < x.l.sans.length && x.l.sans[x.nextPly] !== l.sans[p]);
              if (other) {
                const d3 = diagnoseConfusionSlip(l, p, other.l.moves[other.nextPly], other.l.sans[other.nextPly]);
                if (d3 && d3.confusion && d3.confusion.kind === 'sister') {
                  p3Ok = !!d3.confusion.hubPk;
                  break;
                }
              }
            }
            if (p3Ok) break;
          }
        }
        // P4: 2-ply grandparent fork
        if (!p4Ok && ACTIVE_POS_INDEX && ACTIVE_POS_INDEX[l.side]) {
          for (const p of up) {
            if (p < 3) continue;
            const gp = l.keys[p - 3];
            const ents = ACTIVE_POS_INDEX[l.side].get(gp) || [];
            for (const ge of ents) {
              if (!ge || ge.san === l.sans[p - 3] || !Array.isArray(ge.lines)) continue;
              const other = ge.lines.find(x => x && x.l && x.l.id !== l.id && isActiveLine(x.l) && tierOf(x.l) !== 'off' && (x.nextPly + 2) < x.l.sans.length && x.l.sans[x.nextPly + 2] !== l.sans[p]);
              if (other) {
                const d4 = diagnoseConfusionSlip(l, p, other.l.moves[other.nextPly + 2], other.l.sans[other.nextPly + 2]);
                if (d4 && d4.confusion && d4.confusion.kind === 'gp') {
                  p4Ok = d4.confusion.hubPk === '';
                  if (d4.confusion.hubPk) hubOnlyP3Ok = false;
                  break;
                }
              }
            }
            if (p4Ok) break;
          }
        }
      }

      // 9. Cherry-picks #1 (fanout), #2 (againToday>=2 #fcLearnSlipBtn), #3 (#trHereBtn wired), #4 (diffOverlays)
      const fanOk = spotPosFanout(l0.side, l0.keys[getUserTurnPlies(l0)[0]]) >= 1;
      REVLOG.push({ ts: t0 - 1000, id: stagedL.id, gid: stagedL.gid, q: 'again', st: 'learning', ivl: 0, S: 0, D: 5, sec: 5, mp: 2 });
      REVLOG.push({ ts: t0 - 500, id: stagedL.id, gid: stagedL.gid, q: 'again', st: 'learning', ivl: 0, S: 0, D: 5, sec: 5, mp: 2 });
      S.line = stagedL; S.done = true; S.mode = 'drill';
      S.lastFinish = { mode:'drill', line:stagedL, before:{}, res:{}, elapsedSec:5, cleanCnt:2, totalUser:6, q:'again', highlights:[], newAuto:0, isCollapse:false, firstSlipPly:2 };
      const cp2Ok = buildFinishCardHtml().includes('id="fcLearnSlipBtn"');
      let cp4Ok = false;
      for (const l of core) {
        const up = getUserTurnPlies(l);
        for (const p of up) {
          if (p < 1) continue;
          const hub = l.keys[p - 1];
          const ct = buildSiblingContrast(hub, l.side);
          if (ct && ct.arrows && Array.isArray(ct.arrows.diff)) { cp4Ok = true; break; }
        }
        if (cp4Ok) break;
      }

      return {
        posCommOk, posIdemOk, pos23CommOk, dailyMergeOk, snapPreservedOk, newDayClearedOk,
        prePartClampOk, recTsOk, b31Ok, b33Ok, b34Ok, b35LapseOk, b35ShakyOk, b36Ok, b314Ok, b315Ok, b311Ok,
        zeroDeadOk, colTrueOk, ancEarlyOk, ancBpOk, ancSlipOk, colClearsRetryOk, restageOk, wtStampOk, wtFinishOk,
        ply0SafeOk, p2Ok, p3Ok, p4Ok, hubOnlyP3Ok, fanOk, cp2Ok, cp4Ok
      };
    } finally {
      Date.now = origNow;
    }
  })()`);
  Object.entries(res).forEach(([k, v]) => assert.strictEqual(v, true, 'v40 Phase 1 regression failed: ' + k));
});

Promise.all(pendingTests).then(() => {
  console.log(`\n=== SUMMARY: ${passed} tests passed, exitCode=${process.exitCode || 0} ===`);
}).finally(cleanupSharedMainClasses);

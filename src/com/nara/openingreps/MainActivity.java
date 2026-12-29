package com.nara.openingreps;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.HapticFeedbackConstants;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.ByteBuffer;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

public class MainActivity extends Activity {
    // Google-reserved synthetic asset domain for Android WebView (avoids .local mDNS collisions)
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String APP_ORIGIN = "https://" + APP_HOST;
    private static final String APP_ENTRY = APP_ORIGIN + "/index.html";
    private static final String LEGACY_FILE_ENTRY = "file:///android_asset/www/index.html";
    private static final String FALLBACK_MIGRATION_ENTRY = "file:///android_asset/www/migrate.html";
    private static final Pattern MIME_TYPE_RE =
        Pattern.compile("^[a-z0-9][a-z0-9!#$&^_.+-]*/[a-z0-9][a-z0-9!#$&^_.+-]*$");
    static final String APP_CSP =
        "default-src 'self'; script-src 'self' 'unsafe-eval'; worker-src 'self' blob:; "
        + "style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; "
        + "media-src 'self' data: blob:; connect-src 'self' https://lichess.org; "
        + "object-src 'none'; base-uri 'none'";

    private static final int FILE_CHOOSER_REQ = 1001;
    private static final int CREATE_DOC_REQ_BASE = 2000;
    private static final int CREATE_DOC_REQ_SPAN = 200;

    private static final String DUMP_LOCALSTORAGE_JS =
        "(function(){"
        + "var payload=null;"
        + "try{"
        + "if(typeof localStorage==='undefined'||!localStorage){payload='{}';}"
        + "else{"
        + "var out={};"
        + "for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k){var v=localStorage.getItem(k);if(v!==null)out[k]=v;}}"
        + "payload=JSON.stringify(out);"
        + "}"
        + "}catch(e){"
        + "if(e&&(e.name==='SecurityError'||e.code===18)){payload='{}';}"
        + "else if(window.AndroidBridge&&typeof window.AndroidBridge.reportOriginMigrationError==='function'){"
        + "window.AndroidBridge.reportOriginMigrationError(String((e&&e.message)||e||'error'));return;"
        + "}else{return;}"
        + "}"
        + "if(payload!==null&&window.AndroidBridge&&typeof window.AndroidBridge.completeOriginMigration==='function'){"
        + "window.AndroidBridge.completeOriginMigration(payload);"
        + "}"
        + "})();";

    // Fast 10ms migration shim; falls back to full file:// document load if loadDataWithBaseURL
    // restricts localStorage access on a strict WebView build.
    private static final String LEGACY_MIGRATION_HTML =
        "<!doctype html><meta charset='utf-8'><script>"
        + "try{"
        + "var out={};"
        + "for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k)out[k]=localStorage.getItem(k);}"
        + "window.AndroidBridge.completeOriginMigration(JSON.stringify(out));"
        + "}catch(e){"
        + "window.AndroidBridge.fallbackFileUrlMigration();"
        + "}"
        + "</script>";

    static final String DOWNLOAD_FALLBACK_SHIM_JS =
        "if(window.AndroidBridge && typeof window.AndroidBridge.saveFile==='function'"
        + " && (typeof window.downloadFile!=='function' || typeof window.AndroidBridge.saveFileWithCallback!=='function')){"
        + "window.downloadFile=async function(fn,c,m){"
        + "window.AndroidBridge.saveFile(String(fn||'export.txt'),String(c||''),String(m||'text/plain'));"
        + "return true;"
        + "};"
        + "}";

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private final Map<Integer, File> pendingSaveFiles = new ConcurrentHashMap<>();
    private final Map<Integer, String> pendingSaveCallbacks = new ConcurrentHashMap<>();
    private final ExecutorService ioPool = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());
    private final Object diskLock = new Object();

    private volatile String cachedAtomicSnapshot = "";
    private volatile String cachedLegacyDump = "";
    private volatile boolean fallbackFileMigrationActive = false;
    private volatile boolean originMigrationInProgress = false;
    private volatile boolean originMigrationCommitted = false;
    private volatile boolean clearHistoryOnAppLoad = false;
    private int migrationGeneration = 0;
    private int dumpedMigrationGeneration = 0;
    private boolean isResumed = false;
    private int nextSaveSeq = 0;

    private final Runnable deferredWebViewPause = new Runnable() {
        @Override
        public void run() {
            if (!isResumed && webView != null) {
                webView.onPause();
            }
        }
    };

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        getWindow().setStatusBarColor(0xFF16181C);
        getWindow().setNavigationBarColor(0xFF16181C);

        // Pre-warm memory caches once so JavascriptInterface reads never block on disk fsync
        cachedAtomicSnapshot = readFileUtf8(atomicStoreFile());
        cachedLegacyDump = readFileUtf8(legacyDumpFile());

        final boolean isColdStart = (savedInstanceState == null);
        if (savedInstanceState != null) {
            nextSaveSeq = savedInstanceState.getInt("nextSaveSeq", 0);
            File cacheDir = getCacheDir();
            for (int code = CREATE_DOC_REQ_BASE; code < CREATE_DOC_REQ_BASE + CREATE_DOC_REQ_SPAN; code++) {
                File f = new File(cacheDir, "saf_pending_" + code + ".tmp");
                if (f.exists()) {
                    pendingSaveFiles.put(code, f);
                }
            }
        }

        final File filesDir = getFilesDir();
        final File cacheDirToClean = isColdStart ? getCacheDir() : null;
        submitIo(new Runnable() {
            @Override
            public void run() {
                synchronized (diskLock) {
                    cleanupTempFiles(filesDir, false);
                }
                if (cacheDirToClean != null) {
                    cleanupTempFiles(cacheDirToClean, true);
                }
            }
        });

        webView = new WebView(this);
        webView.setBackgroundColor(0xFF16181C);
        webView.setHapticFeedbackEnabled(true);
        setContentView(webView);

        boolean needsOriginMigration = !isOriginMigrationFlagValid(readFileUtf8(migrationFlagFile())) && cachedAtomicSnapshot.isEmpty();
        originMigrationInProgress = needsOriginMigration;

        WebSettings ws = webView.getSettings();
        ws.setJavaScriptEnabled(true);
        ws.setDomStorageEnabled(true);
        ws.setDatabaseEnabled(true);
        ws.setAllowContentAccess(true);
        ws.setAllowFileAccess(needsOriginMigration);
        ws.setAllowFileAccessFromFileURLs(false);
        ws.setAllowUniversalAccessFromFileURLs(false);
        ws.setMediaPlaybackRequiresUserGesture(false);
        ws.setBuiltInZoomControls(false);
        ws.setDisplayZoomControls(false);

        webView.addJavascriptInterface(new AndroidBridge(), "AndroidBridge");

        webView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest req) {
                Uri u = req != null ? req.getUrl() : null;
                if (u != null && "https".equalsIgnoreCase(u.getScheme()) && APP_HOST.equalsIgnoreCase(u.getHost())) {
                    if (!isAllowedAppUriPortAndUserInfo(u)) {
                        return emptyResponse(403, "Forbidden");
                    }
                    if ("/favicon.ico".equals(u.getPath())) {
                        return emptyResponse(204, "No Content");
                    }
                    String safeAsset = resolveSafeAssetPath(u.getPath());
                    if (safeAsset == null) {
                        return emptyResponse(403, "Forbidden");
                    }
                    try {
                        InputStream is = getAssets().open(safeAsset);
                        Map<String, String> headers = new HashMap<>();
                        headers.put("Access-Control-Allow-Origin", APP_ORIGIN);
                        headers.put("Cross-Origin-Resource-Policy", "same-origin");
                        headers.put("Cache-Control", "no-store");
                        headers.put("Content-Security-Policy", APP_CSP);
                        headers.put("X-Content-Type-Options", "nosniff");
                        String mime = guessMime(safeAsset);
                        return new WebResourceResponse(mime, mimeEncoding(mime), 200, "OK", headers, is);
                    } catch (Exception e) {
                        return emptyResponse(404, "Not Found");
                    }
                }
                return super.shouldInterceptRequest(view, req);
            }

            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest req) {
                return req != null && handleExternalUri(req.getUrl());
            }

            @Override
            @SuppressWarnings("deprecation")
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return url != null && handleExternalUri(Uri.parse(url));
            }

            @Override
            public void onPageFinished(WebView view, String url) {
                super.onPageFinished(view, url);
                if (isFallbackMigrationUrl(url)) {
                    boolean shouldDump = false;
                    synchronized (diskLock) {
                        if (originMigrationInProgress && !originMigrationCommitted
                                && fallbackFileMigrationActive
                                && dumpedMigrationGeneration != migrationGeneration) {
                            dumpedMigrationGeneration = migrationGeneration;
                            shouldDump = true;
                        }
                    }
                    if (shouldDump) {
                        view.evaluateJavascript(DUMP_LOCALSTORAGE_JS, null);
                    }
                    return;
                }
                if (clearHistoryOnAppLoad && isAppOriginUrl(url)) {
                    clearHistoryOnAppLoad = false;
                    view.clearHistory();
                }
                if (isAppOriginUrl(url)) {
                    view.evaluateJavascript(DOWNLOAD_FALLBACK_SHIM_JS, null);
                }
            }
        });

        webView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> cb, FileChooserParams params) {
                if (filePathCallback != null) {
                    filePathCallback.onReceiveValue(null);
                }
                filePathCallback = cb;
                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                String[] acceptTypes = (params != null) ? params.getAcceptTypes() : null;
                String[] extraMimes = normalizeAcceptMimeTypes(acceptTypes);
                if (extraMimes != null && extraMimes.length > 0) {
                    intent.putExtra(Intent.EXTRA_MIME_TYPES, extraMimes);
                }
                try {
                    startActivityForResult(Intent.createChooser(intent, "Choose File"), FILE_CHOOSER_REQ);
                } catch (Exception e) {
                    filePathCallback = null;
                    return false;
                }
                return true;
            }
        });

        if (needsOriginMigration) {
            webView.loadDataWithBaseURL(
                LEGACY_FILE_ENTRY,
                LEGACY_MIGRATION_HTML,
                "text/html",
                "UTF-8",
                null
            );
        } else {
            webView.loadUrl(APP_ENTRY);
        }
    }

    private boolean handleExternalUri(Uri u) {
        if (u == null) return false;
        String scheme = u.getScheme();
        if (scheme == null) return true;
        String lowerScheme = scheme.toLowerCase(Locale.US);
        if (APP_HOST.equalsIgnoreCase(u.getHost())) {
            return !"https".equals(lowerScheme) || !isAllowedAppUriPortAndUserInfo(u);
        }
        if ("http".equals(lowerScheme) || "https".equals(lowerScheme)) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, u));
            } catch (Exception e) {
                Toast.makeText(MainActivity.this, "Cannot open link", Toast.LENGTH_SHORT).show();
            }
            return true;
        }
        if ("file".equals(lowerScheme)) {
            if ((originMigrationInProgress || fallbackFileMigrationActive)
                    && isFallbackMigrationUrl(u.toString())) {
                return false;
            }
            return true;
        }
        if ("content".equals(lowerScheme) || "intent".equals(lowerScheme)
                || "javascript".equals(lowerScheme) || "data".equals(lowerScheme)) {
            return true;
        }
        return false;
    }

    private static WebResourceResponse emptyResponse(int status, String reason) {
        Map<String, String> headers = new HashMap<>();
        headers.put("X-Content-Type-Options", "nosniff");
        return new WebResourceResponse(
            "text/plain",
            "UTF-8",
            status,
            reason,
            headers,
            new ByteArrayInputStream(new byte[0])
        );
    }

    private static String resolveSafeAssetPath(String rawPath) {
        if (rawPath == null || rawPath.isEmpty() || "/".equals(rawPath)) {
            return "www/index.html";
        }
        if (rawPath.indexOf('\0') >= 0 || rawPath.indexOf('\\') >= 0) {
            return null;
        }
        String[] parts = rawPath.split("/");
        ArrayDeque<String> stack = new ArrayDeque<>();
        for (String part : parts) {
            if (part.isEmpty() || ".".equals(part)) continue;
            if ("..".equals(part)) return null;
            stack.addLast(part);
        }
        if (stack.isEmpty()) return "www/index.html";
        StringBuilder sb = new StringBuilder("www");
        for (String seg : stack) {
            sb.append('/').append(seg);
        }
        return sb.toString();
    }

    static String guessMime(String path) {
        String p = (path == null) ? "" : path.toLowerCase(Locale.US);
        if (p.endsWith(".html")) return "text/html";
        if (p.endsWith(".js")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".wasm")) return "application/wasm";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".ico")) return "image/x-icon";
        return "application/octet-stream";
    }

    static String mimeEncoding(String mime) {
        if (mime == null) return null;
        if ("image/svg+xml".equals(mime)) return "UTF-8";
        if (mime.startsWith("image/") || "application/wasm".equals(mime)
                || "application/octet-stream".equals(mime)) {
            return null;
        }
        return "UTF-8";
    }

    static boolean isOriginMigrationFlagValid(String raw) {
        return "1".equals(raw == null ? "" : raw.trim());
    }

    static boolean isFallbackMigrationUrl(String url) {
        if (url == null || url.isEmpty()) return false;
        String base = url;
        int hash = base.indexOf('#');
        if (hash >= 0) base = base.substring(0, hash);
        int q = base.indexOf('?');
        if (q >= 0) base = base.substring(0, q);
        return FALLBACK_MIGRATION_ENTRY.equals(base);
    }

    static boolean isAppOriginUrl(String url) {
        if (url == null || url.isEmpty()) return false;
        if (!url.regionMatches(true, 0, "https://", 0, 8)) return false;
        int start = 8;
        int end = url.length();
        for (int i = start; i < end; i++) {
            char c = url.charAt(i);
            if (c == '/' || c == '?' || c == '#') {
                end = i;
                break;
            }
        }
        String authority = url.substring(start, end);
        return APP_HOST.equalsIgnoreCase(authority)
            || (APP_HOST + ":443").equalsIgnoreCase(authority);
    }

    static boolean isAllowedAppPortAndUserInfo(int port, String userInfo) {
        return (port == -1 || port == 443) && userInfo == null;
    }

    static boolean isAllowedAppUriPortAndUserInfo(Uri u) {
        return u != null && isAllowedAppPortAndUserInfo(u.getPort(), u.getUserInfo());
    }

    static int cleanupTempFiles(File dir, boolean cacheSafOnly) {
        if (dir == null || !dir.isDirectory()) return 0;
        File[] files = dir.listFiles();
        if (files == null) return 0;
        int deleted = 0;
        for (File f : files) {
            if (f == null || !f.isFile()) continue;
            String name = f.getName();
            if (!name.endsWith(".tmp")) continue;
            if (cacheSafOnly && !name.startsWith("saf_pending_")) continue;
            if (f.delete()) {
                deleted++;
            }
        }
        return deleted;
    }

    static String[] normalizeAcceptMimeTypes(String[] acceptTypes) {
        if (acceptTypes == null || acceptTypes.length == 0) return null;
        ArrayList<String> mimes = new ArrayList<>();
        for (String raw : acceptTypes) {
            if (raw == null) continue;
            String trimmed = raw.trim().toLowerCase(Locale.US);
            if (trimmed.indexOf(',') >= 0) return null;
            int semi = trimmed.indexOf(';');
            if (semi >= 0) {
                trimmed = trimmed.substring(0, semi).trim();
            }
            if (trimmed.isEmpty()) continue;
            if (!MIME_TYPE_RE.matcher(trimmed).matches()) {
                return null;
            }
            if (!mimes.contains(trimmed)) {
                mimes.add(trimmed);
            }
        }
        return mimes.isEmpty() ? null : mimes.toArray(new String[mimes.size()]);
    }

    private File atomicStoreFile() {
        return new File(getFilesDir(), "reps_atomic_v29.json");
    }

    private File legacyDumpFile() {
        return new File(getFilesDir(), "legacy_file_origin_v28.json");
    }

    private File migrationFlagFile() {
        return new File(getFilesDir(), "origin_migrated_v29.flag");
    }

    interface AtomicFileOps {
        boolean rename(File src, File dst);
        void copyAndSync(File src, File dst) throws IOException;
    }

    static final AtomicFileOps DEFAULT_FILE_OPS = new AtomicFileOps() {
        @Override
        public boolean rename(File src, File dst) {
            return src.renameTo(dst);
        }

        @Override
        public void copyAndSync(File src, File dst) throws IOException {
            try (FileInputStream fis = new FileInputStream(src);
                 FileOutputStream out = new FileOutputStream(dst)) {
                byte[] buf = new byte[8192];
                int n;
                while ((n = fis.read(buf)) > 0) {
                    out.write(buf, 0, n);
                }
                out.flush();
                out.getFD().sync();
            }
        }
    };

    static File backupFileFor(File target) {
        return new File(target.getParentFile(), target.getName() + ".bak");
    }

    static boolean isValidJsonObject(String raw) {
        if (raw == null) return false;
        JsonObjectValidator parser = new JsonObjectValidator(raw);
        return parser.parseRootObject();
    }

    static boolean isUsableFileContent(File f, String content) {
        if (f == null || content == null || content.trim().isEmpty()) {
            return false;
        }
        if (f.getName().endsWith(".json")) {
            return isValidJsonObject(content);
        }
        return true;
    }

    private static final class JsonObjectValidator {
        private static final int MAX_DEPTH = 64;
        private final String s;
        private final int len;
        private int pos;

        JsonObjectValidator(String s) {
            this.s = s;
            this.len = s.length();
            this.pos = 0;
        }

        boolean parseRootObject() {
            skipWs();
            if (pos >= len || s.charAt(pos) != '{') return false;
            if (!parseObject(0)) return false;
            skipWs();
            return pos == len;
        }

        private void skipWs() {
            while (pos < len) {
                char c = s.charAt(pos);
                if (c == ' ' || c == '\t' || c == '\r' || c == '\n') {
                    pos++;
                } else {
                    break;
                }
            }
        }

        private boolean parseValue(int depth) {
            if (depth > MAX_DEPTH) return false;
            skipWs();
            if (pos >= len) return false;
            char c = s.charAt(pos);
            if (c == '{') return parseObject(depth);
            if (c == '[') return parseArray(depth);
            if (c == '"') return parseString();
            if (c == 't') return matchLiteral("true");
            if (c == 'f') return matchLiteral("false");
            if (c == 'n') return matchLiteral("null");
            if (c == '-' || (c >= '0' && c <= '9')) return parseNumber();
            return false;
        }

        private boolean parseObject(int depth) {
            if (depth >= MAX_DEPTH) return false;
            pos++; // '{'
            skipWs();
            if (pos < len && s.charAt(pos) == '}') {
                pos++;
                return true;
            }
            while (pos < len) {
                skipWs();
                if (pos >= len || s.charAt(pos) != '"' || !parseString()) return false;
                skipWs();
                if (pos >= len || s.charAt(pos) != ':') return false;
                pos++;
                if (!parseValue(depth + 1)) return false;
                skipWs();
                if (pos >= len) return false;
                char next = s.charAt(pos);
                if (next == '}') {
                    pos++;
                    return true;
                }
                if (next != ',') return false;
                pos++;
            }
            return false;
        }

        private boolean parseArray(int depth) {
            if (depth >= MAX_DEPTH) return false;
            pos++; // '['
            skipWs();
            if (pos < len && s.charAt(pos) == ']') {
                pos++;
                return true;
            }
            while (pos < len) {
                if (!parseValue(depth + 1)) return false;
                skipWs();
                if (pos >= len) return false;
                char next = s.charAt(pos);
                if (next == ']') {
                    pos++;
                    return true;
                }
                if (next != ',') return false;
                pos++;
            }
            return false;
        }

        private boolean parseString() {
            if (pos >= len || s.charAt(pos) != '"') return false;
            pos++;
            while (pos < len) {
                char c = s.charAt(pos++);
                if (c == '"') return true;
                if (c < 0x20) return false;
                if (c == '\\') {
                    if (pos >= len) return false;
                    char esc = s.charAt(pos++);
                    if (esc == '"' || esc == '\\' || esc == '/' || esc == 'b'
                            || esc == 'f' || esc == 'n' || esc == 'r' || esc == 't') {
                        continue;
                    }
                    if (esc == 'u') {
                        if (pos + 4 > len) return false;
                        for (int i = 0; i < 4; i++) {
                            char h = s.charAt(pos++);
                            boolean hex = (h >= '0' && h <= '9')
                                    || (h >= 'a' && h <= 'f')
                                    || (h >= 'A' && h <= 'F');
                            if (!hex) return false;
                        }
                        continue;
                    }
                    return false;
                }
            }
            return false;
        }

        private boolean parseNumber() {
            if (pos < len && s.charAt(pos) == '-') pos++;
            if (pos >= len) return false;
            char first = s.charAt(pos);
            if (first == '0') {
                pos++;
            } else if (first >= '1' && first <= '9') {
                pos++;
                while (pos < len && s.charAt(pos) >= '0' && s.charAt(pos) <= '9') pos++;
            } else {
                return false;
            }
            if (pos < len && s.charAt(pos) == '.') {
                pos++;
                if (pos >= len || s.charAt(pos) < '0' || s.charAt(pos) > '9') return false;
                while (pos < len && s.charAt(pos) >= '0' && s.charAt(pos) <= '9') pos++;
            }
            if (pos < len && (s.charAt(pos) == 'e' || s.charAt(pos) == 'E')) {
                pos++;
                if (pos < len && (s.charAt(pos) == '+' || s.charAt(pos) == '-')) pos++;
                if (pos >= len || s.charAt(pos) < '0' || s.charAt(pos) > '9') return false;
                while (pos < len && s.charAt(pos) >= '0' && s.charAt(pos) <= '9') pos++;
            }
            return true;
        }

        private boolean matchLiteral(String lit) {
            if (pos + lit.length() > len) return false;
            for (int i = 0; i < lit.length(); i++) {
                if (s.charAt(pos + i) != lit.charAt(i)) return false;
            }
            pos += lit.length();
            return true;
        }
    }

    private static String readSingleFileUtf8(File f) {
        if (f == null || !f.exists() || !f.isFile()) return "";
        try (FileInputStream fis = new FileInputStream(f);
             ByteArrayOutputStream bos = new ByteArrayOutputStream(
                 (int) Math.max(64L, Math.min(f.length(), 16L * 1024 * 1024)))) {
            byte[] buf = new byte[8192];
            int n;
            while ((n = fis.read(buf)) > 0) {
                bos.write(buf, 0, n);
            }
            return StandardCharsets.UTF_8.newDecoder()
                .onMalformedInput(CodingErrorAction.REPORT)
                .onUnmappableCharacter(CodingErrorAction.REPORT)
                .decode(ByteBuffer.wrap(bos.toByteArray()))
                .toString();
        } catch (Exception e) {
            return "";
        }
    }

    static String readFileUtf8Locked(File f) {
        if (f == null) return "";
        String primary = readSingleFileUtf8(f);
        if (isUsableFileContent(f, primary)) {
            return primary;
        }
        File bak = backupFileFor(f);
        String backup = readSingleFileUtf8(bak);
        if (isUsableFileContent(f, backup)) {
            return backup;
        }
        return "";
    }

    private String readFileUtf8(File f) {
        synchronized (diskLock) {
            return readFileUtf8Locked(f);
        }
    }

    static boolean writeFileAtomicallyLocked(File target, String payload, AtomicFileOps ops) {
        if (target == null || payload == null || ops == null || !isUsableFileContent(target, payload)) return false;
        File parent = target.getParentFile();
        if (parent != null && !parent.exists() && !parent.mkdirs()) {
            return false;
        }
        File tmp = new File(parent, target.getName() + ".tmp");
        File bak = backupFileFor(target);
        File bakTmp = new File(parent, target.getName() + ".bak.tmp");
        boolean targetExistedBefore = target.exists();

        // 1. Write + flush + fsync + CLOSE tmp before rename
        try (FileOutputStream fos = new FileOutputStream(tmp)) {
            fos.write(payload.getBytes(StandardCharsets.UTF_8));
            fos.flush();
            fos.getFD().sync();
        } catch (Exception e) {
            tmp.delete();
            return false;
        }

        // 2. Try atomic promotion
        if (ops.rename(tmp, target)) {
            if (bak.exists()) bak.delete();
            return true;
        }

        // 3. Fallback: preserve synced <target>.bak BEFORE truncating target
        // Never clobber an existing good .bak with an already-corrupt target.
        if (target.exists() && isUsableFileContent(target, readSingleFileUtf8(target))) {
            try {
                ops.copyAndSync(target, bakTmp);
                if (!ops.rename(bakTmp, bak)) {
                    ops.copyAndSync(target, bak);
                    bakTmp.delete();
                }
            } catch (Exception e) {
                bakTmp.delete();
                tmp.delete();
                return false;
            }
            if (!bak.exists() || !isUsableFileContent(target, readSingleFileUtf8(bak))) {
                bakTmp.delete();
                tmp.delete();
                return false;
            }
        }

        // 4. Copy tmp -> target with flush + fsync and verify readability before dropping .bak
        try {
            ops.copyAndSync(tmp, target);
            if (!isUsableFileContent(target, readSingleFileUtf8(target))) {
                throw new IOException("Unusable fallback target");
            }
        } catch (Exception e) {
            // Leave synced .bak intact for readFileUtf8 recovery; clean up newly created 0-byte/broken target
            tmp.delete();
            if (!targetExistedBefore && !bak.exists()) {
                target.delete();
            }
            return false;
        }

        // 5. Clean up tmp and .bak ONLY after target is verified usable, synced and closed
        tmp.delete();
        if (bak.exists()) bak.delete();
        return true;
    }

    private boolean writeFileAtomically(File target, String payload) {
        synchronized (diskLock) {
            return writeFileAtomicallyLocked(target, payload, DEFAULT_FILE_OPS);
        }
    }

    static final class SnapshotKvSummary {
        final boolean valid;
        final int kvCount;
        final boolean hasAnyStKey;
        final boolean hasNonEmptySt;

        SnapshotKvSummary(boolean valid, int kvCount, boolean hasAnyStKey, boolean hasNonEmptySt) {
            this.valid = valid;
            this.kvCount = kvCount;
            this.hasAnyStKey = hasAnyStKey;
            this.hasNonEmptySt = hasNonEmptySt;
        }
    }

    private static final class SnapshotKvInspector {
        private final String s;
        private final int len;
        private int pos;

        SnapshotKvInspector(String s) {
            this.s = s;
            this.len = s.length();
            this.pos = 0;
        }

        SnapshotKvSummary inspect() {
            skipWs();
            if (pos >= len || s.charAt(pos) != '{') return new SnapshotKvSummary(false, 0, false, false);
            pos++;
            skipWs();
            if (pos < len && s.charAt(pos) == '}') {
                pos++;
                return new SnapshotKvSummary(true, 0, false, false);
            }
            while (pos < len) {
                skipWs();
                String key = readJsonString();
                if (key == null) return new SnapshotKvSummary(false, 0, false, false);
                skipWs();
                if (pos >= len || s.charAt(pos) != ':') return new SnapshotKvSummary(false, 0, false, false);
                pos++;
                skipWs();
                if ("kv".equals(key)) {
                    if (pos < len && s.charAt(pos) == '{') {
                        return inspectKvObject();
                    }
                    return new SnapshotKvSummary(true, 0, false, false);
                }
                if (!skipJsonValue()) return new SnapshotKvSummary(false, 0, false, false);
                skipWs();
                if (pos >= len) return new SnapshotKvSummary(false, 0, false, false);
                char next = s.charAt(pos);
                if (next == '}') {
                    return new SnapshotKvSummary(true, 0, false, false);
                }
                if (next != ',') return new SnapshotKvSummary(false, 0, false, false);
                pos++;
            }
            return new SnapshotKvSummary(false, 0, false, false);
        }

        private SnapshotKvSummary inspectKvObject() {
            pos++; // '{'
            skipWs();
            int kvCount = 0;
            boolean hasAnyStKey = false;
            boolean hasNonEmptySt = false;
            if (pos < len && s.charAt(pos) == '}') {
                return new SnapshotKvSummary(true, 0, false, false);
            }
            while (pos < len) {
                skipWs();
                String k = readJsonString();
                if (k == null) return new SnapshotKvSummary(false, 0, false, false);
                skipWs();
                if (pos >= len || s.charAt(pos) != ':') return new SnapshotKvSummary(false, 0, false, false);
                pos++;
                skipWs();
                kvCount++;
                boolean isStKey = k.startsWith("reps.p.") && k.endsWith(".st");
                if (pos < len && s.charAt(pos) == '"') {
                    String val = readJsonString();
                    if (val == null) return new SnapshotKvSummary(false, 0, false, false);
                    if (isStKey) {
                        hasAnyStKey = true;
                        String trimmed = val.trim();
                        if (trimmed.length() > 2 && !"{}".equals(trimmed)) {
                            hasNonEmptySt = true;
                        }
                    }
                } else {
                    if (!skipJsonValue()) return new SnapshotKvSummary(false, 0, false, false);
                }
                skipWs();
                if (pos >= len) return new SnapshotKvSummary(false, 0, false, false);
                char next = s.charAt(pos);
                if (next == '}') {
                    return new SnapshotKvSummary(true, kvCount, hasAnyStKey, hasNonEmptySt);
                }
                if (next != ',') return new SnapshotKvSummary(false, 0, false, false);
                pos++;
            }
            return new SnapshotKvSummary(false, 0, false, false);
        }

        private void skipWs() {
            while (pos < len) {
                char c = s.charAt(pos);
                if (c == ' ' || c == '\t' || c == '\r' || c == '\n') pos++;
                else break;
            }
        }

        private String readJsonString() {
            if (pos >= len || s.charAt(pos) != '"') return null;
            pos++;
            StringBuilder sb = new StringBuilder();
            while (pos < len) {
                char c = s.charAt(pos++);
                if (c == '"') return sb.toString();
                if (c < 0x20) return null;
                if (c == '\\') {
                    if (pos >= len) return null;
                    char esc = s.charAt(pos++);
                    if (esc == '"' || esc == '\\' || esc == '/') sb.append(esc);
                    else if (esc == 'b') sb.append('\b');
                    else if (esc == 'f') sb.append('\f');
                    else if (esc == 'n') sb.append('\n');
                    else if (esc == 'r') sb.append('\r');
                    else if (esc == 't') sb.append('\t');
                    else if (esc == 'u') {
                        if (pos + 4 > len) return null;
                        int code = 0;
                        for (int i = 0; i < 4; i++) {
                            char h = s.charAt(pos++);
                            int d = Character.digit(h, 16);
                            if (d < 0) return null;
                            code = (code << 4) | d;
                        }
                        sb.append((char) code);
                    } else {
                        return null;
                    }
                } else {
                    sb.append(c);
                }
            }
            return null;
        }

        private boolean skipJsonValue() {
            skipWs();
            if (pos >= len) return false;
            char c = s.charAt(pos);
            if (c == '"') return readJsonString() != null;
            if (c == '{' || c == '[') {
                int depth = 0;
                while (pos < len) {
                    char ch = s.charAt(pos);
                    if (ch == '"') {
                        if (readJsonString() == null) return false;
                        continue;
                    }
                    pos++;
                    if (ch == '{' || ch == '[') depth++;
                    else if (ch == '}' || ch == ']') {
                        depth--;
                        if (depth == 0) return true;
                    }
                }
                return false;
            }
            while (pos < len) {
                char ch = s.charAt(pos);
                if (ch == ',' || ch == '}' || ch == ']' || ch == ' ' || ch == '\t' || ch == '\r' || ch == '\n') {
                    return true;
                }
                pos++;
            }
            return true;
        }
    }

    static boolean shouldRejectSnapshotOverwrite(String existingJson, String newJson, boolean force) {
        if (force) return false;
        if (existingJson == null || existingJson.isEmpty() || !isValidJsonObject(existingJson)) return false;
        if (newJson == null || newJson.isEmpty() || !isValidJsonObject(newJson)) return true;
        SnapshotKvSummary existingSummary = new SnapshotKvInspector(existingJson).inspect();
        if (!existingSummary.valid || !existingSummary.hasNonEmptySt) return false;
        SnapshotKvSummary nextSummary = new SnapshotKvInspector(newJson).inspect();
        if (!nextSummary.valid) return true;
        return nextSummary.kvCount == 0 || !nextSummary.hasAnyStKey;
    }

    static String writeSnapshotAtomicallyLocked(File target, String currentCached, String newPayload, boolean force, AtomicFileOps ops) {
        if (newPayload == null || newPayload.isEmpty() || !isValidJsonObject(newPayload)) return currentCached;
        if (shouldRejectSnapshotOverwrite(currentCached, newPayload, force)) return currentCached;
        if (writeFileAtomicallyLocked(target, newPayload, ops)) {
            return newPayload;
        }
        return currentCached;
    }

    private boolean submitIo(Runnable task) {
        if (task == null || ioPool.isShutdown()) {
            return false;
        }
        try {
            ioPool.execute(task);
            return true;
        } catch (RejectedExecutionException e) {
            return false;
        }
    }

    private void writeAtomicSnapshotInternal(final String jsonPayload, final boolean force) {
        submitIo(new Runnable() {
            @Override
            public void run() {
                synchronized (diskLock) {
                    cachedAtomicSnapshot = writeSnapshotAtomicallyLocked(
                        atomicStoreFile(),
                        cachedAtomicSnapshot,
                        jsonPayload,
                        force,
                        DEFAULT_FILE_OPS
                    );
                }
            }
        });
    }

    static boolean persistOriginMigrationFiles(File dumpFile, File flagFile, String dumpJson, AtomicFileOps ops) {
        if (!writeFileAtomicallyLocked(dumpFile, dumpJson, ops)) {
            return false;
        }
        return writeFileAtomicallyLocked(flagFile, "1", ops);
    }

    public class AndroidBridge {
        @JavascriptInterface
        public void fallbackFileUrlMigration() {
            if (!originMigrationInProgress) return;
            final int gen;
            synchronized (diskLock) {
                if (!originMigrationInProgress || originMigrationCommitted || fallbackFileMigrationActive) {
                    return;
                }
                fallbackFileMigrationActive = true;
                gen = ++migrationGeneration;
            }
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (webView == null) {
                        synchronized (diskLock) {
                            if (migrationGeneration == gen && !originMigrationCommitted) {
                                fallbackFileMigrationActive = false;
                            }
                        }
                        return;
                    }
                    synchronized (diskLock) {
                        if (!originMigrationInProgress || originMigrationCommitted
                                || !fallbackFileMigrationActive || migrationGeneration != gen) {
                            return;
                        }
                    }
                    webView.loadUrl(FALLBACK_MIGRATION_ENTRY);
                }
            });
        }

        @JavascriptInterface
        public void reportOriginMigrationError(final String reason) {
            synchronized (diskLock) {
                if (!originMigrationInProgress || originMigrationCommitted) return;
                fallbackFileMigrationActive = false;
            }
            Log.w("OpeningReps", "Origin migration read error: " + (reason == null ? "unknown" : reason));
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (!isFinishing()) {
                        Toast.makeText(
                            MainActivity.this,
                            "Migration read failed - please reopen",
                            Toast.LENGTH_SHORT
                        ).show();
                    }
                }
            });
        }

        @JavascriptInterface
        public void completeOriginMigration(final String dumpJson) {
            if (!originMigrationInProgress || originMigrationCommitted) return;
            final String safe = (dumpJson != null && !dumpJson.trim().isEmpty()) ? dumpJson : "{}";
            boolean submitted = submitIo(new Runnable() {
                @Override
                public void run() {
                    final boolean ok;
                    synchronized (diskLock) {
                        if (!originMigrationInProgress || originMigrationCommitted) return;
                        ok = persistOriginMigrationFiles(legacyDumpFile(), migrationFlagFile(), safe, DEFAULT_FILE_OPS);
                        if (ok) {
                            originMigrationCommitted = true;
                        }
                        fallbackFileMigrationActive = false;
                    }
                    if (!ok) {
                        runOnUiThread(new Runnable() {
                            @Override
                            public void run() {
                                if (!isFinishing()) {
                                    Toast.makeText(
                                        MainActivity.this,
                                        "Migration save failed - free storage and reopen",
                                        Toast.LENGTH_SHORT
                                    ).show();
                                }
                            }
                        });
                        return;
                    }
                    cachedLegacyDump = safe;
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            if (webView == null) return;
                            webView.getSettings().setAllowFileAccess(false);
                            originMigrationInProgress = false;
                            fallbackFileMigrationActive = false;
                            clearHistoryOnAppLoad = true;
                            webView.loadUrl(APP_ENTRY);
                        }
                    });
                }
            });
            if (!submitted) {
                synchronized (diskLock) {
                    if (!originMigrationCommitted) {
                        fallbackFileMigrationActive = false;
                    }
                }
                Log.w("OpeningReps", "completeOriginMigration: ioPool rejected task");
                runOnUiThread(new Runnable() {
                    @Override
                    public void run() {
                        if (!isFinishing()) {
                            Toast.makeText(
                                MainActivity.this,
                                "Migration save failed - please reopen",
                                Toast.LENGTH_SHORT
                            ).show();
                        }
                    }
                });
            }
        }

        @JavascriptInterface
        public String readLegacyOriginDump() {
            return cachedLegacyDump;
        }

        @JavascriptInterface
        public String readAtomicSnapshot() {
            return cachedAtomicSnapshot;
        }

        @JavascriptInterface
        public void writeAtomicSnapshot(final String jsonPayload) {
            if (originMigrationInProgress || fallbackFileMigrationActive) return;
            if (jsonPayload == null || jsonPayload.isEmpty() || !isValidJsonObject(jsonPayload)) return;
            writeAtomicSnapshotInternal(jsonPayload, false);
        }

        @JavascriptInterface
        public void writeAtomicSnapshotForce(final String jsonPayload) {
            if (originMigrationInProgress || fallbackFileMigrationActive) return;
            if (jsonPayload == null || jsonPayload.isEmpty() || !isValidJsonObject(jsonPayload)) return;
            writeAtomicSnapshotInternal(jsonPayload, true);
        }

        @JavascriptInterface
        public void haptic(final int kind) {
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (webView == null) return;
                    int constant = (kind == 2)
                            ? HapticFeedbackConstants.LONG_PRESS
                            : HapticFeedbackConstants.KEYBOARD_TAP;
                    webView.performHapticFeedback(constant);
                }
            });
        }

        @JavascriptInterface
        public void saveFile(final String filename, final String content, final String mime) {
            saveFileWithCallback(filename, content, mime, "");
        }

        @JavascriptInterface
        public void saveFileWithCallback(final String filename, final String content, final String mime, final String cbId) {
            final int reqCode;
            synchronized (MainActivity.this) {
                reqCode = CREATE_DOC_REQ_BASE + (nextSaveSeq++ % CREATE_DOC_REQ_SPAN);
            }
            final String safeCb = (cbId != null) ? cbId.replaceAll("[^a-zA-Z0-9_-]", "") : "";
            final String safePayload = (content != null) ? content : "";
            boolean submitted = submitIo(new Runnable() {
                @Override
                public void run() {
                    final File tmp = new File(getCacheDir(), "saf_pending_" + reqCode + ".tmp");
                    try (FileOutputStream fos = new FileOutputStream(tmp)) {
                        fos.write(safePayload.getBytes(StandardCharsets.UTF_8));
                        fos.flush();
                        pendingSaveFiles.put(reqCode, tmp);
                        if (!safeCb.isEmpty()) pendingSaveCallbacks.put(reqCode, safeCb);
                        runOnUiThread(new Runnable() {
                            @Override
                            public void run() {
                                if (isFinishing()) {
                                    File rem = pendingSaveFiles.remove(reqCode);
                                    if (rem != null) rem.delete();
                                    String cb = pendingSaveCallbacks.remove(reqCode);
                                    notifySaveResult(cb, false);
                                    return;
                                }
                                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT);
                                intent.addCategory(Intent.CATEGORY_OPENABLE);
                                intent.setType((mime != null && !mime.isEmpty()) ? mime : "text/plain");
                                intent.putExtra(
                                    Intent.EXTRA_TITLE,
                                    (filename != null && !filename.isEmpty()) ? filename : "export.txt"
                                );
                                try {
                                    startActivityForResult(intent, reqCode);
                                } catch (Exception e) {
                                    File removed = pendingSaveFiles.remove(reqCode);
                                    if (removed != null) removed.delete();
                                    String cb = pendingSaveCallbacks.remove(reqCode);
                                    Toast.makeText(MainActivity.this, "Cannot open save dialog", Toast.LENGTH_SHORT).show();
                                    notifySaveResult(cb, false);
                                }
                            }
                        });
                    } catch (Exception e) {
                        tmp.delete();
                        runOnUiThread(new Runnable() {
                            @Override
                            public void run() {
                                Toast.makeText(MainActivity.this, "Failed staging export", Toast.LENGTH_SHORT).show();
                                notifySaveResult(safeCb, false);
                            }
                        });
                    }
                }
            });
            if (!submitted) {
                notifySaveResult(safeCb, false);
            }
        }
    }

    private void notifySaveResult(final String cbId, final boolean ok) {
        if (cbId == null || cbId.isEmpty()) return;
        final String safeId = cbId.replaceAll("[^a-zA-Z0-9_-]", "");
        if (safeId.isEmpty()) return;
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (webView == null) return;
                webView.evaluateJavascript(
                    "if(window.__onNativeSaveResult)window.__onNativeSaveResult('" + safeId + "'," + (ok ? "true" : "false") + ");",
                    null
                );
            }
        });
    }

    @Override
    protected synchronized void onSaveInstanceState(Bundle outState) {
        super.onSaveInstanceState(outState);
        outState.putInt("nextSaveSeq", nextSaveSeq);
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILE_CHOOSER_REQ) {
            if (filePathCallback == null) return;
            Uri[] results = (resultCode == Activity.RESULT_OK && data != null && data.getData() != null)
                    ? new Uri[]{data.getData()}
                    : null;
            filePathCallback.onReceiveValue(results);
            filePathCallback = null;
        } else if (requestCode >= CREATE_DOC_REQ_BASE && requestCode < CREATE_DOC_REQ_BASE + CREATE_DOC_REQ_SPAN) {
            final File staged = pendingSaveFiles.remove(requestCode);
            final String cbId = pendingSaveCallbacks.remove(requestCode);
            if (resultCode == Activity.RESULT_OK && data != null && data.getData() != null) {
                if (staged == null || !staged.exists()) {
                    Toast.makeText(this, "Save interrupted — please retry", Toast.LENGTH_SHORT).show();
                    notifySaveResult(cbId, false);
                    return;
                }
                final Uri uri = data.getData();
                boolean submitted = submitIo(new Runnable() {
                    @Override
                    public void run() {
                        boolean ok = false;
                        OutputStream os = null;
                        try (FileInputStream fis = new FileInputStream(staged)) {
                            try {
                                os = getContentResolver().openOutputStream(uri, "wt");
                            } catch (Exception ignored) {
                                os = getContentResolver().openOutputStream(uri);
                            }
                            if (os != null) {
                                byte[] buf = new byte[8192];
                                int n;
                                while ((n = fis.read(buf)) > 0) {
                                    os.write(buf, 0, n);
                                }
                                os.flush();
                                ok = true;
                            }
                        } catch (Exception ignored) {
                        } finally {
                            if (os != null) {
                                try { os.close(); } catch (Exception ignored) {}
                            }
                            staged.delete();
                        }
                        final boolean savedOk = ok;
                        runOnUiThread(new Runnable() {
                            @Override
                            public void run() {
                                Toast.makeText(
                                    MainActivity.this,
                                    savedOk ? "Saved!" : "Save failed",
                                    Toast.LENGTH_SHORT
                                ).show();
                                notifySaveResult(cbId, savedOk);
                            }
                        });
                    }
                });
                if (!submitted) {
                    staged.delete();
                    notifySaveResult(cbId, false);
                }
            } else {
                if (staged != null) {
                    boolean submitted = submitIo(new Runnable() {
                        @Override
                        public void run() {
                            staged.delete();
                        }
                    });
                    if (!submitted) {
                        staged.delete();
                    }
                }
                notifySaveResult(cbId, false);
            }
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        isResumed = true;
        mainHandler.removeCallbacks(deferredWebViewPause);
        if (webView != null) {
            webView.onResume();
        }
    }

    @Override
    protected void onPause() {
        isResumed = false;
        if (webView != null) {
            mainHandler.postDelayed(deferredWebViewPause, 160);
            webView.evaluateJavascript(
                "(function(){if(window.__flushStorageNow)window.__flushStorageNow();return 1;})()",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        mainHandler.removeCallbacks(deferredWebViewPause);
                        if (!isResumed && webView != null) {
                            webView.onPause();
                        }
                    }
                }
            );
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        mainHandler.removeCallbacksAndMessages(null);
        if (filePathCallback != null) {
            filePathCallback.onReceiveValue(null);
            filePathCallback = null;
        }
        if (webView != null) {
            webView.removeJavascriptInterface("AndroidBridge");
            webView.destroy();
            webView = null;
        }
        ioPool.shutdown();
        try {
            ioPool.awaitTermination(500, TimeUnit.MILLISECONDS);
        } catch (InterruptedException ignored) {
        }
        super.onDestroy();
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView != null) {
            webView.evaluateJavascript(
                "window.__handleAndroidBack ? window.__handleAndroidBack() : false",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if (webView == null || isFinishing()) return;
                        if (!"true".equals(value)) {
                            if (webView.canGoBack()) {
                                webView.goBack();
                            } else {
                                MainActivity.super.onBackPressed();
                            }
                        }
                    }
                }
            );
        } else {
            super.onBackPressed();
        }
    }
}

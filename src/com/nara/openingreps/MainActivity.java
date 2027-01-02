package com.nara.openingreps;

import android.app.Activity;
import android.appwidget.AppWidgetManager;
import android.content.ClipData;
import android.content.ClipDescription;
import android.content.ClipboardManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.util.Log;
import android.view.HapticFeedbackConstants;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebBackForwardList;
import android.webkit.WebChromeClient;
import android.webkit.WebHistoryItem;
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
import java.lang.reflect.Method;
import java.nio.ByteBuffer;
import java.nio.charset.CodingErrorAction;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Collections;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;
import org.json.JSONObject;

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
        + "media-src 'self' data: blob:; connect-src 'self' https://lichess.org https://api.chess.com; "
        + "object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

    private static final int FILE_CHOOSER_REQ = 1001;
    private static final int CREATE_DOC_REQ_BASE = 2000;
    private static final int CREATE_DOC_REQ_SPAN = 200;

    private static final int NAV_ALLOW = 0;
    private static final int NAV_EXTERNAL = 1;
    private static final int NAV_BLOCK = 2;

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
        + "for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k){var v=localStorage.getItem(k);if(v!==null)out[k]=v;}}"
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

    private static final Object DISK_LOCK = new Object();

    private WebView webView;
    private ValueCallback<Uri[]> filePathCallback;
    private final Map<Integer, File> pendingSaveFiles = new ConcurrentHashMap<>();
    private final Map<Integer, String> pendingSaveCallbacks = new ConcurrentHashMap<>();
    private final ExecutorService ioPool = Executors.newSingleThreadExecutor();
    private final Handler mainHandler = new Handler(Looper.getMainLooper());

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
    private volatile boolean appPageLoaded = false;
    private volatile boolean pendingFivePipLaunch = false;
    private static final String PREFS_CLIP = "or_clip_prefs";
    private static final String KEY_LAST_OWN_CLIP = "last_own_copied_text";
    private static final String KEY_LAST_SEEN_CLIP_TS = "last_seen_clip_ts";
    private static final String KEY_LAST_LEGACY_CLIP_SIG = "last_legacy_clip_sig";

    private long lastSeenClipTimestamp = -1L;
    private String lastLegacyClipSig = "";
    private volatile String lastOwnCopiedText = "";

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
        SharedPreferences clipPrefs = getSharedPreferences(PREFS_CLIP, Context.MODE_PRIVATE);
        lastOwnCopiedText = clipPrefs.getString(KEY_LAST_OWN_CLIP, "");
        lastSeenClipTimestamp = clipPrefs.getLong(KEY_LAST_SEEN_CLIP_TS, -1L);
        lastLegacyClipSig = clipPrefs.getString(KEY_LAST_LEGACY_CLIP_SIG, "");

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
                synchronized (DISK_LOCK) {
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
        String ua = ws.getUserAgentString();
        if (ua != null && !ua.contains("OpeningReps/1.39")) {
            ws.setUserAgentString(ua + " OpeningReps/1.39");
        }

        if (savedInstanceState == null) {
            captureLaunchIntent(getIntent());
        }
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
                    synchronized (DISK_LOCK) {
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
                    appPageLoaded = true;
                    flushPendingDeepLink();
                    inspectClipboardIfReady();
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

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        captureLaunchIntent(intent);
        flushPendingDeepLink();
    }

    private void captureLaunchIntent(Intent intent) {
        if (intent == null) return;
        if ((intent.getFlags() & Intent.FLAG_ACTIVITY_LAUNCHED_FROM_HISTORY) != 0) return;
        String mode = intent.getStringExtra(StreakWidgetProvider.EXTRA_LAUNCH_MODE);
        if (StreakWidgetProvider.MODE_FIVE_PIP_RUN.equals(mode)) {
            pendingFivePipLaunch = true;
            intent.removeExtra(StreakWidgetProvider.EXTRA_LAUNCH_MODE);
        }
    }

    private void flushPendingDeepLink() {
        if (appPageLoaded && pendingFivePipLaunch && webView != null) {
            pendingFivePipLaunch = false;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (webView == null) return;
                    webView.evaluateJavascript(
                        "if(window.onNativeLaunchFivePipRun)window.onNativeLaunchFivePipRun();",
                        null
                    );
                }
            });
        }
    }

    private static long readClipTimestampCompat(ClipDescription desc) {
        if (desc == null || Build.VERSION.SDK_INT < 26) return -1L;
        try {
            Method m = ClipDescription.class.getMethod("getTimestamp");
            Object res = m.invoke(desc);
            if (res instanceof Long) return ((Long) res).longValue();
        } catch (Exception ignored) {
        }
        return -1L;
    }

    private void persistClipPrefs() {
        try {
            getSharedPreferences(PREFS_CLIP, Context.MODE_PRIVATE)
                .edit()
                .putString(KEY_LAST_OWN_CLIP, lastOwnCopiedText != null ? lastOwnCopiedText : "")
                .putLong(KEY_LAST_SEEN_CLIP_TS, lastSeenClipTimestamp)
                .putString(KEY_LAST_LEGACY_CLIP_SIG, lastLegacyClipSig != null ? lastLegacyClipSig : "")
                .apply();
        } catch (Exception ignored) {
        }
    }

    static String clipPrefsName() {
        return PREFS_CLIP;
    }

    static boolean isOwnDuelClipLabel(String labelStr) {
        if (labelStr == null) return false;
        return labelStr.startsWith("OR1") || labelStr.startsWith("OR2") || labelStr.startsWith("OR_BLITZ");
    }

    static boolean shouldSuppressColdExternalClip(long prevSeenTs, boolean isOwnDuelLabel) {
        return prevSeenTs == -1L && !isOwnDuelLabel;
    }

    static boolean shouldSkipLegacyClip(String prevSig, String curSig) {
        return curSig == null || curSig.isEmpty() || curSig.equals(prevSig);
    }

    private static String buildLegacyClipSignature(String labelStr, ClipData clip) {
        String textPart = "";
        if (clip != null && clip.getItemCount() > 0) {
            CharSequence cs = clip.getItemAt(0).getText();
            if (cs != null) textPart = cs.toString().trim();
        }
        return (labelStr != null ? labelStr : "") + "|" + textPart.length() + "|" + textPart.hashCode();
    }

    private void inspectClipboardIfReady() {
        if (!hasWindowFocus() || !appPageLoaded || originMigrationInProgress || webView == null) return;
        try {
            ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
            if (cm == null || !cm.hasPrimaryClip()) return;
            ClipDescription desc = cm.getPrimaryClipDescription();
            if (desc == null) return;
            boolean isText = desc.hasMimeType(ClipDescription.MIMETYPE_TEXT_PLAIN) || desc.hasMimeType("text/*");
            if (!isText) return;

            CharSequence label = desc.getLabel();
            String labelStr = (label != null) ? label.toString() : "";
            boolean isOwnDuelLabel = isOwnDuelClipLabel(labelStr);
            ClipData clip = null;

            if (Build.VERSION.SDK_INT >= 26) {
                long ts = readClipTimestampCompat(desc);
                if (ts > 0 && ts == lastSeenClipTimestamp) return;
                boolean suppressCold = shouldSuppressColdExternalClip(lastSeenClipTimestamp, isOwnDuelLabel);
                if (ts > 0) {
                    lastSeenClipTimestamp = ts;
                    persistClipPrefs();
                } else if (suppressCold) {
                    lastSeenClipTimestamp = 0L;
                    persistClipPrefs();
                }
                if (suppressCold) return;
            } else {
                clip = cm.getPrimaryClip();
                String sig = buildLegacyClipSignature(labelStr, clip);
                if (shouldSkipLegacyClip(lastLegacyClipSig, sig)) return;
                lastLegacyClipSig = sig;
                if (shouldSuppressColdExternalClip(lastSeenClipTimestamp, isOwnDuelLabel)) {
                    lastSeenClipTimestamp = 0L;
                    persistClipPrefs();
                    return;
                }
                if (lastSeenClipTimestamp == -1L) {
                    lastSeenClipTimestamp = 0L;
                }
                persistClipPrefs();
            }

            if (isOwnDuelLabel) {
                if (clip == null) clip = cm.getPrimaryClip();
                if (clip != null && clip.getItemCount() > 0) {
                    CharSequence text = clip.getItemAt(0).getText();
                    String trimmed = (text != null) ? text.toString().trim() : "";
                    if (!trimmed.isEmpty() && !trimmed.equals(lastOwnCopiedText)) {
                        String quoted = JSONObject.quote(trimmed).replace("\u2028", "\\u2028").replace("\u2029", "\\u2029");
                        webView.evaluateJavascript(
                            "if(window.onGhostClipDetected)window.onGhostClipDetected(" + quoted + ");",
                            null
                        );
                    }
                }
            } else {
                webView.evaluateJavascript(
                    "if(window.onFreshExternalClipAvailable)window.onFreshExternalClipAvailable();",
                    null
                );
            }
        } catch (Exception ignored) {
        }
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) {
            inspectClipboardIfReady();
        }
    }

    static int classifyNavigationUri(String rawUri, String scheme, String host, int port, String userInfo, boolean migrationActive) {
        if (scheme == null) return NAV_BLOCK;
        String lowerScheme = scheme.toLowerCase(Locale.US);
        if ("about".equals(lowerScheme)) {
            return "about:blank".equalsIgnoreCase(rawUri) ? NAV_ALLOW : NAV_BLOCK;
        }
        if (APP_HOST.equalsIgnoreCase(host)) {
            return ("https".equals(lowerScheme) && isAllowedAppPortAndUserInfo(port, userInfo))
                ? NAV_ALLOW
                : NAV_BLOCK;
        }
        if ("http".equals(lowerScheme) || "https".equals(lowerScheme)) {
            return NAV_EXTERNAL;
        }
        if ("file".equals(lowerScheme)) {
            return (migrationActive && isFallbackMigrationUrl(rawUri)) ? NAV_ALLOW : NAV_BLOCK;
        }
        if ("content".equals(lowerScheme) || "intent".equals(lowerScheme)
                || "javascript".equals(lowerScheme) || "data".equals(lowerScheme)) {
            return NAV_BLOCK;
        }
        return NAV_BLOCK;
    }

    private boolean handleExternalUri(Uri u) {
        if (u == null) return true;
        int action = classifyNavigationUri(
            u.toString(),
            u.getScheme(),
            u.getHost(),
            u.getPort(),
            u.getUserInfo(),
            originMigrationInProgress || fallbackFileMigrationActive
        );
        if (action == NAV_ALLOW) return false;
        if (action == NAV_EXTERNAL) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, u));
            } catch (Exception e) {
                Toast.makeText(MainActivity.this, "Cannot open link", Toast.LENGTH_SHORT).show();
            }
            return true;
        }
        return true;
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
        if (p.endsWith(".js") || p.endsWith(".mjs")) return "application/javascript";
        if (p.endsWith(".css")) return "text/css";
        if (p.endsWith(".json")) return "application/json";
        if (p.endsWith(".wasm")) return "application/wasm";
        if (p.endsWith(".svg")) return "image/svg+xml";
        if (p.endsWith(".png")) return "image/png";
        if (p.endsWith(".jpg") || p.endsWith(".jpeg")) return "image/jpeg";
        if (p.endsWith(".webp")) return "image/webp";
        if (p.endsWith(".ico")) return "image/x-icon";
        if (p.endsWith(".woff2")) return "font/woff2";
        if (p.endsWith(".mp3")) return "audio/mpeg";
        if (p.endsWith(".wav")) return "audio/wav";
        if (p.endsWith(".ogg")) return "audio/ogg";
        if (p.endsWith(".txt") || p.endsWith(".pgn")) return "text/plain";
        return "application/octet-stream";
    }

    static String mimeEncoding(String mime) {
        if (mime == null) return null;
        if ("image/svg+xml".equals(mime)) return "UTF-8";
        if (mime.startsWith("image/") || mime.startsWith("audio/")
                || mime.startsWith("video/") || mime.startsWith("font/")
                || "application/wasm".equals(mime)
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
        if (authority.indexOf('@') >= 0) return false;
        int colon = authority.indexOf(':');
        if (colon < 0) {
            return APP_HOST.equalsIgnoreCase(authority);
        }
        if (authority.indexOf(':', colon + 1) >= 0) return false;
        String host = authority.substring(0, colon);
        String portStr = authority.substring(colon + 1);
        if (!APP_HOST.equalsIgnoreCase(host) || portStr.isEmpty()) return false;
        for (int i = 0; i < portStr.length(); i++) {
            char d = portStr.charAt(i);
            if (d < '0' || d > '9') return false;
        }
        try {
            return Integer.parseInt(portStr) == 443;
        } catch (NumberFormatException e) {
            return false;
        }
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

    // All current index.html file inputs mix extensions (.pgn/.txt/.json) with MIME types,
    // so they intentionally fall back to */* so Android SAF never hides valid files.
    static String[] normalizeAcceptMimeTypes(String[] acceptTypes) {
        if (acceptTypes == null || acceptTypes.length == 0) return null;
        ArrayList<String> mimes = new ArrayList<>();
        for (String raw : acceptTypes) {
            if (raw == null) continue;
            for (int i = 0; i < raw.length(); i++) {
                if (raw.charAt(i) < 0x20) return null;
            }
            String trimmed = raw.trim().toLowerCase(Locale.US);
            if (trimmed.indexOf(',') >= 0) return null;
            int semi = trimmed.indexOf(';');
            if (semi >= 0) {
                trimmed = trimmed.substring(0, semi).trim();
                if (trimmed.isEmpty()) return null;
            }
            if (trimmed.isEmpty()) continue;
            if (!MIME_TYPE_RE.matcher(trimmed).matches()) {
                return null;
            }
            int slash = trimmed.indexOf('/');
            String type = trimmed.substring(0, slash);
            String subtype = trimmed.substring(slash + 1);
            if (type.contains("..") || type.endsWith(".")
                    || subtype.contains("..") || subtype.endsWith(".")) {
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
        synchronized (DISK_LOCK) {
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
            boolean copiedBakDirect = false;
            try {
                ops.copyAndSync(target, bakTmp);
                if (!ops.rename(bakTmp, bak)) {
                    if (bak.exists()) {
                        bakTmp.delete();
                        tmp.delete();
                        return false;
                    }
                    copiedBakDirect = true;
                    ops.copyAndSync(target, bak);
                    bakTmp.delete();
                }
            } catch (Exception e) {
                if (copiedBakDirect) bak.delete();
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
        synchronized (DISK_LOCK) {
            return writeFileAtomicallyLocked(target, payload, DEFAULT_FILE_OPS);
        }
    }

    static final class SnapshotKvSummary {
        final boolean valid;
        final int kvCount;
        final Set<String> allStKeys;
        final Set<String> nonEmptyStKeys;
        final boolean hasAnyStKey;
        final boolean hasNonEmptySt;

        SnapshotKvSummary(boolean valid, int kvCount, Set<String> allStKeys, Set<String> nonEmptyStKeys) {
            this.valid = valid;
            this.kvCount = kvCount;
            this.allStKeys = (allStKeys != null) ? allStKeys : Collections.<String>emptySet();
            this.nonEmptyStKeys = (nonEmptyStKeys != null) ? nonEmptyStKeys : Collections.<String>emptySet();
            this.hasAnyStKey = !this.allStKeys.isEmpty();
            this.hasNonEmptySt = !this.nonEmptyStKeys.isEmpty();
        }
    }

    private static boolean isStrictStKey(String k) {
        if (k == null || !k.startsWith("reps.p.") || !k.endsWith(".st") || k.length() <= 10) {
            return false;
        }
        String pid = k.substring(7, k.length() - 3);
        return !pid.isEmpty() && pid.indexOf('.') < 0;
    }

    private static boolean isNonEmptyJsonObject(String raw) {
        return raw != null && isValidJsonObject(raw) && raw.indexOf(':') >= 0;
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
            if (pos >= len || s.charAt(pos) != '{') return new SnapshotKvSummary(false, 0, null, null);
            pos++;
            skipWs();
            if (pos < len && s.charAt(pos) == '}') {
                pos++;
                return new SnapshotKvSummary(true, 0, null, null);
            }
            SnapshotKvSummary lastKv = null;
            while (pos < len) {
                skipWs();
                String key = readJsonString();
                if (key == null) return new SnapshotKvSummary(false, 0, null, null);
                skipWs();
                if (pos >= len || s.charAt(pos) != ':') return new SnapshotKvSummary(false, 0, null, null);
                pos++;
                skipWs();
                if ("kv".equals(key)) {
                    if (pos < len && s.charAt(pos) == '{') {
                        SnapshotKvSummary sub = inspectKvObject();
                        if (!sub.valid) return sub;
                        lastKv = sub;
                    } else {
                        if (!skipJsonValue()) return new SnapshotKvSummary(false, 0, null, null);
                        lastKv = new SnapshotKvSummary(true, 0, null, null);
                    }
                } else {
                    if (!skipJsonValue()) return new SnapshotKvSummary(false, 0, null, null);
                }
                skipWs();
                if (pos >= len) return new SnapshotKvSummary(false, 0, null, null);
                char next = s.charAt(pos);
                if (next == '}') {
                    pos++;
                    return lastKv != null ? lastKv : new SnapshotKvSummary(true, 0, null, null);
                }
                if (next != ',') return new SnapshotKvSummary(false, 0, null, null);
                pos++;
            }
            return new SnapshotKvSummary(false, 0, null, null);
        }

        private SnapshotKvSummary inspectKvObject() {
            pos++; // '{'
            skipWs();
            int kvCount = 0;
            Set<String> allStKeys = new HashSet<String>();
            Set<String> nonEmptyStKeys = new HashSet<String>();
            if (pos < len && s.charAt(pos) == '}') {
                pos++;
                return new SnapshotKvSummary(true, 0, allStKeys, nonEmptyStKeys);
            }
            while (pos < len) {
                skipWs();
                String k = readJsonString();
                if (k == null) return new SnapshotKvSummary(false, 0, null, null);
                skipWs();
                if (pos >= len || s.charAt(pos) != ':') return new SnapshotKvSummary(false, 0, null, null);
                pos++;
                skipWs();
                kvCount++;
                boolean isStKey = isStrictStKey(k);
                if (pos < len && s.charAt(pos) == '"') {
                    String val = readJsonString();
                    if (val == null) return new SnapshotKvSummary(false, 0, null, null);
                    if (isStKey) {
                        allStKeys.add(k);
                        if (isNonEmptyJsonObject(val)) {
                            nonEmptyStKeys.add(k);
                        }
                    }
                } else {
                    if (!skipJsonValue()) return new SnapshotKvSummary(false, 0, null, null);
                }
                skipWs();
                if (pos >= len) return new SnapshotKvSummary(false, 0, null, null);
                char next = s.charAt(pos);
                if (next == '}') {
                    pos++;
                    return new SnapshotKvSummary(true, kvCount, allStKeys, nonEmptyStKeys);
                }
                if (next != ',') return new SnapshotKvSummary(false, 0, null, null);
                pos++;
            }
            return new SnapshotKvSummary(false, 0, null, null);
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
        if (!existingSummary.valid || existingSummary.nonEmptyStKeys.isEmpty()) return false;
        SnapshotKvSummary nextSummary = new SnapshotKvInspector(newJson).inspect();
        if (!nextSummary.valid || nextSummary.kvCount == 0) return true;
        for (String stKey : existingSummary.nonEmptyStKeys) {
            if (!nextSummary.allStKeys.contains(stKey)) return true;
        }
        if (existingSummary.nonEmptyStKeys.size() > 1 && nextSummary.nonEmptyStKeys.isEmpty()) {
            return true;
        }
        return false;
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
                synchronized (DISK_LOCK) {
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

    static boolean isValidOriginMigrationDump(String dumpJson) {
        return dumpJson != null && !dumpJson.trim().isEmpty() && isValidJsonObject(dumpJson);
    }

    static String escapeJsSingleQuoted(String s) {
        if (s == null) return "";
        StringBuilder sb = new StringBuilder(s.length() + 16);
        for (int i = 0; i < s.length(); i++) {
            char c = s.charAt(i);
            switch (c) {
                case '\\': sb.append("\\\\"); break;
                case '\'': sb.append("\\'"); break;
                case '"': sb.append("\\\""); break;
                case '\n': sb.append("\\n"); break;
                case '\r': sb.append("\\r"); break;
                case '<': sb.append("\\x3c"); break;
                case '>': sb.append("\\x3e"); break;
                case '\u2028': sb.append("\\u2028"); break;
                case '\u2029': sb.append("\\u2029"); break;
                default:
                    sb.append(c < 0x20 ? ' ' : c);
                    break;
            }
        }
        return sb.toString();
    }

    static String buildMigrationRecoveryJs(String message) {
        String msg = escapeJsSingleQuoted(
            (message != null && !message.trim().isEmpty())
                ? message
                : "Legacy data migration failed. Retry now, or continue to Opening Reps without migrating."
        );
        return "(function(){"
            + "var d=document;var b=d.body;if(!b){b=d.createElement('body');d.documentElement.appendChild(b);}"
            + "var old=d.getElementById('migRecovery');if(old&&old.parentNode)old.parentNode.removeChild(old);"
            + "b.style.margin='0';b.style.background='#16181C';b.style.color='#E6E8EC';"
            + "b.style.fontFamily='sans-serif';b.style.display='flex';b.style.alignItems='center';"
            + "b.style.justifyContent='center';b.style.minHeight='100vh';b.style.padding='16px';b.style.boxSizing='border-box';"
            + "var card=d.createElement('div');card.id='migRecovery';card.style.maxWidth='360px';card.style.width='100%';"
            + "card.style.background='#22262E';card.style.border='1px solid #353B45';card.style.borderRadius='12px';"
            + "card.style.padding='20px';card.style.boxSizing='border-box';"
            + "var h=d.createElement('h2');h.textContent='Migration paused';h.style.margin='0 0 10px 0';h.style.fontSize='18px';"
            + "var p=d.createElement('p');p.textContent='" + msg + "';p.style.margin='0 0 16px 0';p.style.fontSize='14px';p.style.lineHeight='1.45';p.style.color='#C7CDD8';"
            + "var row=d.createElement('div');row.style.display='flex';row.style.gap='10px';row.style.flexWrap='wrap';"
            + "var rb=d.createElement('button');rb.type='button';rb.textContent='Retry';"
            + "rb.style.flex='1 1 120px';rb.style.minHeight='44px';rb.style.border='0';rb.style.borderRadius='8px';"
            + "rb.style.background='#4B8BF5';rb.style.color='#FFFFFF';rb.style.fontSize='14px';rb.style.fontWeight='600';"
            + "rb.onclick=function(){rb.disabled=true;cb.disabled=true;if(window.AndroidBridge&&typeof window.AndroidBridge.fallbackFileUrlMigration==='function'){window.AndroidBridge.fallbackFileUrlMigration();}};"
            + "var cb=d.createElement('button');cb.type='button';cb.textContent='Continue';"
            + "cb.style.flex='1 1 120px';cb.style.minHeight='44px';cb.style.border='1px solid #4A515E';cb.style.borderRadius='8px';"
            + "cb.style.background='#2B303A';cb.style.color='#E6E8EC';cb.style.fontSize='14px';cb.style.fontWeight='600';"
            + "cb.onclick=function(){rb.disabled=true;cb.disabled=true;if(window.AndroidBridge&&typeof window.AndroidBridge.continueWithoutOriginMigration==='function'){window.AndroidBridge.continueWithoutOriginMigration();}};"
            + "row.appendChild(rb);row.appendChild(cb);card.appendChild(h);card.appendChild(p);card.appendChild(row);b.appendChild(card);"
            + "})();";
    }

    private void showOriginMigrationRecoveryUi(final String message) {
        runOnUiThread(new Runnable() {
            @Override
            public void run() {
                if (webView == null || isFinishing() || !originMigrationInProgress || originMigrationCommitted) {
                    return;
                }
                webView.evaluateJavascript(buildMigrationRecoveryJs(message), null);
            }
        });
    }

    public class AndroidBridge {
        @JavascriptInterface
        public void fallbackFileUrlMigration() {
            if (!originMigrationInProgress) return;
            final int gen;
            synchronized (DISK_LOCK) {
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
                        synchronized (DISK_LOCK) {
                            if (migrationGeneration == gen && !originMigrationCommitted) {
                                fallbackFileMigrationActive = false;
                            }
                        }
                        return;
                    }
                    synchronized (DISK_LOCK) {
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
        public void continueWithoutOriginMigration() {
            synchronized (DISK_LOCK) {
                if (!originMigrationInProgress || originMigrationCommitted) return;
                originMigrationInProgress = false;
                fallbackFileMigrationActive = false;
                clearHistoryOnAppLoad = true;
            }
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (webView == null || isFinishing()) return;
                    webView.getSettings().setAllowFileAccess(false);
                    Toast.makeText(
                        MainActivity.this,
                        "Continuing without legacy data migration",
                        Toast.LENGTH_SHORT
                    ).show();
                    webView.loadUrl(APP_ENTRY);
                }
            });
        }

        @JavascriptInterface
        public void reportOriginMigrationError(final String reason) {
            synchronized (DISK_LOCK) {
                if (!originMigrationInProgress || originMigrationCommitted) return;
                fallbackFileMigrationActive = false;
            }
            String cleanReason = (reason == null || reason.trim().isEmpty()) ? "unknown" : reason.trim();
            if (cleanReason.length() > 120) cleanReason = cleanReason.substring(0, 120);
            final String uiMsg = "Migration read failed (" + cleanReason + "). Retry now, or continue without migrating.";
            Log.w("OpeningReps", "Origin migration read error: " + cleanReason);
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (!isFinishing()) {
                        Toast.makeText(
                            MainActivity.this,
                            "Migration read failed - please retry or continue",
                            Toast.LENGTH_SHORT
                        ).show();
                        if (webView != null && originMigrationInProgress && !originMigrationCommitted) {
                            webView.evaluateJavascript(buildMigrationRecoveryJs(uiMsg), null);
                        }
                    }
                }
            });
        }

        @JavascriptInterface
        public void completeOriginMigration(final String dumpJson) {
            if (!originMigrationInProgress || originMigrationCommitted) return;
            if (!isValidOriginMigrationDump(dumpJson)) {
                reportOriginMigrationError("empty or invalid migration payload");
                return;
            }
            final String safe = dumpJson;
            boolean submitted = submitIo(new Runnable() {
                @Override
                public void run() {
                    final boolean ok;
                    synchronized (DISK_LOCK) {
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
                                        "Migration save failed - free storage and retry",
                                        Toast.LENGTH_SHORT
                                    ).show();
                                    if (webView != null && originMigrationInProgress && !originMigrationCommitted) {
                                        webView.evaluateJavascript(
                                            buildMigrationRecoveryJs(
                                                "Migration save failed. Free storage and retry, or continue without migrating."
                                            ),
                                            null
                                        );
                                    }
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
                synchronized (DISK_LOCK) {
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
                                "Migration save failed - please retry or continue",
                                Toast.LENGTH_SHORT
                            ).show();
                        }
                    }
                });
                showOriginMigrationRecoveryUi(
                    "Migration save could not be queued. Retry now, or continue without migrating."
                );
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
        public void hapticTap() {
            haptic(1);
        }

        @JavascriptInterface
        public void hapticLongPress() {
            haptic(2);
        }

        @JavascriptInterface
        public void onStreakLockedIn(final int streakDays, final String operationalYmd) {
            try {
                StreakWidgetProvider.saveStreakAndRefresh(
                    getApplicationContext(),
                    streakDays,
                    operationalYmd != null ? operationalYmd : ""
                );
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void onStreakLockedInForProfile(final int streakDays, final String operationalYmd, final String profileName) {
            try {
                StreakWidgetProvider.saveStreakAndRefresh(
                    getApplicationContext(),
                    streakDays,
                    operationalYmd != null ? operationalYmd : "",
                    profileName != null ? profileName : ""
                );
            } catch (Exception ignored) {
            }
        }

        @JavascriptInterface
        public void copyGhostText(final String label, final String text) {
            final String safeLabel = (label != null && !label.isEmpty()) ? label : "OR1_GHOST";
            final String safeText = (text != null) ? text.trim() : "";
            if (safeText.isEmpty()) return;
            lastOwnCopiedText = safeText;
            persistClipPrefs();
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                        if (cm != null) {
                            ClipData clip = ClipData.newPlainText(safeLabel, safeText);
                            cm.setPrimaryClip(clip);
                            long ts = readClipTimestampCompat(cm.getPrimaryClipDescription());
                            if (ts > 0) {
                                lastSeenClipTimestamp = ts;
                                persistClipPrefs();
                            }
                        }
                    } catch (Exception ignored) {
                    }
                }
            });
        }

        @JavascriptInterface
        public String readClipboardTextExplicit() {
            if (Looper.myLooper() == Looper.getMainLooper()) {
                return readClipboardTextOnUiThread();
            }
            final String[] holder = new String[]{""};
            final CountDownLatch latch = new CountDownLatch(1);
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    try {
                        holder[0] = readClipboardTextOnUiThread();
                    } finally {
                        latch.countDown();
                    }
                }
            });
            try {
                latch.await(250, TimeUnit.MILLISECONDS);
            } catch (InterruptedException ignored) {
                Thread.currentThread().interrupt();
            }
            return holder[0] != null ? holder[0] : "";
        }

        private String readClipboardTextOnUiThread() {
            try {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm == null || !cm.hasPrimaryClip()) return "";
                ClipData clip = cm.getPrimaryClip();
                if (clip == null || clip.getItemCount() == 0) return "";
                CharSequence cs = clip.getItemAt(0).getText();
                return cs != null ? cs.toString().trim() : "";
            } catch (Exception ignored) {
                return "";
            }
        }

        @JavascriptInterface
        public boolean requestPinStreakWidget() {
            if (Build.VERSION.SDK_INT < 26) return false;
            final boolean[] ok = new boolean[]{false};
            final CountDownLatch latch = (Looper.myLooper() == Looper.getMainLooper()) ? null : new CountDownLatch(1);
            Runnable task = new Runnable() {
                @Override
                public void run() {
                    try {
                        AppWidgetManager mgr = AppWidgetManager.getInstance(MainActivity.this);
                        if (mgr != null) {
                            Method supportedM = AppWidgetManager.class.getMethod("isRequestPinAppWidgetSupported");
                            Object supportedObj = supportedM.invoke(mgr);
                            if (supportedObj instanceof Boolean && ((Boolean) supportedObj).booleanValue()) {
                                ComponentName cn = new ComponentName(MainActivity.this, StreakWidgetProvider.class);
                                Method pinM = AppWidgetManager.class.getMethod(
                                    "requestPinAppWidget",
                                    ComponentName.class,
                                    Bundle.class,
                                    android.app.PendingIntent.class
                                );
                                Object res = pinM.invoke(mgr, cn, null, null);
                                ok[0] = (res instanceof Boolean) && ((Boolean) res).booleanValue();
                            }
                        }
                    } catch (Exception ignored) {
                        ok[0] = false;
                    } finally {
                        if (latch != null) latch.countDown();
                    }
                }
            };
            if (latch == null) {
                task.run();
            } else {
                runOnUiThread(task);
                try {
                    latch.await(250, TimeUnit.MILLISECONDS);
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                }
            }
            return ok[0];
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
                    try {
                        try (FileOutputStream fos = new FileOutputStream(tmp)) {
                            fos.write(safePayload.getBytes(StandardCharsets.UTF_8));
                            fos.flush();
                        }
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
                                intent.setType(sanitizeCreateDocMime(mime));
                                intent.putExtra(Intent.EXTRA_TITLE, sanitizeCreateDocTitle(filename));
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
                        pendingSaveFiles.remove(reqCode);
                        pendingSaveCallbacks.remove(reqCode);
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

    static String sanitizeCreateDocMime(String raw) {
        if (raw == null) return "text/plain";
        String s = raw.trim().toLowerCase(Locale.US);
        int semi = s.indexOf(';');
        if (semi >= 0) s = s.substring(0, semi).trim();
        if (s.isEmpty() || s.indexOf('*') >= 0 || !MIME_TYPE_RE.matcher(s).matches()) {
            return "text/plain";
        }
        return s;
    }

    static String sanitizeCreateDocTitle(String raw) {
        if (raw == null) return "export.txt";
        StringBuilder sb = new StringBuilder(raw.length());
        for (int i = 0; i < raw.length(); i++) {
            char c = raw.charAt(i);
            if (c < 0x20 || c == 0x7F || c == '/' || c == '\\') continue;
            sb.append(c);
        }
        String s = sb.toString().trim();
        return s.isEmpty() ? "export.txt" : s;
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
                                os.close();
                                os = null;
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

    static boolean isTransientMigrationBackUrl(String url) {
        return url == null || url.isEmpty()
            || "about:blank".equalsIgnoreCase(url)
            || isFallbackMigrationUrl(url);
    }

    @Override
    @SuppressWarnings("deprecation")
    public void onBackPressed() {
        if (webView != null) {
            if (clearHistoryOnAppLoad && isTransientMigrationBackUrl(webView.getUrl())) {
                MainActivity.super.onBackPressed();
                return;
            }
            webView.evaluateJavascript(
                "window.__handleAndroidBack ? window.__handleAndroidBack() : false",
                new ValueCallback<String>() {
                    @Override
                    public void onReceiveValue(String value) {
                        if (webView == null || isFinishing()) return;
                        if (!"true".equals(value)) {
                            if (clearHistoryOnAppLoad) {
                                WebBackForwardList list = webView.copyBackForwardList();
                                int prevIdx = (list != null) ? list.getCurrentIndex() - 1 : -1;
                                WebHistoryItem prevItem = (prevIdx >= 0) ? list.getItemAtIndex(prevIdx) : null;
                                String prevUrl = (prevItem != null) ? prevItem.getUrl() : null;
                                if (isTransientMigrationBackUrl(prevUrl)) {
                                    MainActivity.super.onBackPressed();
                                    return;
                                }
                            }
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

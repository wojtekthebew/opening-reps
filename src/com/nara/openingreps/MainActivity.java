package com.nara.openingreps;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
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
import java.io.InputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

public class MainActivity extends Activity {
    // Google-reserved synthetic asset domain for Android WebView (avoids .local mDNS collisions)
    private static final String APP_HOST = "appassets.androidplatform.net";
    private static final String APP_ORIGIN = "https://" + APP_HOST;
    private static final String APP_ENTRY = APP_ORIGIN + "/index.html";
    private static final String LEGACY_FILE_ENTRY = "file:///android_asset/www/index.html";

    private static final int FILE_CHOOSER_REQ = 1001;
    private static final int CREATE_DOC_REQ_BASE = 2000;
    private static final int CREATE_DOC_REQ_SPAN = 200;

    private static final String DUMP_LOCALSTORAGE_JS =
        "(function(){"
        + "try{"
        + "var out={};"
        + "for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k)out[k]=localStorage.getItem(k);}"
        + "window.AndroidBridge.completeOriginMigration(JSON.stringify(out));"
        + "}catch(e){window.AndroidBridge.completeOriginMigration('{}');}"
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
    private volatile boolean clearHistoryOnAppLoad = false;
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

        webView = new WebView(this);
        webView.setBackgroundColor(0xFF16181C);
        webView.setHapticFeedbackEnabled(true);
        setContentView(webView);

        boolean needsOriginMigration = !migrationFlagFile().exists() && cachedAtomicSnapshot.isEmpty();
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
                if (u != null && APP_HOST.equalsIgnoreCase(u.getHost())) {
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
                        return new WebResourceResponse(guessMime(safeAsset), "UTF-8", 200, "OK", headers, is);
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
                if (fallbackFileMigrationActive && url != null && url.startsWith("file:")) {
                    fallbackFileMigrationActive = false;
                    view.evaluateJavascript(DUMP_LOCALSTORAGE_JS, null);
                    return;
                }
                if (clearHistoryOnAppLoad && url != null && url.startsWith(APP_ORIGIN)) {
                    clearHistoryOnAppLoad = false;
                    view.clearHistory();
                }
                String shim = "if(window.AndroidBridge){"
                    + "window.downloadFile=async function(fn,c,m){"
                    + "window.AndroidBridge.saveFile(String(fn||'export.txt'),String(c||''),String(m||'text/plain'));"
                    + "};"
                    + "}";
                view.evaluateJavascript(shim, null);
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
        if (!APP_HOST.equalsIgnoreCase(u.getHost())
                && ("http".equalsIgnoreCase(scheme) || "https".equalsIgnoreCase(scheme))) {
            try {
                startActivity(new Intent(Intent.ACTION_VIEW, u));
            } catch (Exception e) {
                Toast.makeText(MainActivity.this, "Cannot open link", Toast.LENGTH_SHORT).show();
            }
            return true;
        }
        return false;
    }

    private static WebResourceResponse emptyResponse(int status, String reason) {
        return new WebResourceResponse(
            "text/plain",
            "UTF-8",
            status,
            reason,
            new HashMap<String, String>(),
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

    private static String guessMime(String path) {
        if (path.endsWith(".html")) return "text/html";
        if (path.endsWith(".js")) return "application/javascript";
        if (path.endsWith(".css")) return "text/css";
        if (path.endsWith(".json")) return "application/json";
        if (path.endsWith(".wasm")) return "application/wasm";
        if (path.endsWith(".svg")) return "image/svg+xml";
        if (path.endsWith(".png")) return "image/png";
        if (path.endsWith(".ico")) return "image/x-icon";
        return "application/octet-stream";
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

    private String readFileUtf8(File f) {
        synchronized (diskLock) {
            if (!f.exists()) return "";
            try (FileInputStream fis = new FileInputStream(f);
                 ByteArrayOutputStream bos = new ByteArrayOutputStream((int) Math.max(64L, f.length()))) {
                byte[] buf = new byte[8192];
                int n;
                while ((n = fis.read(buf)) > 0) {
                    bos.write(buf, 0, n);
                }
                return new String(bos.toByteArray(), StandardCharsets.UTF_8);
            } catch (Exception e) {
                return "";
            }
        }
    }

    private void writeFileAtomically(File target, String payload) {
        synchronized (diskLock) {
            File tmp = new File(target.getParentFile(), target.getName() + ".tmp");
            try (FileOutputStream fos = new FileOutputStream(tmp)) {
                fos.write(payload.getBytes(StandardCharsets.UTF_8));
                fos.flush();
                fos.getFD().sync();
                if (!tmp.renameTo(target)) {
                    try (FileInputStream fis = new FileInputStream(tmp);
                         FileOutputStream out = new FileOutputStream(target)) {
                        byte[] buf = new byte[8192];
                        int n;
                        while ((n = fis.read(buf)) > 0) {
                            out.write(buf, 0, n);
                        }
                        out.flush();
                        out.getFD().sync();
                    }
                    tmp.delete();
                }
            } catch (Exception ignored) {
                tmp.delete();
            }
        }
    }

    public class AndroidBridge {
        @JavascriptInterface
        public void fallbackFileUrlMigration() {
            fallbackFileMigrationActive = true;
            runOnUiThread(new Runnable() {
                @Override
                public void run() {
                    if (webView == null) return;
                    webView.loadUrl(LEGACY_FILE_ENTRY);
                }
            });
        }

        @JavascriptInterface
        public void completeOriginMigration(final String dumpJson) {
            final String safe = (dumpJson != null) ? dumpJson : "{}";
            cachedLegacyDump = safe;
            ioPool.execute(new Runnable() {
                @Override
                public void run() {
                    writeFileAtomically(legacyDumpFile(), safe);
                    writeFileAtomically(migrationFlagFile(), "1");
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            if (webView == null) return;
                            webView.getSettings().setAllowFileAccess(false);
                            originMigrationInProgress = false;
                            clearHistoryOnAppLoad = true;
                            webView.loadUrl(APP_ENTRY);
                        }
                    });
                }
            });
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
            if (jsonPayload == null || jsonPayload.isEmpty()) return;
            cachedAtomicSnapshot = jsonPayload;
            ioPool.execute(new Runnable() {
                @Override
                public void run() {
                    writeFileAtomically(atomicStoreFile(), jsonPayload);
                }
            });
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
            ioPool.execute(new Runnable() {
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
                ioPool.execute(new Runnable() {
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
            } else {
                if (staged != null) {
                    ioPool.execute(new Runnable() {
                        @Override
                        public void run() {
                            staged.delete();
                        }
                    });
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

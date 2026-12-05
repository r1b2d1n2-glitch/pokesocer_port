package io.github.pokessocer.offline.android;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.res.Configuration;
import android.graphics.Color;
import android.graphics.Insets;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.DisplayCutout;
import android.view.View;
import android.view.WindowInsets;
import android.view.WindowInsetsController;
import android.webkit.PermissionRequest;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.net.URLConnection;
import java.util.Locale;
import java.util.Collections;

public final class GameActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ROOT = "/game/";
    private static final String ENTRY = "https://" + HOST + ROOT + "index.html";

    private WebView game;

    @Override
    public void onCreate(Bundle state) {
        super.onCreate(state);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            getWindow().setDecorFitsSystemWindows(false);
        }
        FrameLayout screen = new FrameLayout(this);
        screen.setBackgroundColor(Color.rgb(20, 41, 30));
        screen.setOnApplyWindowInsetsListener((view, insets) -> {
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                Insets cutout = insets.getInsetsIgnoringVisibility(WindowInsets.Type.displayCutout());
                view.setPadding(cutout.left, cutout.top, cutout.right, cutout.bottom);
            } else if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                DisplayCutout cutout = insets.getDisplayCutout();
                if (cutout != null) {
                    view.setPadding(cutout.getSafeInsetLeft(), cutout.getSafeInsetTop(),
                            cutout.getSafeInsetRight(), cutout.getSafeInsetBottom());
                } else {
                    view.setPadding(0, 0, 0, 0);
                }
            }
            return insets;
        });
        game = new WebView(this);
        game.setBackgroundColor(Color.rgb(20, 41, 30));
        game.setOverScrollMode(View.OVER_SCROLL_NEVER);
        WebSettings settings = game.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setSupportMultipleWindows(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        game.setWebViewClient(new LocalGameClient());
        game.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest request) {
                request.deny();
            }
        });
        screen.addView(game, new FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT, FrameLayout.LayoutParams.MATCH_PARENT));
        setContentView(screen);
        if (state == null || game.restoreState(state) == null) {
            game.loadUrl(ENTRY);
        }
        enterFullscreen();
    }

    private void enterFullscreen() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
            WindowInsetsController controller = getWindow().getInsetsController();
            if (controller != null) {
                controller.setSystemBarsBehavior(
                        WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                controller.hide(WindowInsets.Type.systemBars());
            }
        } else {
            getWindow().getDecorView().setSystemUiVisibility(
                    View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY
                            | View.SYSTEM_UI_FLAG_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                            | View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                            | View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN
                            | View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION);
        }
    }

    @Override
    public void onWindowFocusChanged(boolean focused) {
        super.onWindowFocusChanged(focused);
        if (focused) enterFullscreen();
    }

    @Override
    public void onConfigurationChanged(Configuration configuration) {
        super.onConfigurationChanged(configuration);
        enterFullscreen();
    }

    @Override
    protected void onPause() {
        game.onPause();
        game.pauseTimers();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        game.resumeTimers();
        game.onResume();
        enterFullscreen();
    }

    @Override
    protected void onSaveInstanceState(Bundle state) {
        game.saveState(state);
        super.onSaveInstanceState(state);
    }

    @Override
    public void onBackPressed() {
        if (game.canGoBack()) {
            game.goBack();
            return;
        }
        new AlertDialog.Builder(this)
                .setTitle("Salir de PokéSoccer")
                .setMessage("Puedes volver a abrir tu partida desde este dispositivo.")
                .setNegativeButton("Seguir jugando", null)
                .setPositiveButton("Salir", (dialog, button) -> finish())
                .show();
    }

    @Override
    protected void onDestroy() {
        if (game != null) {
            ((FrameLayout) game.getParent()).removeView(game);
            game.destroy();
        }
        super.onDestroy();
    }

    private class LocalGameClient extends WebViewClient {
        @Override
        public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            return !isLocal(uri) || !((ROOT + "index.html").equals(uri.getPath())
                    || ROOT.equals(uri.getPath()));
        }

        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            Uri uri = request.getUrl();
            if (!isLocal(uri) || !"GET".equals(request.getMethod())) {
                return empty(403, "Forbidden");
            }
            String filename = uri.getPath().substring(1);
            if (uri.getPath().equals(ROOT)) filename += "index.html";
            try {
                String mime = mimeType(filename);
                String charset = mime.startsWith("text/") || mime.endsWith("javascript")
                        || mime.endsWith("json") ? "UTF-8" : null;
                return new WebResourceResponse(mime, charset, 200, "OK",
                        Collections.singletonMap("X-Content-Type-Options", "nosniff"), getAssets().open(filename));
            } catch (IOException missing) {
                return empty(404, "Not Found");
            }
        }
    }

    private static boolean isLocal(Uri uri) {
        String path = uri.getPath();
        if (!"https".equals(uri.getScheme()) || !HOST.equals(uri.getHost()) || uri.getPort() != -1
                || path == null || !path.startsWith(ROOT) || path.indexOf('\\') >= 0
                || path.indexOf('\0') >= 0) return false;
        for (String segment : path.split("/")) {
            if (".".equals(segment) || "..".equals(segment)) return false;
        }
        return true;
    }

    private static WebResourceResponse empty(int status, String reason) {
        return new WebResourceResponse("text/plain", "UTF-8", status, reason,
                Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }

    private static String mimeType(String filename) {
        String file = filename.toLowerCase(Locale.ROOT);
        if (file.endsWith(".js")) return "application/javascript";
        if (file.endsWith(".css")) return "text/css";
        if (file.endsWith(".html")) return "text/html";
        if (file.endsWith(".json") || file.endsWith(".webmanifest")) return "application/json";
        if (file.endsWith(".woff2")) return "font/woff2";
        if (file.endsWith(".woff")) return "font/woff";
        if (file.endsWith(".webp")) return "image/webp";
        if (file.endsWith(".svg")) return "image/svg+xml";
        if (file.endsWith(".ico")) return "image/x-icon";
        String guessed = URLConnection.guessContentTypeFromName(file);
        return guessed == null ? "application/octet-stream" : guessed;
    }
}

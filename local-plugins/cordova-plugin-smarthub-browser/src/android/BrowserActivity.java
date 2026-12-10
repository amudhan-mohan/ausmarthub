package com.aucse.smarthub.browser;

import android.content.Context;
import android.content.SharedPreferences;
import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.inputmethod.EditorInfo;
import android.view.inputmethod.InputMethodManager;
import android.widget.EditText;
import android.widget.ImageButton;
import android.widget.ProgressBar;
import android.widget.TextView;

import androidx.annotation.NonNull;
import androidx.annotation.Nullable;
import androidx.appcompat.app.AppCompatActivity;
import androidx.core.view.WindowCompat;

import com.google.android.play.core.splitcompat.SplitCompat;

import org.mozilla.geckoview.AllowOrDeny;
import org.mozilla.geckoview.GeckoResult;
import org.mozilla.geckoview.GeckoRuntime;
import org.mozilla.geckoview.GeckoSession;
import org.mozilla.geckoview.GeckoView;
import org.mozilla.geckoview.WebExtension;
import org.mozilla.geckoview.WebExtensionController;
import org.mozilla.geckoview.WebRequestError;

import java.lang.ref.WeakReference;
import java.util.List;

public class BrowserActivity extends AppCompatActivity {

    public static final String EXTRA_URL = "extra_url";
    public static final String EXTRA_ADBLOCK_ENABLED = "extra_adblock_enabled";

    private static final String PREFS_NAME = "smarthub_gecko_prefs";
    private static final String KEY_ADBLOCK_ENABLED = "adblock_enabled";
    private static final String UBLOCK_AMO_XPI = "https://addons.mozilla.org/firefox/downloads/latest/ublock-origin/platform:android.xpi";
    private static final String UBLOCK_ID = "uBlock0@raymondhill.net";

    private static GeckoRuntime sRuntime;
    private static WebExtension sUBlockExtension;
    private static boolean sInstallAttempted = false;
    private static WeakReference<BrowserActivity> sActiveActivity;

    private GeckoView mGeckoView;
    private GeckoSession mSession;
    private EditText mUrlInput;
    private ImageButton mBtnBack;
    private ImageButton mBtnForward;
    private ProgressBar mProgressBar;
    private TextView mStatusBanner;

    private boolean mCanGoBack = false;
    private boolean mCanGoForward = false;
    private String mCurrentUrl = "";

    public static synchronized GeckoRuntime getSharedRuntime(Context appContext) {
        if (sRuntime == null) {
            sRuntime = GeckoRuntime.create(appContext);
            configureWebExtensions(appContext, sRuntime);
        }
        return sRuntime;
    }

    private static void configureWebExtensions(Context appContext, GeckoRuntime runtime) {
        WebExtensionController controller = runtime.getWebExtensionController();
        controller.setPromptDelegate(new WebExtensionController.PromptDelegate() {
            @Nullable
            @Override
            public GeckoResult<WebExtension.PermissionPromptResponse> onInstallPromptRequest(
                    @NonNull WebExtension extension,
                    @NonNull String[] permissions,
                    @NonNull String[] origins,
                    @NonNull String[] dataCollectionPermissions) {
                return GeckoResult.fromValue(
                        new WebExtension.PermissionPromptResponse(true, true, false));
            }
        });

        controller.list().accept(extensions -> {
            if (extensions != null) {
                for (WebExtension ext : extensions) {
                    if (UBLOCK_ID.equals(ext.id)) {
                        sUBlockExtension = ext;
                        applyAdBlockState(appContext, runtime, isAdBlockEnabled(appContext));
                        return;
                    }
                }
            }
            if (!sInstallAttempted) {
                sInstallAttempted = true;
                installUBlockOrigin(appContext, runtime);
            }
        }, error -> {
            if (!sInstallAttempted) {
                sInstallAttempted = true;
                installUBlockOrigin(appContext, runtime);
            }
        });
    }

    private static void installUBlockOrigin(Context appContext, GeckoRuntime runtime) {
        runtime.getWebExtensionController().install(UBLOCK_AMO_XPI).accept(
            extension -> {
                sUBlockExtension = extension;
                applyAdBlockState(appContext, runtime, isAdBlockEnabled(appContext));
                SmartHubBrowserPlugin.emitEvent("adblock", null, null, "uBlock Origin installed");
                hideStatusBannerOnActive();
            },
            error -> {
                String msg = "Ad-blocker install unavailable: " + (error != null && error.getMessage() != null ? error.getMessage() : "network/signature error");
                SmartHubBrowserPlugin.emitEvent("adblock", null, null, msg);
                showStatusBannerOnActive(msg);
            }
        );
    }

    public static boolean isAdBlockEnabled(Context appContext) {
        SharedPreferences prefs = appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        return prefs.getBoolean(KEY_ADBLOCK_ENABLED, true);
    }

    public static void setAdBlockEnabled(Context appContext, boolean enabled) {
        SharedPreferences prefs = appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putBoolean(KEY_ADBLOCK_ENABLED, enabled).apply();
        if (sRuntime != null) {
            applyAdBlockState(appContext, sRuntime, enabled);
        }
    }

    private static void applyAdBlockState(Context appContext, GeckoRuntime runtime, boolean enabled) {
        if (sUBlockExtension == null) return;
        WebExtensionController controller = runtime.getWebExtensionController();
        if (enabled) {
            controller.enable(sUBlockExtension, WebExtensionController.EnableSource.USER).accept(
                ext -> { if (ext != null) sUBlockExtension = ext; },
                err -> {}
            );
        } else {
            controller.disable(sUBlockExtension, WebExtensionController.EnableSource.USER).accept(
                ext -> { if (ext != null) sUBlockExtension = ext; },
                err -> {}
            );
        }
    }

    private static void showStatusBannerOnActive(String msg) {
        if (sActiveActivity == null) return;
        BrowserActivity act = sActiveActivity.get();
        if (act != null && !act.isFinishing()) {
            act.runOnUiThread(() -> {
                if (act.mStatusBanner != null) {
                    act.mStatusBanner.setText(msg);
                    act.mStatusBanner.setVisibility(View.VISIBLE);
                }
            });
        }
    }

    private static void hideStatusBannerOnActive() {
        if (sActiveActivity == null) return;
        BrowserActivity act = sActiveActivity.get();
        if (act != null && !act.isFinishing()) {
            act.runOnUiThread(() -> {
                if (act.mStatusBanner != null) {
                    act.mStatusBanner.setVisibility(View.GONE);
                }
            });
        }
    }

    public static void closeActive() {
        if (sActiveActivity == null) return;
        BrowserActivity act = sActiveActivity.get();
        if (act != null && !act.isFinishing()) {
            act.runOnUiThread(act::finish);
        }
    }

    @Override
    protected void attachBaseContext(Context newBase) {
        super.attachBaseContext(newBase);
        SplitCompat.installActivity(this);
    }

    @Override
    protected void onCreate(@Nullable Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        WindowCompat.setDecorFitsSystemWindows(getWindow(), true);
        sActiveActivity = new WeakReference<>(this);

        int layoutId = getResources().getIdentifier("activity_browser", "layout", getPackageName());
        setContentView(layoutId);

        mGeckoView = findViewById(getResId("gecko_view"));
        mUrlInput = findViewById(getResId("url_input"));
        mBtnBack = findViewById(getResId("btn_back"));
        mBtnForward = findViewById(getResId("btn_forward"));
        ImageButton btnReload = findViewById(getResId("btn_reload"));
        ImageButton btnClose = findViewById(getResId("btn_close"));
        mProgressBar = findViewById(getResId("browser_progress"));
        mStatusBanner = findViewById(getResId("adblock_status_banner"));

        GeckoRuntime runtime = getSharedRuntime(getApplicationContext());
        if (getIntent().hasExtra(EXTRA_ADBLOCK_ENABLED)) {
            setAdBlockEnabled(getApplicationContext(), getIntent().getBooleanExtra(EXTRA_ADBLOCK_ENABLED, true));
        }

        mSession = new GeckoSession();
        mSession.setNavigationDelegate(new GeckoSession.NavigationDelegate() {
            @Override
            public void onLocationChange(@NonNull GeckoSession session, @Nullable String url, @NonNull List<GeckoSession.PermissionDelegate.ContentPermission> perms, @NonNull Boolean hasUserGesture) {
                if (url != null) {
                    mCurrentUrl = url;
                    runOnUiThread(() -> {
                        if (!mUrlInput.hasFocus()) {
                            mUrlInput.setText(url);
                        }
                    });
                    SmartHubBrowserPlugin.emitEvent("url", url, null, null);
                }
            }

            @Override
            public void onCanGoBack(@NonNull GeckoSession session, boolean canGoBack) {
                mCanGoBack = canGoBack;
                runOnUiThread(() -> mBtnBack.setAlpha(canGoBack ? 1.0f : 0.4f));
            }

            @Override
            public void onCanGoForward(@NonNull GeckoSession session, boolean canGoForward) {
                mCanGoForward = canGoForward;
                runOnUiThread(() -> mBtnForward.setAlpha(canGoForward ? 1.0f : 0.4f));
            }

            @Nullable
            @Override
            public GeckoResult<String> onLoadError(@NonNull GeckoSession session, @Nullable String uri, @NonNull WebRequestError error) {
                return null;
            }
        });

        mSession.setContentDelegate(new GeckoSession.ContentDelegate() {
            @Override
            public void onTitleChange(@NonNull GeckoSession session, @Nullable String title) {
                if (title != null) {
                    SmartHubBrowserPlugin.emitEvent("title", mCurrentUrl, title, null);
                }
            }
        });

        mSession.setProgressDelegate(new GeckoSession.ProgressDelegate() {
            @Override
            public void onProgressChange(@NonNull GeckoSession session, int progress) {
                runOnUiThread(() -> {
                    if (progress > 0 && progress < 100) {
                        mProgressBar.setVisibility(View.VISIBLE);
                        mProgressBar.setProgress(progress);
                    } else {
                        mProgressBar.setVisibility(View.GONE);
                    }
                });
            }
        });

        mSession.open(runtime);
        mGeckoView.setSession(mSession);

        mBtnBack.setOnClickListener(v -> {
            if (mCanGoBack) mSession.goBack();
        });
        mBtnForward.setOnClickListener(v -> {
            if (mCanGoForward) mSession.goForward();
        });
        btnReload.setOnClickListener(v -> mSession.reload());
        btnClose.setOnClickListener(v -> finish());

        mUrlInput.setOnEditorActionListener((v, actionId, event) -> {
            if (actionId == EditorInfo.IME_ACTION_GO || (event != null && event.getKeyCode() == KeyEvent.KEYCODE_ENTER)) {
                navigateToInput(mUrlInput.getText().toString());
                return true;
            }
            return false;
        });

        String initialUrl = getIntent().getStringExtra(EXTRA_URL);
        if (initialUrl == null || initialUrl.trim().isEmpty()) {
            initialUrl = "https://duckduckgo.com";
        }
        mUrlInput.setText(initialUrl);
        mSession.loadUri(initialUrl);
    }

    private void navigateToInput(String raw) {
        String input = raw == null ? "" : raw.trim();
        if (input.isEmpty()) return;
        String target = (input.startsWith("http://") || input.startsWith("https://"))
            ? input
            : (input.contains(".") && !input.contains(" ") ? "https://" + input : "https://duckduckgo.com/?q=" + input.replace(" ", "+"));

        InputMethodManager imm = (InputMethodManager) getSystemService(Context.INPUT_METHOD_SERVICE);
        if (imm != null) imm.hideSoftInputFromWindow(mUrlInput.getWindowToken(), 0);
        mUrlInput.clearFocus();
        mSession.loadUri(target);
    }

    private int getResId(String name) {
        return getResources().getIdentifier(name, "id", getPackageName());
    }

    @Override
    public void onBackPressed() {
        if (mCanGoBack && mSession != null) {
            mSession.goBack();
        } else {
            super.onBackPressed();
        }
    }

    @Override
    protected void onResume() {
        super.onResume();
        if (mSession != null) {
            mSession.setActive(true);
        }
    }

    @Override
    protected void onPause() {
        if (mSession != null) {
            mSession.setActive(false);
        }
        super.onPause();
    }

    @Override
    protected void onDestroy() {
        if (mSession != null) {
            mSession.close();
            mSession = null;
        }
        SmartHubBrowserPlugin.emitEvent("closed", mCurrentUrl, null, null);
        super.onDestroy();
    }
}

package com.aucse.smarthub.browser;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Context;
import android.content.Intent;
import android.content.SharedPreferences;
import android.content.pm.ActivityInfo;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.view.View;
import android.view.Window;
import android.view.WindowManager;
import android.widget.FrameLayout;

import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsControllerCompat;

import com.google.android.play.core.splitcompat.SplitCompat;
import com.google.android.play.core.splitinstall.SplitInstallManager;
import com.google.android.play.core.splitinstall.SplitInstallManagerFactory;
import com.google.android.play.core.splitinstall.SplitInstallRequest;
import com.google.android.play.core.splitinstall.SplitInstallStateUpdatedListener;
import com.google.android.play.core.splitinstall.model.SplitInstallSessionStatus;

import org.apache.cordova.CallbackContext;
import org.apache.cordova.CordovaPlugin;
import org.apache.cordova.PluginResult;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

public class SmartHubBrowserPlugin extends CordovaPlugin {

    private static final String MODULE_NAME = "browser";
    private static final String BROWSER_ACTIVITY_CLASS = "com.aucse.smarthub.browser.BrowserActivity";
    private static final String EXTRA_URL = "extra_url";
    private static final String EXTRA_ADBLOCK_ENABLED = "extra_adblock_enabled";
    private static final String PREFS_NAME = "smarthub_gecko_prefs";
    private static final String KEY_ADBLOCK_ENABLED = "adblock_enabled";
    private static final String KEY_DARK_BARS = "system_bars_dark";

    private static CallbackContext sEventCallback;
    private SplitInstallManager mSplitInstallManager;
    private SplitInstallStateUpdatedListener mInstallListener;
    private int mActiveSessionId = 0;

    @Override
    protected void pluginInitialize() {
        super.pluginInitialize();
        try {
            Context appContext = cordova.getActivity().getApplicationContext();
            SplitCompat.install(appContext);
            mSplitInstallManager = SplitInstallManagerFactory.create(appContext);
            SharedPreferences prefs = appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            boolean savedDark = prefs.getBoolean(KEY_DARK_BARS, false);
            applySystemBars(savedDark);
        } catch (Throwable ignored) {
        }
    }

    private void applySystemBars(boolean isDark) {
        Activity activity = cordova.getActivity();
        if (activity == null || activity.isFinishing()) return;
        try {
            SharedPreferences prefs = activity.getApplicationContext().getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
            prefs.edit().putBoolean(KEY_DARK_BARS, isDark).apply();
        } catch (Throwable ignored) {
        }
        activity.runOnUiThread(() -> {
            try {
                Window window = activity.getWindow();
                if (window == null) return;

                int statusBarColor = Color.parseColor(isDark ? "#0F1418" : "#F6FAFE");
                int navBarColor = Color.parseColor(isDark ? "#1B2024" : "#EFF4F9");

                // Update Cordova 15's rootLayout (bottom/side inset background) and statusBarView (top inset)
                View webViewEl = webView != null ? webView.getView() : null;
                if (webViewEl != null && webViewEl.getParent() instanceof FrameLayout) {
                    FrameLayout rootLayout = (FrameLayout) webViewEl.getParent();
                    rootLayout.setBackgroundColor(navBarColor);
                    for (int i = 0; i < rootLayout.getChildCount(); i++) {
                        View child = rootLayout.getChildAt(i);
                        if ("statusBarView".equals(child.getTag())) {
                            child.setBackgroundColor(statusBarColor);
                            break;
                        }
                    }
                }

                window.addFlags(WindowManager.LayoutParams.FLAG_DRAWS_SYSTEM_BAR_BACKGROUNDS);
                window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_STATUS);
                window.clearFlags(WindowManager.LayoutParams.FLAG_TRANSLUCENT_NAVIGATION);
                window.setStatusBarColor(statusBarColor);
                window.setNavigationBarColor(navBarColor);
                window.getDecorView().setBackgroundColor(navBarColor);
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
                    window.setNavigationBarContrastEnforced(false);
                }
                WindowInsetsControllerCompat controller = WindowCompat.getInsetsController(window, window.getDecorView());
                if (controller != null) {
                    controller.setAppearanceLightStatusBars(!isDark);
                    controller.setAppearanceLightNavigationBars(!isDark);
                }
            } catch (Throwable ignored) {
            }
        });
    }

    private SplitInstallManager getSplitInstallManager() {
        if (mSplitInstallManager == null && cordova.getActivity() != null) {
            mSplitInstallManager = SplitInstallManagerFactory.create(
                    cordova.getActivity().getApplicationContext());
        }
        return mSplitInstallManager;
    }

    private void saveAdBlockPref(Context appContext, boolean enabled) {
        SharedPreferences prefs = appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE);
        prefs.edit().putBoolean(KEY_ADBLOCK_ENABLED, enabled).apply();
        try {
            Class<?> cls = Class.forName(BROWSER_ACTIVITY_CLASS);
            cls.getMethod("setAdBlockEnabled", Context.class, boolean.class)
                    .invoke(null, appContext, enabled);
        } catch (Throwable ignored) {
        }
    }

    private void launchBrowserActivity(String url, boolean adBlockEnabled) {
        Activity activity = cordova.getActivity();
        if (activity == null || activity.isFinishing()) {
            emitEvent("fallback", url, null, "Activity unavailable");
            return;
        }
        try {
            SplitCompat.install(activity.getApplicationContext());
            Intent intent = new Intent();
            intent.setClassName(activity.getPackageName(), BROWSER_ACTIVITY_CLASS);
            intent.putExtra(EXTRA_URL, url);
            intent.putExtra(EXTRA_ADBLOCK_ENABLED, adBlockEnabled);
            activity.startActivity(intent);
        } catch (Throwable t) {
            emitEvent("fallback", url, null,
                    "Browser module unavailable: " + (t.getMessage() != null ? t.getMessage() : t.getClass().getSimpleName()));
        }
    }

    private void unregisterInstallListener() {
        if (mSplitInstallManager != null && mInstallListener != null) {
            try {
                mSplitInstallManager.unregisterListener(mInstallListener);
            } catch (Throwable ignored) {
            }
            mInstallListener = null;
        }
    }

    private void requestBrowserModuleAndOpen(String url, boolean adBlockEnabled) {
        SplitInstallManager manager = getSplitInstallManager();
        if (manager == null) {
            emitEvent("fallback", url, null, "SplitInstallManager unavailable");
            return;
        }

        if (manager.getInstalledModules().contains(MODULE_NAME)) {
            launchBrowserActivity(url, adBlockEnabled);
            return;
        }

        unregisterInstallListener();
        emitInstallProgress("starting", 0, "Preparing Study Browser download...");

        mInstallListener = state -> {
            if (mActiveSessionId != 0 && state.sessionId() != mActiveSessionId) {
                return;
            }
            int status = state.status();
            switch (status) {
                case SplitInstallSessionStatus.DOWNLOADING: {
                    long total = state.totalBytesToDownload();
                    long downloaded = state.bytesDownloaded();
                    int pct = total > 0 ? (int) Math.min(99, (downloaded * 100L) / total) : 0;
                    emitInstallProgress("downloading", pct, "Downloading Study Browser (" + pct + "%)...");
                    break;
                }
                case SplitInstallSessionStatus.DOWNLOADED:
                    emitInstallProgress("installing", 95, "Installing Study Browser...");
                    break;
                case SplitInstallSessionStatus.INSTALLING:
                    emitInstallProgress("installing", 98, "Finalizing Study Browser...");
                    break;
                case SplitInstallSessionStatus.INSTALLED:
                    unregisterInstallListener();
                    emitInstallProgress("installed", 100, "Study Browser ready");
                    launchBrowserActivity(url, adBlockEnabled);
                    break;
                case SplitInstallSessionStatus.REQUIRES_USER_CONFIRMATION:
                    try {
                        manager.startConfirmationDialogForResult(state, cordova.getActivity(), 9001);
                    } catch (Throwable t) {
                        unregisterInstallListener();
                        emitEvent("fallback", url, null, "Confirmation failed: " + t.getMessage());
                    }
                    break;
                case SplitInstallSessionStatus.FAILED:
                case SplitInstallSessionStatus.CANCELED:
                    unregisterInstallListener();
                    emitEvent("fallback", url, null,
                            "Study Browser download failed (code " + state.errorCode() + ")");
                    break;
                default:
                    break;
            }
        };

        manager.registerListener(mInstallListener);
        SplitInstallRequest request = SplitInstallRequest.newBuilder()
                .addModule(MODULE_NAME)
                .build();

        manager.startInstall(request)
                .addOnSuccessListener(sessionId -> mActiveSessionId = sessionId)
                .addOnFailureListener(e -> {
                    unregisterInstallListener();
                    emitEvent("fallback", url, null,
                            "Study Browser module unavailable: " + (e.getMessage() != null ? e.getMessage() : "install failed"));
                });
    }

    @Override
    public boolean execute(String action, JSONArray args, CallbackContext callbackContext) throws JSONException {
        if ("open".equals(action)) {
            String url = args.optString(0, "https://duckduckgo.com");
            JSONObject options = args.optJSONObject(1);
            boolean adBlockEnabled = options == null || options.optBoolean("adBlockEnabled", true);

            sEventCallback = callbackContext;
            saveAdBlockPref(cordova.getActivity().getApplicationContext(), adBlockEnabled);

            PluginResult initResult = new PluginResult(PluginResult.Status.NO_RESULT);
            initResult.setKeepCallback(true);
            callbackContext.sendPluginResult(initResult);

            requestBrowserModuleAndOpen(url, adBlockEnabled);
            return true;
        }

        if ("close".equals(action)) {
            try {
                Class<?> cls = Class.forName(BROWSER_ACTIVITY_CLASS);
                cls.getMethod("closeActive").invoke(null);
            } catch (Throwable ignored) {
            }
            callbackContext.success();
            return true;
        }

        if ("setAdBlockEnabled".equals(action)) {
            boolean enabled = args.optBoolean(0, true);
            saveAdBlockPref(cordova.getActivity().getApplicationContext(), enabled);
            callbackContext.success();
            return true;
        }

        if ("isAvailable".equals(action)) {
            boolean moduleInstalled = false;
            try {
                SplitInstallManager manager = getSplitInstallManager();
                moduleInstalled = manager != null && manager.getInstalledModules().contains(MODULE_NAME);
            } catch (Throwable ignored) {
            }
            JSONObject res = new JSONObject();
            res.put("available", true);
            res.put("moduleInstalled", moduleInstalled);
            callbackContext.success(res);
            return true;
        }

        if ("setSystemBars".equals(action)) {
            boolean isDark = args.optBoolean(0, false);
            applySystemBars(isDark);
            callbackContext.success();
            return true;
        }

        if ("openExternal".equals(action)) {
            String url = args.optString(0, "");
            if (url.isEmpty() || cordova.getActivity() == null) {
                callbackContext.error("Invalid URL");
                return true;
            }
            Activity activity = cordova.getActivity();
            activity.runOnUiThread(() -> {
                try {
                    if (url.startsWith("mailto:")) {
                        Intent emailIntent = new Intent(Intent.ACTION_SENDTO, Uri.parse(url));
                        Intent chooser = Intent.createChooser(emailIntent, "Send Email");
                        chooser.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        activity.startActivity(chooser);
                    } else {
                        Intent viewIntent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                        viewIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
                        activity.startActivity(viewIntent);
                    }
                    callbackContext.success();
                } catch (ActivityNotFoundException e) {
                    callbackContext.error("No app found to handle this action");
                } catch (Throwable t) {
                    callbackContext.error(t.getMessage() != null ? t.getMessage() : "Unable to open link");
                }
            });
            return true;
        }

        if ("setOrientation".equals(action)) {
            String mode = args.optString(0, "unspecified");
            Activity activity = cordova.getActivity();
            if (activity != null && !activity.isFinishing()) {
                activity.runOnUiThread(() -> {
                    if ("landscape".equalsIgnoreCase(mode)) {
                        activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE);
                    } else if ("portrait".equalsIgnoreCase(mode)) {
                        activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_SENSOR_PORTRAIT);
                    } else {
                        activity.setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_UNSPECIFIED);
                    }
                });
            }
            callbackContext.success();
            return true;
        }

        return false;
    }

    private static void emitInstallProgress(String status, int progress, String message) {
        if (sEventCallback == null) return;
        try {
            JSONObject payload = new JSONObject();
            payload.put("type", "install_progress");
            payload.put("status", status);
            payload.put("progress", progress);
            if (message != null) payload.put("message", message);

            PluginResult result = new PluginResult(PluginResult.Status.OK, payload);
            result.setKeepCallback(true);
            sEventCallback.sendPluginResult(result);
        } catch (JSONException ignored) {
        }
    }

    public static void emitEvent(String type, String url, String title, String message) {
        if (sEventCallback == null) return;
        try {
            JSONObject payload = new JSONObject();
            payload.put("type", type);
            if (url != null) payload.put("url", url);
            if (title != null) payload.put("title", title);
            if (message != null) payload.put("message", message);

            PluginResult result = new PluginResult(PluginResult.Status.OK, payload);
            boolean keep = !"closed".equals(type) && !"fallback".equals(type);
            result.setKeepCallback(keep);
            sEventCallback.sendPluginResult(result);
            if (!keep) {
                sEventCallback = null;
            }
        } catch (JSONException ignored) {
        }
    }
}

#!/usr/bin/env node
// Idempotent Cordova after_prepare hook: wires the on-demand ':browser' dynamic feature module.
const fs = require('fs');
const path = require('path');

const SETTINGS_MARKER = '// AUSMARTHUB_BROWSER_MODULE_ADDED';
const APP_DF_MARKER = '// AUSMARTHUB_BROWSER_DYNAMIC_FEATURE';
const APP_FD_MARKER = '// AUSMARTHUB_PLAY_FEATURE_DELIVERY';

module.exports = function (ctx) {
    const projectRoot = (ctx && ctx.opts && ctx.opts.projectRoot) || process.cwd();
    const androidRoot = path.join(projectRoot, 'platforms', 'android');
    if (!fs.existsSync(androidRoot)) {
        return;
    }

    // 1. Add include ':browser' to platforms/android/settings.gradle and settings-extras.gradle
    // (Cordova regenerates settings.gradle during build, which applies settings-extras.gradle)
    const settingsPath = path.join(androidRoot, 'settings.gradle');
    if (fs.existsSync(settingsPath)) {
        let settings = fs.readFileSync(settingsPath, 'utf8');
        if (!settings.includes(SETTINGS_MARKER) && !settings.includes("include ':browser'") && !settings.includes('include ":browser"')) {
            settings += `\n${SETTINGS_MARKER}\ninclude ':browser'\n`;
            fs.writeFileSync(settingsPath, settings, 'utf8');
            console.log('[add_browser_module] Added include \':browser\' to settings.gradle');
        }
    }

    const settingsExtrasPath = path.join(androidRoot, 'settings-extras.gradle');
    let settingsExtras = fs.existsSync(settingsExtrasPath) ? fs.readFileSync(settingsExtrasPath, 'utf8') : '';
    if (!settingsExtras.includes(SETTINGS_MARKER) && !settingsExtras.includes("include ':browser'") && !settingsExtras.includes('include ":browser"')) {
        settingsExtras += `\n${SETTINGS_MARKER}\ninclude ':browser'\n`;
        fs.writeFileSync(settingsExtrasPath, settingsExtras, 'utf8');
        console.log('[add_browser_module] Added include \':browser\' to settings-extras.gradle');
    }

    // 2. Add dynamicFeatures and Play Feature Delivery dependency to platforms/android/app/build.gradle
    const appGradlePath = path.join(androidRoot, 'app', 'build.gradle');
    if (fs.existsSync(appGradlePath)) {
        let appGradle = fs.readFileSync(appGradlePath, 'utf8');
        let modified = false;

        if (!appGradle.includes(APP_DF_MARKER) && !appGradle.includes("dynamicFeatures")) {
            appGradle = appGradle.replace(
                /(android\s*\{[^\n]*\n)/,
                `$1    ${APP_DF_MARKER}\n    dynamicFeatures = [':browser']\n`
            );
            modified = true;
            console.log('[add_browser_module] Added dynamicFeatures = [\':browser\'] to app/build.gradle');
        }

        if (!appGradle.includes(APP_FD_MARKER)) {
            appGradle = appGradle.replace(
                /(^dependencies\s*\{[^\n]*\n)/m,
                `$1    ${APP_FD_MARKER}\n    implementation "com.google.android.play:feature-delivery:2.1.0"\n`
            );
            modified = true;
            console.log('[add_browser_module] Added Play feature-delivery:2.1.0 to app/build.gradle');
        } else if (appGradle.includes(`buildscript {\n`) && appGradle.match(/buildscript\s*\{[\s\S]*?AUSMARTHUB_PLAY_FEATURE_DELIVERY/)) {
            // Move out of buildscript dependencies into top-level dependencies
            appGradle = appGradle.replace(
                `\n    ${APP_FD_MARKER}\n    implementation "com.google.android.play:feature-delivery:2.1.0"`,
                ''
            );
            appGradle = appGradle.replace(
                /(^dependencies\s*\{[^\n]*\n)/m,
                `$1    ${APP_FD_MARKER}\n    implementation "com.google.android.play:feature-delivery:2.1.0"\n`
            );
            modified = true;
            console.log('[add_browser_module] Relocated Play feature-delivery:2.1.0 to top-level dependencies in app/build.gradle');
        }

        if (modified) {
            fs.writeFileSync(appGradlePath, appGradle, 'utf8');
        }
    }

    // 3. Create platforms/android/browser/ dynamic feature module
    const browserDir = path.join(androidRoot, 'browser');
    const javaDir = path.join(browserDir, 'src', 'main', 'java', 'com', 'aucse', 'smarthub', 'browser');
    const layoutDir = path.join(browserDir, 'src', 'main', 'res', 'layout');
    const valuesDir = path.join(browserDir, 'src', 'main', 'res', 'values');

    fs.mkdirSync(javaDir, { recursive: true });
    fs.mkdirSync(layoutDir, { recursive: true });
    fs.mkdirSync(valuesDir, { recursive: true });

    const browserBuildGradle = `${SETTINGS_MARKER}
plugins {
    id 'com.android.dynamic-feature'
}

android {
    namespace 'com.aucse.smarthub.browser'
    compileSdk 36

    defaultConfig {
        minSdk 26
    }

    compileOptions {
        sourceCompatibility JavaVersion.VERSION_17
        targetCompatibility JavaVersion.VERSION_17
    }

    packaging {
        resources {
            excludes += ['META-INF/*.version']
        }
    }
}

repositories {
    maven {
        url "https://maven.mozilla.org/maven2/"
    }
    google()
    mavenCentral()
}

dependencies {
    implementation project(':app')
    compileOnly project(':CordovaLib')
    compileOnly "com.google.android.play:feature-delivery:2.1.0"
    implementation "org.mozilla.geckoview:geckoview:153.0.20260810162159"
    implementation "androidx.appcompat:appcompat:1.7.0"
}
`;
    fs.writeFileSync(path.join(browserDir, 'build.gradle'), browserBuildGradle, 'utf8');

    const browserManifest = `<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    xmlns:dist="http://schemas.android.com/apk/distribution">

    <dist:module
        dist:instant="false"
        dist:title="@string/title_browser_module">
        <dist:delivery>
            <dist:on-demand />
        </dist:delivery>
        <dist:fusing dist:include="true" />
    </dist:module>

    <application>
        <activity
            android:name="com.aucse.smarthub.browser.BrowserActivity"
            android:exported="false"
            android:configChanges="orientation|screenSize|keyboardHidden"
            android:theme="@style/Theme.AppCompat.DayNight.NoActionBar" />
    </application>
</manifest>
`;
    fs.writeFileSync(path.join(browserDir, 'src', 'main', 'AndroidManifest.xml'), browserManifest, 'utf8');

    const stringsXml = `<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="title_browser_module">Study Browser</string>
</resources>
`;
    const browserStringsPath = path.join(valuesDir, 'strings.xml');
    if (fs.existsSync(browserStringsPath)) {
        fs.unlinkSync(browserStringsPath);
    }

    // Google Play / bundletool requires dist:title string resource to exist ONLY in the base module
    const appValuesDir = path.join(androidRoot, 'app', 'src', 'main', 'res', 'values');
    fs.mkdirSync(appValuesDir, { recursive: true });
    fs.writeFileSync(path.join(appValuesDir, 'browser_module_strings.xml'), stringsXml, 'utf8');

    const pluginSrc = path.join(projectRoot, 'local-plugins', 'cordova-plugin-smarthub-browser', 'src', 'android');
    fs.copyFileSync(
        path.join(pluginSrc, 'BrowserActivity.java'),
        path.join(javaDir, 'BrowserActivity.java')
    );
    fs.copyFileSync(
        path.join(pluginSrc, 'res', 'layout', 'activity_browser.xml'),
        path.join(layoutDir, 'activity_browser.xml')
    );

    console.log('[add_browser_module] Synced :browser dynamic feature module.');
};

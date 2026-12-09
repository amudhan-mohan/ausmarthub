#!/usr/bin/env node
/**
 * Cordova Hook: after_prepare/patch_inappbrowser_adblock.js
 *
 * Patches Android InAppBrowserClient to block major ad & tracker domains
 * at the WebView network layer via shouldInterceptRequest().
 * Idempotent: skips if // AUSMARTHUB_ADBLOCK_PATCHED marker is present.
 */

'use strict';

const fs = require('fs');
const path = require('path');

const MARKER = '// AUSMARTHUB_ADBLOCK_PATCHED_V2';
const LEGACY_MARKER = '// AUSMARTHUB_ADBLOCK_PATCHED';

function runPatch(rootDir) {
    const targetPath = path.join(
        rootDir,
        'platforms',
        'android',
        'app',
        'src',
        'main',
        'java',
        'org',
        'apache',
        'cordova',
        'inappbrowser',
        'InAppBrowser.java'
    );

    if (!fs.existsSync(targetPath)) {
        console.log('[patch_inappbrowser_adblock] InAppBrowser.java not found (Android platform not prepared yet); skipping.');
        return;
    }

    let source = fs.readFileSync(targetPath, 'utf8');

    if (source.includes(MARKER)) {
        console.log('[patch_inappbrowser_adblock] Already patched; skipping.');
        return;
    }

    // 1. Ensure required Java imports are present
    const requiredImports = [
        'android.webkit.WebResourceRequest',
        'android.webkit.WebResourceResponse',
        'java.io.ByteArrayInputStream',
        'java.util.HashSet',
        'java.util.Arrays'
    ];

    const importLinesToAdd = requiredImports
        .filter((imp) => !new RegExp(`import\\s+${imp.replace(/\./g, '\\.')}\\s*;`).test(source))
        .map((imp) => `import ${imp};`);

    if (importLinesToAdd.length > 0) {
        const pkgMatch = source.match(/package\s+[^;]+;/);
        if (pkgMatch) {
            source = source.replace(
                pkgMatch[0],
                `${pkgMatch[0]}\n\n${importLinesToAdd.join('\n')}`
            );
        } else {
            source = `${importLinesToAdd.join('\n')}\n${source}`;
        }
    }

    // Clean up legacy v1 duplicate method if present
    if (source.includes(LEGACY_MARKER) && !source.includes(MARKER)) {
        source = source.replace(
            /\s*\/\/ AUSMARTHUB_ADBLOCK_PATCHED[\s\S]*?public\s+class\s+InAppBrowserClient\s+extends\s+WebViewClient\s*\{[\s\S]*?return\s+super\.shouldInterceptRequest\(view,\s*request\);\s*\}/,
            '\n    public class InAppBrowserClient extends WebViewClient {'
        );
    }

    // 2. Add static final AD_HOSTS on outer InAppBrowser class & patch shouldInterceptRequest on InAppBrowserClient
    const clientDeclRegex = /public\s+class\s+InAppBrowserClient\s+extends\s+WebViewClient\s*\{/;
    if (!clientDeclRegex.test(source)) {
        console.warn('[patch_inappbrowser_adblock] Could not locate InAppBrowserClient declaration; skipping.');
        return;
    }

    const adHostsBlock = `    ${MARKER}
    private static final HashSet<String> AD_HOSTS = new HashSet<>(Arrays.asList(
        // --- Existing General Ads ---
        "doubleclick.net",
        "googlesyndication.com",
        "googleadservices.com",
        "adservice.google.com",
        "pagead2.googlesyndication.com",
        "taboola.com",
        "outbrain.com",
        "adnxs.com",
        "criteo.com",
        "pubmatic.com",
        "rubiconproject.com",
        "amazon-adsystem.com",
        "popads.net",
        "propellerads.com",
        "mgid.com",
        "zedo.com",
        "scorecardresearch.com",
        "quantserve.com",
        "moatads.com",
        "adsafeprotected.com",
        "bidswitch.net",
        "casalemedia.com",
        "openx.net",
        "media.net",

        // --- Google / YouTube Ads - Hosts ---
        "g.doubleclick.net",
        "ad.doubleclick.net",
        "googleads.g.doubleclick.net",
        "securepubads.g.doubleclick.net",
        "pubads.g.doubleclick.net",
        "static.doubleclick.net",
        "stats.g.doubleclick.net",
        "cm.g.doubleclick.net",
        "bid.g.doubleclick.net",
        "tpc.googlesyndication.com",
        "pagead.googlesyndication.com",
        "video-ad-stats.googlesyndication.com",
        "ade.googlesyndication.com",
        "ads.googlesyndication.com",
        "video-stats.video.google.com",
        "googleadsense.com",
        "adsense.google.com",
        "ads.google.com",
        "adservices.google.com",
        "adservice.google.co.in",
        "s0.2mdn.net",
        "s1.2mdn.net",
        "2mdn.net",
        "google-analytics.com",
        "ssl.google-analytics.com",

        // --- YouTube Ads ---
        "ads.youtube.com",
        "ad.youtube.com",
        "youtubeads.googleapis.com",
        "ytads.googleapis.com",
        "youtube-nocookie.com",
        "www.youtube-nocookie.com",
        "s.youtube.com",
        "redirector.googlevideo.com",

        // --- Video Ad Networks used inside YouTube / WebView ---
        "freewheel.tv",
        "freewheel.com",
        "innovid.com",
        "teads.tv",
        "smartadserver.com",
        "adsrvr.org",
        "serving-sys.com",
        "advertising.com",
        "yandexadexchange.net",
        "an.yandex.ru",
        "adfox.yandex.ru",
        "imasdk.googleapis.com"
    ));

    private static boolean isBlockedAdHost(String host) {
        if (host == null || host.isEmpty()) return false;
        String lower = host.toLowerCase();
        if (AD_HOSTS.contains(lower)) return true;
        for (String domain : AD_HOSTS) {
            if (lower.endsWith("." + domain)) {
                return true;
            }
        }
        return false;
    }

    private static boolean isBlockedAdUrl(String url) {
        if (url == null) return false;
        String lower = url.toLowerCase();
        return lower.contains("/pagead/")
            || lower.contains("/api/stats/ads")
            || lower.contains("/ptracking")
            || lower.contains("/api/stats/playback")
            || lower.contains("/get_midroll_info")
            || lower.contains("doubleclick.net")
            || lower.contains("googlesyndication.com")
            || lower.contains("googleads")
            || lower.contains("ad_break")
            || lower.contains("adunit")
            || lower.contains("/ads/");
    }

`;

    source = source.replace(clientDeclRegex, (match) => `${adHostsBlock}    ${match.trim()}`);

    // Patch existing shouldInterceptRequest(WebView, WebResourceRequest) if present, else insert it
    const existingInterceptRegex = /(@Override\s+)?public\s+WebResourceResponse\s+shouldInterceptRequest\s*\(\s*WebView\s+(\w+)\s*,\s*WebResourceRequest\s+(\w+)\s*\)\s*\{/;
    if (existingInterceptRegex.test(source)) {
        source = source.replace(existingInterceptRegex, (match, _ov, viewVar, reqVar) => {
            return `${match}\n            if (${reqVar} != null && ${reqVar}.getUrl() != null) {\n                String url = ${reqVar}.getUrl().toString();\n                String host = ${reqVar}.getUrl().getHost();\n                if (isBlockedAdHost(host) || isBlockedAdUrl(url)) {\n                    return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));\n                }\n            }`;
        });
    } else {
        const interceptMethodBlock = `
        @Override
        public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
            if (request != null && request.getUrl() != null) {
                String url = request.getUrl().toString();
                String host = request.getUrl().getHost();
                if (isBlockedAdHost(host) || isBlockedAdUrl(url)) {
                    return new WebResourceResponse("text/plain", "utf-8", new ByteArrayInputStream(new byte[0]));
                }
            }
            return super.shouldInterceptRequest(view, request);
        }
`;
        source = source.replace(clientDeclRegex, (match) => `${match}${interceptMethodBlock}`);
    }

    fs.writeFileSync(targetPath, source, 'utf8');
    console.log('[patch_inappbrowser_adblock] Successfully patched InAppBrowser.java with native network ad-blocking.');
}

// Cordova hook entry point & CLI fallback
module.exports = function (context) {
    const rootDir = (context && context.opts && context.opts.projectRoot)
        ? context.opts.projectRoot
        : path.resolve(__dirname, '..', '..');
    runPatch(rootDir);
};

if (require.main === module) {
    const rootDir = path.resolve(__dirname, '..', '..');
    runPatch(rootDir);
}
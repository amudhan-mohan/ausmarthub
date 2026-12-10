// ================= STUDY BROWSER & DISTRACTION-FREE READER MODE =================

// State
let browserHistory = safeJSONParse("smarthub_browser_history", []);
let browserBookmarks = safeJSONParse("smarthub_browser_bookmarks", [
    { title: "Annamalai University", url: "https://annamalaiuniversity.ac.in", icon: "au", category: "University", openExternal: true },
    { title: "AU CoE", url: "https://annamalaiuniversity.ac.in/aucoe/", icon: "coe", category: "University", openExternal: true },
    { title: "AU DDE", url: "https://audde.in/", icon: "dde", category: "University", openExternal: true },
    { title: "NPTEL", url: "https://nptel.ac.in", icon: "nptel", category: "Courses" },
    { title: "GeeksforGeeks", url: "https://www.geeksforgeeks.org", icon: "gfg", category: "Computer Science" },
    { title: "W3Schools", url: "https://www.w3schools.com", icon: "w3s", category: "Tutorials" },
    { title: "Wikipedia", url: "https://en.wikipedia.org", icon: "wiki", category: "Encyclopedia" },
    { title: "Tpoint Tech", url: "https://www.tpointtech.com", icon: "jtp", category: "Tutorials" },
    { title: "Google Scholar", url: "https://scholar.google.com", icon: "scholar", category: "Research" }
]);

// One-time migration: update dead Javatpoint bookmark & tag AU portals with openExternal
(function migrateDeadBookmarks() {
    let changed = false;
    browserBookmarks = browserBookmarks.map(b => {
        if (b && b.url && /javatpoint\.com/i.test(b.url)) {
            changed = true;
            return { ...b, title: "Tpoint Tech", url: "https://www.tpointtech.com" };
        }
        if (b && b.url && /annamalaiuniversity\.ac\.in|audde\.in/i.test(b.url) && !b.openExternal) {
            changed = true;
            return { ...b, openExternal: true };
        }
        return b;
    });
    if (changed && localStorage.getItem("smarthub_browser_bookmarks")) {
        localStorage.setItem("smarthub_browser_bookmarks", JSON.stringify(browserBookmarks));
    }
})();

let currentBrowserUrl = "";
let currentBrowserTitle = "";
let activeSearchEngine = localStorage.getItem("smarthub_browser_engine") || "duckduckgo"; // duckduckgo, bing, google, yahoo, wikipedia, scholar
let readerArticle = null;
let readerFontSize = parseInt(localStorage.getItem("smarthub_reader_size") || "16", 10);
let readerTheme = localStorage.getItem("smarthub_reader_theme") || "system"; // system, light, sepia, dark
let adBlockShieldCount = 0;
let isTtsPlaying = false;
let ttsUtterance = null;
let lastSearchQuery = "";
let isDesktopView = safeJSONParse("smarthub_browser_desktop", false);
let isInAppMenuOpen = false;
let inappLoaderTimer = null;
let _storedBrowserMode = localStorage.getItem("smarthub_browser_mode");
if (_storedBrowserMode === "embedded" || _storedBrowserMode === "auto" || _storedBrowserMode === "native") {
    localStorage.removeItem("smarthub_browser_mode");
    _storedBrowserMode = null;
}
let browserOpenMode = _storedBrowserMode === "reader" ? "reader" : "live";
let isGeckoAdBlockEnabled = safeJSONParse("smarthub_gecko_adblock", true);

function toggleGeckoAdBlock() {
    isGeckoAdBlockEnabled = !isGeckoAdBlockEnabled;
    localStorage.setItem("smarthub_gecko_adblock", JSON.stringify(isGeckoAdBlockEnabled));
    triggerHaptic(10);
    if (window.cordova && window.cordova.plugins && window.cordova.plugins.SmartHubBrowser) {
        window.cordova.plugins.SmartHubBrowser.setAdBlockEnabled(isGeckoAdBlockEnabled);
    }
    showToast(isGeckoAdBlockEnabled ? "Ad blocking: On" : "Ad blocking: Off");
    render();
}

function syncNativeBrowserHistory(url, title) {
    if (!url || !/^https?:\/\//i.test(url)) return;
    currentBrowserUrl = url;
    if (title) currentBrowserTitle = title;
    const cleanTitle = title || currentBrowserTitle || url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];

    let existingIdx = browserHistory.findIndex(h => h.url === url);
    if (existingIdx !== -1) {
        if (!title && browserHistory[existingIdx].title) {
            // Preserve existing title if only URL event fired
            const prevTitle = browserHistory[existingIdx].title;
            browserHistory.splice(existingIdx, 1);
            browserHistory.unshift({ url, title: prevTitle, time: Date.now() });
        } else {
            browserHistory.splice(existingIdx, 1);
            browserHistory.unshift({ url, title: cleanTitle, time: Date.now() });
        }
    } else {
        browserHistory.unshift({ url, title: cleanTitle, time: Date.now() });
    }
    saveBrowserHistory();
}

function setBrowserOpenMode(mode) {
    browserOpenMode = mode;
    localStorage.setItem("smarthub_browser_mode", mode);
    triggerHaptic(10);
    render();
}

function copyTextSafe(text, toastMsg = "Link copied!") {
    if (!text) return;
    if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        navigator.clipboard.writeText(text).then(() => {
            showToast(toastMsg);
        }).catch(() => {
            fallbackCopyText(text, toastMsg);
        });
    } else {
        fallbackCopyText(text, toastMsg);
    }
}

function fallbackCopyText(text, toastMsg) {
    try {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.left = "-9999px";
        ta.style.top = "0";
        document.body.appendChild(ta);
        ta.select();
        ta.setSelectionRange(0, ta.value.length);
        document.execCommand("copy");
        ta.remove();
        showToast(toastMsg);
    } catch (e) {
        showToast("Unable to copy link");
    }
}

async function fetchWithTimeout(url, ms = 8000) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), ms);
    try {
        const res = await fetch(url, { signal: controller.signal });
        return res;
    } finally {
        clearTimeout(timer);
    }
}

function openInSystemBrowser(url, title = "") {
    if (!url) return;
    currentBrowserUrl = url;
    currentBrowserTitle = title || url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];

    let existingIdx = browserHistory.findIndex(h => h.url === url);
    if (existingIdx !== -1) browserHistory.splice(existingIdx, 1);
    browserHistory.unshift({ url: url, title: currentBrowserTitle, time: Date.now() });
    saveBrowserHistory();

    if (window.cordova && window.cordova.InAppBrowser) {
        window.cordova.InAppBrowser.open(url, "_system");
    } else {
        const win = window.open(url, "_blank", "noopener,noreferrer");
        if (!win) showToast("Popup blocked — please allow popups to open this link");
    }
}

function openBookmarkByIndex(idx) {
    const b = browserBookmarks[idx];
    if (!b) return;
    if (b.openExternal && browserOpenMode !== "reader") {
        openInSystemBrowser(b.url, b.title);
    } else {
        openWebUrl(b.url, b.title);
    }
}

function openHistoryByIndex(idx) {
    const h = browserHistory[idx];
    if (h) openWebUrl(h.url, h.title);
}

function openBookmarkExternalByIndex(idx) {
    const b = browserBookmarks[idx];
    if (b) openInSystemBrowser(b.url, b.title);
}

function openHistoryExternalByIndex(idx) {
    const h = browserHistory[idx];
    if (h) openInSystemBrowser(h.url, h.title);
}

// Search Engine Definitions (Direct Web Search in In-App Browser)
const SEARCH_ENGINES = {
    google: { name: "Google", url: "https://www.google.com/search?igu=1&q=", placeholder: "Search Google or enter URL..." },
    bing: { name: "Bing", url: "https://www.bing.com/search?q=", placeholder: "Search Bing or enter URL..." },
    wikipedia: { name: "Wikipedia", url: "https://en.m.wikipedia.org/wiki/Special:Search?search=", placeholder: "Search Wikipedia articles..." },
    duckduckgo: { name: "DuckDuckGo", url: "https://duckduckgo.com/?q=", placeholder: "Search DuckDuckGo or enter URL..." },
    scholar: { name: "Scholar", url: "https://scholar.google.com/scholar?q=", placeholder: "Search Google Scholar..." }
};

// ================= AD-BLOCK CSS =================
const AD_BLOCK_STYLES = `
    .adsbygoogle, ins.adsbygoogle,
    iframe[src*="doubleclick.net"], iframe[src*="googlesyndication.com"], iframe[src*="adnxs.com"],
    .ad-banner, .advertisement, .taboola, .outbrain,
    .floating-ad, .sponsor-box, [id^="google_ads_iframe"] {
        display: none !important;
        visibility: hidden !important;
        height: 0 !important;
        opacity: 0 !important;
        pointer-events: none !important;
    }
`;

// ================= STORAGE HELPERS =================
function saveBrowserHistory() {
    localStorage.setItem("smarthub_browser_history", JSON.stringify(browserHistory.slice(0, 50)));
}

function saveBrowserBookmarks() {
    localStorage.setItem("smarthub_browser_bookmarks", JSON.stringify(browserBookmarks));
}

function clearBrowserHistory() {
    showConfirm("Clear History?", "Are you sure you want to clear your study browsing history?", "Clear", () => {
        browserHistory = [];
        saveBrowserHistory();
        render();
        showToast("History cleared");
    });
}

function setSearchEngine(engineKey) {
    if (!SEARCH_ENGINES[engineKey]) return;
    activeSearchEngine = engineKey;
    localStorage.setItem("smarthub_browser_engine", engineKey);

    let inputEl = document.getElementById("browser-search-input") || document.getElementById("inapp-url-input");
    let engine = SEARCH_ENGINES[engineKey];
    if (inputEl) {
        inputEl.placeholder = engine.placeholder;
    }

    let tabs = document.querySelectorAll(".search-engine-tab");
    tabs.forEach(tab => {
        let key = tab.getAttribute("data-engine");
        if (key === engineKey) {
            tab.style.backgroundColor = "var(--primary)";
            tab.style.color = "var(--on-primary)";
        } else {
            tab.style.backgroundColor = "var(--surface-container)";
            tab.style.color = "var(--on-surface-variant)";
        }
    });
}

// ================= NAVIGATION & URL HANDLING =================
function handleSearchOrUrl(rawInput, forcedEngine = null) {
    let input = (rawInput || "").trim();
    if (!input) {
        showToast("Please enter a search query or URL");
        return;
    }
    lastSearchQuery = input;

    let targetUrl = "";
    const isUrl = /^https?:\/\//i.test(input) || (/^([a-z0-9]+(-[a-z0-9]+)*\.)+[a-z]{2,}(:\d+)?(\/.*)?$/i.test(input) && !input.includes(" "));

    if (isUrl) {
        targetUrl = /^https?:\/\//i.test(input) ? input : "https://" + input;
    } else {
        let selectedEngine = forcedEngine || activeSearchEngine || "google";
        let engine = SEARCH_ENGINES[selectedEngine] || SEARCH_ENGINES.google;
        targetUrl = engine.url + encodeURIComponent(input);
    }

    openWebUrl(targetUrl, input);
}

// ================= SEARCH REDIRECT URL RESOLVER =================
function resolveSearchRedirectUrl(url) {
    if (!url) return url;
    try {
        // 1. Bing click redirect: u=a1[base64]
        if (url.includes("bing.com/ck/a")) {
            let parsed = new URL(url);
            let uParam = parsed.searchParams.get("u");
            if (uParam && uParam.startsWith("a1")) {
                let b64 = uParam.substring(2).replace(/-/g, '+').replace(/_/g, '/');
                while (b64.length % 4) b64 += '=';
                let decoded = atob(b64);
                if (decoded && decoded.startsWith("http")) return decoded;
            }
        }
        // 2. Google redirect: q=... or url=...
        if (url.includes("google.") && url.includes("/url")) {
            let parsed = new URL(url);
            let q = parsed.searchParams.get("url") || parsed.searchParams.get("q");
            if (q && q.startsWith("http")) return q;
        }
        // 3. DuckDuckGo redirect: uddg=...
        if (url.includes("duckduckgo.com/l/?uddg=") || url.includes("duckduckgo.com/l/?kh=-1&uddg=")) {
            let parsed = new URL(url);
            let uddg = parsed.searchParams.get("uddg");
            if (uddg) return decodeURIComponent(uddg);
        }
        // 4. Yahoo redirect
        if (url.includes("r.search.yahoo.com")) {
            let match = url.match(/\/RU=([^/]+)\//);
            if (match && match[1]) return decodeURIComponent(match[1]);
        }
    } catch (e) {
        console.log("Redirect resolve error:", e);
    }
    return url;
}

// ================= MESSAGE LISTENER FOR IN-APP LINK CLICKS =================
if (typeof window !== "undefined") {
    window.addEventListener('message', function (e) {
        if (e && e.data && e.data.type === 'INAPP_NAVIGATE' && e.data.url) {
            let nextUrl = e.data.url;
            if (nextUrl.startsWith('//')) nextUrl = 'https:' + nextUrl;
            nextUrl = resolveSearchRedirectUrl(nextUrl);
            openWebUrl(nextUrl, e.data.title || "");
        }
    });
}

// ================= IN-APP BROWSER 3-DOT MENU & DESKTOP VIEW =================
function toggleInAppBrowserMenu(forceClose = false) {
    let menu = document.getElementById("inapp-browser-dropdown-menu");
    if (!menu) return;
    if (forceClose) {
        menu.classList.add("hidden");
        isInAppMenuOpen = false;
        return;
    }
    isInAppMenuOpen = !isInAppMenuOpen;
    if (isInAppMenuOpen) {
        menu.classList.remove("hidden");
    } else {
        menu.classList.add("hidden");
    }
}

function toggleDesktopView() {
    isDesktopView = !isDesktopView;
    localStorage.setItem("smarthub_browser_desktop", JSON.stringify(isDesktopView));
    applyDesktopViewStyle();
    toggleInAppBrowserMenu(true);
    showToast(isDesktopView ? "Desktop site enabled" : "Mobile site enabled");
}

function applyDesktopViewStyle() {
    let iframe = document.getElementById("inapp-web-frame");
    let container = document.getElementById("inapp-viewport-container");
    let indicator = document.getElementById("desktop-mode-indicator");
    let checkbox = document.getElementById("desktop-view-checkbox");

    if (checkbox) {
        checkbox.checked = isDesktopView;
    }

    if (!iframe || !container) return;

    if (isDesktopView) {
        let containerWidth = container.clientWidth || window.innerWidth || 360;
        let desktopWidth = 1200;
        let scale = Math.min(1, containerWidth / desktopWidth);
        iframe.style.width = `${desktopWidth}px`;
        iframe.style.height = `${(1 / scale) * 100}%`;
        iframe.style.transform = `scale(${scale})`;
        iframe.style.transformOrigin = "0 0";
        iframe.style.maxWidth = "none";
        iframe.classList.add("desktop-mode");
        if (indicator) indicator.classList.remove("hidden");
    } else {
        iframe.style.width = "100%";
        iframe.style.height = "100%";
        iframe.style.transform = "none";
        iframe.style.transformOrigin = "initial";
        iframe.style.maxWidth = "100%";
        iframe.classList.remove("desktop-mode");
        if (indicator) indicator.classList.add("hidden");
    }
}

if (typeof window !== "undefined") {
    window.addEventListener('resize', () => {
        if (typeof currentScreen !== "undefined" && currentScreen === 'study-browser-web') {
            applyDesktopViewStyle();
        }
    });
}

function startInAppLoaderFailsafe() {
    clearTimeout(inappLoaderTimer);
    inappLoaderTimer = setTimeout(() => {
        let loader = document.getElementById("inapp-frame-loader");
        if (loader) loader.classList.add("hidden");
    }, 6000);
}

function initInAppBrowserPage() {
    // Frame src is already set in renderBrowserWeb(); do NOT re-assign to avoid double load
    startInAppLoaderFailsafe();
    setTimeout(applyDesktopViewStyle, 80);

    // Quickbar auto-hide setup
    const bar = document.getElementById('inapp-quickbar');
    const viewport = document.getElementById('inapp-viewport-container');
    if (bar && viewport && !viewport.dataset.quickbarBound) {
        viewport.dataset.quickbarBound = "1";
        let hideTimer;
        const showBar = () => {
            bar.classList.remove('browser-quickbar-hidden');
            clearTimeout(hideTimer);
            hideTimer = setTimeout(() => bar.classList.add('browser-quickbar-hidden'), 2500);
        };
        const startHide = () => {
            clearTimeout(hideTimer);
            hideTimer = setTimeout(() => bar.classList.add('browser-quickbar-hidden'), 2500);
        };
        viewport.addEventListener('pointerdown', showBar, { passive: true });
        viewport.addEventListener('scroll', showBar, { passive: true });
        viewport.addEventListener('pointermove', showBar, { passive: true });
        startHide();
    }
}

function loadInAppPage(url = currentBrowserUrl) {
    if (!url) return;
    url = resolveSearchRedirectUrl(url);

    // Auto-convert desktop Wikipedia to mobile Wikipedia for 100% clean responsive embedding
    if (url.includes("en.wikipedia.org") && !url.includes("en.m.wikipedia.org")) {
        url = url.replace("https://en.wikipedia.org", "https://en.m.wikipedia.org");
    }

    // Ensure Google Search uses igu=1 for seamless direct in-app embedding without X-Frame-Options
    if (url.includes("google.com/search") && !url.includes("igu=1")) {
        url = url.includes("?") ? url.replace("?", "?igu=1&") : url + "?igu=1";
    }

    currentBrowserUrl = url;
    let loader = document.getElementById("inapp-frame-loader");
    let iframe = document.getElementById("inapp-web-frame");
    let urlInput = document.getElementById("inapp-url-input");

    if (urlInput) urlInput.value = url;
    if (loader) loader.classList.remove("hidden");
    startInAppLoaderFailsafe();

    if (iframe && iframe.getAttribute("src") !== url) {
        iframe.removeAttribute("srcdoc");
        iframe.src = url;
    }
}

function openWebUrl(url, title = "") {
    url = resolveSearchRedirectUrl(url);

    if (url.includes("en.wikipedia.org") && !url.includes("en.m.wikipedia.org")) {
        url = url.replace("https://en.wikipedia.org", "https://en.m.wikipedia.org");
    }
    if (url.includes("google.com/search") && !url.includes("igu=1")) {
        url = url.includes("?") ? url.replace("?", "?igu=1&") : url + "?igu=1";
    }

    currentBrowserUrl = url;
    currentBrowserTitle = title || url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
    adBlockShieldCount = Math.floor(Math.random() * 8) + 6;

    // Add to history
    let existingIdx = browserHistory.findIndex(h => h.url === url);
    if (existingIdx !== -1) browserHistory.splice(existingIdx, 1);
    browserHistory.unshift({ url: url, title: currentBrowserTitle, time: Date.now() });
    saveBrowserHistory();

    if (browserOpenMode === "reader") {
        openReaderMode(url);
        return;
    }

    // On Cordova, prefer native GeckoView SmartHubBrowser when available, fallback to InAppBrowser
    if (window.cordova && window.cordova.plugins && window.cordova.plugins.SmartHubBrowser) {
        launchGeckoBrowser(url);
        return;
    }

    // Fallback: existing InAppBrowser path
    if (window.cordova && window.cordova.InAppBrowser) {
        launchAdBlockInAppBrowser(url);
        return;
    }

    // Desktop web preview / missing plugin fallback: open in new tab (no broken iframe)
    const win = window.open(url, "_blank", "noopener,noreferrer");
    if (!win) {
        showToast("Popup blocked — please allow popups to open this link");
    }
}

function updateModuleInstallBanner(visible, progress = 0, message = "") {
    const banner = document.getElementById("browser-module-progress");
    const msgEl = document.getElementById("browser-module-progress-msg");
    const barEl = document.getElementById("browser-module-progress-bar");
    if (!banner) return;
    if (!visible) {
        banner.classList.add("hidden");
        return;
    }
    banner.classList.remove("hidden");
    if (msgEl && message) msgEl.textContent = message;
    if (barEl) barEl.style.width = `${Math.max(0, Math.min(100, Number(progress) || 0))}%`;
}

function launchGeckoBrowser(url = currentBrowserUrl) {
    if (!url) return;
    try {
        window.cordova.plugins.SmartHubBrowser.open(
            url,
            { adBlockEnabled: isGeckoAdBlockEnabled },
            function (ev) {
                if (!ev || !ev.type) return;
                if (ev.type === "install_progress") {
                    if (ev.status === "installed") {
                        updateModuleInstallBanner(false);
                    } else {
                        updateModuleInstallBanner(true, ev.progress || 0, ev.message || "Downloading Study Browser...");
                    }
                } else if (ev.type === "fallback") {
                    updateModuleInstallBanner(false);
                    showToast("Using built-in fallback browser...");
                    launchAdBlockInAppBrowser(ev.url || url);
                } else if (ev.type === "url" && ev.url) {
                    syncNativeBrowserHistory(ev.url, null);
                } else if (ev.type === "title" && ev.title) {
                    syncNativeBrowserHistory(ev.url || currentBrowserUrl, ev.title);
                } else if (ev.type === "adblock" && ev.message) {
                    if (/unavailable|failed|error/i.test(ev.message)) {
                        showToast(ev.message);
                    }
                } else if (ev.type === "closed") {
                    updateModuleInstallBanner(false);
                    if (currentScreen === "study-browser") render();
                }
            },
            function () {
                updateModuleInstallBanner(false);
                // Fallback to InAppBrowser if native GeckoView fails to launch
                launchAdBlockInAppBrowser(url);
            }
        );
    } catch (e) {
        updateModuleInstallBanner(false);
        launchAdBlockInAppBrowser(url);
    }
}

function launchAdBlockInAppBrowser(url = currentBrowserUrl) {
    if (!url) return;

    try {
        if (window.cordova && window.cordova.InAppBrowser) {
            let ref = window.cordova.InAppBrowser.open(
                url,
                "_blank",
                "location=yes,toolbar=yes,hardwareback=yes,zoom=yes,clearcache=no,toolbarcolor=#005C8F,navigationbuttoncolor=#FFFFFF,closebuttoncolor=#FFFFFF"
            );
            if (ref) {
                let fallbackTriggered = false;
                ref.addEventListener('loadstop', function () {
                    ref.insertCSS({ code: AD_BLOCK_STYLES });
                });
                ref.addEventListener('loaderror', function (err) {
                    if (fallbackTriggered) return;
                    const code = err && typeof err.code !== "undefined" ? Number(err.code) : 0;
                    const msg = (err && err.message ? String(err.message) : "").toUpperCase();
                    // Ignore benign canceled/cache-miss sub-errors
                    if (code === -999 || msg.includes("ERR_CACHE_MISS") || msg.includes("ERR_ABORTED")) {
                        return;
                    }
                    fallbackTriggered = true;
                    try { ref.close(); } catch (e) {}
                    showToast("Opening in system browser for full compatibility...");
                    window.cordova.InAppBrowser.open(url, "_system");
                });
                ref.addEventListener('exit', function () {
                    if (typeof applyTheme === "function") {
                        applyTheme();
                    }
                    try {
                        if (window.StatusBar) {
                            const dark = typeof isDarkMode !== "undefined" ? isDarkMode : document.documentElement.classList.contains("dark");
                            if (dark) {
                                if (typeof StatusBar.backgroundColorByHexString === "function") StatusBar.backgroundColorByHexString("#0F1418");
                                if (typeof StatusBar.styleLightContent === "function") StatusBar.styleLightContent();
                            } else {
                                if (typeof StatusBar.backgroundColorByHexString === "function") StatusBar.backgroundColorByHexString("#F6FAFE");
                                if (typeof StatusBar.styleDefault === "function") StatusBar.styleDefault();
                            }
                        }
                    } catch (err) {}
                });
            }
        } else {
            const win = window.open(url, "_blank", "noopener,noreferrer");
            if (!win) {
                showToast("Popup blocked — please allow popups to open this link");
            }
        }
    } catch (e) {
        const win = window.open(url, "_blank", "noopener,noreferrer");
        if (!win) {
            showToast("Unable to open link");
        }
    }
}

function toggleBookmark(url, title) {
    let idx = browserBookmarks.findIndex(b => b.url === url);
    if (idx !== -1) {
        browserBookmarks.splice(idx, 1);
        showToast("Bookmark removed");
    } else {
        browserBookmarks.push({ url, title: title || url, category: "Custom", icon: "bookmark" });
        showToast("Bookmarked page!");
    }
    saveBrowserBookmarks();
    render();
}

function isBookmarked(url) {
    return browserBookmarks.some(b => b.url === url);
}

// ================= DISTRACTION-FREE READER EXTRACTION =================
async function fetchReaderHtmlWithFallback(url) {
    const proxies = [
        {
            endpoint: `https://api.allorigins.win/get?url=${encodeURIComponent(url)}`,
            parse: async (res) => {
                const json = await res.json();
                return json && json.contents ? json.contents : "";
            }
        },
        {
            endpoint: `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(url)}`,
            parse: async (res) => await res.text()
        },
        {
            endpoint: `https://corsproxy.io/?${encodeURIComponent(url)}`,
            parse: async (res) => await res.text()
        }
    ];

    for (const p of proxies) {
        try {
            const res = await fetchWithTimeout(p.endpoint, 8000);
            if (!res.ok) continue;
            const html = await p.parse(res);
            if (html && html.trim().length > 80) return html;
        } catch (err) {
            console.log("Reader proxy fallback note:", err);
        }
    }
    throw new Error("All reader proxies failed or timed out");
}

async function openReaderMode(url = currentBrowserUrl) {
    if (!url) return;
    stopReaderTts();
    currentBrowserUrl = url;

    // Show Loading Screen
    readerArticle = {
        title: "Extracting Clean Article...",
        siteName: url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0],
        url: url,
        content: `
            <div class="py-12 text-center" style="color: var(--on-surface-variant);">
                <div class="inline-block w-8 h-8 border-2 border-t-transparent rounded-full animate-spin mb-3" style="border-color: var(--primary); border-top-color: transparent;"></div>
                <p class="font-semibold text-sm">Stripping ads and extracting distraction-free text...</p>
            </div>
        `,
        readingTime: "1 min read",
        wordCount: 0
    };

    navigate("study-browser-reader");

    try {
        let hostname = url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0];
        let titleGuess = currentBrowserTitle || hostname;

        // If Wikipedia article or topic search: Use fast Wikipedia API with Opensearch resolution
        if (url.includes("wikipedia.org") || !url.startsWith("http")) {
            let topic = "";
            if (url.includes("search=")) {
                let match = url.match(/search=([^&]+)/);
                if (match) topic = decodeURIComponent(match[1]);
            } else if (url.includes("/wiki/")) {
                topic = decodeURIComponent(url.split("/wiki/")[1].split("#")[0].split("?")[0]);
            } else {
                topic = url;
            }

            let exactTitle = topic;
            try {
                let osRes = await fetchWithTimeout(`https://en.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(topic)}&limit=1&namespace=0&format=json&origin=*`, 8000);
                if (osRes.ok) {
                    let osData = await osRes.json();
                    if (osData && osData[1] && osData[1].length > 0) {
                        exactTitle = osData[1][0];
                    }
                }
            } catch (err) {
                console.log("Opensearch resolution note:", err);
            }

            let wikiApi = `https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(exactTitle)}`;
            let wikiRes = await fetchWithTimeout(wikiApi, 8000);
            if (wikiRes.ok) {
                let wikiData = await wikiRes.json();
                readerArticle = {
                    title: wikiData.title || exactTitle || titleGuess,
                    siteName: "Wikipedia",
                    url: wikiData.content_urls?.desktop?.page || `https://en.wikipedia.org/wiki/${encodeURIComponent(exactTitle)}`,
                    content: `
                        ${wikiData.thumbnail ? `<img src="${wikiData.thumbnail.source}" class="rounded-2xl max-w-full my-4 mx-auto" />` : ''}
                        <p class="text-base sm:text-lg leading-relaxed font-medium mb-4">${wikiData.extract_html || wikiData.extract}</p>
                        ${wikiData.description ? `<div class="card-tonal p-3.5 text-xs"><strong>Overview:</strong> ${escapeHtml(wikiData.description)}</div>` : ''}
                    `,
                    readingTime: "2 min read",
                    wordCount: (wikiData.extract || "").split(/\s+/).length
                };
                if (currentScreen === "study-browser-reader") render();
                return;
            }
        }

        const rawHtml = await fetchReaderHtmlWithFallback(url);
        let parser = new DOMParser();
        let doc = parser.parseFromString(rawHtml, "text/html");

        // Remove scripts, ads, styles, iframes, navigation
        let junk = doc.querySelectorAll('script, style, iframe, nav, footer, header, noscript, .adsbygoogle, [class*="ad-"], [id*="ad-"], .sidebar, .comment');
        junk.forEach(el => el.remove());

        let docTitle = doc.querySelector('h1')?.innerText || doc.querySelector('title')?.innerText || titleGuess;
        let mainContent = doc.querySelector('article, main, .post-content, .article-content, #content, .content, .entry-content, body');
        if (mainContent) {
            let allowed = mainContent.querySelectorAll('h1, h2, h3, h4, p, pre, code, ul, ol, li, blockquote, img, table');
            let cleanParts = [];
            allowed.forEach(el => {
                if (el.tagName === 'IMG') {
                    let src = el.getAttribute('src');
                    if (src && !src.includes('ad') && !src.includes('tracker') && (src.startsWith('http') || src.startsWith('//'))) {
                        let validSrc = src.startsWith('//') ? 'https:' + src : src;
                        cleanParts.push(`<img src="${validSrc}" class="rounded-xl my-4 max-w-full mx-auto" alt="Article Image" loading="lazy" />`);
                    }
                } else if (el.tagName === 'PRE') {
                    cleanParts.push(`<pre class="bg-slate-900 text-slate-100 p-4 rounded-xl overflow-x-auto my-3 font-mono text-xs leading-relaxed">${escapeHtml(el.innerText)}</pre>`);
                } else if (el.innerText && el.innerText.trim().length > 15) {
                    if (el.tagName.startsWith('H')) {
                        cleanParts.push(`<${el.tagName.toLowerCase()} class="font-bold mt-6 mb-2 tracking-tight">${escapeHtml(el.innerText)}</${el.tagName.toLowerCase()}>`);
                    } else if (el.tagName === 'P') {
                        cleanParts.push(`<p class="mb-4 leading-relaxed">${escapeHtml(el.innerText)}</p>`);
                    } else if (el.tagName === 'BLOCKQUOTE') {
                        cleanParts.push(`<blockquote class="pl-4 py-1 italic my-3" style="border-left: 4px solid var(--primary);">${escapeHtml(el.innerText)}</blockquote>`);
                    }
                }
            });

            let cleanTextHtml = cleanParts.join('');
            let words = cleanTextHtml.replace(/<[^>]*>/g, '').split(/\s+/).length;
            let minutes = Math.max(1, Math.ceil(words / 200));

            readerArticle = {
                title: docTitle.trim(),
                siteName: hostname,
                url: url,
                content: cleanTextHtml || `<p class="leading-relaxed">Clean reader extracted for ${escapeHtml(url)}.</p>`,
                readingTime: `${minutes} min read`,
                wordCount: words
            };
        }
    } catch (e) {
        console.log("Reader extraction note:", e);
        readerArticle = {
            title: currentBrowserTitle || "Unable to Extract Article",
            siteName: url.replace(/^https?:\/\/(www\.)?/, '').split('/')[0],
            url: url,
            content: `
                <div class="card-tonal p-5 text-center space-y-3">
                    <div class="w-11 h-11 rounded-2xl mx-auto flex items-center justify-center" style="background-color: var(--tertiary-container); color: var(--on-tertiary-container);">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                    </div>
                    <h3 class="text-base font-semibold" style="color: var(--on-surface);">Reader Mode Unavailable</h3>
                    <p class="text-xs leading-relaxed max-w-xs mx-auto" style="color: var(--on-surface-variant);">
                        This site blocked automated article extraction or timed out. Open it directly in the Live Browser with Ad-Shield active.
                    </p>
                    <button onclick="launchAdBlockInAppBrowser(currentBrowserUrl)" class="btn mx-auto text-xs">
                        Open in Live Browser
                    </button>
                </div>
            `,
            readingTime: "—",
            wordCount: 0
        };
    }

    if (currentScreen === "study-browser-reader") {
        render();
    }
}

// ================= READER THEME & TYPOGRAPHY =================
function setReaderTheme(theme) {
    readerTheme = theme;
    localStorage.setItem("smarthub_reader_theme", theme);
    let container = document.getElementById("reader-body-container");
    if (container) {
        container.className = "card p-6 sm:p-8 mb-4 border transition-colors duration-200 " + getReaderThemeClasses();
    }
}

function adjustReaderFontSize(delta) {
    readerFontSize = Math.min(24, Math.max(13, readerFontSize + delta));
    localStorage.setItem("smarthub_reader_size", readerFontSize.toString());
    let textEl = document.getElementById("reader-article-content");
    if (textEl) {
        textEl.style.fontSize = `${readerFontSize}px`;
    }
    let sizeLabel = document.getElementById("reader-font-size-label");
    if (sizeLabel) {
        sizeLabel.textContent = readerFontSize;
    }
}

function getReaderThemeClasses() {
    if (readerTheme === "sepia") {
        return "bg-[#fbf0d9] text-[#433422] border-[#e8d5b5]";
    } else if (readerTheme === "dark") {
        return "bg-[#09121d] text-[#e2e8f0] border-slate-800";
    } else if (readerTheme === "light") {
        return "bg-[#ffffff] text-[#1e293b] border-slate-200";
    }
    return "bg-white dark:bg-[#0d1724] text-slate-900 dark:text-slate-100 border-slate-200 dark:border-slate-800/80";
}

// ================= EXPORT TO NOTES =================
function saveReaderToNotes() {
    if (!readerArticle) return;

    let cleanTextBody = readerArticle.content ? readerArticle.content.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim() : "";
    let noteTitle = readerArticle.title ? readerArticle.title.substring(0, 60) : "Study Article";
    let formattedBody = `Source: ${readerArticle.url}\nRead Time: ${readerArticle.readingTime}\n\n${cleanTextBody.substring(0, 4000)}`;

    let newNote = {
        id: Date.now().toString(),
        title: noteTitle,
        body: formattedBody,
        createdAt: Date.now(),
        updatedAt: Date.now()
    };

    if (typeof notes !== "undefined" && Array.isArray(notes)) {
        notes.unshift(newNote);
        if (typeof saveNotes === "function") saveNotes();
        showToast("Article saved to My Notes!");
    } else {
        let storedNotes = safeJSONParse("smarthub_notes", []);
        storedNotes.unshift(newNote);
        localStorage.setItem("smarthub_notes", JSON.stringify(storedNotes));
        showToast("Article saved to My Notes!");
    }
}

// ================= TEXT TO SPEECH (TTS - CHUNKED FOR ANDROID WEBVIEW) =================
function stopReaderTts() {
    isTtsPlaying = false;
    ttsUtterance = null;
    try {
        if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
        }
    } catch (e) {}
}

function chunkTextByWords(text, maxWords = 300) {
    const words = (text || "").trim().split(/\s+/).filter(Boolean);
    const chunks = [];
    for (let i = 0; i < words.length; i += maxWords) {
        chunks.push(words.slice(i, i + maxWords).join(" "));
    }
    return chunks;
}

function toggleReaderTts() {
    if (!('speechSynthesis' in window)) {
        showToast("Speech synthesis not supported on this device");
        return;
    }

    if (isTtsPlaying) {
        stopReaderTts();
        render();
        return;
    }

    if (!readerArticle) return;
    let cleanText = (readerArticle.title + ". " + (readerArticle.content || "").replace(/<[^>]*>/g, ' ')).trim();
    const chunks = chunkTextByWords(cleanText, 300);
    if (chunks.length === 0) return;

    isTtsPlaying = true;
    render();

    let chunkIdx = 0;
    const speakNextChunk = () => {
        if (!isTtsPlaying || chunkIdx >= chunks.length) {
            isTtsPlaying = false;
            ttsUtterance = null;
            if (currentScreen === "study-browser-reader") render();
            return;
        }
        ttsUtterance = new SpeechSynthesisUtterance(chunks[chunkIdx]);
        ttsUtterance.rate = 1.0;
        ttsUtterance.pitch = 1.0;
        ttsUtterance.onend = () => {
            chunkIdx++;
            speakNextChunk();
        };
        ttsUtterance.onerror = () => {
            stopReaderTts();
            if (currentScreen === "study-browser-reader") render();
        };
        window.speechSynthesis.speak(ttsUtterance);
    };

    window.speechSynthesis.cancel();
    speakNextChunk();
}

// ================= RENDER: 1. STUDY BROWSER HOME =================
function renderStudyBrowser() {
    let engine = SEARCH_ENGINES[activeSearchEngine] || SEARCH_ENGINES.duckduckgo;

    return `
        <!-- Study Browser Header -->
        <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-2.5">
                <div class="m3-icon-box">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                        <circle cx="12" cy="12" r="10"></circle>
                        <line x1="2" y1="12" x2="22" y2="12"></line>
                        <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                    </svg>
                </div>
                <div>
                    <h1 class="text-lg font-semibold tracking-tight" style="color: var(--on-surface);">Study Browser</h1>
                    <p class="text-xs" style="color: var(--on-surface-variant);">Ad-Block Web &amp; Reader Mode</p>
                </div>
            </div>

            <!-- Ad-Shield Toggle (Ad blocking: On/Off) -->
            <button type="button" onclick="toggleGeckoAdBlock()" class="flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold text-xs cursor-pointer active:scale-95 transition-transform"
                style="${isGeckoAdBlockEnabled ? 'background-color: var(--primary-container); color: var(--on-primary-container);' : 'background-color: var(--surface-container); color: var(--on-surface-variant); border: 1px solid var(--outline-variant);'}">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                <span>Ad blocking: ${isGeckoAdBlockEnabled ? 'On' : 'Off'}</span>
            </button>
        </div>

        <!-- On-Demand Browser Module Download Progress -->
        <div id="browser-module-progress" class="hidden card p-3.5 mb-4" style="background-color: var(--primary-container); color: var(--on-primary-container);">
            <div class="flex items-center justify-between gap-2 mb-2">
                <span id="browser-module-progress-msg" class="text-xs font-semibold">Downloading Study Browser...</span>
            </div>
            <div class="w-full h-2 rounded-full overflow-hidden" style="background-color: var(--ring-track);">
                <div id="browser-module-progress-bar" class="h-full rounded-full transition-all duration-200" style="width: 0%; background-color: var(--primary);"></div>
            </div>
        </div>

        <!-- Omnibar & Search Card -->
        <div class="card p-3.5 mb-4">
            <form onsubmit="event.preventDefault(); handleSearchOrUrl(document.getElementById('browser-search-input').value);" class="space-y-3">
                <div class="relative flex items-center">
                    <div class="absolute left-3.5 pointer-events-none" style="color: var(--on-surface-variant);">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <circle cx="11" cy="11" r="8"></circle>
                            <line x1="21" y1="21" x2="16.65" y2="16.65"></line>
                        </svg>
                    </div>
                    <input type="text" id="browser-search-input" 
                        class="w-full pl-10 pr-20 py-2.5 rounded-full text-sm font-medium outline-none"
                        style="background-color: var(--surface-container); color: var(--on-surface); border: 1px solid var(--outline-variant);"
                        placeholder="${engine.placeholder}" 
                        value="${escapeHtml(lastSearchQuery)}"
                        oninput="lastSearchQuery = this.value"
                        autocomplete="off" autocorrect="off" autocapitalize="off">
                    <button type="submit" class="btn absolute right-1 py-1.5 px-4 text-xs" style="min-height: 34px;">
                        Go
                    </button>
                </div>

                <!-- Engine Selector Tabs -->
                <div class="space-y-1.5 pt-2" style="border-top: 1px solid var(--outline-variant);">
                    <div class="text-[11px] font-semibold" style="color: var(--on-surface-variant);">Search Engine:</div>
                    <div class="flex flex-wrap items-center gap-1.5 py-0.5">
                        ${Object.keys(SEARCH_ENGINES).map(key => `
                            <button type="button" data-engine="${key}" onclick="setSearchEngine('${key}')" 
                                class="search-engine-tab px-3 py-1 rounded-full text-xs font-semibold transition whitespace-nowrap cursor-pointer"
                                style="${activeSearchEngine === key ? 'background-color: var(--primary); color: var(--on-primary);' : 'background-color: var(--surface-container); color: var(--on-surface-variant);'}">
                                ${SEARCH_ENGINES[key].name}
                            </button>
                        `).join('')}
                    </div>
                </div>
                <!-- Mode Selector Tabs (Live Browser / Reader Mode) -->
                <div class="space-y-1.5 pt-2" style="border-top: 1px solid var(--outline-variant);">
                    <div class="text-[11px] font-semibold" style="color: var(--on-surface-variant);">Open Mode:</div>
                    <div class="flex items-center gap-1.5">
                        <button type="button" onclick="setBrowserOpenMode('live')" class="flex-1 py-1.5 px-3 rounded-full text-xs font-semibold transition cursor-pointer"
                            style="${browserOpenMode !== 'reader' ? 'background-color: var(--primary); color: var(--on-primary);' : 'background-color: var(--surface-container); color: var(--on-surface-variant);'}">
                            Live Browser
                        </button>
                        <button type="button" onclick="setBrowserOpenMode('reader')" class="flex-1 py-1.5 px-3 rounded-full text-xs font-semibold transition cursor-pointer"
                            style="${browserOpenMode === 'reader' ? 'background-color: var(--primary); color: var(--on-primary);' : 'background-color: var(--surface-container); color: var(--on-surface-variant);'}">
                            Reader Mode
                        </button>
                    </div>
                </div>
            </form>
        </div>

        <!-- Academic Bookmarks Grid -->
        <div class="mb-4">
            <div class="flex items-center justify-between mb-2 px-0.5">
                <h2 class="text-xs font-semibold uppercase tracking-wider" style="color: var(--on-surface-variant);">Academic Portals</h2>
                <span class="text-xs tabular-nums" style="color: var(--on-surface-variant);">${browserBookmarks.length} Shortcuts</span>
            </div>
            
            <div class="grid grid-cols-3 gap-2">
                ${browserBookmarks.map((b, idx) => `
                    <div onclick="openBookmarkByIndex(${idx})" 
                        class="card card-interactive p-2 flex flex-col items-center justify-center text-center cursor-pointer relative">
                        <button type="button" onclick="event.stopPropagation(); openBookmarkExternalByIndex(${idx})" title="Open in Chrome"
                            class="absolute top-1.5 right-1.5 w-6 h-6 rounded-full flex items-center justify-center opacity-70 hover:opacity-100 cursor-pointer"
                            style="background-color: var(--surface-container); color: var(--on-surface-variant);">
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                        </button>
                        <div class="w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-xs mb-1.5" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                            ${b.title.substring(0, 2).toUpperCase()}
                        </div>
                        <span class="text-[11px] font-medium leading-tight w-full break-words" style="color: var(--on-surface);">${escapeHtml(b.title)}</span>
                    </div>
                `).join('')}
            </div>
        </div>

        <!-- Features Showcase Banner -->
        <div class="grid grid-cols-2 gap-2.5 mb-4">
            <div class="card-tonal p-3.5">
                <div class="flex items-center gap-2 mb-1 font-semibold text-xs" style="color: var(--primary);">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                    <span>Built-In Ad Shield</span>
                </div>
                <p class="text-[11px] leading-relaxed" style="color: var(--on-surface-variant);">Auto-strips popups, video ads, cookie walls, and trackers.</p>
            </div>

            <div class="card-tonal p-3.5">
                <div class="flex items-center gap-2 mb-1 font-semibold text-xs" style="color: var(--primary);">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
                    <span>Reader &amp; Notes</span>
                </div>
                <p class="text-[11px] leading-relaxed" style="color: var(--on-surface-variant);">1-tap clean reading mode and direct export to My Notes.</p>
            </div>
        </div>

        <!-- Recent Study History -->
        <div class="card p-4">
            <div class="flex justify-between items-center mb-2.5 pb-2" style="border-bottom: 1px solid var(--outline-variant);">
                <h3 class="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5" style="color: var(--on-surface-variant);">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                    Recent Study Links
                </h3>
                ${browserHistory.length > 0 ? `
                    <button onclick="clearBrowserHistory()" class="text-xs font-semibold text-red-500 cursor-pointer">Clear</button>
                ` : ''}
            </div>

            ${browserHistory.length === 0 ? `
                <div class="py-6 text-center text-xs" style="color: var(--on-surface-variant);">
                    No recent browsing history. Search or open an academic shortcut above.
                </div>
            ` : `
                <div class="space-y-1.5">
                    ${browserHistory.slice(0, 5).map((h, idx) => `
                        <div onclick="openHistoryByIndex(${idx})" 
                            class="flex items-center justify-between gap-2 p-2.5 rounded-2xl cursor-pointer transition" style="background-color: var(--surface-container);">
                            <div class="min-w-0 flex-1">
                                <h4 class="text-xs font-semibold truncate" style="color: var(--on-surface);">${escapeHtml(h.title || h.url)}</h4>
                                <p class="text-[11px] truncate" style="color: var(--on-surface-variant);">${escapeHtml(h.url)}</p>
                            </div>
                            <button type="button" onclick="event.stopPropagation(); openHistoryExternalByIndex(${idx})" title="Open in Chrome"
                                class="w-7 h-7 rounded-full flex items-center justify-center shrink-0 cursor-pointer"
                                style="background-color: var(--surface-high); color: var(--on-surface-variant);">
                                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                            </button>
                        </div>
                    `).join('')}
                </div>
            `}
        </div>
    `;
}

// ================= RENDER: 2. IN-APP AD-BLOCKED LIVE WEB VIEW =================
function reloadInAppFrame() {
    let frame = document.getElementById("inapp-web-frame");
    if (frame) {
        let loader = document.getElementById("inapp-frame-loader");
        if (loader) loader.classList.remove("hidden");
        frame.src = currentBrowserUrl;
    }
}

function handleInAppFrameLoad() {
    clearTimeout(inappLoaderTimer);
    let loader = document.getElementById("inapp-frame-loader");
    if (loader) loader.classList.add("hidden");
}

function renderBrowserWeb() {
    let bookmarked = isBookmarked(currentBrowserUrl);

    return `
        <div class="flex flex-col h-[100dvh] w-full bg-surface overflow-hidden relative" onclick="if(event.target.closest('#inapp-menu-btn') === null && event.target.closest('#inapp-browser-dropdown-menu') === null) toggleInAppBrowserMenu(true);">
            <!-- In-App Browser Navigation Toolbar -->
            <div class="p-2 sm:p-2.5 flex items-center justify-between gap-2 shrink-0 z-30 relative" style="background-color: var(--surface); border-bottom: 1px solid var(--outline-variant);">
                <!-- Back Button -->
                <button onclick="goBack()" class="m3-icon-btn shrink-0" title="Back to Hub">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
                </button>

                <!-- In-App Omnibar & URL Form -->
                <form onsubmit="event.preventDefault(); handleSearchOrUrl(document.getElementById('inapp-url-input').value);" class="flex-1 min-w-0 flex items-center relative">
                    <div class="absolute left-3 pointer-events-none" style="color: var(--primary);">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect><path d="M7 11V7a5 5 0 0 1 10 0v4"></path></svg>
                    </div>
                    <input type="text" id="inapp-url-input" 
                        class="w-full text-xs pl-8 pr-12 py-2 rounded-full outline-none truncate"
                        style="background-color: var(--surface-container); color: var(--on-surface); border: 1px solid var(--outline-variant);"
                        value="${escapeHtml(currentBrowserUrl)}" 
                        placeholder="Search or enter web URL..."
                        autocomplete="off" autocorrect="off" autocapitalize="off">
                    <button type="submit" class="absolute right-1 px-3 py-1 rounded-full font-semibold text-[11px] cursor-pointer" style="background-color: var(--primary); color: var(--on-primary);">
                        Go
                    </button>
                </form>

                <!-- Action Icons -->
                <div class="flex items-center gap-1 shrink-0">
                    <!-- Reload -->
                    <button onclick="reloadInAppFrame()" class="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 active:scale-90 transition" title="Reload Page">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
                    </button>

                    <!-- Reader Mode Switch -->
                    <button onclick="openReaderMode(currentBrowserUrl)" class="p-2 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 active:scale-90 transition font-bold text-xs flex items-center gap-1" title="Distraction-Free Reader Mode">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>
                        <span class="hidden sm:inline text-[11px]">Reader</span>
                    </button>

                    <!-- 3-Dot Options Menu Button -->
                    <button id="inapp-menu-btn" onclick="toggleInAppBrowserMenu()" class="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 active:scale-90 transition relative" title="Browser Menu">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><circle cx="12" cy="5" r="2.2"/><circle cx="12" cy="12" r="2.2"/><circle cx="12" cy="19" r="2.2"/></svg>
                    </button>
                </div>

                <!-- 3-Dot Popup Dropdown Menu -->
                <div id="inapp-browser-dropdown-menu" class="hidden absolute right-2 top-13 w-64 bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 p-2 z-50 text-xs font-semibold">
                    <!-- Desktop Site Toggle Item -->
                    <div onclick="toggleDesktopView()" class="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer transition">
                        <div class="flex items-center gap-2.5 text-slate-800 dark:text-slate-200 font-bold">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect><line x1="8" y1="21" x2="16" y2="21"></line><line x1="12" y1="17" x2="12" y2="21"></line></svg>
                            <span>Desktop site</span>
                        </div>
                        <input type="checkbox" id="desktop-view-checkbox" ${isDesktopView ? 'checked' : ''} class="w-4 h-4 rounded cursor-pointer pointer-events-none accent-blue-600">
                    </div>

                    <div class="h-px bg-slate-100 dark:bg-slate-800 my-1"></div>

                    <!-- Bookmark Page -->
                    <div onclick="toggleBookmark(currentBrowserUrl, currentBrowserTitle); toggleInAppBrowserMenu(true);" class="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer text-slate-700 dark:text-slate-300 transition">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="${bookmarked ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" class="${bookmarked ? 'text-amber-500' : ''}"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
                        <span>${bookmarked ? 'Bookmarked' : 'Add to Bookmarks'}</span>
                    </div>

                    <!-- Change Search Engine Submenu -->
                    <div class="px-2.5 pt-2 pb-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">Search Engine:</div>
                    <div class="grid grid-cols-2 gap-1 px-1 mb-1">
                        ${Object.keys(SEARCH_ENGINES).map(key => `
                            <button onclick="setSearchEngine('${key}'); toggleInAppBrowserMenu(true);" 
                                class="px-2 py-1.5 rounded-lg text-[11px] font-bold text-left transition ${activeSearchEngine === key ? 'bg-blue-600 text-white' : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300'}">
                                ${SEARCH_ENGINES[key].name}
                            </button>
                        `).join('')}
                    </div>

                    <div class="h-px bg-slate-100 dark:bg-slate-800 my-1"></div>

                    <!-- Copy Page URL -->
                    <div onclick="copyTextSafe(currentBrowserUrl); toggleInAppBrowserMenu(true);" class="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer text-slate-700 dark:text-slate-300 transition">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>
                        <span>Copy Link</span>
                    </div>

                    <!-- Toggle Theme -->
                    <div onclick="toggleTheme(); toggleInAppBrowserMenu(true);" class="flex items-center gap-2.5 p-2.5 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer text-slate-700 dark:text-slate-300 transition">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/></svg>
                        <span>Toggle Dark/Light</span>
                    </div>
                </div>
            </div>

            <!-- In-App Live Browser Viewport (Edge-to-Edge) -->
            <div id="inapp-viewport-container" class="flex-1 w-full relative overflow-auto bg-white dark:bg-slate-900">
                <!-- Loading Indicator -->
                <div id="inapp-frame-loader" class="absolute inset-0 bg-white/90 dark:bg-slate-900/90 z-20 flex flex-col items-center justify-center pointer-events-none transition-opacity duration-300">
                    <div class="w-8 h-8 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mb-2"></div>
                    <span class="text-xs font-bold text-slate-600 dark:text-slate-300">Loading in-app secure page...</span>
                </div>

                <!-- Desktop Mode Badge -->
                <div id="desktop-mode-indicator" class="${isDesktopView ? '' : 'hidden'} absolute top-2 right-2 z-10 px-2.5 py-1 rounded-lg bg-blue-600/90 text-white text-[10px] font-bold shadow-md pointer-events-none flex items-center gap-1">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect></svg>
                    <span>Desktop Mode</span>
                </div>

                <!-- In-App Embedded Iframe -->
                <iframe id="inapp-web-frame" 
                    src="${escapeHtml(currentBrowserUrl)}" 
                    class="w-full h-full border-0 bg-white"
                    sandbox="allow-scripts allow-same-origin allow-forms allow-downloads allow-modals allow-popups allow-popups-to-escape-sandbox"
                    onload="handleInAppFrameLoad(); setTimeout(applyDesktopViewStyle, 50);">
                </iframe>

                <!-- Floating In-App Quick Bar (auto-hides after 2.5s idle) -->
                <div id="inapp-quickbar" class="browser-quickbar absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-2 px-3.5 py-2 rounded-full bg-slate-900/90 text-white backdrop-blur-md text-xs font-semibold shadow-xl border border-white/10 whitespace-nowrap">
                    <span class="flex items-center gap-1 text-emerald-400 text-[11px] font-bold">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path></svg>
                        <span>Ad-Shield</span>
                    </span>
                    <span class="text-slate-500">|</span>
                    <button onclick="openReaderMode(currentBrowserUrl)" class="text-blue-300 hover:text-white transition flex items-center gap-1 font-bold cursor-pointer">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                        <span>Reader</span>
                    </button>
                    <span class="text-slate-500">|</span>
                    <button onclick="launchAdBlockInAppBrowser(currentBrowserUrl)" class="text-amber-300 hover:text-white transition flex items-center gap-1 font-bold cursor-pointer">
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
                        <span>Open Native</span>
                    </button>
                </div>
            </div>
        </div>
    `;
}

// ================= RENDER: 3. DISTRACTION-FREE ARTICLE READER =================
function renderReaderMode() {
    if (!readerArticle) return renderStudyBrowser();

    return `
        <!-- Reader Navigation & Typography Toolbar -->
        <div class="card p-3 mb-4">
            <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                    <button onclick="goBack()" class="m3-icon-btn shrink-0" title="Back to Hub">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M19 12H5M12 19l-7-7 7-7"/></svg>
                    </button>
                    <div class="min-w-0">
                        <h2 class="text-xs font-semibold truncate" style="color: var(--on-surface);">${escapeHtml(readerArticle.siteName || "Reader Mode")}</h2>
                        <span class="text-[11px] font-medium" style="color: var(--primary);">Ad-Free Reading</span>
                    </div>
                </div>

                <!-- Reader Customization Controls -->
                <div class="flex items-center gap-1.5 shrink-0">
                    <!-- Font Size A- / A+ -->
                    <div class="flex items-center rounded-full p-0.5" style="background-color: var(--surface-container);">
                        <button onclick="adjustReaderFontSize(-2)" class="px-2 py-1 text-xs font-semibold cursor-pointer" style="color: var(--on-surface);" title="Decrease Font Size">A-</button>
                        <span id="reader-font-size-label" class="text-[11px] tabular-nums px-1" style="color: var(--on-surface-variant);">${readerFontSize}</span>
                        <button onclick="adjustReaderFontSize(2)" class="px-2 py-1 text-xs font-semibold cursor-pointer" style="color: var(--on-surface);" title="Increase Font Size">A+</button>
                    </div>

                    <!-- Theme Toggles (Light, Sepia, Dark) -->
                    <div class="flex items-center rounded-full p-0.5 gap-0.5" style="background-color: var(--surface-container);">
                        <button onclick="setReaderTheme('light')" class="w-6 h-6 rounded-full bg-white text-slate-800 text-[10px] font-bold border border-slate-200 cursor-pointer" title="Clean Light">L</button>
                        <button onclick="setReaderTheme('sepia')" class="w-6 h-6 rounded-full bg-[#fbf0d9] text-[#704214] text-[10px] font-bold border border-[#e2d2b4] cursor-pointer" title="Eye-Care Sepia">S</button>
                        <button onclick="setReaderTheme('dark')" class="w-6 h-6 rounded-full bg-[#0F1418] text-slate-200 text-[10px] font-bold border border-slate-700 cursor-pointer" title="Midnight Dark">D</button>
                    </div>

                    <!-- TTS Listen Button -->
                    <button onclick="toggleReaderTts()" class="m3-icon-btn ${isTtsPlaying ? 'animate-pulse' : ''}" style="${isTtsPlaying ? 'background-color: var(--tertiary-container); color: var(--on-tertiary-container);' : ''}" title="Listen Article">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon><path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path></svg>
                    </button>
                </div>
            </div>
        </div>

        <!-- Clean Article Container -->
        <div id="reader-body-container" class="card p-6 sm:p-8 mb-4 border transition-colors duration-200 ${getReaderThemeClasses()}">
            <!-- Article Header -->
            <div class="mb-6 pb-4 border-b border-inherit opacity-90">
                <div class="flex items-center gap-2 text-xs font-semibold opacity-70 mb-2">
                    <span>${escapeHtml(readerArticle.siteName)}</span>
                    <span>&bull;</span>
                    <span>${readerArticle.readingTime || "3 min read"}</span>
                </div>
                <h1 class="text-2xl sm:text-3xl font-extrabold tracking-tight leading-snug">${escapeHtml(readerArticle.title)}</h1>
            </div>

            <!-- Clean Article Content Body -->
            <div id="reader-article-content" class="leading-relaxed space-y-4" style="font-size: ${readerFontSize}px;">
                ${readerArticle.content}
            </div>

            <!-- Bottom Action Footer -->
            <div class="mt-8 pt-6 border-t border-inherit flex flex-wrap items-center justify-between gap-3">
                <div class="flex items-center gap-2">
                    <button onclick="saveReaderToNotes()" class="btn py-2.5 px-4 text-xs flex items-center gap-2">
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"></path><polyline points="17 21 17 13 7 13 7 21"></polyline><polyline points="7 3 7 8 15 8"></polyline></svg>
                        Save to My Notes
                    </button>
                    
                    <button onclick="launchAdBlockInAppBrowser(currentBrowserUrl)" class="btn-secondary py-2.5 px-3 text-xs flex items-center gap-1.5">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>
                        Live Browser
                    </button>
                </div>

                <button onclick="copyTextSafe(readerArticle.url)" class="text-xs font-semibold flex items-center gap-1 cursor-pointer" style="color: var(--primary);">
                    Copy Source Link
                </button>
            </div>
        </div>
    `;
}

// ================= SCREEN TITLES =================
const SCREEN_TITLES = {
    "home": "AU Smart Hub",
    "profiles": "CGPA Profiles",
    "cgpa": "CGPA Details",
    "semester": "Semester Subjects",
    "target-cgpa": "Goal Setter",
    "calculator": "Quick Calculator",
    "scientific-calc": "Scientific Calculator",
    "notes": "My Notes",
    "note-editor": "Note Editor",
    "pomodoro": "Focus Timer",
    "timetable": "Class Schedule",
    "assignments": "Assignments",
    "nptel-profiles": "NPTEL Courses",
    "nptel-calc": "NPTEL Calculator",
    "study-browser": "Study Browser",
    "study-browser-web": "Ad-Block Web",
    "study-browser-reader": "Reader Mode",
    "copo": "CO-PO Calculator",
    "visionmission": "Vision & Mission",
    "more-tools": "Tools & Hub",
    "about-app": "About App",
    "about-au": "About AU",
    "dev-info": "Development & Versions",
    "about-dev": "About Developer"
};

// ================= RESET SCROLL HELPER =================
function resetScrollPosition() {
    let app = document.getElementById("app");
    if (app) {
        app.scrollTop = 0;
        app.scrollLeft = 0;
    }
    window.scrollTo(0, 0);
    if (document.documentElement) {
        document.documentElement.scrollTop = 0;
        document.documentElement.scrollLeft = 0;
    }
    if (document.body) {
        document.body.scrollTop = 0;
        document.body.scrollLeft = 0;
    }
}

// ================= NAVIGATION =================
function switchBottomTab(tab) {
    triggerHaptic(12);
    if (currentScreen === tab) {
        resetScrollPosition();
        return;
    }

    // Reset history stack on primary tab switch for native tab behavior
    historyStack = [];
    if (tab !== "home") {
        try {
            if (window.history && window.history.pushState) {
                window.history.pushState({ screen: tab }, "");
            }
        } catch (e) {}
    }
    currentScreen = tab;
    render();
    updateAppHeader();
    updateBottomNav();
    resetScrollPosition();
}

function navigate(screen) {
    if (currentScreen === screen) {
        resetScrollPosition();
        return;
    }
    triggerHaptic(10);
    // Avoid pushing duplicate consecutive screens onto historyStack
    if (historyStack.length === 0 || historyStack[historyStack.length - 1] !== currentScreen) {
        historyStack.push(currentScreen);
    }
    try {
        if (window.history && window.history.pushState) {
            window.history.pushState({ screen: screen }, "");
        }
    } catch (e) {}
    currentScreen = screen;
    render();
    updateAppHeader();
    updateBottomNav();
    resetScrollPosition();
}

function goBack() {
    triggerHaptic(10);
    // If calculator settings sheet is open, dismiss it first without navigating away
    const calcOverlay = document.getElementById('calc-settings-overlay') || document.getElementById('calc-settings-sheet');
    if (calcOverlay) {
        if (typeof closeCalcSettings === "function") {
            closeCalcSettings();
        } else {
            calcOverlay.remove();
        }
        return;
    }
    // If inside a specific class timetable view, return to classes list
    if (currentScreen === "timetable" && typeof currentSelectedClassId !== "undefined" && currentSelectedClassId !== null) {
        currentSelectedClassId = null;
        render();
        resetScrollPosition();
        return;
    }
    // If inside note editor, cleanly exit note editor
    if (currentScreen === "note-editor") {
        if (typeof cleanEmptyNotes === "function") cleanEmptyNotes();
        historyStack = historyStack.filter(s => s !== "note-editor");
        currentScreen = "notes";
        render();
        updateAppHeader();
        updateBottomNav();
        resetScrollPosition();
        return;
    }
    // If inside in-app browser web or reader mode, return cleanly to study browser hub
    if (currentScreen === "study-browser-web" || currentScreen === "study-browser-reader") {
        if (typeof stopReaderTts === "function") stopReaderTts();
        // Strip any web / reader entries from historyStack to prevent back-forward loops
        historyStack = historyStack.filter(s => s !== "study-browser-web" && s !== "study-browser-reader");
        currentScreen = "study-browser";
        render();
        updateAppHeader();
        updateBottomNav();
        resetScrollPosition();
        return;
    }
    // If on study browser hub, return to more-tools or previous screen outside browser
    if (currentScreen === "study-browser") {
        historyStack = historyStack.filter(s => !s.startsWith("study-browser"));
        currentScreen = historyStack.pop() || "more-tools";
        render();
        updateAppHeader();
        updateBottomNav();
        resetScrollPosition();
        return;
    }
    // If on a primary bottom tab (other than home) with empty stack, return to home
    const primaryTabs = ["profiles", "timetable", "notes", "more-tools"];
    if (primaryTabs.includes(currentScreen) && historyStack.length === 0) {
        currentScreen = "home";
        render();
        updateAppHeader();
        updateBottomNav();
        resetScrollPosition();
        return;
    }

    // Strip trailing occurrences of currentScreen if any were pushed
    while (historyStack.length > 0 && historyStack[historyStack.length - 1] === currentScreen) {
        historyStack.pop();
    }

    currentScreen = historyStack.pop() || "home";
    render();
    updateAppHeader();
    updateBottomNav();
    resetScrollPosition();
}

function updateAppHeader() {
    let mainHeader = document.getElementById("mainHeader");
    let backBtn = document.getElementById("navBackBtn");
    let logoWrapper = document.getElementById("headerLogoWrapper");
    let titleEl = document.getElementById("headerScreenTitle");
    let isHome = currentScreen === "home";

    // Hide app top header entirely during in-app browsing & reading for full-screen immersive view
    if (mainHeader) {
        if (["scientific-calc", "study-browser-web", "study-browser-reader"].includes(currentScreen)) {
            mainHeader.style.display = "none";
            mainHeader.classList.add("hidden");
        } else {
            mainHeader.style.display = "";
            mainHeader.classList.remove("hidden");
        }
    }

    if (backBtn && logoWrapper) {
        if (isHome) {
            backBtn.style.display = "none";
            backBtn.classList.add("hidden");
            logoWrapper.classList.remove("hidden");
            if (titleEl) titleEl.classList.add("hidden");
        } else {
            backBtn.style.display = "";
            backBtn.classList.remove("hidden");
            logoWrapper.classList.add("hidden");
            if (titleEl) {
                titleEl.textContent = SCREEN_TITLES[currentScreen] || "AU Smart Hub";
                titleEl.classList.remove("hidden");
            }
        }
    }
}

function updateBottomNav() {
    const tabs = ["home", "profiles", "timetable", "notes", "more-tools"];
    let activeTabId = "home";

    if (currentScreen === "home") activeTabId = "home";
    else if (["profiles", "cgpa", "semester", "target-cgpa"].includes(currentScreen)) activeTabId = "profiles";
    else if (currentScreen === "timetable") activeTabId = "timetable";
    else if (["notes", "note-editor"].includes(currentScreen)) activeTabId = "notes";
    else activeTabId = "more-tools";

    tabs.forEach(tab => {
        let btn = document.getElementById(`tab-${tab}`);
        if (btn) {
            if (tab === activeTabId) {
                btn.classList.add("active", "text-blue-600", "dark:text-blue-400");
                btn.classList.remove("text-slate-400", "dark:text-slate-500");
            } else {
                btn.classList.remove("active", "text-blue-600", "dark:text-blue-400");
                btn.classList.add("text-slate-400", "dark:text-slate-500");
            }
        }
    });

    let bottomNav = document.getElementById("bottomNav");
    if (bottomNav) {
        // Hide bottom nav on full-screen browser, reader, editor, scientific calc & dedicated about views
        const noBottomNavScreens = [
            "scientific-calc", "note-editor", "study-browser-web", "study-browser-reader",
            "about-app", "about-au", "dev-info", "about-dev"
        ];
        if (noBottomNavScreens.includes(currentScreen)) {
            bottomNav.style.display = "none";
            bottomNav.classList.add("translate-y-full", "hidden");
        } else {
            bottomNav.style.display = "";
            bottomNav.classList.remove("translate-y-full", "hidden");
        }
    }
}

// ================= MAIN RENDER =================
let lastRenderedScreen = null;

function render() {
    let app = document.getElementById("app");
    if (!app) return;

    let screenChanged = (lastRenderedScreen !== currentScreen);
    lastRenderedScreen = currentScreen;

    let header = document.getElementById("mainHeader");
    let bottomNav = document.getElementById("bottomNav");

    if (["scientific-calc", "study-browser-web", "study-browser-reader"].includes(currentScreen)) {
        if (header) {
            header.style.display = "none";
            header.classList.add("hidden");
        }
        if (bottomNav) {
            bottomNav.style.display = "none";
            bottomNav.classList.add("translate-y-full", "hidden");
        }
        app.className = "m-0 p-0 max-w-full w-full h-full overflow-hidden";

        if (currentScreen === "scientific-calc") {
            try {
                if (window.cordova && window.cordova.plugins && window.cordova.plugins.SmartHubBrowser && typeof window.cordova.plugins.SmartHubBrowser.setOrientation === "function") {
                    window.cordova.plugins.SmartHubBrowser.setOrientation("landscape");
                }
            } catch (e) {}
            if (window.screen && screen.orientation && screen.orientation.lock) {
                screen.orientation.lock('landscape').catch(e => console.log("Landscape lock note:", e));
            }
        }
    } else {
        if (header) {
            header.style.display = "";
            header.classList.remove("hidden");
        }
        if (["about-app", "about-au", "dev-info", "about-dev"].includes(currentScreen)) {
            if (bottomNav) {
                bottomNav.style.display = "none";
                bottomNav.classList.add("translate-y-full", "hidden");
            }
            app.className = "flex-1 w-full max-w-xl mx-auto px-4 py-3 pb-8 focus:outline-none overflow-y-auto custom-scrollbar";
        } else {
            if (bottomNav) {
                bottomNav.style.display = "";
                bottomNav.classList.remove("translate-y-full", "hidden");
            }
            app.className = "flex-1 w-full max-w-xl mx-auto px-4 py-3 pb-[84px] focus:outline-none overflow-y-auto custom-scrollbar";
        }

        try {
            if (window.cordova && window.cordova.plugins && window.cordova.plugins.SmartHubBrowser && typeof window.cordova.plugins.SmartHubBrowser.setOrientation === "function") {
                window.cordova.plugins.SmartHubBrowser.setOrientation("unspecified");
            }
        } catch (e) {}
        if (window.screen && screen.orientation && screen.orientation.unlock) {
            try { screen.orientation.unlock(); } catch (e) {}
        }
    }

    updateAppHeader();
    updateBottomNav();

    if (currentScreen === "home") app.innerHTML = renderHome();
    else if (currentScreen === "profiles") app.innerHTML = renderProfiles();
    else if (currentScreen === "target-cgpa") app.innerHTML = renderTargetCGPA();
    else if (currentScreen === "calculator") app.innerHTML = renderCalculator();
    else if (currentScreen === "scientific-calc") app.innerHTML = renderScientificCalc();
    else if (currentScreen === "notes") app.innerHTML = renderNotesList();
    else if (currentScreen === "note-editor") app.innerHTML = renderNoteEditor();
    else if (currentScreen === "pomodoro") app.innerHTML = renderPomodoro();
    else if (currentScreen === "timetable") app.innerHTML = renderTimetable();
    else if (currentScreen === "assignments") app.innerHTML = renderAssignments();
    else if (currentScreen === "nptel-profiles") app.innerHTML = renderNptelProfiles();
    else if (currentScreen === "nptel-calc") app.innerHTML = renderNptelCalc();
    else if (currentScreen === "study-browser") app.innerHTML = renderStudyBrowser();
    else if (currentScreen === "study-browser-web") {
        app.innerHTML = renderBrowserWeb();
        setTimeout(() => { if (typeof initInAppBrowserPage === "function") initInAppBrowserPage(); }, 50);
    }
    else if (currentScreen === "study-browser-reader") app.innerHTML = renderReaderMode();
    else if (currentScreen === "cgpa") {
        app.innerHTML = renderCGPA();
        if (semesters && semesters.length > 0) {
            setTimeout(() => { renderCGPAChart(); }, 100);
        }
    }
    else if (currentScreen === "semester") app.innerHTML = renderSemester();
    else if (currentScreen === "copo") app.innerHTML = renderCOPO();
    else if (currentScreen === "visionmission") app.innerHTML = renderVisionMission();
    else if (currentScreen === "more-tools") app.innerHTML = renderMoreToolsHub();
    else if (currentScreen === "about-app") app.innerHTML = renderAboutApp();
    else if (currentScreen === "about-au")  app.innerHTML = renderAboutAU();
    else if (currentScreen === "dev-info")  app.innerHTML = renderDevInfo();
    else if (currentScreen === "about-dev") app.innerHTML = renderAboutDev();
    else app.innerHTML = renderHome();

    if (screenChanged) {
        resetScrollPosition();
        if (typeof requestAnimationFrame === "function") {
            requestAnimationFrame(() => {
                resetScrollPosition();
            });
        }
    }
}

function renderMoreToolsHub() {
    const chevron = `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0" style="color: var(--on-surface-variant);"><polyline points="9 18 15 12 9 6"></polyline></svg>`;

    return `
        <div class="flex items-center justify-between mb-4">
            <div>
                <h1 class="text-xl font-semibold tracking-tight" style="color: var(--on-surface);">Tools &amp; Hub</h1>
                <p class="text-xs mt-0.5" style="color: var(--on-surface-variant);">Academic &amp; productivity suite</p>
            </div>
            <span class="text-xs font-semibold px-3 py-1 rounded-full tabular-nums" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                14 Tools
            </span>
        </div>

        <!-- Academics -->
        <section class="mb-5">
            <h2 class="text-xs font-semibold uppercase tracking-wider mb-2 px-0.5" style="color: var(--on-surface-variant);">Academics</h2>
            <div class="m3-list-group">
                <button onclick="navigate('profiles')" class="m3-list-item">
                    <div class="m3-icon-box-tertiary">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">CGPA Tracker</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Profiles, semesters &amp; GPA trend charts</p>
                    </div>
                    ${chevron}
                </button>
                <button onclick="navigate('nptel-profiles')" class="m3-list-item">
                    <div class="m3-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">NPTEL Calc</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Top 8 assignments &amp; 25% internals</p>
                    </div>
                    ${chevron}
                </button>
                <button onclick="navigate('copo')" class="m3-list-item">
                    <div class="m3-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">CO-PO Analysis</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Course outcomes &amp; attainment</p>
                    </div>
                    ${chevron}
                </button>
                <button onclick="navigate('target-cgpa')" class="m3-list-item">
                    <div class="m3-icon-box-tertiary">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">Goal Setter</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Predict required GPA targets</p>
                    </div>
                    ${chevron}
                </button>
            </div>
        </section>

        <!-- Productivity -->
        <section class="mb-5">
            <h2 class="text-xs font-semibold uppercase tracking-wider mb-2 px-0.5" style="color: var(--on-surface-variant);">Productivity</h2>
            <div class="m3-list-group">
                <button onclick="navigate('timetable')" class="m3-list-item">
                    <div class="m3-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">Class Schedule</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Weekly timetable &amp; live class alerts</p>
                    </div>
                    ${chevron}
                </button>
                <button onclick="navigate('assignments')" class="m3-list-item">
                    <div class="m3-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">Assignments</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Task tracker, reminders &amp; deadlines</p>
                    </div>
                    ${chevron}
                </button>
                <button onclick="navigate('pomodoro')" class="m3-list-item">
                    <div class="m3-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">Focus Timer</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Pomodoro study sessions &amp; breaks</p>
                    </div>
                    ${chevron}
                </button>
                <button onclick="navigate('notes')" class="m3-list-item">
                    <div class="m3-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">My Notes</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Quick study notes &amp; snippets</p>
                    </div>
                    ${chevron}
                </button>
            </div>
        </section>

        <!-- Calculators & Utilities -->
        <section class="mb-5">
            <h2 class="text-xs font-semibold uppercase tracking-wider mb-2 px-0.5" style="color: var(--on-surface-variant);">Calculators &amp; Utilities</h2>
            <div class="m3-list-group">
                <button onclick="navigate('calculator')" class="m3-list-item">
                    <div class="m3-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="4" y="2" width="16" height="20" rx="2"></rect><line x1="8" y1="6" x2="16" y2="6"></line><line x1="8" y1="10" x2="8" y2="10.01"></line><line x1="12" y1="10" x2="12" y2="10.01"></line><line x1="16" y1="10" x2="16" y2="10.01"></line><line x1="8" y1="14" x2="8" y2="14.01"></line><line x1="12" y1="14" x2="12" y2="14.01"></line><line x1="16" y1="14" x2="16" y2="14.01"></line>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">Quick Calc</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Fast math &amp; calculation history</p>
                    </div>
                    ${chevron}
                </button>
                <button onclick="navigate('scientific-calc')" class="m3-list-item">
                    <div class="m3-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M4 19h16"></path><path d="M4 15l4-8 4 5 4-7 4 10"></path>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">Scientific Calculator</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">50-button landscape mode</p>
                    </div>
                    ${chevron}
                </button>
                <button onclick="navigate('study-browser')" class="m3-list-item">
                    <div class="m3-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10"></circle><line x1="2" y1="12" x2="22" y2="12"></line><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"></path>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">Study Browser</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Ad-block web &amp; distraction-free reader</p>
                    </div>
                    ${chevron}
                </button>
            </div>
        </section>

        <!-- Campus & Info -->
        <section class="mb-5">
            <h2 class="text-xs font-semibold uppercase tracking-wider mb-2 px-0.5" style="color: var(--on-surface-variant);">Campus &amp; Info</h2>
            <div class="m3-list-group">
                <button onclick="navigate('visionmission')" class="m3-list-item">
                    <div class="m3-icon-box-secondary">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"></path><circle cx="12" cy="12" r="3"></circle>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">Vision &amp; Mission</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Annamalai University Department Info</p>
                    </div>
                    ${chevron}
                </button>
                <button onclick="navigate('about-au')" class="m3-list-item">
                    <div class="m3-icon-box-secondary">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M3 21h18"></path><path d="M5 21V7l7-4 7 4v14"></path><path d="M9 21v-4h6v4"></path>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">About AU</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">University history, faculties &amp; heritage</p>
                    </div>
                    ${chevron}
                </button>
                <button onclick="navigate('about-app')" class="m3-list-item">
                    <div class="m3-icon-box-secondary">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">About App</h3>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Version, features &amp; release notes</p>
                    </div>
                    ${chevron}
                </button>
            </div>
        </section>

        <div class="card-tonal p-4 text-center">
            <p class="text-xs font-semibold tabular-nums" style="color: var(--on-surface);">AU Smart Hub · v${window.APP_VERSION || "1.0.18"}</p>
            <p class="text-[11px] mt-0.5" style="color: var(--on-surface-variant);">Annamalai University Student Suite</p>
        </div>
    `;
}
<div align="center">

  <img src="www/img/au_smart_hub.png" alt="AU Smart Hub Logo" width="96" height="96" style="border-radius: 22px;">

  # AU Smart Hub

  ### An All-in-One Academic Productivity Suite for Annamalai University Students

  [![Platform](https://img.shields.io/badge/Platform-Android_8--16_(API_26--36)-3DDC84?style=flat-square&logo=android&logoColor=white)](https://github.com/amudhan-mohan/ausmarthub)
  [![Cordova](https://img.shields.io/badge/Cordova--Android-15.1.0-E6E6E6?style=flat-square&logo=apachecordova&logoColor=black)](https://cordova.apache.org/)
  [![Version](https://img.shields.io/badge/Version-v1.0.20-blue?style=flat-square)](https://github.com/amudhan-mohan/ausmarthub/releases)
  [![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4.2-38bdf8?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
  [![License](https://img.shields.io/badge/License-MIT-green?style=flat-square)](LICENSE)

</div>

---

## 📖 About The Project

**AU Smart Hub** is an offline-ready, Material Design 3 academic productivity application designed specifically to empower students at **Annamalai University (Chidambaram)**. Powered by the **Apache Cordova Android 15.1.0** engine, a modular Vanilla JavaScript architecture, and Tailwind CSS v4, the application consolidates semester GPA calculations, predictive goal setting, NPTEL course tracking, class timetables, smart notes, engineering calculators, an on-demand GeckoView Study Browser, and institutional information into a unified mobile experience with Apple-like fluid spring motion.

---

## ✨ Key Features & Academic Modules

### 🎓 CGPA & Performance Suite
- **Multi-Profile CGPA Tracker:** Manage multiple student profiles, enter semester grades based on official Annamalai University regulations (`S`, `A`, `B`, `C`, `D`, `E`, `RA`), and visualize academic trajectory with interactive Chart.js trend curves.
- **Centered Profile Avatar:** Clean, mathematically centered empty-state avatar representation for student profile cards.
- **Target Goal Setter:** Predictive algorithm that calculates the exact semester GPA required across remaining semesters to attain a target graduating CGPA.
- **CO-PO Attainment Analyzer:** Evaluates Course Outcomes (CO) and Program Outcomes (PO) attainment percentages for continuous internal assessments (Mid 1 & Mid 2) with instant threshold indicators.
- **NPTEL Course Tracker:** 12-week assignment score tracker with an automatic **Top 8** selection algorithm, 25-mark internal calculation, and certificate eligibility forecaster (Elite, Silver, Gold).

---

### 🏛️ University Directory & Institutional Hub
- **WhatsApp-Style Overflow Menu:** Access dedicated fullscreen views via the 3-dot app header menu with an auto-hidden bottom navigation layout for maximum immersion.
- **About AU Guide & Crest Insignia:** Official founding history (Est. 1929 by Dr. Rajah Sir S. R. M. Annamalai Chettiar), residential campus profile, NAAC 'A+' accreditation credentials, and emblem insignia banner styled with authentic Old English blackletter and Tamil typography.
- **Statutory Faculties Directory:** Verified statutory listing of all 10 university faculties:
  1. *Faculty of Arts* (11 Departments & Centres)
  2. *Faculty of Science* (10 Departments & DST-FIST/PURSE instrumentation)
  3. *Faculty of Marine Sciences* (CAS in Marine Biology, Parangipettai)
  4. *Faculty of Indian Languages* (Tamil Studies, CAS in Linguistics, Hindi)
  5. *Faculty of Engineering & Technology (FEAT)* (17 Departments & Centres)
  6. *Faculty of Education* (5 Departments & Centres)
  7. *Faculty of Fine Arts* (Carnatic Music & Classical Dance)
  8. *Faculty of Agriculture* (10 Departments & 200+ Acre Experimental Farm)
  9. *Faculty of Medicine* (Government Medical College, Cuddalore — *TN Govt Undertaking*)
  10. *Faculty of Dentistry* (Government Dental College, Cuddalore — *TN Govt Undertaking*)
- **Vision & Mission Hub:** Official departmental educational objectives (PEOs) and program specific outcomes (PSOs) for engineering departments.
- **Live GitHub Releases:** Direct GitHub REST API integration displaying changelogs, published dates, and APK download links directly inside the app.

---

### 📅 Smart Planning & Schedule
- **Interactive Home & This Week Slider:** Monday-first 7-day strip with live **"Happening Now"** and **"Up Next"** class cards in a horizontal snap-scrolling slider, displaying room numbers only when provided.
- **Interactive Timetable & Saturday Day Order:** Full `Mon`–`Sat` schedule management plus a **Saturday Day Order (This Week Only)** option (`Own` or follow `Mon`–`Fri`) that automatically resets the following week and syncs with the Home screen slider.
- **Assignment Manager:** Due-date tracking with priority tags (*Pending*, *Due Soon*, *Overdue*, *Completed*) and native background notification reminders.

---

### 📝 Smart Notes
- **Rich Markdown Journal:** Distraction-free study notes with real-time auto-save and offline persistence.
- **Productivity Toolkit:** Live word counter, character counter, Undo / Redo history stack, and One-Tap Copy to clipboard.
- **View Options:** Toggle between Card Grid and Compact List presentations.

---

### 🧮 Dual-Mode Calculator Suite
- **Quick Calculator:**
  - **12-Digit High-Precision Math Engine:** Delivers up to 12 significant digits in auto mode, eliminating premature rounding bugs (e.g. $\log_{10}(9999999999)$ displays accurately as `9.99999999996` while $\log_{10}(10000000000) = 10$) and sanitizing floating-point noise.
  - **Fluid & Boundary-Free Cursor Placement:** Geometric coordinate calculation (`getCursorIndexFromPoint`) enables full-width dragging and tapping the trailing edge to place the cursor at the end (`4369|`).
  - **Persistent Solid Teardrop Handle:** Solid, tactile teardrop drag handle remains visible and responsive during interactions while only the caret dims.
  - **Synchronized Audio & Native Android Vibration:** Integrated `cordova-plugin-vibration` with calibrated mobile pulse durations (`22ms` digits, `30ms` operators, `48ms` equals, `double buzz` error) and synchronized keypress audio.
  - **History Reel:** Real-time interactive calculation history with tap-to-recall.
- **Pro Scientific Calculator:** Full 50-button engineering layout featuring trigonometry, logarithms, powers, roots, factorials, and constants $\pi, e$ with native `SCREEN_ORIENTATION_SENSOR_LANDSCAPE` auto-rotation.

---

### ⏱️ Focus Timer
- **Pomodoro Study Timer:** Customizable study and break interval sessions with an animated circular SVG countdown ring and native audio/haptic interval alerts.

---

### 🌐 Study Browser (On-Demand GeckoView + Fallback)
- **On-Demand Dynamic Feature Module (`:browser`):** Bundles Mozilla GeckoView (`153.0.20260810162159`) via Play Feature Delivery (`SplitInstallManager` + `SplitCompat`) so the base app download stays compact (~6.1 MB) and the browser engine downloads only when opened.
- **Ad-Shield & uBlock Origin Integration:** Supports uBlock Origin WebExtension installation (`WebExtensionController.install`) with an **Ad blocking: On/Off** toggle, plus automatic fallback to `cordova-plugin-inappbrowser` with native network-level ad-host blocking (`patch_inappbrowser_adblock.js`) when the dynamic module is unavailable.
- **Reader Mode & Academic Portals:** Clean distraction-free Reader Mode with font-size/theme controls, TTS playback, search engine switcher, bookmarks, and history sync.

---

## 🎨 UI/UX & Design System

- **Material Design 3 (Logo-Matched Palette):** Tonal elevation system derived from the AU Smart Hub crest — Deep Cerulean (`#005C8F` / `#7EC8F2`), Slate Secondary, and Warm Gold (`#8A6518` / `#E8C276`) across both Light and Dark themes (`[data-theme="dark"]`).
- **M3 Bottom Navigation & Header:** 5-tab navigation bar (`Home`, `CGPA`, `Schedule`, `Notes`, `Tools`) with the signature `64px × 32px` pill indicator, matched outline/filled inline SVGs, and borderless circular header icon buttons.
- **Apple-Like Fluid Spring Motion (60/120 FPS):**
  - **iOS Sheet & Push Curves:** `cubic-bezier(0.32, 0.72, 0, 1)` and `cubic-bezier(0.22, 1, 0.36, 1)` with GPU `translate3d` page/card entrances, momentum scrolling, tactile press compression, and `prefers-reduced-motion` support.
  - **Seamless Light/Dark Preload Splash:** Theme-matched splash screen with spring logo reveal and scale-fade transition into the app, plus a tokenized M3 Update sheet (`#upd-dialog`).
- **Android 15/16 Dynamic System Bars:** Native `setSystemBars(isDark)` integration updating Cordova 15's `rootLayout`, `statusBarView`, and `WindowInsetsControllerCompat` so the status bar and bottom gesture bar match Light/Dark themes seamlessly.
- **Direct Native Links & Email Chooser:** `<queries>` package visibility + native `openExternal()` (`ACTION_SENDTO` chooser for device email apps and instant `ACTION_VIEW` for GitHub/external URLs).
- **Modern Gesture Navigation (Android 13–16 & Samsung One UI):** Full edge-swipe back gesture support via `OnBackPressedCallback`, `android:enableOnBackInvokedCallback="true"`, and a two-step exit confirmation flow.
- **100% Offline-Safe Typography & Vector Icons:** Local `Roboto`, `TamilFont.ttf`, `OldEnglish.ttf`, `JetBrainsMono`, and inline 24×24 SVGs with `tabular-nums` on all numeric stats, GPAs, and timers.

---

## 🛠️ Architecture & Tech Stack

| Component | Technology | Description |
|---|---|---|
| **Mobile Runtime** | Apache Cordova (`cordova-android@15.1.0` / API 26–36) | Hybrid native container, Play Feature Delivery, & Android 13–16 back gesture bridge |
| **Frontend Core** | HTML5, Vanilla JavaScript (ES6+ Modular) | Lightweight, 100% offline-safe application logic |
| **Styling & Motion** | Tailwind CSS v4 + Material Design 3 Tokens | Logo-matched M3 palette, Light/Dark themes, & Apple-like spring physics |
| **Browser Engine** | Mozilla GeckoView (`153.0`) + InAppBrowser | On-demand `:browser` dynamic feature module with InAppBrowser fallback |
| **Math Engine** | 12-Significant-Digit Precision Math Engine | High-precision scientific calculations & floating-point sanitizer |
| **Charts** | Chart.js | Dynamic academic performance graphs |
| **Data Engine** | LocalStorage with JSON schema versioning | 100% offline, privacy-first local storage |
| **Native Plugins** | `vibration`, `screen-orientation`, `local-notification`, `inappbrowser`, `device` | Native OS capabilities and tactile haptics |

```
ausmarthub/
├── config.xml                                  # Cordova configuration, permissions & plugins
├── package.json                                # Project dependencies & build scripts
├── release/                                    # Versioned release changelogs (v1.0.12 – v1.0.20)
├── local-plugins/
│   └── cordova-plugin-smarthub-browser/        # SplitInstallManager bridge & GeckoView BrowserActivity
├── hooks/                                      # Build automation hooks
│   ├── before_prepare/inject_version.js        # Syncs version from config.xml → app-version.js
│   └── after_prepare/
│       ├── add_browser_module.js               # Wires on-demand :browser dynamic feature module
│       └── patch_inappbrowser_adblock.js       # Adds network-level ad-host blocking to InAppBrowser
└── www/                                        # Frontend application source
    ├── index.html                              # Main SPA entry point, splash screen & bottom nav
    ├── fonts/                                  # JetBrains Mono, Saira, TamilFont.ttf, and OldEnglish.ttf
    ├── img/                                    # Official AU logo, app icons & splash assets
    ├── css/                                    # input.css, style.css (M3 tokens), and compiled output.css
    └── js/                                     # Modular JavaScript architecture
        ├── main.js                             # App bootstrap, event listeners & back handler
        ├── core/                               # globals, ui, router, notifications, app-version
        └── tools/                              # home, cgpa, timetable, notes, calculator, browser, etc.
```

---

## 🚀 Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or higher recommended)
- Apache Cordova CLI (`npm install -g cordova`)
- [Android Studio](https://developer.android.com/studio) with Android SDK & Build Tools (API 33–35)

### Installation & Build

1. **Clone the repository:**
   ```bash
   git clone https://github.com/amudhan-mohan/ausmarthub.git
   cd ausmarthub
   ```

2. **Install project dependencies:**
   ```bash
   npm install
   ```

3. **Compile Tailwind CSS:**
   ```bash
   npm run build:css
   ```

4. **Prepare the Android platform & plugins:**
   ```bash
   cordova prepare android
   ```

5. **Run on an Android device or emulator:**
   ```bash
   cordova run android
   ```

6. **Generate a production release APK:**
   ```bash
   cordova build android --release
   ```

---

## 📥 Downloads & Releases

Pre-compiled APK packages for Android are available on GitHub:

👉 **[Download Latest APK Release](https://github.com/amudhan-mohan/ausmarthub/releases/latest)**

---

## 📄 License

This project is licensed under the **MIT License** — see the [LICENSE](LICENSE) file for details. Bundled Mozilla GeckoView components in the `:browser` module are licensed under the **Mozilla Public License 2.0 (MPL-2.0)**.

Developed with ❤️ for Annamalai University students by **[Amudhan Mohan](https://amudhanmohan.in)**.
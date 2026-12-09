// ================= POMODORO STATE =================
let customStudyTime = safeJSONParse("pomoStudyTime", 25);
let customBreakTime = safeJSONParse("pomoBreakTime", 5);

let pomoMode = "study"; // "study" or "break"
let pomoTimeLeft = customStudyTime * 60;
let pomoInterval = null;
let isPomoRunning = false;

// ================= RENDERER =================
function renderPomodoro() {
    setTimeout(updatePomodoroUI, 50);

    let isStudy = pomoMode === 'study';
    let ringColor = isStudy ? 'var(--primary)' : 'var(--tertiary)';

    return `
        <!-- Pomodoro Header -->
        <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-2.5">
                <div class="${isStudy ? 'm3-icon-box' : 'm3-icon-box-tertiary'}">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                        <circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>
                    </svg>
                </div>
                <div>
                    <h1 class="text-lg font-semibold tracking-tight" style="color: var(--on-surface);">Focus Timer</h1>
                    <p class="text-xs" style="color: var(--on-surface-variant);">${isStudy ? 'Study &amp; Deep Work' : 'Rest &amp; Recharge'}</p>
                </div>
            </div>
            <div class="text-xs px-3 py-1 rounded-full font-semibold" id="pomo-mode-badge"
                style="${isStudy ? 'background-color: var(--primary-container); color: var(--on-primary-container);' : 'background-color: var(--tertiary-container); color: var(--on-tertiary-container);'}">
                ${isStudy ? 'Focus Mode' : 'Break Time'}
            </div>
        </div>

        <div class="card flex flex-col items-center py-7 px-4 relative overflow-hidden">
            <!-- M3 Segmented Mode Tabs -->
            <div class="flex gap-1 p-1 rounded-full w-full max-w-xs mb-4" style="background-color: var(--surface-container); border: 1px solid var(--outline-variant);">
                <button onclick="setPomoMode('study')" class="flex-1 py-2 rounded-full text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
                    style="${isStudy ? 'background-color: var(--primary); color: var(--on-primary);' : 'color: var(--on-surface-variant);'}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>
                    Focus (${customStudyTime}m)
                </button>
                <button onclick="setPomoMode('break')" class="flex-1 py-2 rounded-full text-xs font-semibold transition-all flex items-center justify-center gap-1.5 cursor-pointer tabular-nums"
                    style="${!isStudy ? 'background-color: var(--tertiary); color: var(--on-primary);' : 'color: var(--on-surface-variant);'}">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8h1a4 4 0 0 1 0 8h-1"/><path d="M2 8h16v9a4 4 0 0 1-4 4H6a4 4 0 0 1-4-4V8z"/><line x1="6" y1="1" x2="6" y2="4"/><line x1="10" y1="1" x2="10" y2="4"/><line x1="14" y1="1" x2="14" y2="4"/></svg>
                    Break (${customBreakTime}m)
                </button>
            </div>

            <!-- Quick Preset Chips -->
            <div class="flex gap-2 mb-6 flex-wrap justify-center tabular-nums">
                ${isStudy ? `
                    <button onclick="setQuickDuration(25)" class="px-3 py-1 rounded-full text-xs font-semibold transition active:scale-95 cursor-pointer" style="${customStudyTime === 25 ? 'background-color: var(--primary-container); color: var(--on-primary-container);' : 'background-color: var(--surface-container); color: var(--on-surface-variant);'}">25m Standard</button>
                    <button onclick="setQuickDuration(45)" class="px-3 py-1 rounded-full text-xs font-semibold transition active:scale-95 cursor-pointer" style="${customStudyTime === 45 ? 'background-color: var(--primary-container); color: var(--on-primary-container);' : 'background-color: var(--surface-container); color: var(--on-surface-variant);'}">45m Deep</button>
                    <button onclick="setQuickDuration(60)" class="px-3 py-1 rounded-full text-xs font-semibold transition active:scale-95 cursor-pointer" style="${customStudyTime === 60 ? 'background-color: var(--primary-container); color: var(--on-primary-container);' : 'background-color: var(--surface-container); color: var(--on-surface-variant);'}">60m Marathon</button>
                ` : `
                    <button onclick="setQuickDuration(5)" class="px-3 py-1 rounded-full text-xs font-semibold transition active:scale-95 cursor-pointer" style="${customBreakTime === 5 ? 'background-color: var(--tertiary-container); color: var(--on-tertiary-container);' : 'background-color: var(--surface-container); color: var(--on-surface-variant);'}">5m Short</button>
                    <button onclick="setQuickDuration(10)" class="px-3 py-1 rounded-full text-xs font-semibold transition active:scale-95 cursor-pointer" style="${customBreakTime === 10 ? 'background-color: var(--tertiary-container); color: var(--on-tertiary-container);' : 'background-color: var(--surface-container); color: var(--on-surface-variant);'}">10m Mid</button>
                    <button onclick="setQuickDuration(15)" class="px-3 py-1 rounded-full text-xs font-semibold transition active:scale-95 cursor-pointer" style="${customBreakTime === 15 ? 'background-color: var(--tertiary-container); color: var(--on-tertiary-container);' : 'background-color: var(--surface-container); color: var(--on-surface-variant);'}">15m Long</button>
                `}
            </div>

            <!-- Circular Progress Timer Ring -->
            <div class="relative flex justify-center items-center mb-6">
                <svg class="transform -rotate-90 w-60 h-60">
                    <circle cx="120" cy="120" r="102" stroke="var(--ring-track)" stroke-width="10" fill="transparent" />
                    <circle id="pomo-ring" cx="120" cy="120" r="102" stroke="${ringColor}" stroke-width="10" fill="transparent" 
                        stroke-dasharray="640.88" stroke-dashoffset="0" stroke-linecap="round" 
                        class="transition-all duration-1000 ease-linear" />
                </svg>
                
                <div class="absolute flex flex-col items-center justify-center transform active:scale-95 transition cursor-pointer" onclick="editPomodoroTime()" title="Tap to custom edit">
                    <div class="text-5xl font-bold tracking-tight tabular-nums" style="color: var(--on-surface);" id="pomo-time-text">
                        --:--
                    </div>
                    <div class="flex items-center gap-1 mt-2 text-[11px] font-semibold px-3 py-1 rounded-full" style="background-color: var(--surface-container); color: var(--on-surface-variant);">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                        </svg>
                        Custom Time
                    </div>
                </div>
            </div>

            <!-- Controls -->
            <div class="flex gap-3 w-full max-w-xs">
                <button id="pomo-toggle-btn" onclick="togglePomodoro()" class="btn flex-1">
                    ${isPomoRunning ? 'Pause' : 'Start Focus'}
                </button>
                <button onclick="resetPomodoro()" class="btn-secondary px-4" title="Reset">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"></path><path d="M3 3v5h5"></path>
                    </svg>
                </button>
            </div>
        </div>
    `;
}

// ================= TIMER CONTROLS =================
function setPomoMode(mode) {
    if (isPomoRunning) togglePomodoro();
    pomoMode = mode;
    pomoTimeLeft = (mode === 'study' ? customStudyTime : customBreakTime) * 60;
    render();
}

function setQuickDuration(mins) {
    if (isPomoRunning) togglePomodoro();
    if (pomoMode === 'study') {
        customStudyTime = mins;
        localStorage.setItem("pomoStudyTime", mins);
    } else {
        customBreakTime = mins;
        localStorage.setItem("pomoBreakTime", mins);
    }
    pomoTimeLeft = mins * 60;
    triggerHaptic(15);
    render();
}

function togglePomodoro() {
    triggerHaptic(20);
    if (isPomoRunning) {
        clearInterval(pomoInterval);
        isPomoRunning = false;
        let btn = document.getElementById('pomo-toggle-btn');
        if (btn) btn.innerText = "Resume";
    } else {
        isPomoRunning = true;
        let btn = document.getElementById('pomo-toggle-btn');
        if (btn) btn.innerText = "Pause";
        pomoInterval = setInterval(() => {
            pomoTimeLeft--;
            if (pomoTimeLeft <= 0) {
                clearInterval(pomoInterval);
                isPomoRunning = false;
                playPomodoroAlert();

                pomoMode = pomoMode === 'study' ? 'break' : 'study';
                pomoTimeLeft = (pomoMode === 'study' ? customStudyTime : customBreakTime) * 60;

                if (currentScreen === 'pomodoro') render();
            }
            updatePomodoroUI();
        }, 1000);
    }
}

function resetPomodoro() {
    triggerHaptic(15);
    clearInterval(pomoInterval);
    isPomoRunning = false;
    pomoTimeLeft = (pomoMode === 'study' ? customStudyTime : customBreakTime) * 60;
    let btn = document.getElementById('pomo-toggle-btn');
    if (btn) btn.innerText = "Start Focus";
    updatePomodoroUI();
}

function updatePomodoroUI() {
    let textEl = document.getElementById('pomo-time-text');
    let ringEl = document.getElementById('pomo-ring');
    if (!textEl || !ringEl) return;

    let totalTime = (pomoMode === 'study' ? customStudyTime : customBreakTime) * 60;
    let mins = Math.floor(pomoTimeLeft / 60).toString().padStart(2, '0');
    let secs = (pomoTimeLeft % 60).toString().padStart(2, '0');

    textEl.innerText = `${mins}:${secs}`;

    let circumference = 640.88;
    let offset = circumference - (pomoTimeLeft / totalTime) * circumference;
    ringEl.style.strokeDashoffset = offset;
}

function editPomodoroTime() {
    if (isPomoRunning) togglePomodoro();

    let currentVal = pomoMode === 'study' ? customStudyTime : customBreakTime;
    let modeName = pomoMode === 'study' ? "Study" : "Break";

    showInputModal(
        `Edit ${modeName} Time`,
        `Enter minutes (e.g. 30)`,
        currentVal.toString(),
        "Save Duration",
        (val) => {
            let num = parseInt(val);
            if (!isNaN(num) && num > 0) {
                if (pomoMode === 'study') {
                    customStudyTime = num;
                    localStorage.setItem("pomoStudyTime", num);
                } else {
                    customBreakTime = num;
                    localStorage.setItem("pomoBreakTime", num);
                }
                pomoTimeLeft = num * 60;
                updatePomodoroUI();
                render();
                showToast(`Timer set to ${num} minutes`);
            } else {
                showToast("Please enter a valid number greater than 0");
            }
        }
    );
}

// ================= AUDIO ALARM =================
function playPomodoroAlert() {
    try {
        const ctx = new (window.AudioContext || window.webkitAudioContext)();
        const playNote = (freq, startTime, duration) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, ctx.currentTime + startTime);
            gain.gain.setValueAtTime(0, ctx.currentTime + startTime);
            gain.gain.linearRampToValueAtTime(0.5, ctx.currentTime + startTime + 0.05);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + startTime + duration);
            osc.start(ctx.currentTime + startTime);
            osc.stop(ctx.currentTime + startTime + duration);
        };
        playNote(880, 0, 1);
        playNote(1046.5, 0.3, 1.5);
    } catch (e) { console.log("Audio API not supported."); }
}
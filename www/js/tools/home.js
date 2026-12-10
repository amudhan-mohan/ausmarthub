// ================= HOME SCREEN (MATERIAL DESIGN 3) =================
let selectedHomeDayIndex = null; // 0 = Monday ... 6 = Sunday

function getGreeting() {
    let h = new Date().getHours();
    if (h >= 5 && h < 12) return "Good morning";
    if (h >= 12 && h < 17) return "Good afternoon";
    if (h >= 17 && h < 20) return "Good evening";
    return "Good night";
}

function getFormattedTodayDate() {
    const now = new Date();
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]}`;
}

function getMondayFirstWeekData() {
    const now = new Date();
    const jsDay = now.getDay(); // 0=Sun .. 6=Sat
    const todayMonIdx = (jsDay + 6) % 7; // 0=Mon .. 6=Sun
    const monday = new Date(now);
    monday.setDate(now.getDate() - todayMonIdx);

    const shortLabels = ["M", "T", "W", "T", "F", "S", "S"];
    const fullDayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
    const days = [];
    for (let i = 0; i < 7; i++) {
        const d = new Date(monday);
        d.setDate(monday.getDate() + i);
        days.push({
            index: i,
            short: shortLabels[i],
            fullName: fullDayNames[i],
            dateNum: d.getDate(),
            isToday: i === todayMonIdx
        });
    }
    return { todayMonIdx, days };
}

function selectHomeWeekDay(monIdx) {
    if (typeof triggerHaptic === "function") triggerHaptic(8);
    selectedHomeDayIndex = monIdx;
    let container = document.getElementById("home-timetable-container");
    if (container) container.innerHTML = generateTimetableWidgetHTML();
}

function getClassesForDayName(dayName) {
    if (typeof appClasses === "undefined" || !Array.isArray(appClasses)) return [];
    const effectiveDay = (typeof getEffectiveDayName === "function") ? getEffectiveDayName(dayName) : dayName;
    let slots = [];
    appClasses.forEach(cls => {
        if (cls.timetable && cls.timetable[effectiveDay]) {
            cls.timetable[effectiveDay].forEach(slot => {
                slots.push({
                    className: cls.name,
                    subject: slot.subject,
                    room: slot.room,
                    start: slot.start,
                    end: slot.end,
                    startMins: typeof timeToMins === "function" ? timeToMins(slot.start) : 0,
                    endMins: typeof timeToMins === "function" ? timeToMins(slot.end) : 0
                });
            });
        }
    });
    slots.sort((a, b) => a.startMins - b.startMins);
    return slots;
}

function renderTimetableSlideCard(c, badgeText, isHappeningNow, isSingle) {
    const roomText = (c.room && String(c.room).trim()) ? String(c.room).trim() : "";
    const widthCls = isSingle ? "min-w-full" : "min-w-[85%] snap-start shrink-0";
    const cardBg = isHappeningNow
        ? "background-color: var(--primary-container); color: var(--on-primary-container);"
        : "background-color: var(--surface-container);";

    return `
        <div onclick="navigate('timetable')" class="${widthCls} p-3.5 rounded-2xl cursor-pointer active:opacity-85 transition-opacity" style="${cardBg}">
            <div class="flex justify-between items-center gap-2 mb-1">
                <span class="text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5" style="color: var(--primary);">
                    ${isHappeningNow ? `<span class="w-2 h-2 rounded-full animate-pulse" style="background-color: var(--primary);"></span>` : ""}
                    <span>${badgeText}</span>
                </span>
                <span class="text-xs font-medium tabular-nums ${isHappeningNow ? 'px-2 py-0.5 rounded-full' : ''}"
                    style="${isHappeningNow ? 'background-color: var(--stat-chip-bg); color: var(--on-primary-container);' : 'color: var(--on-surface-variant);'}">
                    ${formatAMPM(c.start)} – ${formatAMPM(c.end)}
                </span>
            </div>
            <h4 class="text-sm font-semibold leading-snug" style="${isHappeningNow ? '' : 'color: var(--on-surface);'}">${escapeHtml(c.className)}: ${escapeHtml(c.subject)}</h4>
            ${roomText ? `<p class="text-xs mt-1 ${isHappeningNow ? 'opacity-80' : ''}" style="${isHappeningNow ? '' : 'color: var(--on-surface-variant);'}">Room: ${escapeHtml(roomText)}</p>` : ""}
        </div>
    `;
}

function generateTimetableWidgetHTML() {
    const week = getMondayFirstWeekData();
    const activeIdx = (selectedHomeDayIndex !== null) ? selectedHomeDayIndex : week.todayMonIdx;
    const activeDay = week.days[activeIdx] || week.days[week.todayMonIdx];
    const isTodaySelected = activeIdx === week.todayMonIdx;

    // Build Monday-first 7-day interactive strip
    const dayStripHtml = week.days.map(d => {
        const isSelected = d.index === activeIdx;
        return `
            <button type="button" onclick="selectHomeWeekDay(${d.index})"
                class="flex flex-col items-center justify-center py-1 rounded-2xl cursor-pointer transition-transform active:scale-95"
                aria-label="${d.fullName} ${d.dateNum}">
                <span class="text-[11px] font-medium mb-1" style="color: ${isSelected ? 'var(--primary)' : 'var(--on-surface-variant)'};">${d.short}</span>
                <span class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-semibold tabular-nums"
                    style="${isSelected
                        ? 'background-color: var(--primary); color: var(--on-primary);'
                        : (d.isToday ? 'border: 1px solid var(--primary); color: var(--primary);' : 'color: var(--on-surface);')}">
                    ${d.dateNum}
                </span>
            </button>
        `;
    }).join("");

    // Build Up Next / Selected Day content
    let bodyHtml = "";
    if (isTodaySelected) {
        const now = new Date();
        const nowMins = (now.getHours() * 60) + now.getMinutes();
        const upcomingToday = getClassesForDayName(activeDay.fullName).filter(slot => slot.endMins > nowMins);

        if (upcomingToday.length > 0) {
            const isSingle = upcomingToday.length === 1;
            let seenUpcoming = false;
            const slidesHtml = upcomingToday.map(slot => {
                const isNow = nowMins >= slot.startMins && nowMins <= slot.endMins;
                let badge = "Later Today";
                if (isNow) {
                    badge = "Happening Now";
                } else if (!seenUpcoming) {
                    badge = "Up Next";
                    seenUpcoming = true;
                }
                return renderTimetableSlideCard(slot, badge, isNow, isSingle);
            }).join("");

            bodyHtml = isSingle
                ? slidesHtml
                : `<div class="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scrollbar-hide">${slidesHtml}</div>`;
        } else {
            let currentDay = now.getDay();
            let isWeekend = currentDay === 0 || currentDay === 6;
            bodyHtml = `
                <div onclick="navigate('timetable')" class="p-3.5 rounded-2xl flex items-center justify-between gap-3 cursor-pointer active:opacity-85 transition-opacity" style="background-color: var(--surface-container);">
                    <div class="flex items-center gap-3 min-w-0">
                        <div class="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                                <line x1="16" y1="2" x2="16" y2="6"></line>
                                <line x1="8" y1="2" x2="8" y2="6"></line>
                                <line x1="3" y1="10" x2="21" y2="10"></line>
                            </svg>
                        </div>
                        <div class="min-w-0">
                            <h4 class="text-sm font-semibold" style="color: var(--on-surface);">${isWeekend ? 'Weekend Schedule' : 'No Classes Right Now'}</h4>
                            <p class="text-xs mt-0.5" style="color: var(--on-surface-variant);">${isWeekend ? 'Enjoy your break or study ahead' : 'Tap to manage your timetable'}</p>
                        </div>
                    </div>
                    <span class="text-xs font-semibold shrink-0 px-3 py-1.5 rounded-full" style="background-color: var(--primary); color: var(--on-primary);">
                        View Schedule
                    </span>
                </div>
            `;
        }
    } else {
        const daySlots = getClassesForDayName(activeDay.fullName);
        if (daySlots.length > 0) {
            const isSingle = daySlots.length === 1;
            const slidesHtml = daySlots.map((slot, idx) =>
                renderTimetableSlideCard(slot, `${activeDay.fullName} · ${idx + 1}/${daySlots.length}`, false, isSingle)
            ).join("");

            bodyHtml = isSingle
                ? slidesHtml
                : `<div class="flex gap-2.5 overflow-x-auto snap-x snap-mandatory scrollbar-hide">${slidesHtml}</div>`;
        } else {
            bodyHtml = `
                <div onclick="navigate('timetable')" class="p-3.5 rounded-2xl flex items-center justify-between gap-3 cursor-pointer active:opacity-85 transition-opacity" style="background-color: var(--surface-container);">
                    <div class="flex items-center gap-3 min-w-0">
                        <div class="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0" style="background-color: var(--surface-high); color: var(--on-surface-variant);">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                                <line x1="16" y1="2" x2="16" y2="6"></line>
                                <line x1="8" y1="2" x2="8" y2="6"></line>
                                <line x1="3" y1="10" x2="21" y2="10"></line>
                            </svg>
                        </div>
                        <div class="min-w-0">
                            <h4 class="text-sm font-semibold" style="color: var(--on-surface);">No classes on ${activeDay.fullName}</h4>
                            <p class="text-xs mt-0.5" style="color: var(--on-surface-variant);">Tap to add or edit schedule</p>
                        </div>
                    </div>
                    <span class="text-xs font-semibold shrink-0 px-3 py-1.5 rounded-full" style="background-color: var(--secondary-container); color: var(--on-secondary-container);">
                        Schedule
                    </span>
                </div>
            `;
        }
    }

    return `
        <div class="p-4 my-4" style="background-color: var(--surface-low); border: 1px solid var(--outline-variant); border-radius: 24px;">
            <div class="flex items-center justify-between mb-3">
                <h2 class="text-xs font-semibold uppercase tracking-wider" style="color: var(--on-surface-variant);">This Week</h2>
                <button type="button" onclick="navigate('timetable')" class="text-xs font-semibold cursor-pointer" style="color: var(--primary);">Full timetable</button>
            </div>
            <div class="grid grid-cols-7 gap-1 mb-3">
                ${dayStripHtml}
            </div>
            ${bodyHtml}
        </div>
    `;
}

setInterval(() => {
    if (currentScreen === "home") {
        let container = document.getElementById("home-timetable-container");
        if (container) container.innerHTML = generateTimetableWidgetHTML();
    }
}, 30000);

function buildCgpaMiniBarsHTML(activeProfile) {
    let sems = (activeProfile && Array.isArray(activeProfile.semesters)) ? activeProfile.semesters : [];
    if (sems.length === 0 || typeof calculateProfileCGPA !== "function") {
        return `
            <span class="text-xs font-semibold px-3 py-1.5 rounded-full tabular-nums whitespace-nowrap" style="background-color: var(--surface-container); color: var(--on-surface-variant);">
                No data yet
            </span>
        `;
    }

    const recent = sems.slice(-4);
    const startIdx = Math.max(1, sems.length - recent.length + 1);
    const items = recent.map((sem, idx) => {
        const res = calculateProfileCGPA([sem]);
        const raw = parseFloat(res);
        const isRA = res === "RA";
        const gpa = isNaN(raw) ? 0 : raw;
        return {
            label: `S${startIdx + idx}`,
            gpaText: isRA ? "RA" : (gpa > 0 ? gpa.toFixed(2) : "0.00"),
            pct: isRA ? 20 : (gpa > 0 ? Math.max(20, Math.min(100, Math.round((gpa / 10) * 100))) : 12),
            isLatest: idx === recent.length - 1
        };
    });

    return `
        <div class="flex items-end gap-2 shrink-0">
            ${items.map(bar => `
                <div class="flex flex-col items-center gap-0.5 min-w-[28px]">
                    <span class="text-[9px] font-semibold tabular-nums" style="color: ${bar.isLatest ? 'var(--tertiary)' : 'var(--on-surface-variant)'};">${bar.gpaText}</span>
                    <div class="w-full h-8 flex items-end justify-center">
                        <div class="w-full max-w-[20px] rounded-t-md transition-all"
                            style="height: ${bar.pct}%; background-color: ${bar.isLatest ? 'var(--tertiary)' : 'var(--primary-container)'};">
                        </div>
                    </div>
                    <span class="text-[10px] font-semibold tabular-nums" style="color: ${bar.isLatest ? 'var(--tertiary)' : 'var(--on-surface-variant)'};">${bar.label}</span>
                </div>
            `).join("")}
        </div>
    `;
}

function renderHome() {
    let activeProfile = (typeof currentProfileIndex !== "undefined" && currentProfileIndex !== null && profiles && profiles[currentProfileIndex])
        ? profiles[currentProfileIndex]
        : ((profiles || []).find(p => Array.isArray(p.semesters) && p.semesters.length > 0) || (profiles && profiles[0]) || null);
    let pendingTasks = (assignments || []).filter(a => !a.completed).length;
    let noteCount = (notes || []).length;
    let overallCgpaStr = activeProfile ? calculateProfileCGPA(activeProfile.semesters) : "—";
    let cgpaNum = parseFloat(overallCgpaStr);
    let hasCgpa = !isNaN(cgpaNum);
    let displayName = activeProfile ? escapeHtml(activeProfile.name) : "Student";

    // Animated SVG Progress Ring metrics (r=30 -> C=188.5)
    const ringRadius = 30;
    const ringCircumference = 2 * Math.PI * ringRadius;
    const progressRatio = hasCgpa ? Math.max(0, Math.min(1, cgpaNum / 10)) : 0;
    const ringOffset = ringCircumference * (1 - progressRatio);

    return `
        <!-- 1. Live Greeting -->
        <section class="pt-1 pb-3">
            <p class="text-xs font-medium tabular-nums" style="color: var(--on-surface-variant);">
                ${getFormattedTodayDate()}
            </p>
            <h1 class="text-[22px] font-semibold tracking-tight leading-snug mt-0.5" style="color: var(--on-surface);">
                ${getGreeting()}, ${displayName}
            </h1>
        </section>

        <!-- 2. Academic Standing Card (Signature Element) -->
        <section class="p-5 mb-4" style="background-color: var(--primary-container); color: var(--on-primary-container); border-radius: 24px;">
            <div class="flex items-center gap-4">
                <!-- Animated SVG CGPA Progress Ring -->
                <div onclick="navigate('profiles')" class="relative w-[76px] h-[76px] shrink-0 flex items-center justify-center cursor-pointer active:scale-95 transition-transform">
                    <svg width="76" height="76" viewBox="0 0 76 76" class="-rotate-90">
                        <circle cx="38" cy="38" r="${ringRadius}" fill="none" stroke="var(--ring-track)" stroke-width="6" />
                        <circle cx="38" cy="38" r="${ringRadius}" fill="none" stroke="var(--primary)" stroke-width="6"
                            stroke-linecap="round"
                            stroke-dasharray="${ringCircumference.toFixed(2)}"
                            stroke-dashoffset="${ringOffset.toFixed(2)}"
                            style="transition: stroke-dashoffset 0.8s cubic-bezier(0.2, 0, 0, 1);" />
                    </svg>
                    <div class="absolute inset-0 flex flex-col items-center justify-center">
                        <span class="text-base font-bold tabular-nums leading-none" style="color: var(--on-primary-container);">${overallCgpaStr}</span>
                        <span class="text-[9px] font-semibold uppercase tracking-wider mt-0.5 opacity-75">CGPA</span>
                    </div>
                </div>

                <!-- Standing Info & Stat Chips -->
                <div class="flex-1 min-w-0">
                    <div class="text-xs font-semibold uppercase tracking-wider opacity-75">Academic Standing</div>
                    <div class="text-sm font-semibold mt-0.5">Annamalai University</div>

                    <div class="grid grid-cols-2 gap-2 mt-3">
                        <div onclick="navigate('assignments')" class="px-3 py-2 rounded-2xl cursor-pointer active:opacity-80 transition-opacity" style="background-color: var(--stat-chip-bg);">
                            <div class="text-[11px] font-medium opacity-80">Pending Tasks</div>
                            <div class="text-base font-bold tabular-nums mt-0.5">${pendingTasks}</div>
                        </div>
                        <div onclick="navigate('notes')" class="px-3 py-2 rounded-2xl cursor-pointer active:opacity-80 transition-opacity" style="background-color: var(--stat-chip-bg);">
                            <div class="text-[11px] font-medium opacity-80">My Notes</div>
                            <div class="text-base font-bold tabular-nums mt-0.5">${noteCount}</div>
                        </div>
                    </div>
                </div>
            </div>
        </section>

        <!-- 3. This Week (Up Next + Interactive 7-Day Strip) -->
        <section id="home-timetable-container">
            ${generateTimetableWidgetHTML()}
        </section>

        <!-- 4. Quick Actions (4-Column Tonal Squircle Row) -->
        <section class="my-5">
            <div class="flex items-center justify-between mb-3 px-0.5">
                <h2 class="text-xs font-semibold uppercase tracking-wider" style="color: var(--on-surface-variant);">Quick Actions</h2>
            </div>

            <div class="grid grid-cols-4 gap-2">
                <button onclick="navigate('timetable')" class="flex flex-col items-center text-center py-1.5 rounded-2xl cursor-pointer active:scale-95 transition-transform">
                    <div class="w-12 h-12 rounded-2xl flex items-center justify-center mb-1.5" style="background-color: var(--surface-high); color: var(--on-surface);">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                            <line x1="16" y1="2" x2="16" y2="6"></line>
                            <line x1="8" y1="2" x2="8" y2="6"></line>
                            <line x1="3" y1="10" x2="21" y2="10"></line>
                        </svg>
                    </div>
                    <span class="text-xs font-medium" style="color: var(--on-surface);">Schedule</span>
                </button>

                <button onclick="navigate('pomodoro')" class="flex flex-col items-center text-center py-1.5 rounded-2xl cursor-pointer active:scale-95 transition-transform">
                    <div class="w-12 h-12 rounded-2xl flex items-center justify-center mb-1.5" style="background-color: var(--surface-high); color: var(--on-surface);">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10"></circle>
                            <polyline points="12 6 12 12 16 14"></polyline>
                        </svg>
                    </div>
                    <span class="text-xs font-medium" style="color: var(--on-surface);">Timer</span>
                </button>

                <button onclick="navigate('notes')" class="flex flex-col items-center text-center py-1.5 rounded-2xl cursor-pointer active:scale-95 transition-transform">
                    <div class="w-12 h-12 rounded-2xl flex items-center justify-center mb-1.5" style="background-color: var(--surface-high); color: var(--on-surface);">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                            <polyline points="14 2 14 8 20 8"></polyline>
                            <line x1="16" y1="13" x2="8" y2="13"></line>
                            <line x1="16" y1="17" x2="8" y2="17"></line>
                        </svg>
                    </div>
                    <span class="text-xs font-medium" style="color: var(--on-surface);">Notes</span>
                </button>

                <button onclick="navigate('assignments')" class="flex flex-col items-center text-center py-1.5 rounded-2xl cursor-pointer active:scale-95 transition-transform">
                    <div class="w-12 h-12 rounded-2xl flex items-center justify-center mb-1.5" style="background-color: var(--surface-high); color: var(--on-surface);">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M9 11l3 3L22 4"></path>
                            <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path>
                        </svg>
                    </div>
                    <span class="text-xs font-medium" style="color: var(--on-surface);">Tasks</span>
                </button>
            </div>
        </section>

        <!-- 5. Academics Bento -->
        <section class="my-5">
            <div class="flex items-center justify-between mb-2.5 px-0.5">
                <h2 class="text-xs font-semibold uppercase tracking-wider" style="color: var(--on-surface-variant);">Academics</h2>
                <button onclick="navigate('profiles')" class="text-xs font-semibold px-2 py-1 -mr-2 rounded-full cursor-pointer active:opacity-75" style="color: var(--primary);">
                    Manage profiles
                </button>
            </div>

            <!-- Full-width CGPA Tracker Card with Gold Badge & S1-S4 Mini Bar Chart -->
            <div onclick="navigate('profiles')" class="p-4 mb-3 cursor-pointer active:scale-[0.985] transition-transform"
                style="background-color: var(--surface-low); border: 1px solid var(--outline-variant); border-radius: 24px;">
                <div class="flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                        <div class="m3-icon-box-tertiary">
                            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M22 10v6M2 10l10-5 10 5-10 5z"/>
                                <path d="M6 12v5c3 3 9 3 12 0v-5"/>
                            </svg>
                        </div>
                        <div class="min-w-0">
                            <h4 class="font-semibold text-[15px]" style="color: var(--on-surface);">CGPA Tracker</h4>
                            <p class="text-xs mt-0.5" style="color: var(--on-surface-variant);">Semesters &amp; GPA trend</p>
                        </div>
                    </div>
                    <div class="shrink-0">
                        ${buildCgpaMiniBarsHTML(activeProfile)}
                    </div>
                </div>
            </div>

            <!-- 2-Column Cards: NPTEL Calc & CO-PO Analysis -->
            <div class="grid grid-cols-2 gap-3">
                <div onclick="navigate('nptel-profiles')" class="p-4 cursor-pointer active:scale-[0.985] transition-transform"
                    style="background-color: var(--surface-low); border: 1px solid var(--outline-variant); border-radius: 24px;">
                    <div class="m3-icon-box mb-3">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                            <polyline points="2 17 12 22 22 17"></polyline>
                            <polyline points="2 12 12 17 22 12"></polyline>
                        </svg>
                    </div>
                    <h4 class="font-semibold text-[15px]" style="color: var(--on-surface);">NPTEL Calc</h4>
                    <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Top 8 &amp; 25% internals</p>
                </div>

                <div onclick="navigate('copo')" class="p-4 cursor-pointer active:scale-[0.985] transition-transform"
                    style="background-color: var(--surface-low); border: 1px solid var(--outline-variant); border-radius: 24px;">
                    <div class="m3-icon-box mb-3">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <line x1="18" y1="20" x2="18" y2="10"></line>
                            <line x1="12" y1="20" x2="12" y2="4"></line>
                            <line x1="6" y1="20" x2="6" y2="14"></line>
                        </svg>
                    </div>
                    <h4 class="font-semibold text-[15px]" style="color: var(--on-surface);">CO-PO Analysis</h4>
                    <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Course attainment</p>
                </div>
            </div>
        </section>

        <!-- 6. Tools Grouped List -->
        <section class="my-5">
            <div class="flex items-center justify-between mb-2.5 px-0.5">
                <h2 class="text-xs font-semibold uppercase tracking-wider" style="color: var(--on-surface-variant);">Tools</h2>
            </div>

            <div class="m3-list-group">
                <!-- Goal Setter (Gold Icon Badge) -->
                <button onclick="navigate('target-cgpa')" class="m3-list-item">
                    <div class="m3-icon-box-tertiary">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <circle cx="12" cy="12" r="10"></circle>
                            <circle cx="12" cy="12" r="6"></circle>
                            <circle cx="12" cy="12" r="2"></circle>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h4 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">Goal Setter</h4>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Predict future GPA targets</p>
                    </div>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0" style="color: var(--on-surface-variant);">
                        <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                </button>

                <!-- Quick Calc -->
                <button onclick="navigate('calculator')" class="m3-list-item">
                    <div class="m3-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <rect x="4" y="2" width="16" height="20" rx="2"></rect>
                            <line x1="8" y1="6" x2="16" y2="6"></line>
                            <line x1="8" y1="10" x2="8" y2="10.01"></line>
                            <line x1="12" y1="10" x2="12" y2="10.01"></line>
                            <line x1="16" y1="10" x2="16" y2="10.01"></line>
                            <line x1="8" y1="14" x2="8" y2="14.01"></line>
                            <line x1="12" y1="14" x2="12" y2="14.01"></line>
                            <line x1="16" y1="14" x2="16" y2="14.01"></line>
                            <line x1="8" y1="18" x2="8" y2="18.01"></line>
                            <line x1="12" y1="18" x2="12" y2="18.01"></line>
                            <line x1="16" y1="18" x2="16" y2="18.01"></line>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h4 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">Quick Calc</h4>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">Fast math &amp; calculation history</p>
                    </div>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0" style="color: var(--on-surface-variant);">
                        <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                </button>

                <!-- Scientific Calculator -->
                <button onclick="navigate('scientific-calc')" class="m3-list-item">
                    <div class="m3-icon-box">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                            <path d="M4 19h16"></path>
                            <path d="M4 15l4-8 4 5 4-7 4 10"></path>
                        </svg>
                    </div>
                    <div class="flex-1 min-w-0">
                        <h4 class="text-sm font-semibold leading-snug" style="color: var(--on-surface);">Scientific Calculator</h4>
                        <p class="text-xs mt-0.5 leading-snug" style="color: var(--on-surface-variant);">50-button landscape mode</p>
                    </div>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="shrink-0" style="color: var(--on-surface-variant);">
                        <polyline points="9 18 15 12 9 6"></polyline>
                    </svg>
                </button>
            </div>
        </section>
    `;
}

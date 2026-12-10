// ================= STATE & MIGRATION =================
let appClasses = safeJSONParse("smarthub_app_classes", null);

// Auto-migration: If appClasses is null, check for legacy timetable data
if (!appClasses) {
    let legacyTimetable = safeJSONParse("smarthub_timetable", null);
    appClasses = [];

    if (legacyTimetable && (legacyTimetable.Monday || legacyTimetable.Tuesday)) {
        appClasses.push({
            id: Date.now().toString(),
            name: "My Timetable",
            timetable: legacyTimetable
        });
    }
    localStorage.setItem("smarthub_app_classes", JSON.stringify(appClasses));
}

const DAYS_OF_WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const WEEKDAYS_MON_FRI = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
let currentDayName = DAYS_OF_WEEK[new Date().getDay()];
let selectedTabDay = (currentDayName === "Sunday") ? "Monday" : currentDayName;

let currentSelectedClassId = null;

function getThisWeekSaturdayKey(refDate = new Date()) {
    const d = new Date(refDate.getFullYear(), refDate.getMonth(), refDate.getDate());
    const jsDay = d.getDay(); // 0=Sun..6=Sat
    const monOffset = (jsDay + 6) % 7; // 0=Mon..6=Sun
    d.setDate(d.getDate() - monOffset + 5); // Saturday of this Monday-first week
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
}

function getSaturdayFollowDay() {
    const saved = safeJSONParse("smarthub_sat_override", null);
    if (saved && saved.weekSatDate === getThisWeekSaturdayKey() && WEEKDAYS_MON_FRI.includes(saved.followDay)) {
        return saved.followDay;
    }
    return null;
}

function setSaturdayFollowDay(dayName) {
    if (typeof triggerHaptic === "function") triggerHaptic(10);
    if (dayName && WEEKDAYS_MON_FRI.includes(dayName)) {
        localStorage.setItem("smarthub_sat_override", JSON.stringify({
            weekSatDate: getThisWeekSaturdayKey(),
            followDay: dayName
        }));
        if (typeof showToast === "function") showToast(`This Saturday follows ${dayName}`);
    } else {
        localStorage.removeItem("smarthub_sat_override");
        if (typeof showToast === "function") showToast("Saturday set to custom schedule");
    }
    render();
}

function getEffectiveDayName(dayName) {
    if (dayName === "Saturday") {
        const follow = getSaturdayFollowDay();
        if (follow) return follow;
    }
    return dayName;
}

// ================= UTILITIES =================
function timeToMins(timeStr) {
    if (!timeStr) return 0;
    let [h, m] = timeStr.split(':').map(Number);
    return (h * 60) + m;
}

function formatAMPM(timeStr) {
    if (!timeStr) return "";
    let [h, m] = timeStr.split(':');
    let ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12;
    h = h ? h : 12;
    return `${h}:${m} ${ampm}`;
}

function getGlobalUpNext() {
    let today = getEffectiveDayName(DAYS_OF_WEEK[new Date().getDay()]);
    let result = { current: null, next: null };
    let allTodaysSlots = [];

    appClasses.forEach(cls => {
        if (cls.timetable && cls.timetable[today]) {
            cls.timetable[today].forEach(slot => {
                allTodaysSlots.push({
                    className: cls.name,
                    subject: slot.subject,
                    room: slot.room,
                    start: slot.start,
                    end: slot.end,
                    startMins: timeToMins(slot.start),
                    endMins: timeToMins(slot.end)
                });
            });
        }
    });

    if (allTodaysSlots.length === 0) return result;
    allTodaysSlots.sort((a, b) => a.startMins - b.startMins);

    let now = new Date();
    let currentMins = (now.getHours() * 60) + now.getMinutes();

    for (let i = 0; i < allTodaysSlots.length; i++) {
        let slot = allTodaysSlots[i];
        if (currentMins >= slot.startMins && currentMins <= slot.endMins) {
            result.current = slot;
            if (i + 1 < allTodaysSlots.length) {
                result.next = allTodaysSlots[i + 1];
            }
            break;
        } else if (currentMins < slot.startMins) {
            result.next = slot;
            break;
        }
    }
    return result;
}

function getClassUpNext(cls) {
    let today = DAYS_OF_WEEK[new Date().getDay()];
    let result = { current: null, next: null };
    if (!cls.timetable || !cls.timetable[today]) return result;

    let todaysSlots = [...cls.timetable[today]].sort((a, b) => timeToMins(a.start) - timeToMins(b.start));
    let now = new Date();
    let currentMins = (now.getHours() * 60) + now.getMinutes();

    for (let i = 0; i < todaysSlots.length; i++) {
        let slot = todaysSlots[i];
        let startMins = timeToMins(slot.start), endMins = timeToMins(slot.end);

        if (currentMins >= startMins && currentMins <= endMins) {
            result.current = slot;
            if (i + 1 < todaysSlots.length) result.next = todaysSlots[i + 1];
            break;
        } else if (currentMins < startMins) {
            result.next = slot; break;
        }
    }
    return result;
}

function switchTabDay(day) {
    selectedTabDay = day;
    triggerHaptic(10);
    render();
}

function openClass(id) {
    currentSelectedClassId = id;
    triggerHaptic(10);
    render();
}

function closeClassView() {
    currentSelectedClassId = null;
    render();
}

// ================= RENDER LOGIC =================
function renderTimetable() {
    if (!currentSelectedClassId) {
        return renderClassListView();
    } else {
        return renderClassTimetableView(currentSelectedClassId);
    }
}

// ----- VIEW 1: Class List -----
function renderClassListView() {
    let html = `
        <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-2.5">
                <div class="m3-icon-box">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                        <line x1="16" y1="2" x2="16" y2="6"></line>
                        <line x1="8" y1="2" x2="8" y2="6"></line>
                        <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                </div>
                <div>
                    <h1 class="text-lg font-semibold tracking-tight" style="color: var(--on-surface);">Class Timetables</h1>
                    <p class="text-xs" style="color: var(--on-surface-variant);">Manage schedules &amp; rooms</p>
                </div>
            </div>
            <div class="text-xs px-3 py-1 rounded-full font-semibold tabular-nums" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                ${appClasses.length} ${appClasses.length === 1 ? 'Class' : 'Classes'}
            </div>
        </div>

        <button onclick="showAddClassEntityModal()" class="btn mb-4 w-full">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14M5 12h14"/></svg>
            Create New Class
        </button>

        <div class="space-y-3 mb-4">
    `;

    if (appClasses.length === 0) {
        html += `
            <div class="card text-center py-10" style="border-style: dashed;">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="mx-auto mb-2 opacity-40" style="color: var(--on-surface-variant);">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                    <line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line>
                </svg>
                <p class="font-semibold text-sm" style="color: var(--on-surface);">No classes created yet</p>
                <p class="text-xs mt-1" style="color: var(--on-surface-variant);">Tap above to create your first class timetable</p>
            </div>
        `;
    } else {
        let today = DAYS_OF_WEEK[new Date().getDay()];
        let now = new Date();
        let currentMins = (now.getHours() * 60) + now.getMinutes();

        appClasses.forEach((cls, idx) => {
            let totalSubjects = 0;
            for (let d in cls.timetable) totalSubjects += cls.timetable[d].length;

            let todaysSlots = cls.timetable[today] || [];
            let todaySubjects = todaysSlots.length;
            let upcomingSubjects = todaysSlots.filter(s => timeToMins(s.start) > currentMins).length;

            let upNextData = getClassUpNext(cls);
            let upNextHtml = "";
            if (upNextData.current) {
                upNextHtml = `
                    <div class="mt-3 pt-2.5 flex justify-between items-center text-xs" style="border-top: 1px solid var(--outline-variant);">
                        <span class="font-semibold flex items-center gap-1.5" style="color: var(--primary);">
                            <span class="w-2 h-2 rounded-full animate-pulse" style="background-color: var(--primary);"></span> Happening Now
                        </span>
                        <span class="font-semibold tabular-nums truncate ml-2" style="color: var(--on-surface);">${escapeHtml(upNextData.current.subject)} (${formatAMPM(upNextData.current.start)})</span>
                    </div>`;
            } else if (upNextData.next) {
                upNextHtml = `
                    <div class="mt-3 pt-2.5 flex justify-between items-center text-xs" style="border-top: 1px solid var(--outline-variant);">
                        <span class="font-semibold flex items-center gap-1.5" style="color: var(--primary);">
                            <span class="w-2 h-2 rounded-full" style="background-color: var(--primary);"></span> Up Next
                        </span>
                        <span class="font-semibold tabular-nums truncate ml-2" style="color: var(--on-surface);">${escapeHtml(upNextData.next.subject)} (${formatAMPM(upNextData.next.start)})</span>
                    </div>`;
            }

            html += `
                <div class="card card-interactive p-4 cursor-pointer" onclick="openClass('${cls.id}')">
                    <div class="flex justify-between items-start gap-2">
                        <div class="flex items-center gap-3 min-w-0">
                            <div class="w-11 h-11 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                                ${escapeHtml(cls.name).substring(0, 2).toUpperCase()}
                            </div>
                            <div class="min-w-0">
                                <h3 class="text-base font-semibold truncate" style="color: var(--on-surface);">${escapeHtml(cls.name)}</h3>
                                <div class="flex gap-1.5 mt-1 flex-wrap tabular-nums">
                                    <span class="text-[11px] font-medium px-2 py-0.5 rounded-full" style="background-color: var(--surface-container); color: var(--on-surface-variant);">Total: ${totalSubjects}</span>
                                    <span class="text-[11px] font-semibold px-2 py-0.5 rounded-full" style="background-color: var(--primary-container); color: var(--on-primary-container);">Today: ${todaySubjects}</span>
                                    ${upcomingSubjects > 0 ? `<span class="text-[11px] font-semibold px-2 py-0.5 rounded-full" style="background-color: var(--tertiary-container); color: var(--on-tertiary-container);">Upcoming: ${upcomingSubjects}</span>` : ''}
                                </div>
                            </div>
                        </div>
                        
                        <div class="flex gap-0.5 shrink-0">
                            <button onclick="event.stopPropagation(); showEditClassEntityModal('${cls.id}')" class="m3-icon-btn" style="color: var(--primary);" title="Rename">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                            </button>
                            <button onclick="event.stopPropagation(); deleteClassEntity(${idx})" class="m3-icon-btn text-red-500" title="Delete">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"></path></svg>
                            </button>
                        </div>
                    </div>
                    ${upNextHtml}
                </div>
            `;
        });
    }

    html += `</div>`;
    return html;
}

// ----- VIEW 2: Specific Class Timetable -----
function renderClassTimetableView(classId) {
    let currentClass = appClasses.find(c => c.id === classId);
    if (!currentClass) return renderClassListView();

    let days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    let satFollowDay = selectedTabDay === "Saturday" ? getSaturdayFollowDay() : null;
    let displayDay = satFollowDay || selectedTabDay;
    let isInheritedSat = selectedTabDay === "Saturday" && !!satFollowDay;
    let daySlots = currentClass.timetable[displayDay] || [];
    let classes = [...daySlots].sort((a, b) => timeToMins(a.start) - timeToMins(b.start));

    let html = `
        <!-- Class Detail Header -->
        <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-2.5 min-w-0">
                <div class="w-10 h-10 rounded-2xl flex items-center justify-center font-bold text-sm shrink-0" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                    ${escapeHtml(currentClass.name).substring(0, 2).toUpperCase()}
                </div>
                <div class="min-w-0">
                    <h1 class="text-lg font-semibold tracking-tight truncate" style="color: var(--on-surface);">${escapeHtml(currentClass.name)}</h1>
                    <p class="text-xs" style="color: var(--on-surface-variant);">Class Schedule</p>
                </div>
            </div>
            <div class="text-xs px-3 py-1 rounded-full font-semibold tabular-nums shrink-0" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                ${classes.length} ${classes.length === 1 ? 'Period' : 'Periods'}
            </div>
        </div>
        
        <!-- M3 Day Selector Chips (Mon–Sat) -->
        <div class="grid grid-cols-6 gap-1.5 mb-4">
            ${days.map(day => `
                <button onclick="switchTabDay('${day}')" class="py-2 px-1 rounded-full text-xs font-semibold transition-all text-center whitespace-nowrap cursor-pointer"
                    style="${selectedTabDay === day ? 'background-color: var(--primary); color: var(--on-primary);' : 'background-color: var(--surface-container); color: var(--on-surface-variant); border: 1px solid var(--outline-variant);'}">
                    ${day.substring(0, 3)}
                </button>
            `).join('')}
        </div>

        ${selectedTabDay === "Saturday" ? `
            <div class="card-tonal p-3.5 mb-4">
                <div class="flex items-center justify-between gap-2 mb-2.5">
                    <div>
                        <div class="text-xs font-semibold" style="color: var(--on-surface);">Saturday Day Order</div>
                        <div class="text-[11px]" style="color: var(--on-surface-variant);">For this week only (${getThisWeekSaturdayKey()})</div>
                    </div>
                    ${satFollowDay ? `
                        <button type="button" onclick="setSaturdayFollowDay(null)" class="text-[11px] font-semibold px-2.5 py-1 rounded-full cursor-pointer" style="background-color: var(--surface-low); color: var(--primary);">
                            Clear
                        </button>
                    ` : ''}
                </div>
                <div class="grid grid-cols-6 gap-1.5">
                    <button type="button" onclick="setSaturdayFollowDay(null)" class="py-1.5 px-1 rounded-full text-[11px] font-semibold text-center cursor-pointer"
                        style="${!satFollowDay ? 'background-color: var(--primary); color: var(--on-primary);' : 'background-color: var(--surface-low); color: var(--on-surface-variant);'}">
                        Own
                    </button>
                    ${WEEKDAYS_MON_FRI.map(wd => `
                        <button type="button" onclick="setSaturdayFollowDay('${wd}')" class="py-1.5 px-1 rounded-full text-[11px] font-semibold text-center cursor-pointer"
                            style="${satFollowDay === wd ? 'background-color: var(--tertiary-container); color: var(--on-tertiary-container);' : 'background-color: var(--surface-low); color: var(--on-surface-variant);'}">
                            ${wd.substring(0, 3)}
                        </button>
                    `).join('')}
                </div>
            </div>
        ` : ''}
        
        <div class="space-y-2.5 mb-4">
    `;

    if (classes.length === 0) {
        html += `
            <div class="card text-center py-10" style="border-style: dashed;">
                <p class="font-semibold text-sm" style="color: var(--on-surface);">No periods scheduled for ${isInheritedSat ? satFollowDay : selectedTabDay}</p>
                <p class="text-xs mt-1" style="color: var(--on-surface-variant);">${isInheritedSat ? `Switch to ${satFollowDay} or tap Own to add Saturday slots` : 'Tap below to add a subject slot'}</p>
            </div>
        `;
    } else {
        if (isInheritedSat) {
            html += `
                <div class="px-3.5 py-2 rounded-2xl text-xs font-medium flex items-center justify-between gap-2" style="background-color: var(--tertiary-container); color: var(--on-tertiary-container);">
                    <span>Following <strong>${satFollowDay}</strong>'s timetable for this Saturday</span>
                    <button type="button" onclick="switchTabDay('${satFollowDay}')" class="font-semibold underline shrink-0 cursor-pointer">Edit ${satFollowDay.substring(0, 3)}</button>
                </div>
            `;
        }
        classes.forEach((c, idx) => {
            html += `
                <div class="card p-3.5 flex justify-between items-center">
                    <div class="flex-1 min-w-0 pr-2">
                        <div class="flex items-center gap-2 mb-1 flex-wrap">
                            <span class="text-xs font-semibold tabular-nums" style="color: var(--primary);">${formatAMPM(c.start)} – ${formatAMPM(c.end)}</span>
                            ${c.room ? `<span class="text-[11px] font-medium px-2 py-0.5 rounded-full" style="background-color: var(--surface-container); color: var(--on-surface-variant);">${escapeHtml(c.room)}</span>` : ''}
                        </div>
                        <h3 class="text-sm font-semibold" style="color: var(--on-surface);">${escapeHtml(c.subject)}</h3>
                    </div>
                    ${!isInheritedSat ? `
                        <div class="flex gap-0.5 shrink-0">
                            <button onclick="showEditSlotModal('${classId}', '${selectedTabDay}', ${idx})" class="m3-icon-btn" style="color: var(--primary);" title="Edit">
                                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                            </button>
                            <button onclick="deleteSlot('${classId}', '${selectedTabDay}', ${idx})" class="m3-icon-btn text-red-500" title="Delete">
                                 <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                            </button>
                        </div>
                    ` : ''}
                </div>
            `;
        });
    }

    html += `
        </div>
        <button onclick="showAddSlotModal('${classId}')" class="btn w-full">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14M5 12h14"/></svg>
            Add Period
        </button>
    `;

    return html;
}

// ================= MODALS & ACTIONS =================
function showAddClassEntityModal() {
    showInputModal("Create Class", "e.g., 3rd Year CSE - Section A", "", "Create", (name) => {
        let newClass = {
            id: Date.now().toString(),
            name: name,
            timetable: { Monday: [], Tuesday: [], Wednesday: [], Thursday: [], Friday: [] }
        };
        appClasses.push(newClass);
        localStorage.setItem("smarthub_app_classes", JSON.stringify(appClasses));
        render();
    });
}

function showEditClassEntityModal(classId) {
    let classObj = appClasses.find(c => c.id === classId);
    if (!classObj) return;

    showInputModal("Rename Class", "e.g., 3rd Year CSE", classObj.name, "Update", (newName) => {
        classObj.name = newName;
        localStorage.setItem("smarthub_app_classes", JSON.stringify(appClasses));
        render();
    });
}

function deleteClassEntity(idx) {
    showConfirm("Delete Class?", "This will permanently remove this class and its entire timetable.", "Delete", () => {
        appClasses.splice(idx, 1);
        localStorage.setItem("smarthub_app_classes", JSON.stringify(appClasses));
        render();
    });
}

function showAddSlotModal(classId) {
    let existing = document.getElementById('class-modal');
    if (existing) existing.remove();

    let modal = document.createElement('div');
    modal.id = 'class-modal';
    modal.className = 'sheet-backdrop';

    modal.innerHTML = `
        <div class="sheet-panel">
            <div class="sheet-handle"></div>
            <h3 class="text-base font-semibold mb-4 text-center" style="color: var(--on-surface);">Add Subject to ${selectedTabDay}</h3>
            <div class="space-y-3 mb-5 text-left">
                <div>
                    <label class="text-xs font-medium ml-1 mb-1 block" style="color: var(--on-surface-variant);">Subject Name</label>
                    <input type="text" id="tt-subject" class="input w-full" placeholder="e.g. Operating Systems">
                </div>
                <div>
                    <label class="text-xs font-medium ml-1 mb-1 block" style="color: var(--on-surface-variant);">Room / Hall (Optional)</label>
                    <input type="text" id="tt-room" class="input w-full" placeholder="e.g. LH-204">
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="text-xs font-medium ml-1 mb-1 block" style="color: var(--on-surface-variant);">Start Time</label>
                        <input type="time" id="tt-start" class="input w-full tabular-nums">
                    </div>
                    <div>
                        <label class="text-xs font-medium ml-1 mb-1 block" style="color: var(--on-surface-variant);">End Time</label>
                        <input type="time" id="tt-end" class="input w-full tabular-nums">
                    </div>
                </div>
            </div>
            <div class="flex gap-2.5">
                <button id="tt-cancel" class="btn-secondary flex-1">Cancel</button>
                <button id="tt-save" class="btn flex-1">Save Period</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    requestAnimationFrame(() => modal.classList.add('active', 'show'));

    const close = () => {
        modal.classList.remove('active', 'show');
        setTimeout(() => modal.remove(), 220);
    };

    modal.onclick = (e) => {
        if (e.target === modal) close();
    };

    document.getElementById('tt-cancel').onclick = close;

    document.getElementById('tt-save').onclick = () => {
        let subj = document.getElementById('tt-subject').value.trim();
        let room = document.getElementById('tt-room').value.trim();
        let start = document.getElementById('tt-start').value;
        let end = document.getElementById('tt-end').value;

        if (!subj || !start || !end) return showToast("Please fill Subject and Times");

        let newStartMins = timeToMins(start), newEndMins = timeToMins(end);
        if (newStartMins >= newEndMins) return showToast("End time must be after start time");

        let currentClass = appClasses.find(c => c.id === classId);
        if (!currentClass.timetable[selectedTabDay]) currentClass.timetable[selectedTabDay] = [];

        let hasOverlap = currentClass.timetable[selectedTabDay].some(c => {
            return (newStartMins < timeToMins(c.end)) && (newEndMins > timeToMins(c.start));
        });

        if (hasOverlap) return showToast("Time conflicts with an existing slot!");

        currentClass.timetable[selectedTabDay].push({ subject: subj, room: room, start: start, end: end });
        localStorage.setItem("smarthub_app_classes", JSON.stringify(appClasses));
        close();
        render();
    };
}

function showEditSlotModal(classId, day, idx) {
    let currentClass = appClasses.find(c => c.id === classId);
    let classData = currentClass.timetable[day][idx];

    let existing = document.getElementById('class-modal');
    if (existing) existing.remove();

    let modal = document.createElement('div');
    modal.id = 'class-modal';
    modal.className = 'sheet-backdrop';

    modal.innerHTML = `
        <div class="sheet-panel">
            <div class="sheet-handle"></div>
            <h3 class="text-base font-semibold mb-4 text-center" style="color: var(--on-surface);">Edit Period</h3>
            <div class="space-y-3 mb-5 text-left">
                <div>
                    <label class="text-xs font-medium ml-1 mb-1 block" style="color: var(--on-surface-variant);">Subject Name</label>
                    <input type="text" id="tt-subject" class="input w-full" value="${escapeHtml(classData.subject)}">
                </div>
                <div>
                    <label class="text-xs font-medium ml-1 mb-1 block" style="color: var(--on-surface-variant);">Room / Hall (Optional)</label>
                    <input type="text" id="tt-room" class="input w-full" value="${escapeHtml(classData.room)}">
                </div>
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="text-xs font-medium ml-1 mb-1 block" style="color: var(--on-surface-variant);">Start Time</label>
                        <input type="time" id="tt-start" class="input w-full tabular-nums" value="${classData.start}">
                    </div>
                    <div>
                        <label class="text-xs font-medium ml-1 mb-1 block" style="color: var(--on-surface-variant);">End Time</label>
                        <input type="time" id="tt-end" class="input w-full tabular-nums" value="${classData.end}">
                    </div>
                </div>
            </div>
            <div class="flex gap-2.5">
                <button id="tt-cancel" class="btn-secondary flex-1">Cancel</button>
                <button id="tt-save" class="btn flex-1">Update Period</button>
            </div>
        </div>
    `;

    document.body.appendChild(modal);
    requestAnimationFrame(() => modal.classList.add('active', 'show'));

    const close = () => {
        modal.classList.remove('active', 'show');
        setTimeout(() => modal.remove(), 220);
    };

    modal.onclick = (e) => {
        if (e.target === modal) close();
    };

    document.getElementById('tt-cancel').onclick = close;

    document.getElementById('tt-save').onclick = () => {
        let subj = document.getElementById('tt-subject').value.trim();
        let room = document.getElementById('tt-room').value.trim();
        let start = document.getElementById('tt-start').value;
        let end = document.getElementById('tt-end').value;

        if (!subj || !start || !end) return showToast("Please fill Subject and Times");

        let newStartMins = timeToMins(start), newEndMins = timeToMins(end);
        if (newStartMins >= newEndMins) return showToast("End time must be after start time");

        let hasOverlap = currentClass.timetable[day].some((c, currentIdx) => {
            if (currentIdx === idx) return false;
            return (newStartMins < timeToMins(c.end)) && (newEndMins > timeToMins(c.start));
        });

        if (hasOverlap) return showToast("Time conflicts with an existing slot!");

        currentClass.timetable[day][idx] = { subject: subj, room: room, start: start, end: end };
        localStorage.setItem("smarthub_app_classes", JSON.stringify(appClasses));
        close();
        render();
    };
}

function deleteSlot(classId, day, idx) {
    showConfirm("Remove Period?", "Remove this scheduled slot?", "Remove", () => {
        let currentClass = appClasses.find(c => c.id === classId);
        currentClass.timetable[day].splice(idx, 1);
        localStorage.setItem("smarthub_app_classes", JSON.stringify(appClasses));
        render();
    });
}
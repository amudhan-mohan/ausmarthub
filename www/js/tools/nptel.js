let nptelProfiles = safeJSONParse("smarthub_nptel", []);
let currentNptelIndex = null;

function saveNptel() {
    localStorage.setItem("smarthub_nptel", JSON.stringify(nptelProfiles));
}

function renderNptelProfiles() {
    let html = `
        <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-2.5">
                <div class="m3-icon-box">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline>
                    </svg>
                </div>
                <h1 class="text-xl font-semibold tracking-tight" style="color: var(--on-surface);">NPTEL Courses</h1>
            </div>
            <div class="text-xs px-3 py-1 rounded-full font-semibold tabular-nums" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                ${nptelProfiles.length} ${nptelProfiles.length === 1 ? 'Course' : 'Courses'}
            </div>
        </div>
        
        <div class="space-y-3">
    `;

    if (nptelProfiles.length === 0) {
        html += `
            <div class="card text-center py-10" style="border-style: dashed;">
                <div class="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8">
                        <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon><polyline points="2 17 12 22 22 17"></polyline><polyline points="2 12 12 17 22 12"></polyline>
                    </svg>
                </div>
                <p class="font-semibold text-base" style="color: var(--on-surface);">No NPTEL courses found</p>
                <p class="text-xs mt-1 mb-4" style="color: var(--on-surface-variant);">Create a course to start tracking internal marks.</p>
                <button onclick="createNptelProfile()" class="btn mx-auto">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                        <path d="M12 5v14M5 12h14"/>
                    </svg>
                    Add First Course
                </button>
            </div>
        `;
    } else {
        nptelProfiles.forEach((p, idx) => {
            let valid = (p.assignments || []).filter(score => score !== '').map(Number);
            let avg = valid.length > 0 ? [...valid].sort((a, b) => b - a).slice(0, 8).reduce((a, b) => a + b, 0) / 8 : 0;
            let internal = ((avg * 25) / 100).toFixed(2);

            html += `
                <div class="card card-interactive p-4 flex justify-between items-center gap-3 cursor-pointer" onclick="openNptelProfile(${idx})">
                    <div class="flex items-center gap-3 min-w-0">
                        <div class="w-11 h-11 rounded-full flex items-center justify-center font-semibold text-base shrink-0" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                            ${(p.name || "C").charAt(0).toUpperCase()}
                        </div>
                        <div class="min-w-0">
                            <h3 class="font-semibold text-base leading-snug break-words" style="color: var(--on-surface);">${escapeHtml(p.name)}</h3>
                            <div class="flex items-center gap-2 mt-1 text-xs" style="color: var(--on-surface-variant);">
                                <span class="px-2 py-0.5 rounded-full font-semibold tabular-nums" style="${internal >= 10 ? 'background-color: var(--tertiary-container); color: var(--on-tertiary-container);' : 'background-color: var(--surface-container); color: var(--on-surface);'}">
                                    ${internal}/25
                                </span>
                                <span class="tabular-nums">${valid.length} Entered</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="flex items-center gap-1 shrink-0">
                        <button onclick="event.stopPropagation(); editNptelProfile(${idx})" class="m3-icon-btn" style="color: var(--primary);" title="Edit Course">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </button>
                        
                        <button onclick="event.stopPropagation(); deleteNptelProfile(${idx})" class="m3-icon-btn text-red-500" title="Delete Course">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                        </button>
                    </div>
                </div>
            `;
        });

        html += `
            <button onclick="createNptelProfile()" class="btn mt-2 w-full">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14M5 12h14"/></svg>
                Add New Course
            </button>
        `;
    }

    html += `</div>`;
    return html;
}

function createNptelProfile() {
    showInputModal("Add NPTEL Course", "e.g. Cloud Computing", "", "Create", (name) => {
        nptelProfiles.push({ id: Date.now().toString(), name: name, assignments: Array(12).fill("") });
        saveNptel();
        render();
    });
}

function editNptelProfile(idx) {
    if (!nptelProfiles[idx]) return;
    let currentName = nptelProfiles[idx].name;

    showInputModal(
        "Edit NPTEL Course",
        "e.g. Cloud Computing",
        currentName,
        "Save Changes",
        (newName) => {
            if (newName && newName !== currentName) {
                nptelProfiles[idx].name = newName;
                saveNptel();
                render();
            }
        },
        "book"
    );
}

function openNptelProfile(idx) {
    currentNptelIndex = idx;
    navigate('nptel-calc');
}

function deleteNptelProfile(idx) {
    if (!nptelProfiles[idx]) return;
    showConfirm("Delete Course?", `Are you sure you want to delete ${nptelProfiles[idx].name}?`, "Delete", () => {
        nptelProfiles.splice(idx, 1);
        saveNptel();
        render();
    });
}

function updateNptelScore(idx, value) {
    if (currentNptelIndex === null || !nptelProfiles[currentNptelIndex]) return;
    let profile = nptelProfiles[currentNptelIndex];
    if (!profile.assignments || !Array.isArray(profile.assignments)) {
        profile.assignments = Array(12).fill("");
    }
    if (value === '') {
        profile.assignments[idx] = '';
    } else {
        const num = parseFloat(value);
        if (isNaN(num)) return;
        profile.assignments[idx] = Math.min(100, Math.max(0, num));
    }
    saveNptel();

    const validAssignments = profile.assignments.filter(score => score !== '').map(Number);
    const bestAssignments = [...validAssignments].sort((a, b) => b - a).slice(0, 8);
    const avgAssignmentScore = bestAssignments.length > 0 ? bestAssignments.reduce((a, b) => a + b, 0) / 8 : 0;
    const internalMarks = (avgAssignmentScore * 25) / 100;

    const sumEl = document.getElementById("nptel-internal-summary");
    if (sumEl) sumEl.textContent = internalMarks.toFixed(2);
    const resEl = document.getElementById("nptel-results-container");
    if (resEl) resEl.innerHTML = renderNptelResultsHTML(profile);
}

function resetNptelProfile() {
    if (currentNptelIndex === null || !nptelProfiles[currentNptelIndex]) return;
    showConfirm(
        "Reset Scores?",
        "Are you sure you want to clear all 12 assignment scores? This cannot be undone.",
        "Reset",
        () => {
            nptelProfiles[currentNptelIndex].assignments = Array(12).fill("");
            saveNptel();
            render();
        }
    );
}

function renderNptelCalc() {
    let profile = (currentNptelIndex !== null && nptelProfiles[currentNptelIndex]) ? nptelProfiles[currentNptelIndex] : null;
    if (!profile) {
        if (nptelProfiles.length > 0) {
            currentNptelIndex = 0;
            profile = nptelProfiles[0];
        } else {
            return `
                <div class="card text-center py-10">
                    <h2 class="text-base font-bold mb-2" style="color: var(--on-surface);">No Course Selected</h2>
                    <p class="text-xs mb-4" style="color: var(--on-surface-variant);">Please select an NPTEL course from your course list.</p>
                    <button onclick="navigate('nptel-profiles')" class="btn mx-auto">
                        &larr; View NPTEL Courses
                    </button>
                </div>
            `;
        }
    }

    if (!profile.assignments || !Array.isArray(profile.assignments)) {
        profile.assignments = Array(12).fill("");
    }

    let validAssignments = profile.assignments.filter(score => score !== '').map(Number);
    let bestAssignments = [...validAssignments].sort((a, b) => b - a).slice(0, 8);
    let avgAssignmentScore = bestAssignments.length > 0 ? bestAssignments.reduce((a, b) => a + b, 0) / 8 : 0;
    let internalMarks = (avgAssignmentScore * 25) / 100;
    let isEligible = internalMarks >= 10;

    let html = `
        <!-- Summary Banner -->
        <div class="card-primary-tonal p-5 mb-4">
            <div class="flex items-center justify-between gap-3">
                <div class="min-w-0">
                    <span class="text-[11px] font-semibold uppercase tracking-wider block opacity-80" style="color: var(--primary);">NPTEL Internal Calc</span>
                    <h1 class="text-lg font-bold mt-0.5 leading-snug break-words">${escapeHtml(profile.name)}</h1>
                </div>
                <div class="text-right shrink-0 px-3.5 py-2 rounded-2xl" style="background-color: var(--stat-chip-bg);">
                    <span class="text-[10px] font-semibold uppercase tracking-wider block opacity-75">Internal</span>
                    <span class="text-xl font-bold tabular-nums"><span id="nptel-internal-summary">${internalMarks.toFixed(2)}</span><span class="text-xs opacity-75">/25</span></span>
                </div>
            </div>
        </div>

        <div class="card p-4 mb-4">
            <div class="flex justify-between items-start mb-3 gap-2">
                <div>
                    <h2 class="text-base font-semibold" style="color: var(--on-surface);">Assignment Scores</h2>
                    <p class="text-xs mt-0.5" style="color: var(--on-surface-variant);">Enter scores out of 100. Best 8 are chosen automatically.</p>
                </div>
                
                <button onclick="resetNptelProfile()" class="text-xs font-semibold px-3 py-1.5 rounded-full text-red-500 flex items-center gap-1 shrink-0 cursor-pointer" style="background-color: rgba(220,38,38,0.1);">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 2v6h6"></path><path d="M21 12A9 9 0 0 0 6 5.3L3 8"></path><path d="M21 22v-6h-6"></path><path d="M3 12a9 9 0 0 0 15 6.7l3-2.7"></path></svg>
                    Reset
                </button>
            </div>
            
            <div class="grid grid-cols-3 gap-2.5 mb-3">
                ${profile.assignments.map((score, i) => `
                    <div>
                        <label class="block text-[11px] font-semibold uppercase ml-1 mb-1 tabular-nums" style="color: var(--on-surface-variant);">A${i + 1}</label>
                        <input type="number" min="0" max="100" step="any" inputmode="decimal" class="input w-full text-center nptel-input font-semibold tabular-nums" placeholder="-" value="${score}" 
                            oninput="updateNptelScore(${i}, this.value)"
                            onchange="updateNptelScore(${i}, this.value)">
                    </div>
                `).join('')}
            </div>

            <div class="card-tonal p-3.5 mt-3">
                <div class="text-xs font-semibold mb-1" style="color: var(--primary);">Formula</div>
                <p class="text-xs" style="color: var(--on-surface-variant);">Internal Marks = (Average of Best 8 Assignments &times; 25) &divide; 100</p>
            </div>
        </div>
    `;

    html += `
        <div id="nptel-results-container">
            ${renderNptelResultsHTML(profile)}
        </div>

        <div class="card-tonal p-4 mb-4">
            <h3 class="text-sm font-semibold mb-2 flex items-center gap-2" style="color: var(--primary);">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="16" x2="12" y2="12"/>
                    <line x1="12" y1="8" x2="12.01" y2="8"/>
                </svg>
                About Internal Marks
            </h3>
            <ul class="list-disc list-inside space-y-1 text-xs leading-relaxed" style="color: var(--on-surface-variant);">
                <li>Internal marks contribute 25% to your final NPTEL score</li>
                <li>Best 8 assignment scores out of 12 are considered</li>
                <li>Minimum 10/25 required in internal marks for certificate eligibility</li>
                <li>Assignments include all types: quizzes, programming, essays, etc.</li>
                <li>Each assignment is scored out of 100</li>
                <li><strong style="color: var(--on-surface);">Certificate requires both: Internal Marks ≥10/25 and Theory Exam ≥30/75</strong></li>
            </ul>
        </div>
    `;

    return html;
}

function renderNptelResultsHTML(profile) {
    let validAssignments = (profile.assignments || []).filter(score => score !== '').map(Number);
    if (validAssignments.length === 0) return '';

    let bestAssignments = [...validAssignments].sort((a, b) => b - a).slice(0, 8);
    let avgAssignmentScore = bestAssignments.reduce((a, b) => a + b, 0) / 8;
    let internalMarks = (avgAssignmentScore * 25) / 100;
    let isEligible = internalMarks >= 10;
    let progressPerc = Math.min(100, (internalMarks / 25) * 100);

    let statusText = isEligible ? 'Eligible' : 'Not Eligible';
    let statusMessage = isEligible
        ? 'Your internal marks meet the minimum requirement (≥10/25)'
        : 'You need at least 10/25 in internal marks for certificate eligibility';

    let iconSvg = isEligible
        ? '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22,4 12,14.01 9,11.01"></polyline>'
        : '<circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line>';

    let badgeStyle = isEligible
        ? 'background-color: var(--primary-container); color: var(--on-primary-container);'
        : 'background-color: rgba(220,38,38,0.12); color: #dc2626;';

    return `
        <div class="card p-4 mb-4 space-y-5">
            <div class="flex items-center gap-2">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: var(--primary);"><line x1="12" y1="20" x2="12" y2="10"></line><line x1="18" y1="20" x2="18" y2="4"></line><line x1="6" y1="20" x2="6" y2="16"></line></svg>
                <h2 class="text-base font-semibold" style="color: var(--on-surface);">Internal Marks Calculation</h2>
            </div>

            <!-- Best Assignments Used -->
            <div>
                <h3 class="text-xs font-semibold uppercase tracking-wider mb-2.5" style="color: var(--on-surface-variant);">Best 8 Assignments Used (out of ${validAssignments.length} entered)</h3>
                <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    ${bestAssignments.map((score, index) => `
                        <div class="card-tonal p-2.5 text-center rounded-2xl">
                            <div class="text-[11px]" style="color: var(--on-surface-variant);">Top ${index + 1}</div>
                            <div class="font-bold text-sm tabular-nums mt-0.5" style="color: var(--primary);">${score.toFixed(1)}</div>
                        </div>
                    `).join('')}
                </div>
            </div>

            <!-- Calculation Steps -->
            <div class="card-tonal p-3.5 space-y-2 text-xs">
                <div class="font-semibold mb-1" style="color: var(--on-surface);">Calculation Steps</div>
                <div class="flex justify-between items-center" style="color: var(--on-surface-variant);">
                    <span>Average of Best 8:</span>
                    <span class="font-semibold tabular-nums" style="color: var(--on-surface);">${avgAssignmentScore.toFixed(2)}/100</span>
                </div>
                <div class="flex justify-between items-center" style="color: var(--on-surface-variant);">
                    <span>Weight (25%):</span>
                    <span class="font-semibold tabular-nums" style="color: var(--on-surface);">&times; 0.25</span>
                </div>
                <div class="flex justify-between items-center pt-2" style="border-top: 1px solid var(--outline-variant);">
                    <span class="font-semibold" style="color: var(--on-surface);">Internal Marks:</span>
                    <span class="text-base font-bold tabular-nums" style="color: ${isEligible ? 'var(--primary)' : '#dc2626'};">${internalMarks.toFixed(2)}/25</span>
                </div>
            </div>

            <!-- Eligibility Status -->
            <div class="p-3.5 rounded-2xl" style="${badgeStyle}">
                <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${iconSvg}</svg>
                        <span class="text-sm font-semibold">${statusText}</span>
                    </div>
                    <span class="text-base font-bold tabular-nums">${internalMarks.toFixed(2)}/25</span>
                </div>
                <p class="text-xs mt-1.5 opacity-90">${statusMessage}</p>
            </div>

            <!-- Progress Bar -->
            <div>
                <div class="flex justify-between text-xs mb-1.5" style="color: var(--on-surface-variant);">
                    <span>Internal Marks Progress</span>
                    <span class="font-semibold tabular-nums" style="color: var(--on-surface);">${internalMarks.toFixed(2)}/25</span>
                </div>
                <div class="w-full rounded-full h-3 overflow-hidden" style="background-color: var(--surface-high);">
                    <div class="h-3 rounded-full transition-all duration-300" style="width: ${progressPerc}%; background-color: ${isEligible ? 'var(--primary)' : '#dc2626'};"></div>
                </div>
                <div class="flex justify-between text-[11px] tabular-nums mt-1" style="color: var(--on-surface-variant);">
                    <span>0</span>
                    <span class="font-semibold" style="color: ${isEligible ? 'var(--primary)' : 'var(--on-surface-variant)'};">Minimum: 10</span>
                    <span>25</span>
                </div>
            </div>

            ${isEligible ? `
                <div class="card-tonal p-3.5 space-y-2 text-xs">
                    <div class="font-semibold" style="color: var(--primary);">Next Step: Theory Exam Requirement</div>
                    <p style="color: var(--on-surface-variant);">Since your internal marks are ${internalMarks.toFixed(2)}/25, you have cleared the internal requirement.</p>
                    <ul class="list-disc list-inside space-y-1" style="color: var(--on-surface);">
                        <li><strong>Theory Exam Score &ge; 30/75</strong> (40%)</li>
                        <li><strong>Final Combined Score &ge; 40/100</strong></li>
                    </ul>
                </div>

                <div>
                    <div class="text-xs font-semibold uppercase tracking-wider mb-2.5" style="color: var(--on-surface-variant);">Certificate Criteria</div>
                    <div class="grid grid-cols-2 gap-2">
                        <div class="p-3 rounded-2xl text-center" style="background-color: var(--tertiary-container); color: var(--on-tertiary-container);">
                            <div class="font-bold text-sm tabular-nums">&ge; 90</div>
                            <div class="font-medium text-[11px]">Elite + Gold</div>
                        </div>
                        <div class="card-tonal p-3 rounded-2xl text-center">
                            <div class="font-bold text-sm tabular-nums" style="color: var(--on-surface);">75 - 89</div>
                            <div class="font-medium text-[11px]" style="color: var(--on-surface-variant);">Elite + Silver</div>
                        </div>
                        <div class="p-3 rounded-2xl text-center" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                            <div class="font-bold text-sm tabular-nums">&ge; 60</div>
                            <div class="font-medium text-[11px]">Elite</div>
                        </div>
                        <div class="p-3 rounded-2xl text-center" style="background-color: var(--secondary-container); color: var(--on-secondary-container);">
                            <div class="font-bold text-sm tabular-nums">40 - 59</div>
                            <div class="font-medium text-[11px]">Completed</div>
                        </div>
                    </div>
                </div>
            ` : ''}
        </div>
    `;
}
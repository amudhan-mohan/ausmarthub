// ================= CGPA & PROFILE STATE =================
let existingSemesters = safeJSONParse("semesters", null);
let defaultProfiles = existingSemesters && existingSemesters.length > 0
    ? [{ id: Date.now().toString(), name: "My Profile", semesters: existingSemesters }]
    : [];

let profiles = safeJSONParse("cgpa_profiles", defaultProfiles);

let currentProfileIndex = null; // Stays null until a profile is selected
let semesters = [];
let currentSemester = 0;

// ================= STORAGE =================
function save() {
    if (currentProfileIndex !== null && profiles[currentProfileIndex]) {
        // Sync active semesters back into the selected profile
        profiles[currentProfileIndex].semesters = semesters;
    }
    // Save the entire profiles array
    localStorage.setItem("cgpa_profiles", JSON.stringify(profiles));
}

// ================= PROFILES DASHBOARD =================
function renderProfiles() {
    let html = `
        <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-2.5">
                <div class="m3-icon-box">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>
                    </svg>
                </div>
                <h1 class="text-xl font-semibold tracking-tight" style="color: var(--on-surface);">Student Profiles</h1>
            </div>
            <div class="text-xs px-3 py-1 rounded-full font-semibold tabular-nums" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                ${profiles.length} ${profiles.length === 1 ? 'Profile' : 'Profiles'}
            </div>
        </div>
        
        <div class="space-y-3">
    `;

    if (profiles.length === 0) {
        html += `
            <div class="card text-center py-12" style="border-style: dashed;">
                <div class="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                        <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                </div>
                <h3 class="font-semibold text-base" style="color: var(--on-surface);">No Profiles Yet</h3>
                <p class="text-xs mt-1 mb-5 max-w-xs mx-auto" style="color: var(--on-surface-variant);">Create a student profile to begin tracking semester GPA, calculating CGPA, and visualizing academic trends.</p>
                <button onclick="createProfile()" class="btn mx-auto">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                        <path d="M12 5v14M5 12h14"/>
                    </svg>
                    Create New Profile
                </button>
            </div>
        `;
    } else {
        profiles.forEach((p, idx) => {
            let cgpaDisplay = calculateProfileCGPA(p.semesters);
            let initial = p.name ? p.name.charAt(0).toUpperCase() : "S";

            html += `
                <div class="card card-interactive p-4 flex justify-between items-center gap-3 cursor-pointer" onclick="openProfile(${idx})">
                    <div class="flex items-center gap-3.5 min-w-0">
                        <div class="w-11 h-11 rounded-full flex items-center justify-center font-semibold text-base shrink-0" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                            ${initial}
                        </div>
                        <div class="min-w-0">
                            <h3 class="font-semibold text-base truncate" style="color: var(--on-surface);">${escapeHtml(p.name)}</h3>
                            <div class="flex items-center gap-2 mt-1 text-xs" style="color: var(--on-surface-variant);">
                                <span class="px-2 py-0.5 rounded-full font-semibold tabular-nums" style="${cgpaDisplay === 'RA' ? 'background-color: rgba(220,38,38,0.12); color: #dc2626;' : 'background-color: var(--tertiary-container); color: var(--on-tertiary-container);'}">
                                    CGPA ${cgpaDisplay}
                                </span>
                                <span class="tabular-nums">${p.semesters.length} ${p.semesters.length === 1 ? 'Sem' : 'Sems'}</span>
                            </div>
                        </div>
                    </div>
                    
                    <div class="flex items-center gap-1 shrink-0">
                        <button onclick="event.stopPropagation(); editProfile(${idx})" class="m3-icon-btn" style="color: var(--primary);" title="Edit Profile Name">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                            </svg>
                        </button>
                        
                        <button onclick="event.stopPropagation(); deleteProfile(${idx})" class="m3-icon-btn text-red-500" title="Delete Profile">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>
                </div>
            `;
        });

        html += `
            <button onclick="createProfile()" class="btn mt-4 w-full">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                    <path d="M12 5v14M5 12h14"/>
                </svg>
                Create New Profile
            </button>
        `;
    }

    html += `</div>`;
    return html;
}

// Profile Helper Functions
function calculateProfileCGPA(semestersArray) {
    if (!semestersArray || !Array.isArray(semestersArray) || semestersArray.length === 0) return "-";
    let totalCredits = 0;
    let totalPoints = 0;
    let hasRA = false;

    semestersArray.forEach(sem => {
        if (sem && sem.subjects && Array.isArray(sem.subjects)) {
            sem.subjects.forEach(s => {
                let credit = Number(s.credit) || 0;
                let gp = getGP(s.grade);
                if (s.grade === "RA") hasRA = true;
                totalCredits += credit;
                totalPoints += credit * gp;
            });
        }
    });

    if (totalCredits === 0) return "-";
    if (hasRA) return "RA";
    return (totalPoints / totalCredits).toFixed(2);
}

function openProfile(idx) {
    if (idx < 0 || idx >= profiles.length) return;
    currentProfileIndex = idx;
    semesters = (profiles[idx] && Array.isArray(profiles[idx].semesters)) ? profiles[idx].semesters : [];
    navigate('cgpa');
}

function createProfile() {
    showInputModal(
        "New Student Profile",
        "e.g. Mohan",
        "",
        "Create Profile",
        (name) => {
            profiles.push({
                id: Date.now().toString(),
                name: name,
                semesters: []
            });
            save();
            render();
            showToast(`Profile "${name}" created`);
        }
    );
}

function editProfile(idx) {
    let currentName = profiles[idx].name;

    showInputModal(
        "Edit Profile Name",
        "Enter student's name",
        currentName,
        "Save Changes",
        (newName) => {
            if (newName !== currentName) {
                profiles[idx].name = newName;
                save();
                render();
                showToast("Profile name updated");
            }
        }
    );
}

function deleteProfile(idx) {
    showConfirm(
        "Delete Profile?",
        `Are you sure you want to delete ${profiles[idx].name}'s profile? All semester data will be lost permanently.`,
        "Delete",
        () => {
            let name = profiles[idx].name;
            profiles.splice(idx, 1);
            save();
            render();
            showToast(`Deleted ${name}'s profile`);
        }
    );
}

// ================= CGPA DASHBOARD =================
function renderCGPA() {
    if (currentProfileIndex === null || !profiles[currentProfileIndex]) {
        if (profiles.length > 0) {
            currentProfileIndex = 0;
            semesters = (profiles[0] && Array.isArray(profiles[0].semesters)) ? profiles[0].semesters : [];
        } else {
            return `
                <div class="card text-center py-10">
                    <h2 class="text-base font-bold mb-2" style="color: var(--on-surface);">No Profiles Found</h2>
                    <p class="text-xs mb-4" style="color: var(--on-surface-variant);">Please create a student profile to start tracking CGPA.</p>
                    <button onclick="navigate('profiles')" class="btn mx-auto">
                        &larr; Go to Student Profiles
                    </button>
                </div>
            `;
        }
    }

    let activeSemesters = (semesters && Array.isArray(semesters)) ? semesters : [];
    let totalCredits = 0;
    let totalPoints = 0;
    let hasRA = false;
    let lastSemGPA = "-";

    activeSemesters.forEach((sem, index) => {
        let semCredits = 0;
        let semPoints = 0;
        let semRA = false;

        (sem.subjects || []).forEach(s => {
            let credit = Number(s.credit) || 0;
            let gp = getGP(s.grade);

            if (s.grade === "RA") {
                hasRA = true;
                semRA = true;
            }

            totalCredits += credit;
            totalPoints += credit * gp;

            semCredits += credit;
            semPoints += credit * gp;
        });

        if (index === activeSemesters.length - 1) {
            if (semRA) {
                lastSemGPA = "RA";
            } else if (semCredits === 0 || !sem.subjects || sem.subjects.length === 0) {
                lastSemGPA = "-";
            } else {
                lastSemGPA = (semPoints / semCredits).toFixed(2);
            }
        }
    });

    let cgpa = "-";
    if (hasRA) {
        cgpa = "RA";
    } else if (totalCredits > 0) {
        cgpa = (totalPoints / totalCredits).toFixed(2);
    } else {
        cgpa = "-";
    }

    let classification = "-";
    if (cgpa !== "RA" && cgpa !== "-") {
        let c = Number(cgpa);
        if (c >= 8.25) classification = "First Class with Distinction";
        else if (c >= 6.5) classification = "First Class";
        else if (c >= 5) classification = "Second Class";
        else classification = "Pass";
    }

    let percentage = "-";
    if (cgpa !== "RA" && cgpa !== "-") {
        let calcPerc = (Number(cgpa) - 0.25) * 10;
        percentage = calcPerc > 0 ? calcPerc.toFixed(2) + "%" : "0.00%";
    }

    let currentProfileName = profiles[currentProfileIndex] ? profiles[currentProfileIndex].name : "Student";

    return `
        <!-- Profile Banner (M3 Primary Tonal) -->
        <div class="card-primary-tonal p-5 mb-4">
            <div class="flex items-center justify-between gap-3">
                <div class="min-w-0">
                    <span class="text-[11px] font-semibold uppercase tracking-wider block opacity-80" style="color: var(--primary);">Academic Report</span>
                    <h2 class="text-xl font-bold mt-0.5 truncate">${escapeHtml(currentProfileName)}</h2>
                </div>
                <div class="text-right shrink-0 px-3.5 py-2 rounded-2xl" style="background-color: var(--stat-chip-bg);">
                    <span class="text-[10px] font-semibold uppercase tracking-wider block opacity-75">Overall CGPA</span>
                    <span class="text-2xl font-bold tabular-nums">${cgpa}</span>
                </div>
            </div>
        </div>

        <!-- Metric Grid -->
        <div class="grid grid-cols-2 gap-2.5 mb-4">
            <div class="stat-card">
                <div class="text-xs font-medium" style="color: var(--on-surface-variant);">Semesters</div>
                <div class="text-lg font-bold tabular-nums mt-0.5" style="color: var(--on-surface);">${semesters.length}</div>
            </div>
            <div class="stat-card">
                <div class="text-xs font-medium" style="color: var(--on-surface-variant);">Total Credits</div>
                <div class="text-lg font-bold tabular-nums mt-0.5" style="color: var(--on-surface);">${totalCredits}</div>
            </div>
            <div class="stat-card">
                <div class="text-xs font-medium" style="color: var(--on-surface-variant);">Latest GPA</div>
                <div class="text-lg font-bold tabular-nums mt-0.5" style="color: ${lastSemGPA === 'RA' ? '#dc2626' : 'var(--primary)'};">${lastSemGPA}</div>
            </div>
            <div class="stat-card">
                <div class="text-xs font-medium" style="color: var(--on-surface-variant);">Percentage</div>
                <div class="text-lg font-bold tabular-nums mt-0.5" style="color: var(--on-surface);">${percentage}</div>
            </div>
            <div class="stat-card col-span-2 py-2.5" style="background-color: var(--tertiary-container); color: var(--on-tertiary-container);">
                <div class="text-[11px] font-medium opacity-80">Award Classification</div>
                <div class="text-sm font-semibold mt-0.5">${classification}</div>
            </div>
        </div>

        <!-- Semesters List -->
        <div class="my-4">
            <div class="flex items-center justify-between mb-2.5 px-0.5">
                <h3 class="text-xs font-semibold uppercase tracking-wider" style="color: var(--on-surface-variant);">
                    Semesters (${semesters.length})
                </h3>
                ${semesters.length > 0 ? `
                    <button onclick="createSemester()" class="text-xs font-semibold flex items-center gap-1 active:opacity-75 cursor-pointer" style="color: var(--primary);">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14M5 12h14"/></svg>
                        Add Semester
                    </button>
                ` : ''}
            </div>

            <div class="space-y-2.5">
                ${semesters.length > 0 ? `
                    ${semesters.map((s, i) => {
        let semCreds = 0, semPts = 0, semRA = false;
        (s.subjects || []).forEach(sub => {
            let c = Number(sub.credit) || 0;
            let gp = getGP(sub.grade);
            if (sub.grade === "RA") semRA = true;
            semCreds += c;
            semPts += c * gp;
        });
        let semGpa = (semRA || semCreds === 0) ? (s.subjects.length === 0 ? '-' : 'RA') : (semPts / semCreds).toFixed(2);

        return `
                            <div onclick="openSemester(${i})" class="card card-interactive p-3.5 flex justify-between items-center cursor-pointer">
                                <div class="flex items-center gap-3">
                                    <div class="w-9 h-9 rounded-xl flex items-center justify-center font-semibold text-xs tabular-nums" style="background-color: var(--primary-container); color: var(--on-primary-container);">
                                        S${i + 1}
                                    </div>
                                    <div>
                                        <h4 class="text-sm font-semibold" style="color: var(--on-surface);">Semester ${i + 1}</h4>
                                        <p class="text-xs tabular-nums" style="color: var(--on-surface-variant);">${s.subjects.length} ${s.subjects.length === 1 ? 'subject' : 'subjects'} &bull; ${semCreds} credits</p>
                                    </div>
                                </div>
                                <div class="flex items-center gap-2">
                                    <span class="text-sm font-semibold tabular-nums" style="color: ${semGpa === 'RA' ? '#dc2626' : 'var(--on-surface)'};">
                                        ${semGpa === '-' ? 'No Data' : semGpa + ' GPA'}
                                    </span>
                                    <button onclick="event.stopPropagation(); deleteSemester(${i})" class="m3-icon-btn text-red-500" title="Delete Semester">
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                            <polyline points="3 6 5 6 21 6"></polyline>
                                            <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                                        </svg>
                                    </button>
                                </div>
                            </div>
                        `;
    }).join("")}

                    <button onclick="createSemester()" class="btn w-full mt-3">
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                            <path d="M12 5v14M5 12h14"/>
                        </svg>
                        Add Another Semester
                    </button>
                ` : `
                    <div class="card text-center py-8" style="border-style: dashed;">
                        <p class="text-xs font-semibold" style="color: var(--on-surface);">No semesters added yet.</p>
                        <p class="text-xs mt-0.5 mb-3" style="color: var(--on-surface-variant);">Add your first semester to begin calculating GPA &amp; CGPA.</p>
                        <button onclick="createSemester()" class="btn mx-auto">
                            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14M5 12h14"/></svg>
                            Add Semester 1
                        </button>
                    </div>
                `}
            </div>
        </div>

        <!-- GPA Trend Chart -->
        ${semesters.length > 0 ? `
        <div class="card p-4 my-4">
            <div class="flex items-center justify-between mb-3">
                <h3 class="text-xs font-semibold uppercase tracking-wider flex items-center gap-1.5" style="color: var(--on-surface-variant);">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 3v18h18M18 17V9M12 17V5M6 17v-3"/></svg>
                    GPA Trend
                </h3>
            </div>
            <div class="relative w-full h-52">
                <canvas id="cgpaChart"></canvas>
            </div>
        </div>
        ` : ''}

        <!-- CGPA Formula Card -->
        <div class="card p-4 my-4">
            <h3 class="font-semibold text-xs uppercase tracking-wider mb-2 flex items-center gap-1.5" style="color: var(--on-surface-variant);">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 8v4l3 3"/></svg>
                CGPA Formula
            </h3>
            <div class="card-tonal p-3 rounded-2xl text-xs font-mono font-semibold" style="color: var(--on-surface);">
                CGPA = &Sigma; (Grade Point &times; Credit) / &Sigma; Credits
            </div>
            <p class="text-[11px] mt-2 font-mono tabular-nums" style="color: var(--on-surface-variant);">
                Example: (10&times;4 + 9&times;3 + 8&times;3) / 10 = 9.1
            </p>
        </div>

        <!-- Manual Calculation Guide Section -->
        <div class="card p-4 my-4">
            <h3 class="font-semibold text-sm mb-3 flex items-center gap-2" style="color: var(--on-surface);">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--primary);">
                    <path d="M4 4h16v16H4zM8 8h8M8 12h8M8 16h4"/>
                </svg>
                Manual Calculation Guide
            </h3>
            
            <!-- Semester CGPA -->
            <div class="card-tonal mb-3 p-3.5 rounded-2xl">
                <div class="flex items-center gap-2 mb-2">
                    <span class="font-semibold text-xs" style="color: var(--primary);">Semester CGPA</span>
                </div>
                <div class="text-xs space-y-1.5" style="color: var(--on-surface-variant);">
                    <div class="flex justify-between items-center gap-2 p-2 rounded-xl" style="background-color: var(--surface-low);">
                        <span>Formula:</span>
                        <span class="font-mono font-semibold text-right" style="color: var(--on-surface);">Sum of Credit Points &divide; Sum of Credit Hours</span>
                    </div>
                    <div class="p-2 rounded-xl space-y-0.5" style="background-color: var(--surface-low);">
                        <div>&bull; Credit Points = Grade &times; Credit Hours</div>
                        <div>&bull; Reappear if any subject has RA</div>
                    </div>
                    <div class="p-2 rounded-xl flex justify-between gap-2" style="background-color: var(--surface-low);">
                        <span>Example:</span>
                        <span class="font-mono font-semibold" style="color: var(--on-surface);">4 hrs &times; 10 GP = 40 Pts</span>
                    </div>
                </div>
            </div>
            
            <!-- Overall OGPA -->
            <div class="card-tonal p-3.5 rounded-2xl">
                <div class="flex items-center gap-2 mb-2">
                    <span class="font-semibold text-xs" style="color: var(--tertiary);">Overall OGPA</span>
                </div>
                <div class="text-xs space-y-1.5" style="color: var(--on-surface-variant);">
                    <div class="flex justify-between items-center gap-2 p-2 rounded-xl" style="background-color: var(--surface-low);">
                        <span>Formula:</span>
                        <span class="font-mono font-semibold text-right" style="color: var(--on-surface);">Sum of All CGPAs &divide; Semesters</span>
                    </div>
                    <div class="p-2 rounded-xl space-y-0.5" style="background-color: var(--surface-low);">
                        <div>&bull; Only completed semesters included</div>
                        <div>&bull; Reappear semesters are excluded</div>
                    </div>
                    <div class="p-2 rounded-xl flex justify-between gap-2" style="background-color: var(--surface-low);">
                        <span>Example:</span>
                        <span class="font-mono font-semibold" style="color: var(--on-surface);">(8.5 + 7.8 + 9.2) &divide; 3 = 8.5</span>
                    </div>
                </div>
            </div>
        </div>

        <!-- Credit Hours Strategy Section -->
        <div class="card p-4 my-4">
            <h3 class="font-bold text-sm text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="5"/>
                    <line x1="12" y1="1" x2="12" y2="3"/>
                    <line x1="12" y1="21" x2="12" y2="23"/>
                    <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/>
                    <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
                    <line x1="1" y1="12" x2="3" y2="12"/>
                    <line x1="21" y1="12" x2="23" y2="12"/>
                    <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/>
                    <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
                </svg>
                Credit Hours Strategy
            </h3>
            
            <!-- High Impact -->
            <div class="mb-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20">
                <div class="flex items-center gap-2 mb-2">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#e11d48" stroke-width="2.5">
                        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                    </svg>
                    <span class="font-bold text-xs text-rose-700 dark:text-rose-300">High Impact (4 & 3 credits)</span>
                </div>
                <ul class="list-disc ml-5 text-slate-600 dark:text-slate-300 space-y-1 text-xs">
                    <li>Core theory subjects - Maximum weight on CGPA</li>
                    <li>Focus on getting S/A grades</li>
                    <li>1 point improvement = +0.25 CGPA boost</li>
                </ul>
            </div>
            
            <!-- Medium Impact -->
            <div class="mb-3 p-3 rounded-xl bg-amber-500/10 border border-amber-500/20">
                <div class="flex items-center gap-2 mb-2">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2.5">
                        <circle cx="12" cy="12" r="10"/>
                        <polyline points="12 6 12 12 16 14"/>
                    </svg>
                    <span class="font-bold text-xs text-amber-700 dark:text-amber-300">Medium Impact (2 & 1 credits)</span>
                </div>
                <ul class="list-disc ml-5 text-slate-600 dark:text-slate-300 space-y-1 text-xs">
                    <li>Electives & minor subjects - Moderate weight on CGPA</li>
                    <li>Maintain B+ grades or better</li>
                    <li>Good for consistency</li>
                </ul>
            </div>
            
            <!-- Lab Subjects -->
            <div class="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                <div class="flex items-center gap-2 mb-2">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#059669" stroke-width="2.5">
                        <path d="M20 12H4M12 4v16"/>
                        <rect x="2" y="2" width="20" height="20" rx="4"/>
                    </svg>
                    <span class="font-bold text-xs text-emerald-700 dark:text-emerald-300">Lab Subjects (1.5 credits)</span>
                </div>
                <ul class="list-disc ml-5 text-slate-600 dark:text-slate-300 space-y-1 text-xs">
                    <li>Practical/laboratory courses - Easier to score high grades</li>
                    <li>Perfect for boosting CGPA</li>
                    <li>Aim for S grades consistently</li>
                </ul>
            </div>
        </div>

        <!-- CGPA Growth Strategy -->
        <div class="card p-4 my-4">
            <h3 class="font-semibold text-sm mb-3 flex items-center gap-2" style="color: var(--on-surface);">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="color: var(--primary);">
                    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
                    <polyline points="17 6 23 6 23 12"></polyline>
                </svg>
                CGPA Growth Strategy
            </h3>
            <div class="space-y-2">
                <div class="card-tonal flex items-center justify-between p-3 rounded-2xl">
                    <span class="text-xs font-medium" style="color: var(--on-surface-variant);">Priority 1</span>
                    <span class="font-semibold text-xs" style="color: var(--primary);">4-credit subjects</span>
                </div>
                <div class="card-tonal flex items-center justify-between p-3 rounded-2xl">
                    <span class="text-xs font-medium" style="color: var(--on-surface-variant);">Priority 2</span>
                    <span class="font-semibold text-xs" style="color: var(--primary);">3-credit subjects</span>
                </div>
                <div class="card-tonal flex items-center justify-between p-3 rounded-2xl">
                    <span class="text-xs font-medium" style="color: var(--on-surface-variant);">Priority 3</span>
                    <span class="font-semibold text-xs" style="color: var(--tertiary);">1.5-credit labs</span>
                </div>
                <div class="card-tonal flex items-center justify-between p-3 rounded-2xl">
                    <span class="text-xs font-medium" style="color: var(--on-surface-variant);">Priority 4</span>
                    <span class="font-semibold text-xs" style="color: var(--on-surface);">1 &amp; 2-credit subjects</span>
                </div>
            </div>
        </div>

        <!-- OGPA Growth Strategy -->
        <div class="card p-4 my-4">
            <h3 class="font-bold text-sm text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon>
                </svg>
                OGPA Growth Strategy
            </h3>
            <ul class="list-disc ml-5 text-slate-600 dark:text-slate-300 space-y-1.5 text-xs">
                <li>Consistency across all semesters</li>
                <li>Avoid reappears at all costs</li>
                <li>Early semesters set the base</li>
                <li>Later semesters can recover OGPA</li>
            </ul>
        </div>

        <!-- Quick Impact Calculation -->
        <div class="card p-4 my-4">
            <h3 class="font-bold text-sm text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="12" y1="16" x2="12" y2="12"/>
                    <line x1="12" y1="8" x2="12.01" y2="8"/>
                </svg>
                Quick Impact Calculation
            </h3>
            <div class="space-y-2 text-xs">
                <div class="p-2.5 bg-slate-50 dark:bg-white/5 rounded-xl">
                    <span class="font-bold text-blue-600 dark:text-blue-400">4-credit subject B &rarr; A:</span>
                    <span class="text-slate-600 dark:text-slate-300 font-mono"> +9 points &times; 4 hours = +36 credit points</span>
                </div>
                <div class="p-2.5 bg-slate-50 dark:bg-white/5 rounded-xl">
                    <span class="font-bold text-blue-600 dark:text-blue-400">3-credit subject C &rarr; B:</span>
                    <span class="text-slate-600 dark:text-slate-300 font-mono"> +8 points &times; 3 hours = +24 credit points</span>
                </div>
                <div class="p-2.5 bg-slate-50 dark:bg-white/5 rounded-xl">
                    <span class="font-bold text-emerald-600 dark:text-emerald-400">Perfect lab (1.5 credits):</span>
                    <span class="text-slate-600 dark:text-slate-300 font-mono"> S grade = 15 credit points</span>
                </div>
            </div>
        </div>

        <!-- Your Action Plan -->
        <div class="card p-4 my-4">
            <h3 class="font-bold text-sm text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                    <polyline points="14 2 14 8 20 8"/>
                    <line x1="16" y1="13" x2="8" y2="13"/>
                    <line x1="16" y1="17" x2="8" y2="17"/>
                </svg>
                Your Action Plan
            </h3>
            <ol class="list-decimal ml-5 text-slate-600 dark:text-slate-300 space-y-1.5 text-xs">
                <li>Focus on 4 & 3 credit subjects first</li>
                <li>Aim for S/A grades in labs (easy boost)</li>
                <li>Maintain consistency across all semesters</li>
                <li>Never get reappear (zeros destroy CGPA)</li>
            </ol>
        </div>

        <!-- How to Improve CGPA -->
        <div class="card p-4 my-4">
            <h3 class="font-bold text-sm text-slate-900 dark:text-white mb-3 flex items-center gap-2">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="23 4 23 10 17 10"></polyline>
                    <path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path>
                </svg>
                How to Improve CGPA
            </h3>
            <ul class="list-disc ml-5 text-slate-600 dark:text-slate-300 space-y-1.5 text-xs">
                <li>Focus on high-credit subjects</li>
                <li>Avoid RA (arrear reduces CGPA heavily)</li>
                <li>Target minimum grade A (9 GP)</li>
                <li>Score S in core subjects</li>
                <li>Improve next semester GPA to boost overall CGPA</li>
            </ul>
        </div>
    `;
}

function createSemester() {
    triggerHaptic(10);
    semesters.push({ subjects: [] });
    save();
    render();
    showToast(`Semester ${semesters.length} created`);
}

function openSemester(index) {
    currentSemester = index;
    navigate("semester");
}

function deleteSemester(i) {
    showConfirm(
        `Delete Semester ${i + 1}?`,
        "Are you sure you want to delete this semester and all its subjects?",
        "Delete",
        () => {
            semesters.splice(i, 1);
            save();
            render();
            showToast(`Deleted Semester ${i + 1}`);
        }
    );
}

// ================= CHART RENDERING =================
function renderCGPAChart() {
    let labels = [];
    let data = [];

    semesters.forEach((sem, index) => {
        let totalCredits = 0;
        let totalPoints = 0;
        let hasRA = false;

        sem.subjects.forEach(s => {
            let credit = Number(s.credit) || 0;
            let gp = getGP(s.grade);
            if (s.grade === "RA") hasRA = true;
            totalCredits += credit;
            totalPoints += credit * gp;
        });

        let gpa = (hasRA || totalCredits === 0) ? null : (totalPoints / totalCredits);
        labels.push("Sem " + (index + 1));
        data.push(gpa !== null ? parseFloat(gpa.toFixed(2)) : null);
    });

    let ctx = document.getElementById("cgpaChart");
    if (!ctx) return;

    if (chartInstance) {
        chartInstance.destroy();
        chartInstance = null;
    }

    const cs = getComputedStyle(document.documentElement);
    const primaryColor = cs.getPropertyValue('--primary').trim() || '#005C8F';
    const primaryContainer = cs.getPropertyValue('--primary-container').trim() || '#D1E9FA';
    const chartTextColor = cs.getPropertyValue('--on-surface-variant').trim() || '#41484D';
    const chartGridColor = cs.getPropertyValue('--outline-variant').trim() || '#C1C7CE';
    const surfaceLow = cs.getPropertyValue('--surface-low').trim() || '#FFFFFF';
    const onSurface = cs.getPropertyValue('--on-surface').trim() || '#171C20';

    chartInstance = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Semester GPA',
                data: data,
                tension: 0.35,
                borderColor: primaryColor,
                borderWidth: 2.5,
                pointBackgroundColor: primaryColor,
                pointBorderColor: surfaceLow,
                pointBorderWidth: 2,
                pointRadius: 4,
                pointHoverRadius: 6,
                backgroundColor: isDarkMode ? 'rgba(126, 200, 242, 0.14)' : 'rgba(0, 92, 143, 0.10)',
                fill: true
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: onSurface,
                    titleColor: surfaceLow,
                    bodyColor: surfaceLow,
                    titleFont: { family: 'Roboto', size: 12 },
                    bodyFont: { family: 'Roboto', size: 12 },
                    padding: 10,
                    cornerRadius: 12
                }
            },
            scales: {
                x: {
                    grid: { color: chartGridColor + '44' },
                    ticks: { color: chartTextColor, font: { family: 'Roboto', size: 11 } }
                },
                y: {
                    min: 0,
                    max: 10,
                    grid: { color: chartGridColor + '44' },
                    ticks: { color: chartTextColor, font: { family: 'Roboto', size: 11 }, stepSize: 2 }
                }
            }
        }
    });
}

// ================= SEMESTER DETAILS =================
function renderSemester() {
    let sem = (semesters && semesters[currentSemester]) ? semesters[currentSemester] : { subjects: [] };
    let subjectsList = (sem && Array.isArray(sem.subjects)) ? sem.subjects : [];

    let totalCredits = 0;
    let totalPoints = 0;
    let hasRA = false;

    subjectsList.forEach(s => {
        let credit = Number(s.credit) || 0;
        let gp = getGP(s.grade);
        if (s.grade === "RA") hasRA = true;
        totalCredits += credit;
        totalPoints += credit * gp;
    });

    let gpa = hasRA ? 'RA' : (totalCredits === 0 ? '-' : (totalPoints / totalCredits).toFixed(2));

    return `
        <!-- Semester Overview Card (M3 Primary Tonal) -->
        <div class="card-primary-tonal p-5 mb-4">
            <div class="flex items-center justify-between gap-3">
                <div>
                    <span class="text-[11px] font-semibold uppercase tracking-wider block opacity-80" style="color: var(--primary);">Semester Configuration</span>
                    <h2 class="text-xl font-bold mt-0.5">Semester ${currentSemester + 1}</h2>
                </div>
                <div class="text-right shrink-0 px-3.5 py-2 rounded-2xl" style="background-color: var(--stat-chip-bg);">
                    <span class="text-[10px] font-semibold uppercase tracking-wider block opacity-75">Semester GPA</span>
                    <span id="semester-gpa-value" class="text-2xl font-bold tabular-nums">${gpa}</span>
                </div>
            </div>
            
            <div class="flex gap-4 mt-3 pt-3 text-xs font-medium opacity-85" style="border-top: 1px solid var(--ring-track);">
                <span class="tabular-nums">Total Subjects: <strong>${sem.subjects.length}</strong></span>
                <span>&bull;</span>
                <span class="tabular-nums">Total Credits: <strong id="semester-total-credits">${totalCredits}</strong></span>
            </div>
        </div>

        <div id="semester-ra-banner" class="${hasRA ? '' : 'hidden'} mb-4 p-3.5 rounded-2xl flex items-center gap-2.5 text-xs font-semibold text-red-600 dark:text-red-400" style="background-color: rgba(220,38,38,0.1); border: 1px solid rgba(220,38,38,0.25);">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="shrink-0"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="8" x2="12" y2="12"></line><line x1="12" y1="16" x2="12.01" y2="16"></line></svg>
            <span>Reappear (RA) detected. Clear all arrears to compute semester GPA.</span>
        </div>

        <!-- Subjects List -->
        <div class="space-y-3 mb-4">
            ${sem.subjects.map((sub, i) => `
                <div class="card p-4">
                    <div class="flex justify-between items-center mb-3">
                        <span class="text-xs font-semibold tabular-nums px-2.5 py-0.5 rounded-full" style="background-color: var(--surface-container); color: var(--on-surface-variant);">#${i + 1} Subject</span>
                        <button onclick="deleteSubject(${i})" class="m3-icon-btn text-red-500" title="Delete Subject">
                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="3 6 5 6 21 6"></polyline>
                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path>
                            </svg>
                        </button>
                    </div>

                    <div class="space-y-3">
                        <div>
                            <label class="block text-xs font-medium mb-1 ml-0.5" style="color: var(--on-surface-variant);">Subject Name</label>
                            <input class="input w-full" placeholder="e.g. Operating Systems" value="${escapeHtml(sub.name)}" onchange="updateSubject(${i}, 'name', this.value)">
                        </div>

                        <div class="grid grid-cols-2 gap-3">
                            <div>
                                <label class="block text-xs font-medium mb-1 ml-0.5" style="color: var(--on-surface-variant);">Credits</label>
                                <input type="number" step="any" class="input w-full tabular-nums font-semibold" min="0" max="20" placeholder="e.g. 4" value="${sub.credit}" onchange="updateSubject(${i}, 'credit', this.value)">
                            </div>
                            <div>
                                <label class="block text-xs font-medium mb-1 ml-0.5" style="color: var(--on-surface-variant);">Grade</label>
                                <select class="input w-full font-semibold" onchange="updateSubject(${i}, 'grade', this.value)">
                                    ${["S", "A", "B", "C", "D", "E", "RA"].map(g => `<option ${g === sub.grade ? 'selected' : ''} class="${g === 'RA' ? 'text-red-500 font-bold' : ''}">${g}</option>`).join("")}
                                </select>
                            </div>
                        </div>

                        <div id="sub-impact-${i}" class="pt-2.5 ${sub.name ? '' : 'hidden'}" style="border-top: 1px solid var(--outline-variant);">
                            ${getGradeImpact(sub.credit, sub.grade)}
                        </div>
                    </div>
                </div>
            `).join("")}

            ${sem.subjects.length === 0 ? `
                <div class="card text-center py-10" style="border-style: dashed;">
                    <p class="text-xs font-semibold" style="color: var(--on-surface);">No subjects added yet.</p>
                    <p class="text-xs mt-0.5" style="color: var(--on-surface-variant);">Tap below to add your first subject.</p>
                </div>
            ` : ''}
        </div>

        <button onclick="addSubject()" class="btn w-full">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M12 5v14M5 12h14"/></svg>
            Add Subject
        </button>
    `;
}

function getGradeImpact(credits, grade) {
    const points = getGP(grade);
    const totalPoints = (Number(credits) || 0) * points;

    if (grade === "RA") {
        return `
            <div class="flex items-center gap-1.5 text-xs text-red-600 dark:text-red-400 font-semibold">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                <span>Reappear &bull; 0 Credit Points (Reduces CGPA)</span>
            </div>
        `;
    }
    return `
        <div class="flex items-center justify-between text-xs" style="color: var(--on-surface-variant);">
            <span>Grade Points: <strong class="tabular-nums" style="color: var(--on-surface);">${points} GP</strong></span>
            <span>Total Points: <strong class="tabular-nums" style="color: var(--primary);">+${totalPoints} Pts</strong></span>
        </div>
    `;
}

function addSubject() {
    triggerHaptic(10);
    semesters[currentSemester].subjects.push({
        name: "",
        credit: 4,
        grade: "S"
    });
    save();
    render();
}

function updateSemesterSummaryUI() {
    let sem = (semesters && semesters[currentSemester]) ? semesters[currentSemester] : { subjects: [] };
    let subjectsList = (sem && Array.isArray(sem.subjects)) ? sem.subjects : [];
    let totalCredits = 0;
    let totalPoints = 0;
    let hasRA = false;

    subjectsList.forEach(s => {
        let credit = Number(s.credit) || 0;
        let gp = getGP(s.grade);
        if (s.grade === "RA") hasRA = true;
        totalCredits += credit;
        totalPoints += credit * gp;
    });

    let gpa = hasRA ? 'RA' : (totalCredits === 0 ? '-' : (totalPoints / totalCredits).toFixed(2));
    const gpaEl = document.getElementById("semester-gpa-value");
    const credEl = document.getElementById("semester-total-credits");
    const raEl = document.getElementById("semester-ra-banner");
    if (gpaEl) gpaEl.textContent = gpa;
    if (credEl) credEl.textContent = totalCredits;
    if (raEl) raEl.classList.toggle("hidden", !hasRA);
}

function updateSubject(i, key, val) {
    if (val === "") {
        semesters[currentSemester].subjects[i][key] = "";
    } else {
        if (key === "credit") {
            val = Number(val);
            if (isNaN(val) || val < 0) return;
        }
        semesters[currentSemester].subjects[i][key] = val;
    }
    save();
    updateSemesterSummaryUI();
    const sub = semesters[currentSemester].subjects[i];
    const impactEl = document.getElementById(`sub-impact-${i}`);
    if (impactEl && sub) {
        impactEl.classList.toggle("hidden", !sub.name);
        impactEl.innerHTML = getGradeImpact(sub.credit, sub.grade);
    }
}

let renderTimer;
function smartRender() {
    clearTimeout(renderTimer);
    updateSemesterSummaryUI();
}

function deleteSubject(i) {
    triggerHaptic(10);
    semesters[currentSemester].subjects.splice(i, 1);
    save();
    render();
}

// ================= TARGET CGPA CALCULATOR =================
function renderTargetCGPA() {
    let currentSems = semesters ? semesters.length : 0;
    let currentCgpaVal = calculateProfileCGPA(semesters);
    if (currentCgpaVal === "-" || currentCgpaVal === "RA") currentCgpaVal = "";

    return `
        <div class="card p-5 mb-4">
            <div class="flex items-center gap-3 mb-4">
                <div class="m3-icon-box-tertiary">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle>
                    </svg>
                </div>
                <div>
                    <h2 class="text-base font-semibold" style="color: var(--on-surface);">Goal Setter</h2>
                    <p class="text-xs" style="color: var(--on-surface-variant);">Calculate required GPA for future semesters</p>
                </div>
            </div>

            <div class="space-y-3.5 mt-4">
                <div>
                    <label class="block text-xs font-medium mb-1 ml-0.5" style="color: var(--on-surface-variant);">Total Course Semesters</label>
                    <input type="number" id="tc-total-sems" class="input w-full tabular-nums font-semibold" value="8">
                </div>
                
                <div class="grid grid-cols-2 gap-3">
                    <div>
                        <label class="block text-xs font-medium mb-1 ml-0.5" style="color: var(--on-surface-variant);">Completed Sems</label>
                        <input type="number" id="tc-completed-sems" class="input w-full tabular-nums font-semibold" value="${currentSems}">
                    </div>
                    <div>
                        <label class="block text-xs font-medium mb-1 ml-0.5" style="color: var(--on-surface-variant);">Current CGPA</label>
                        <input type="number" step="0.01" id="tc-current-cgpa" class="input w-full tabular-nums font-semibold" value="${currentCgpaVal}" placeholder="e.g. 7.5">
                    </div>
                </div>

                <div>
                    <label class="block text-xs font-semibold mb-1 ml-0.5" style="color: var(--primary);">Your Target CGPA</label>
                    <input type="number" step="0.01" id="tc-target-cgpa" class="input w-full tabular-nums font-bold text-lg" style="border-color: var(--primary); background-color: var(--surface-container);" placeholder="e.g. 8.5">
                </div>
            </div>

            <button onclick="calculateTarget()" class="btn mt-5 w-full">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                Calculate Required GPA
            </button>
        </div>

        <div id="tc-result-card" class="card hidden text-center transition-all duration-300 p-5"></div>
    `;
}

function calculateTarget() {
    triggerHaptic(12);
    const totalSems = parseFloat(document.getElementById('tc-total-sems').value);
    const compSems = parseFloat(document.getElementById('tc-completed-sems').value);
    const currentCgpa = parseFloat(document.getElementById('tc-current-cgpa').value);
    const targetCgpa = parseFloat(document.getElementById('tc-target-cgpa').value);
    const resultCard = document.getElementById('tc-result-card');

    if (!totalSems || isNaN(compSems) || isNaN(currentCgpa) || isNaN(targetCgpa)) {
        showToast("Please fill in all fields correctly.");
        return;
    }

    if (compSems >= totalSems) {
        showToast("Completed semesters must be less than total semesters.");
        return;
    }

    const remainingSems = totalSems - compSems;
    // Core Formula preserved exactly
    const requiredGpa = ((targetCgpa * totalSems) - (currentCgpa * compSems)) / remainingSems;

    resultCard.classList.remove('hidden');

    if (requiredGpa > 10) {
        resultCard.innerHTML = `
            <div class="w-12 h-12 rounded-full bg-red-500/10 text-red-500 flex items-center justify-center mx-auto mb-2">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"></circle><line x1="15" y1="9" x2="9" y2="15"></line><line x1="9" y1="9" x2="15" y2="15"></line></svg>
            </div>
            <h3 class="text-base font-extrabold text-slate-900 dark:text-white">Target Out of Reach</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                You need an average of <strong class="text-red-500 font-mono text-sm">${requiredGpa.toFixed(2)} GPA</strong> across your remaining ${remainingSems} ${remainingSems === 1 ? 'semester' : 'semesters'}. Since the max scale is 10.0, consider slightly adjusting your target.
            </p>
        `;
    } else if (requiredGpa <= currentCgpa) {
        resultCard.innerHTML = `
            <div class="w-12 h-12 rounded-full bg-green-500/10 text-green-500 flex items-center justify-center mx-auto mb-2">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path><polyline points="22 4 12 14.01 9 11.01"></polyline></svg>
            </div>
            <h3 class="text-base font-extrabold text-slate-900 dark:text-white">Target Well on Track!</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                Maintain an average of <strong class="text-green-600 dark:text-green-400 font-mono text-sm">${requiredGpa.toFixed(2)} GPA</strong> across your next ${remainingSems} ${remainingSems === 1 ? 'semester' : 'semesters'} to secure your goal of ${targetCgpa} CGPA.
            </p>
        `;
    } else {
        resultCard.innerHTML = `
            <div class="w-12 h-12 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto mb-2">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline><polyline points="17 6 23 6 23 12"></polyline></svg>
            </div>
            <h3 class="text-base font-extrabold text-slate-900 dark:text-white">Goal Strategy Ready!</h3>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-1.5 leading-relaxed">
                To achieve <strong class="text-purple-600 dark:text-purple-400 font-mono">${targetCgpa} CGPA</strong>, you need to average <strong class="text-purple-600 dark:text-purple-400 font-mono text-sm">${requiredGpa.toFixed(2)} GPA</strong> in your remaining ${remainingSems} ${remainingSems === 1 ? 'semester' : 'semesters'}.
            </p>
        `;
    }
}
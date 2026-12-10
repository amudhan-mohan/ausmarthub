// ================= NOTES STATE =================
let notes = safeJSONParse("smarthub_notes", []);
let currentNoteIndex = null;
let notesViewMode = localStorage.getItem("smarthub_notes_view") || "card";
let notesSearchQuery = "";

// Undo/Redo & Extras State
let noteHistory = [];
let historyStep = -1;
let isUndoing = false;

// Helper: Calculate Words & Characters
function getNoteStats(text) {
    if (!text) return { words: 0, chars: 0 };
    const chars = text.length;
    const words = text.trim() === "" ? 0 : text.trim().split(/\s+/).length;
    return { words, chars };
}

// Helper: Update Live Stats
function updateNoteStats(text) {
    let statsEl = document.getElementById('note-stats');
    if (statsEl) {
        let stats = getNoteStats(text);
        statsEl.innerText = `${stats.words} words • ${stats.chars} chars`;
    }
}

function setNotesViewMode(mode) {
    notesViewMode = mode;
    localStorage.setItem("smarthub_notes_view", mode);
    render();
}

function cleanEmptyNotes() {
    notes = notes.filter(n => (n.title && n.title.trim().length > 0) || (n.body && n.body.trim().length > 0));
    saveNotes();
}

function saveNotes() {
    localStorage.setItem("smarthub_notes", JSON.stringify(notes));
}

function filterNotes(query) {
    notesSearchQuery = (query || "").toLowerCase();
    const container = document.getElementById('notes-grid-container');
    if (container) {
        container.innerHTML = renderNotesGridItems();
    }
}

function renderNotesGridItems() {
    let filtered = notes.filter(n => {
        if (!notesSearchQuery) return true;
        return (n.title && n.title.toLowerCase().includes(notesSearchQuery)) ||
            (n.body && n.body.toLowerCase().includes(notesSearchQuery));
    });

    if (filtered.length === 0) {
        return `
            <div class="${notesViewMode === 'card' ? 'col-span-2' : 'w-full'} card text-center py-10" style="border-style: dashed;">
                <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="mx-auto mb-2 opacity-40" style="color: var(--on-surface-variant);">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg>
                <p class="font-semibold text-sm" style="color: var(--on-surface);">${notesSearchQuery ? 'No matching notes found' : 'No notes yet'}</p>
                <p class="text-xs mt-1" style="color: var(--on-surface-variant);">${notesSearchQuery ? 'Try a different search keyword' : 'Tap + below to create your first note'}</p>
            </div>
        `;
    }

    let createOpts = { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' };
    let html = "";

    filtered.forEach((note) => {
        let realIndex = notes.indexOf(note);
        let createdDate = new Date(note.createdAt || note.updatedAt || Date.now()).toLocaleDateString(undefined, createOpts);
        let updatedDate = new Date(note.updatedAt || Date.now()).toLocaleDateString(undefined, createOpts);
        let stats = getNoteStats(note.body);

        if (notesViewMode === 'card') {
            html += `
                <div onclick="openNote(${realIndex})" class="card card-interactive flex flex-col cursor-pointer h-44 overflow-hidden relative p-3.5">
                    <div class="flex justify-between items-start gap-1 mb-1">
                        <h3 class="font-semibold text-sm leading-snug break-words flex-1" style="color: var(--on-surface);">${escapeHtml(note.title) || "Untitled Note"}</h3>
                        <button onclick="event.stopPropagation(); deleteNote(${realIndex})" class="text-red-500 p-1 -mr-1 -mt-1 transition cursor-pointer" title="Delete">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"></path></svg>
                        </button>
                    </div>
                    <p class="text-xs line-clamp-3 flex-1 whitespace-pre-wrap leading-relaxed" style="color: var(--on-surface-variant);">${escapeHtml(note.body) || "..."}</p>
                    
                    <div class="flex justify-between items-center mt-2 pt-2 text-[10px] tabular-nums" style="border-top: 1px solid var(--outline-variant); color: var(--on-surface-variant);">
                        <span>${createdDate}</span>
                        <span class="font-semibold" style="color: var(--primary);">${stats.words}w</span>
                    </div>
                </div>
            `;
        } else {
            html += `
                <div onclick="openNote(${realIndex})" class="card card-interactive flex flex-col cursor-pointer p-4">
                    <div class="flex justify-between items-start mb-1.5">
                        <h3 class="font-semibold text-base leading-snug break-words flex-1 pr-2" style="color: var(--on-surface);">${escapeHtml(note.title) || "Untitled Note"}</h3>
                        <button onclick="event.stopPropagation(); deleteNote(${realIndex})" class="text-red-500 p-1 -mr-1 -mt-1 transition cursor-pointer" title="Delete">
                            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"></path></svg>
                        </button>
                    </div>
                    <p class="text-xs line-clamp-2 mb-3 leading-relaxed" style="color: var(--on-surface-variant);">${escapeHtml(note.body) || "..."}</p>
                    
                    <div class="flex justify-between items-center pt-2.5 text-[11px] font-medium tabular-nums" style="border-top: 1px solid var(--outline-variant); color: var(--on-surface-variant);">
                        <span>Created: ${createdDate}</span>
                        <span class="font-semibold" style="color: var(--primary);">Updated: ${updatedDate}</span>
                    </div>
                </div>
            `;
        }
    });

    return html;
}

function renderNotesList() {
    cleanEmptyNotes();
    notes.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
    saveNotes();

    return `
        <!-- Notes App Bar -->
        <div class="flex items-center justify-between mb-3.5">
            <div class="flex items-center gap-2.5">
                <div class="m3-icon-box">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line>
                    </svg>
                </div>
                <h1 class="text-xl font-semibold tracking-tight" style="color: var(--on-surface);">My Notes</h1>
            </div>
            
            <!-- View Mode Toggles -->
            <div class="flex gap-1 p-1 rounded-full" style="background-color: var(--surface-container); border: 1px solid var(--outline-variant);">
                <button onclick="setNotesViewMode('card')" class="p-1.5 rounded-full transition cursor-pointer" style="${notesViewMode === 'card' ? 'background-color: var(--primary); color: var(--on-primary);' : 'color: var(--on-surface-variant);'}" title="Grid View">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="3" width="7" height="7" rx="1.5"></rect><rect x="14" y="14" width="7" height="7" rx="1.5"></rect><rect x="3" y="14" width="7" height="7" rx="1.5"></rect></svg>
                </button>
                <button onclick="setNotesViewMode('list')" class="p-1.5 rounded-full transition cursor-pointer" style="${notesViewMode === 'list' ? 'background-color: var(--primary); color: var(--on-primary);' : 'color: var(--on-surface-variant);'}" title="List View">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="4" y1="6" x2="20" y2="6"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="18" x2="20" y2="18"></line></svg>
                </button>
            </div>
        </div>

        <!-- M3 Pill Search Bar -->
        <div class="relative mb-4">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" style="color: var(--on-surface-variant);">
                <circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line>
            </svg>
            <input type="search" value="${escapeHtml(notesSearchQuery)}" oninput="filterNotes(this.value)" placeholder="Search your notes…"
                class="w-full pl-10 pr-4 py-2.5 rounded-full text-sm outline-none"
                style="background-color: var(--surface-container); color: var(--on-surface); border: 1px solid var(--outline-variant);">
        </div>

        <!-- Dynamic Grid Container -->
        <div id="notes-grid-container" class="${notesViewMode === 'card' ? 'grid grid-cols-2 gap-3' : 'flex flex-col gap-3'} pb-20">
            ${renderNotesGridItems()}
        </div>

        <!-- M3 Floating Action Button (FAB) -->
        <button onclick="createNewNote()" aria-label="Create New Note"
            class="fixed right-5 bottom-24 z-30 w-14 h-14 rounded-2xl flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            style="background-color: var(--primary-container); color: var(--on-primary-container); box-shadow: 0 4px 12px rgba(0, 0, 0, 0.16);">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <path d="M12 5v14M5 12h14"/>
            </svg>
        </button>
    `;
}

function renderNoteEditor() {
    let note = (currentNoteIndex !== null && notes[currentNoteIndex]) ? notes[currentNoteIndex] : null;
    if (!note) {
        return `
            <div class="card text-center py-10">
                <h2 class="text-base font-semibold mb-2" style="color: var(--on-surface);">No Note Selected</h2>
                <p class="text-xs mb-4" style="color: var(--on-surface-variant);">Please select or create a note from your notes list.</p>
                <button onclick="navigate('notes')" class="btn mx-auto">
                    &larr; Back to My Notes
                </button>
            </div>
        `;
    }
    let stats = getNoteStats(note.body);

    setTimeout(() => {
        noteHistory = [JSON.stringify({ title: note.title, body: note.body })];
        historyStep = 0;
        updateHistoryButtons();
    }, 50);

    return `
        <div class="flex flex-col h-[calc(100vh-125px)]">
            <!-- Top Editor Navigation & Distraction-Free M3 Toolbar -->
            <div class="flex items-center justify-between mb-3 px-0.5">
                <div class="text-xs font-semibold uppercase tracking-wider" style="color: var(--on-surface-variant);">
                    Editor
                </div>
                
                <div class="flex gap-1 items-center p-1 rounded-full" style="background-color: var(--surface-container); border: 1px solid var(--outline-variant);">
                    <button id="btn-undo" onclick="handleUndo()" class="p-1.5 disabled:opacity-30 rounded-full transition cursor-pointer" style="color: var(--on-surface-variant);" title="Undo">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7v6h6"></path><path d="M21 17a9 9 0 00-9-9 9 9 0 00-6 2.3L3 13"></path></svg>
                    </button>
                    <button id="btn-redo" onclick="handleRedo()" class="p-1.5 disabled:opacity-30 rounded-full transition cursor-pointer" style="color: var(--on-surface-variant);" title="Redo">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 7v6h-6"></path><path d="M3 17a9 9 0 019-9 9 9 0 016 2.3l3 2.7"></path></svg>
                    </button>
                    <div class="w-px h-4 mx-0.5" style="background-color: var(--outline-variant);"></div>
                    <button onclick="copyCurrentNote()" class="p-1.5 rounded-full transition cursor-pointer" style="color: var(--primary);" title="Copy Note">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"></path></svg>
                    </button>
                </div>
            </div>

            <!-- Editor Card Surface -->
            <div id="note-editor-card" class="flex flex-col flex-1 card p-4">
                
                <input type="text" id="note-title" placeholder="Title" value="${escapeHtml(note.title)}" 
                    oninput="autoSaveNote(true)"
                    class="w-full text-lg font-semibold bg-transparent outline-none mb-2 pb-2"
                    style="color: var(--on-surface); border-bottom: 1px solid var(--outline-variant);">
                
                <textarea id="note-body" placeholder="Start typing your note here..." 
                    oninput="autoSaveNote(true)"
                    class="w-full flex-1 resize-none bg-transparent text-sm leading-relaxed border-none outline-none custom-scrollbar"
                    style="color: var(--on-surface);">${escapeHtml(note.body)}</textarea>
                
                <div class="flex justify-between items-center mt-2 pt-2.5" style="border-top: 1px solid var(--outline-variant);">
                    <div class="flex flex-col">
                        <span id="note-stats" class="text-[11px] font-medium tabular-nums" style="color: var(--on-surface-variant);">${stats.words} words • ${stats.chars} chars</span>
                        <span id="note-save-status" class="text-[10px] font-medium" style="color: var(--primary);">All changes saved</span>
                    </div>
                    
                    <button id="note-done-btn" onclick="exitNoteEditor()" class="btn-secondary py-1.5 px-4 text-xs" style="min-height: 36px;">
                        Done
                    </button>
                </div>
            </div>
        </div>
    `;
}

function createNewNote() {
    let newNote = {
        title: "",
        body: "",
        createdAt: Date.now(),
        updatedAt: Date.now()
    };
    notes.unshift(newNote);
    currentNoteIndex = 0;
    saveNotes();
    navigate("note-editor");
}

function openNote(index) {
    currentNoteIndex = index;
    navigate("note-editor");
}

function exitNoteEditor() {
    cleanEmptyNotes();
    goBack();
}

let autoSaveTimeout;
function autoSaveNote(recordHistory = true) {
    let statusEl = document.getElementById('note-save-status');
    let bodyEl = document.getElementById('note-body');

    if (statusEl) {
        statusEl.innerText = "Saving...";
        statusEl.className = "text-[9px] text-amber-500 font-medium";
    }
    if (bodyEl) updateNoteStats(bodyEl.value);

    clearTimeout(autoSaveTimeout);
    autoSaveTimeout = setTimeout(() => {
        let titleEl = document.getElementById('note-title');

        if (titleEl && bodyEl && notes[currentNoteIndex]) {
            notes[currentNoteIndex].title = titleEl.value;
            notes[currentNoteIndex].body = bodyEl.value;
            notes[currentNoteIndex].updatedAt = Date.now();
            saveNotes();

            if (recordHistory) pushHistoryState();
            if (statusEl) {
                statusEl.innerText = "All changes saved";
                statusEl.className = "text-[9px] text-emerald-500 font-medium";
            }
        }
    }, 400);
}

// ================= FEATURES (Undo, Redo, Copy) =================
function copyCurrentNote() {
    let title = document.getElementById('note-title').value;
    let body = document.getElementById('note-body').value;
    let fullText = title ? `${title}\n\n${body}` : body;

    navigator.clipboard.writeText(fullText).then(() => {
        let statusEl = document.getElementById('note-save-status');
        if (statusEl) {
            statusEl.innerText = "Copied to clipboard!";
            statusEl.className = "text-[9px] text-blue-500 font-medium";
            setTimeout(() => {
                statusEl.innerText = "All changes saved";
                statusEl.className = "text-[9px] text-emerald-500 font-medium";
            }, 2000);
        }
        triggerHaptic(15);
    });
}

function pushHistoryState() {
    if (isUndoing) return;

    let title = document.getElementById('note-title').value;
    let body = document.getElementById('note-body').value;
    let stateStr = JSON.stringify({ title, body });

    if (historyStep >= 0 && noteHistory[historyStep] === stateStr) return;

    if (historyStep < noteHistory.length - 1) {
        noteHistory = noteHistory.slice(0, historyStep + 1);
    }

    noteHistory.push(stateStr);

    if (noteHistory.length > 30) noteHistory.shift();
    else historyStep++;

    updateHistoryButtons();
}

function updateHistoryButtons() {
    let undoBtn = document.getElementById('btn-undo');
    let redoBtn = document.getElementById('btn-redo');
    if (undoBtn) undoBtn.disabled = historyStep <= 0;
    if (redoBtn) redoBtn.disabled = historyStep >= noteHistory.length - 1;
}

function handleUndo() {
    if (historyStep > 0) {
        historyStep--;
        restoreState(noteHistory[historyStep]);
    }
}

function handleRedo() {
    if (historyStep < noteHistory.length - 1) {
        historyStep++;
        restoreState(noteHistory[historyStep]);
    }
}

function restoreState(stateStr) {
    isUndoing = true;
    let state = JSON.parse(stateStr);

    let titleEl = document.getElementById('note-title');
    let bodyEl = document.getElementById('note-body');

    if (titleEl) titleEl.value = state.title;
    if (bodyEl) bodyEl.value = state.body;

    autoSaveNote(false);
    updateNoteStats(state.body);
    updateHistoryButtons();

    setTimeout(() => isUndoing = false, 50);
}

function deleteNote(index) {
    showConfirm(
        "Delete Note?",
        "Are you sure you want to permanently delete this note?",
        "Delete Note",
        () => {
            notes.splice(index, 1);
            saveNotes();
            render();
        }
    );
}
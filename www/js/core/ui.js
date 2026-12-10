// ================= SHARED UI COMPONENTS =================
function showToast(message, type = 'info') {
    triggerHaptic(10);
    let existing = document.getElementById('app-toast');
    if (existing) existing.remove();

    let toast = document.createElement('div');
    toast.id = 'app-toast';
    toast.className = 'fixed bottom-24 inset-x-0 mx-auto z-[9999] px-5 py-2.5 rounded-full text-xs font-medium tracking-wide flex items-center justify-center gap-2 w-max max-w-[90vw] truncate transition-all duration-200 pointer-events-none';
    toast.style.cssText = 'background-color: var(--md-sys-color-on-surface); color: var(--md-sys-color-surface); box-shadow: 0 2px 8px rgba(0,0,0,0.18);';

    let icon = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" class="shrink-0"><circle cx="12" cy="12" r="10"></circle><line x1="12" y1="16" x2="12" y2="12"></line><line x1="12" y1="8" x2="12.01" y2="8"></line></svg>`;
    toast.innerHTML = `${icon}<span class="truncate">${escapeHtml(message)}</span>`;
    document.body.appendChild(toast);

    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(14px) scale(0.95)';
        setTimeout(() => toast.remove(), 220);
    }, 2200);
}

// ================= PROFESSIONAL UPDATE DIALOG =================
function showUpdateDialog(version, changelog, apkUrl, releasePageUrl) {
    triggerHaptic(15);
    let existing = document.getElementById('upd-dialog');
    if (existing) existing.remove();

    const isDark = document.documentElement.classList.contains('dark') || document.body.classList.contains('dark');

    // Simple markdown → readable HTML
    function parseChangelog(md) {
        if (!md || md.trim() === '') {
            return '<p style="color:#94a3b8;font-size:0.8rem;margin:0;">See GitHub release page for full details.</p>';
        }

        // 1. Strip ONLY dangerous tags (script, iframe, event attrs) — allow <strong>, <em>, <code> etc.
        function sanitize(str) {
            return str
                .replace(/<script[\s\S]*?<\/script>/gi, '')
                .replace(/<iframe[\s\S]*?<\/iframe>/gi, '')
                .replace(/\s+on\w+="[^"]*"/gi, '')
                .replace(/\s+on\w+='[^']*'/gi, '');
        }

        // 2. Convert markdown inline syntax → HTML (runs on already-sanitized text)
        function inlineMD(str) {
            return str
                .replace(/\*\*\*(.*?)\*\*\*/g,  '<strong><em>$1</em></strong>')
                .replace(/\*\*(.*?)\*\*/g,       '<strong>$1</strong>')
                .replace(/__(.*?)__/g,            '<strong>$1</strong>')
                .replace(/\*(.*?)\*/g,            '<em>$1</em>')
                .replace(/_((?!_).*?)_/g,         '<em>$1</em>')
                .replace(/`([^`]+)`/g,            '<code style="background:rgba(81,165,212,0.12);padding:1px 5px;border-radius:4px;font-size:0.85em;font-family:monospace;">$1</code>')
                .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" style="color:#51A5D4;text-decoration:underline;" target="_blank">$1</a>');
        }

        const accent    = 'var(--primary)';
        const itemColor = 'var(--on-surface)';
        const paraColor = 'var(--on-surface-variant)';
        const codeStyle = 'background:var(--primary-container);color:var(--on-primary-container)';

        let html = '';
        const lines = md.split('\n');
        let inList = false;

        for (let raw of lines) {
            const line = raw.trimEnd();
            const trimmed = line.trim();

            if (!trimmed) {
                if (inList) { html += '</ul>'; inList = false; }
                continue;
            }

            // Headings (##, ###)
            if (/^#{1,3}\s/.test(trimmed)) {
                if (inList) { html += '</ul>'; inList = false; }
                const text = inlineMD(sanitize(trimmed.replace(/^#+\s*/, '')));
                html += `<p style="font-size:0.72rem;font-weight:800;color:${accent};margin:10px 0 4px;text-transform:uppercase;letter-spacing:0.06em;">${text}</p>`;

            // Bullet list items (-, *, +, or ✓ ✅ 🔸 emoji prefixes)
            } else if (/^[-*+]\s/.test(trimmed) || /^[✓✅🔸🔹🟡🟢🔴›•]\s/.test(trimmed)) {
                if (!inList) { html += `<ul style="margin:2px 0 6px;padding-left:0;list-style:none;">`; inList = true; }
                const text = inlineMD(sanitize(trimmed.replace(/^[-*+✓✅🔸🔹🟡🟢🔴›•]\s*/, '')));
                html += `<li style="font-size:0.79rem;color:${itemColor};line-height:1.65;margin-bottom:2px;display:flex;gap:6px;align-items:flex-start;"><span style="color:${accent};font-weight:700;flex-shrink:0;margin-top:1px;">›</span><span>${text}</span></li>`;

            // Numbered list
            } else if (/^\d+\.\s/.test(trimmed)) {
                if (!inList) { html += `<ul style="margin:2px 0 6px;padding-left:0;list-style:none;">`; inList = true; }
                const text = inlineMD(sanitize(trimmed.replace(/^\d+\.\s*/, '')));
                html += `<li style="font-size:0.79rem;color:${itemColor};line-height:1.65;margin-bottom:2px;display:flex;gap:6px;align-items:flex-start;"><span style="color:${accent};font-weight:700;flex-shrink:0;margin-top:1px;">›</span><span>${text}</span></li>`;

            // Horizontal rule
            } else if (/^---+$|^\*\*\*+$/.test(trimmed)) {
                if (inList) { html += '</ul>'; inList = false; }
                html += `<hr style="border:none;border-top:1px solid var(--outline-variant);margin:8px 0;">`;

            // Normal paragraph
            } else {
                if (inList) { html += '</ul>'; inList = false; }
                const text = inlineMD(sanitize(trimmed));
                html += `<p style="font-size:0.79rem;color:${paraColor};line-height:1.6;margin-bottom:3px;">${text}</p>`;
            }
        }
        if (inList) html += '</ul>';
        return html || '<p style="color:var(--on-surface-variant);font-size:0.8rem;margin:0;">See GitHub release page for full details.</p>';
    }

    const overlay = document.createElement('div');
    overlay.id = 'upd-dialog';
    overlay.style.cssText = [
        'position:fixed', 'inset:0', 'z-index:99998',
        'display:flex', 'align-items:flex-end', 'justify-content:center',
        'background:rgba(0,0,0,0.55)', 'backdrop-filter:blur(6px)',
        '-webkit-backdrop-filter:blur(6px)',
        'opacity:0', 'transition:opacity 0.28s cubic-bezier(0.22,1,0.36,1)'
    ].join(';');

    overlay.innerHTML = `
<div id="upd-panel" style="
    width:100%;max-width:28rem;
    background:var(--surface-low);
    color:var(--on-surface);
    border-radius:28px 28px 0 0;
    overflow:hidden;max-height:92dvh;
    display:flex;flex-direction:column;
    transform:translateY(100%);
    transition:transform 0.42s cubic-bezier(0.32,0.72,0,1);
    border:1px solid var(--outline-variant);border-bottom:none;">

    <!-- M3 TONAL HEADER -->
    <div style="background:var(--primary-container);color:var(--on-primary-container);padding:0.65rem 1.35rem 1.25rem;position:relative;flex-shrink:0;">
        <div style="width:36px;height:4px;border-radius:9999px;background:var(--outline-variant);margin:0 auto 12px;opacity:0.75;"></div>
        <button id="upd-close" class="m3-icon-btn" style="position:absolute;top:12px;right:12px;color:var(--on-primary-container);" aria-label="Close">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
        </button>

        <div style="display:flex;align-items:center;gap:14px;position:relative;">
            <div style="width:52px;height:52px;border-radius:16px;background:var(--surface-low);padding:6px;flex-shrink:0;display:flex;align-items:center;justify-content:center;">
                <img src="img/au_smart_hub.png" style="width:100%;height:100%;object-fit:contain;border-radius:10px;">
            </div>
            <div>
                <div style="font-size:0.7rem;font-weight:600;color:var(--primary);letter-spacing:0.06em;text-transform:uppercase;margin-bottom:2px;">AU Smart Hub</div>
                <div style="font-size:1.15rem;font-weight:700;line-height:1.2;">Update Available</div>
                <div style="display:inline-flex;align-items:center;gap:6px;margin-top:6px;padding:3px 10px;border-radius:9999px;background:var(--stat-chip-bg);color:var(--on-primary-container);">
                    <span style="width:6px;height:6px;border-radius:50%;background:var(--primary);display:inline-block;"></span>
                    <span style="font-size:0.72rem;font-weight:600;font-variant-numeric:tabular-nums;">v${escapeHtml(version)} Ready</span>
                </div>
            </div>
        </div>
    </div>

    <!-- SCROLLABLE BODY -->
    <div style="flex:1;overflow-y:auto;padding:1.15rem 1.35rem 0.4rem;scrollbar-width:none;">

        <!-- Version diff strip -->
        <div style="display:flex;align-items:center;justify-content:space-between;padding:0.75rem 1rem;background:var(--surface-container);border-radius:16px;margin-bottom:1rem;">
            <div style="text-align:center;flex:1;">
                <div style="font-size:0.65rem;font-weight:600;color:var(--on-surface-variant);letter-spacing:0.06em;text-transform:uppercase;margin-bottom:2px;">Current</div>
                <div style="font-size:0.95rem;font-weight:700;color:var(--on-surface-variant);font-variant-numeric:tabular-nums;">v${escapeHtml(window.APP_VERSION || '?')}</div>
            </div>
            <div style="flex:0.6;display:flex;align-items:center;justify-content:center;">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><path d="M5 12h14M12 5l7 7-7 7"/></svg>
            </div>
            <div style="text-align:center;flex:1;">
                <div style="font-size:0.65rem;font-weight:600;color:var(--on-surface-variant);letter-spacing:0.06em;text-transform:uppercase;margin-bottom:2px;">New</div>
                <div style="font-size:0.95rem;font-weight:700;color:var(--primary);font-variant-numeric:tabular-nums;">v${escapeHtml(version)}</div>
            </div>
        </div>

        <!-- Changelog -->
        <div style="margin-bottom:1rem;">
            <div style="display:flex;align-items:center;gap:6px;margin-bottom:8px;">
                <span style="font-size:0.72rem;font-weight:600;color:var(--primary);text-transform:uppercase;letter-spacing:0.06em;">What's New in v${escapeHtml(version)}</span>
            </div>
            <div id="upd-changelog" style="background:var(--surface-container);border:1px solid var(--outline-variant);border-radius:16px;padding:0.9rem 1rem;max-height:155px;overflow-y:auto;scrollbar-width:thin;">
                ${parseChangelog(changelog)}
            </div>
        </div>

    </div>

    <!-- DOWNLOAD PROGRESS (hidden) -->
    <div id="upd-prog-wrap" style="display:none;padding:0 1.35rem 0.25rem;flex-shrink:0;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
            <span id="upd-dl-label" style="font-size:0.75rem;font-weight:600;color:var(--primary);">Preparing download…</span>
            <span id="upd-dl-pct" style="font-size:0.75rem;font-weight:700;color:var(--on-surface);font-variant-numeric:tabular-nums;">0%</span>
        </div>
        <div style="height:6px;background:var(--surface-high);border-radius:9999px;overflow:hidden;margin-bottom:5px;">
            <div id="upd-prog-bar" style="height:100%;width:0%;background:var(--primary);border-radius:9999px;transition:width 0.35s cubic-bezier(0.22,1,0.36,1);"></div>
        </div>
        <div style="display:flex;justify-content:space-between;">
            <span id="upd-dl-size" style="font-size:0.68rem;color:var(--on-surface-variant);font-weight:500;font-variant-numeric:tabular-nums;"></span>
            <span id="upd-dl-speed" style="font-size:0.68rem;color:var(--on-surface-variant);font-weight:500;font-variant-numeric:tabular-nums;"></span>
        </div>
    </div>

    <!-- BUTTONS -->
    <div style="padding:0.9rem 1.35rem calc(1.35rem + env(safe-area-inset-bottom, 0px));flex-shrink:0;display:flex;gap:0.65rem;">
        <button id="upd-later-btn" class="btn-secondary" style="flex:1;">
            Later
        </button>
        <button id="upd-dl-btn" class="btn" style="flex:2;">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4M7 10l5 5 5-5M12 15V3"/></svg>
            Update Now
        </button>
    </div>
</div>`;

    document.body.appendChild(overlay);

    requestAnimationFrame(() => {
        overlay.style.opacity = '1';
        document.getElementById('upd-panel').style.transform = 'translateY(0)';
    });

    const closeDialog = () => {
        overlay.style.opacity = '0';
        const panel = document.getElementById('upd-panel');
        if (panel) panel.style.transform = 'translateY(100%)';
        setTimeout(() => overlay.remove(), 340);
    };

    overlay.addEventListener('pointerdown', (e) => { if (e.target === overlay) closeDialog(); });
    document.getElementById('upd-close').onclick = closeDialog;
    document.getElementById('upd-later-btn').onclick = closeDialog;

    // ── Download & Install ──────────────────────────────────────
    document.getElementById('upd-dl-btn').onclick = function () {
        const hasApk = apkUrl && apkUrl.toLowerCase().endsWith('.apk');
        if (!hasApk) {
            // No APK asset uploaded → open GitHub release page
            window.open(releasePageUrl || apkUrl, '_system');
            closeDialog();
            return;
        }
        startDownload(apkUrl);
    };

    function startDownload(url) {
        const dlBtn     = document.getElementById('upd-dl-btn');
        const laterBtn  = document.getElementById('upd-later-btn');
        const progWrap  = document.getElementById('upd-prog-wrap');
        const progBar   = document.getElementById('upd-prog-bar');
        const pctLabel  = document.getElementById('upd-dl-pct');
        const sizeLabel = document.getElementById('upd-dl-size');
        const speedLabel= document.getElementById('upd-dl-speed');
        const dlLabel   = document.getElementById('upd-dl-label');

        // Disable buttons, show progress
        dlBtn.disabled   = true;
        laterBtn.disabled= true;
        dlBtn.style.opacity = '0.55';
        dlBtn.innerHTML  = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Downloading…`;
        progWrap.style.display = 'block';

        const startTime = Date.now();
        let   prevLoaded = 0;
        let   speedSamples = [];

        const xhr = new XMLHttpRequest();
        xhr.open('GET', url, true);
        xhr.responseType = 'blob';

        xhr.onprogress = (e) => {
            if (!e.lengthComputable) { dlLabel.textContent = 'Downloading…'; return; }

            const pct   = Math.round((e.loaded / e.total) * 100);
            const bytes = e.loaded - prevLoaded;
            prevLoaded  = e.loaded;

            // Rolling average speed
            speedSamples.push(bytes / 1024);
            if (speedSamples.length > 8) speedSamples.shift();
            const avgKBs = speedSamples.reduce((a, b) => a + b, 0) / speedSamples.length;

            progBar.style.width = pct + '%';
            pctLabel.textContent = pct + '%';
            dlLabel.textContent = 'Downloading update…';
            sizeLabel.textContent = `${(e.loaded / 1048576).toFixed(1)} MB of ${(e.total / 1048576).toFixed(1)} MB`;
            speedLabel.textContent = avgKBs > 1024
                ? (avgKBs / 1024).toFixed(1) + ' MB/s'
                : Math.round(avgKBs) + ' KB/s';
        };

        xhr.onload = () => {
            if (xhr.status === 200) {
                progBar.style.width = '100%';
                pctLabel.textContent = '100%';
                dlLabel.textContent  = 'Complete! Starting install…';
                triggerHaptic(50);
                setTimeout(() => installApkBlob(xhr.response, url, closeDialog), 600);
            } else {
                dlLabel.textContent = `Error ${xhr.status} — opening browser…`;
                setTimeout(() => { window.open(releasePageUrl, '_system'); closeDialog(); }, 1500);
            }
        };

        xhr.onerror = () => {
            dlLabel.textContent = 'Connection failed — opening browser…';
            setTimeout(() => { window.open(releasePageUrl, '_system'); closeDialog(); }, 1500);
        };

        xhr.send();
    }
}

// ── APK blob → install ───────────────────────────────────────────
function installApkBlob(blob, fallbackUrl, onDone) {
    if (window.cordova) {
        const fileName = 'au_smarthub_update.apk';
        const targetDir = (window.cordova.file && cordova.file.externalDataDirectory) ||
                          (window.cordova.file && cordova.file.dataDirectory);
        if (targetDir && window.resolveLocalFileSystemURL) {
            window.resolveLocalFileSystemURL(targetDir, (dir) => {
                dir.getFile(fileName, { create: true, exclusive: false }, (fileEntry) => {
                    fileEntry.createWriter((writer) => {
                        writer.onwriteend = () => {
                            const native = fileEntry.nativeURL;
                            if (window.cordova.plugins && cordova.plugins.fileOpener2) {
                                cordova.plugins.fileOpener2.open(native, 'application/vnd.android.package-archive', {
                                    error: () => window.open(fallbackUrl, '_system')
                                });
                            } else {
                                window.open(native, '_system');
                            }
                            if (onDone) onDone();
                        };
                        writer.onerror = () => { window.open(fallbackUrl, '_system'); if (onDone) onDone(); };
                        writer.write(blob);
                    });
                }, () => { window.open(fallbackUrl, '_system'); if (onDone) onDone(); });
            }, () => { window.open(fallbackUrl, '_system'); if (onDone) onDone(); });
            return;
        }
    }
    // Web / fallback: trigger browser download
    const blobUrl = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = 'au_smarthub_update.apk';
    document.body.appendChild(a);
    a.click();
    setTimeout(() => { URL.revokeObjectURL(blobUrl); a.remove(); }, 1000);
    if (onDone) onDone();
}

// ================= STANDARD CONFIRM DIALOG =================
function showConfirm(title, message, confirmText, onConfirm, iconType = 'delete') {
    triggerHaptic(15);
    let existing = document.getElementById('custom-confirm-modal');
    if (existing) existing.remove();

    let iconHtml = '';
    let iconBgColorClass = 'bg-red-500/10 text-red-500';
    let actionBtnColorClass = 'bg-red-500 hover:bg-red-600 shadow-red-500/25';

    if (iconType === 'exit') {
        iconHtml = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 4h3a2 2 0 0 1 2 2v1m-5 13h3a2 2 0 0 0 2-2v-1M4.425 19.428l6 1.8A2 2 0 0 0 13 19.312V4.688a2 2 0 0 0-2.575-1.916l-6 1.8A2 2 0 0 0 3 6.488v11.024a2 2 0 0 0 1.425 1.916zM9.001 12H9m7 0h5m0 0-2-2m2 2-2 2"></path></svg>`;
    } else {
        iconHtml = `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path><line x1="10" y1="11" x2="10" y2="17"></line><line x1="14" y1="11" x2="14" y2="17"></line></svg>`;
    }

    let backdrop = document.createElement('div');
    backdrop.id = 'custom-confirm-modal';
    backdrop.className = 'sheet-backdrop';

    backdrop.innerHTML = `
        <div class="sheet-panel text-center">
            <div class="sheet-handle sm:hidden"></div>
            <div class="w-12 h-12 rounded-2xl flex items-center justify-center mb-3 mx-auto ${iconBgColorClass}">
                ${iconHtml}
            </div>
            <h3 class="text-lg font-semibold mb-1.5" style="color: var(--md-sys-color-on-surface);">${escapeHtml(title)}</h3>
            <p class="text-xs mb-6 max-w-xs mx-auto leading-relaxed" style="color: var(--md-sys-color-on-surface-variant);">${escapeHtml(message)}</p>
            <div class="flex gap-3">
                <button type="button" id="confirm-cancel-btn" class="btn-secondary flex-1 py-3 text-sm">${'Cancel'}</button>
                <button type="button" id="confirm-ok-btn" class="flex-1 py-3 rounded-full font-semibold text-white active:scale-95 transition text-sm cursor-pointer ${actionBtnColorClass}">${escapeHtml(confirmText)}</button>
            </div>
        </div>
    `;

    document.body.appendChild(backdrop);
    requestAnimationFrame(() => { backdrop.classList.add('active', 'show'); });

    const close = () => { backdrop.classList.remove('active', 'show'); setTimeout(() => backdrop.remove(), 220); };
    backdrop.onclick = (e) => { if (e.target === backdrop) close(); };
    document.getElementById('confirm-cancel-btn').onclick = close;
    document.getElementById('confirm-ok-btn').onclick = () => { close(); if (onConfirm) onConfirm(); };
}

// ================= INPUT MODAL =================
function showInputModal(title, placeholder, initialValue, confirmText, onConfirm, iconType = 'user') {
    triggerHaptic(10);
    let existing = document.getElementById('custom-input-modal');
    if (existing) existing.remove();

    let backdrop = document.createElement('div');
    backdrop.id = 'custom-input-modal';
    backdrop.className = 'sheet-backdrop';

    let safeInitial = initialValue ? escapeHtml(initialValue) : "";

    let iconSvg = '';
    if (iconType === 'book') {
        iconSvg = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"></path><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"></path></svg>`;
    } else {
        iconSvg = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>`;
    }

    backdrop.innerHTML = `
        <div class="sheet-panel">
            <div class="sheet-handle sm:hidden"></div>
            <div class="flex items-center gap-3 mb-4">
                <div class="m3-icon-box">
                    ${iconSvg}
                </div>
                <div>
                    <h3 class="text-base font-semibold" style="color: var(--md-sys-color-on-surface);">${escapeHtml(title)}</h3>
                    <p class="text-xs" style="color: var(--md-sys-color-on-surface-variant);">Please enter details below</p>
                </div>
            </div>

            <input type="text" id="modal-input-field" autocomplete="off"
                class="input mb-5 text-base font-medium"
                placeholder="${placeholder}" value="${safeInitial}">

            <div class="flex gap-3">
                <button type="button" id="input-cancel-btn" class="btn-secondary flex-1 py-3 text-sm">Cancel</button>
                <button type="button" id="input-ok-btn" class="btn flex-1 py-3 text-sm">${escapeHtml(confirmText)}</button>
            </div>
        </div>
    `;

    document.body.appendChild(backdrop);
    let inputField = document.getElementById('modal-input-field');

    requestAnimationFrame(() => {
        backdrop.classList.add('active', 'show');
        if (inputField) {
            inputField.focus();
            if (safeInitial) inputField.setSelectionRange(safeInitial.length, safeInitial.length);
        }
    });

    const close = () => { backdrop.classList.remove('active', 'show'); setTimeout(() => backdrop.remove(), 220); };
    backdrop.onclick = (e) => { if (e.target === backdrop) close(); };
    document.getElementById('input-cancel-btn').onclick = close;

    const submit = () => {
        let val = inputField.value.trim();
        if (val !== "") {
            close();
            if (onConfirm) onConfirm(val);
        } else {
            inputField.classList.add("border-red-500");
            inputField.focus();
            setTimeout(() => inputField.classList.remove("border-red-500"), 400);
        }
    };

    document.getElementById('input-ok-btn').onclick = submit;
    inputField.onkeydown = (e) => {
        if (e.key === 'Enter') { e.preventDefault(); submit(); }
        else if (e.key === 'Escape') close();
    };
}
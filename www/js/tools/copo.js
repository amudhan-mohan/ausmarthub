// ================= CO-PO STATE =================
let isMaxEdit = false;
let copoData = {
    mid1: [{ max: 20, val: 0 }, { max: 20, val: 0 }],
    mid2: [{ max: 19, val: 0 }, { max: 16, val: 0 }, { max: 5, val: 0 }]
};

let copoMode = "input";
let currentCopo = "mid1";
let copoTab = 'input'; // Automatically start on the 'input' tab

function switchCopoTab(tab) {
    if (tab === "output") {
        let data = copoData[currentCopo];
        let totalVal = data.reduce((a, b) => a + b.val, 0);
        let hasValue = data.some(d => d.val > 0);
        if (!hasValue || totalVal === 0) {
            showToast("Please enter CO marks first", "warning");
            return;
        }
    }
    copoTab = tab;
    copoMode = tab;
    render(); // Tell the app to redraw the screen with the new active tab
}

// ================= RENDERERS =================
function renderCOPO() {
    return `
        <div class="flex items-center justify-between mb-4">
            <div class="flex items-center gap-2.5">
                <div class="m3-icon-box">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                        <line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line>
                    </svg>
                </div>
                <h1 class="text-xl font-semibold tracking-tight" style="color: var(--on-surface);">CO-PO Calculator</h1>
            </div>
            <div class="flex p-1 rounded-full" style="background-color: var(--surface-container); border: 1px solid var(--outline-variant);">
                <button onclick="switchCopoTab('input')" class="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer"
                    style="${copoMode === 'input' ? 'background-color: var(--primary); color: var(--on-primary);' : 'color: var(--on-surface-variant);'}">
                    Input
                </button>
                <button onclick="switchCopoTab('output')" class="px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer"
                    style="${copoMode === 'output' ? 'background-color: var(--primary); color: var(--on-primary);' : 'color: var(--on-surface-variant);'}">
                    Analyze
                </button>
            </div>
        </div>

        <div class="flex gap-2.5 mb-4">
            <button onclick="switchCopo('mid1')" 
                class="flex-1 btn ${currentCopo === 'mid1' ? '' : 'btn-secondary'}">
                Mid 1
            </button>
            <button onclick="switchCopo('mid2')" 
                class="flex-1 btn ${currentCopo === 'mid2' ? '' : 'btn-secondary'}">
                Mid 2
            </button>
        </div>

        ${copoMode === "input"
            ? renderCopoInput(currentCopo === "mid1" ? "Midterm - 1" : "Midterm - 2", currentCopo)
            : renderCopoOutput(currentCopo === "mid1" ? "Midterm - 1" : "Midterm - 2", currentCopo)
        }
    `;
}

function switchCopo(key) {
    currentCopo = key;
    copoMode = "input";
    copoTab = "input";
    render();
}

function renderCopoInput(title, key) {
    let data = copoData[key];
    let totalVal = data.reduce((a, b) => a + b.val, 0);
    let totalMax = data.reduce((a, b) => a + b.max, 0);

    return `
        <div class="card p-4">
            <div class="flex justify-between items-center mb-3">
                <h2 class="text-base font-semibold" style="color: var(--on-surface);">${title}</h2>
                <button onclick="toggleMaxEdit()" class="btn-secondary text-xs py-1.5 px-3.5" style="min-height: 36px;">
                    ${isMaxEdit ? "Save Max" : "Edit Max"}
                </button>
            </div>

            <div class="space-y-2.5">
            ${data.map((d, i) => `
                <div class="grid grid-cols-3 gap-2 items-center py-1.5" style="border-bottom: 1px solid var(--outline-variant);">
                    <span class="text-sm font-semibold" style="color: var(--on-surface);">CO ${i + 1}</span>
                    ${isMaxEdit ? `
                        <input type="number" class="input w-full text-center tabular-nums" value="${d.max}" min="1" onfocus="this.select()" oninput="updateMax('${key}',${i},this)">
                    ` : `
                        <span class="text-xs font-medium tabular-nums text-center" style="color: var(--on-surface-variant);">Max: ${d.max}</span>
                    `}
                    <input type="number" class="input w-full text-center tabular-nums font-semibold" value="${d.val}" data-prev="${d.val}" oninput="validateCopo('${key}',${i},this)">
                    <p id="err-${key}-${i}" class="text-red-500 text-xs hidden col-span-3"></p>
                </div>
            `).join("")}
            </div>

            <div class="mt-4 p-3 rounded-2xl flex items-center justify-between text-xs font-semibold" style="background-color: var(--surface-container);">
                <span style="color: var(--on-surface-variant);">Total Score</span>
                <span id="total-${key}" class="text-sm tabular-nums" style="color: var(--primary);">${totalVal}/${totalMax}</span>
            </div>

            <div class="flex gap-2.5 mt-4">
                <button onclick="calculateCopo()" class="btn flex-1">Submit</button>
                <button onclick="clearCopo('${key}')" class="btn-secondary flex-1">Clear</button>
            </div>
        </div>
    `;
}

function renderCopoOutput(title, key) {
    let data = copoData[key];
    let totalVal = data.reduce((a, b) => a + b.val, 0);
    let totalMax = data.reduce((a, b) => a + b.max, 0);

    return `
        <div class="card-primary-tonal p-4 mb-4 flex items-center justify-between">
            <div>
                <div class="text-[11px] font-semibold uppercase tracking-wider opacity-80" style="color: var(--primary);">Attainment Summary</div>
                <h2 class="text-base font-bold mt-0.5">${title}</h2>
            </div>
            <div class="px-3.5 py-2 rounded-2xl text-right" style="background-color: var(--stat-chip-bg);">
                <div class="text-[10px] font-semibold uppercase opacity-75">Total</div>
                <div class="text-lg font-bold tabular-nums">${totalVal} / ${totalMax}</div>
            </div>
        </div>

        <div class="card p-4">
            <h2 class="text-sm font-semibold uppercase tracking-wider mb-3" style="color: var(--on-surface-variant);">Breakdown</h2>

            <div class="overflow-x-auto rounded-2xl mb-3" style="border: 1px solid var(--outline-variant);">
                <table class="w-full text-xs text-left">
                    <thead>
                        <tr class="text-[11px] font-semibold uppercase" style="background-color: var(--surface-container); color: var(--on-surface-variant); border-bottom: 1px solid var(--outline-variant);">
                            <th class="py-2.5 px-3">Outcome</th>
                            <th class="py-2.5 px-3 text-right">Marks</th>
                            <th class="py-2.5 px-3 text-right">Attainment</th>
                            <th class="py-2.5 px-3 text-right">Contribution</th>
                        </tr>
                    </thead>
                    <tbody class="font-medium">
                        ${data.map((d, i) => {
                            let attain = (d.val / d.max) * 100 || 0;
                            let contrib = (d.val / totalVal) * 100 || 0;
                            return `
                                <tr style="border-top: 1px solid var(--outline-variant); color: var(--on-surface);">
                                    <td class="py-2.5 px-3 font-semibold" style="color: var(--primary);">CO ${i + 1}</td>
                                    <td class="py-2.5 px-3 text-right tabular-nums">${d.val}/${d.max}</td>
                                    <td class="py-2.5 px-3 text-right tabular-nums font-semibold" style="color: ${attain >= 50 ? 'var(--primary)' : 'var(--tertiary)'};">${attain.toFixed(1)}%</td>
                                    <td class="py-2.5 px-3 text-right tabular-nums">${contrib.toFixed(1)}%</td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>

            <button onclick="copoMode='input'; copoTab='input'; render()" class="btn mt-2 w-full">Edit Marks</button>
        </div>
    `;
}

// ================= LOGIC AND VALIDATION =================
function updateCopoTotal(key) {
    let data = copoData[key];
    let totalVal = data.reduce((a, b) => a + b.val, 0);
    let totalMax = data.reduce((a, b) => a + b.max, 0);
    let el = document.getElementById(`total-${key}`);
    if (el) {
        el.innerText = `${totalVal}/${totalMax}`;
    }
}

function toggleMaxEdit() {
    isMaxEdit = !isMaxEdit;
    render();
}

function updateMax(key, i, input) {
    let val = Number(input.value);
    let data = copoData[key][i];

    if (isNaN(val) || val <= 0) {
        input.value = data.max;
        return;
    }

    data.max = val;
    if (data.val > val) {
        data.val = val;
    }
    updateCopoTotal(key);
}

function clearCopo(key) {
    let data = copoData[key];
    data.forEach((d, i) => {
        d.val = 0;
    });
    render();
}

function validateCopo(key, i, input) {
    let max = copoData[key][i].max;
    let val = input.value;
    let prev = input.dataset.prev || "";
    let err = document.getElementById(`err-${key}-${i}`);

    if (val === "") {
        input.dataset.prev = "";
        copoData[key][i].val = 0;
        if (err) err.classList.add("hidden");
        input.classList.remove("border-red-500");
        return;
    }

    let num = Number(val);

    if (isNaN(num) || num < 0 || num > max) {
        input.value = prev;
        if (err) {
            err.innerText = num > max ? "Max allowed is " + max : "Invalid value";
            err.classList.remove("hidden");
            setTimeout(() => err.classList.add("hidden"), 3000);
        }
        input.classList.add("border-red-500");
        return;
    }

    input.dataset.prev = val;
    copoData[key][i].val = num;

    if (err) err.classList.add("hidden");
    input.classList.remove("border-red-500");
    updateCopoTotal(key);
}

function calculateCopo() {
    let data = copoData[currentCopo];
    let totalVal = data.reduce((a, b) => a + b.val, 0);
    let hasValue = data.some(d => d.val > 0);
    if (!hasValue || totalVal === 0) {
        showToast("Please enter CO marks first", "warning");
        return;
    }
    copoMode = "output";
    copoTab = "output";
    render();
}
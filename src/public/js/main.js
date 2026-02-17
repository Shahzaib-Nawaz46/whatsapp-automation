let currentSessionId = null;
let sessions = [];
let pollingInterval = null;
let totalSentCount = 0; // Local counter for demo purposes

document.addEventListener('DOMContentLoaded', () => {
    loadSessions();
});

// --- Navigation ---

function showHome() {
    currentSessionId = null;
    document.getElementById('view-home').classList.add('active');
    document.getElementById('view-session').classList.remove('active');

    // Sidebar active state
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    document.getElementById('nav-home').classList.add('active');

    // Stop polling
    if (pollingInterval) clearInterval(pollingInterval);

    // Update stats
    document.getElementById('totalSessions').innerText = sessions.length;
}

function showSession(id) {
    currentSessionId = id;
    document.getElementById('view-home').classList.remove('active');
    document.getElementById('view-session').classList.add('active');

    // Sidebar active state
    document.querySelectorAll('.nav-item').forEach(el => el.classList.remove('active'));
    const sessionNavItem = document.getElementById(`session-nav-${id}`);
    if (sessionNavItem) sessionNavItem.classList.add('active');

    document.getElementById('sessionTitle').innerText = id.length > 10 ? `Session: ${id.substring(0, 8)}...` : `Session: ${id}`;

    // Clear logs and status on switch
    document.getElementById('connectionStatusContent').innerHTML = '<p style="color:var(--text-secondary)">Checking connectivity...</p>';
    document.getElementById('logBox').innerHTML = '<div class="log-item"><span class="log-time">--:--:--</span> <span class="log-msg">Ready to start...</span></div>';

    pollStatus();
}

// --- Session Data ---

async function loadSessions() {
    try {
        const res = await fetch('/api/sessions');
        sessions = await res.json();
        renderSessionList();
        document.getElementById('totalSessions').innerText = sessions.length;
    } catch (e) {
        console.error('Failed to load sessions', e);
    }
}

function renderSessionList() {
    const list = document.getElementById('sessionList');
    list.innerHTML = '';

    sessions.forEach(session => {
        const item = document.createElement('div');
        item.className = 'nav-item';
        item.id = `session-nav-${session.id}`;

        let iconColor = '#8b949e'; // Gray
        if (session.status === 'READY') iconColor = '#3fb950'; // Green
        else if (session.status === 'QR_READY') iconColor = '#e3b341'; // Yellow

        item.innerHTML = `
            <i class="ph-fill ph-whatsapp-logo" style="color: ${iconColor}"></i>
            <span>${session.id.substring(0, 12)}...</span>
        `;
        item.onclick = () => showSession(session.id);

        if (currentSessionId === session.id) item.classList.add('active');
        list.appendChild(item);
    });
}

async function addNewSession() {
    const id = Date.now().toString();
    sessions.push({ id: id, status: 'INITIALIZING' }); // Optimistic
    renderSessionList();
    showSession(id);

    try {
        await fetch('/api/sessions', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId: id })
        });
    } catch (e) { alert('Backend error creating session'); }
}

async function deleteCurrentSession() {
    if (!currentSessionId) return;
    if (!confirm('Are you sure you want to delete this session?')) return;

    await fetch(`/api/sessions/${currentSessionId}`, { method: 'DELETE' });
    await loadSessions();
    showHome();
}

// --- Status ---

function pollStatus() {
    if (pollingInterval) clearInterval(pollingInterval);
    updateStatusUI();
    pollingInterval = setInterval(updateStatusUI, 3000);
}

async function updateStatusUI() {
    if (!currentSessionId) return;

    try {
        const res = await fetch(`/api/sessions/${currentSessionId}`);
        const data = await res.json();

        const container = document.getElementById('connectionStatusContent');

        if (data.status === 'READY' || data.status === 'AUTHENTICATED') {
            container.innerHTML = `
                <div style="color: #3fb950; display: flex; align-items: center; gap: 10px;">
                    <i class="ph-fill ph-check-circle" style="font-size: 1.5rem;"></i>
                    <div>
                        <strong>Connected</strong><br>
                        <small style="color:var(--text-secondary)">WhatsApp Web is active</small>
                    </div>
                </div>
            `;
        } else if (data.qr) {
            container.innerHTML = `
                <div style="text-align: center;">
                    <div id="qr-container">
                        <img src="${data.qr}" width="200" height="200" style="display:block">
                    </div>
                    <p style="margin-top: 15px; color: var(--text-primary); font-weight:500;">Scan with WhatsApp</p>
                    <p style="font-size:0.85rem; color: var(--text-secondary);">Menu > Linked Devices > Link a Device</p>
                </div>
            `;
        } else {
            container.innerHTML = `<p style="color:var(--text-secondary)">Status: <strong style="color:var(--text-primary)">${data.status}</strong></p>`;
        }

        // Refresh sidebar icon color
        const sessIdx = sessions.findIndex(s => s.id === currentSessionId);
        if (sessIdx !== -1 && sessions[sessIdx].status !== data.status) {
            sessions[sessIdx].status = data.status;
            renderSessionList();
        }

    } catch (e) { console.error('Poll error', e); }
}

// --- Messaging ---

let currentTab = 'text';

function switchTab(tab) {
    currentTab = tab;
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.getElementById(`tab-${tab}`).classList.add('active');
    document.getElementById('mediaSection').style.display = tab === 'media' ? 'block' : 'none';
}

function handleFileSelect(input) {
    if (input.files[0]) {
        document.getElementById('fileName').innerHTML = `<strong>${input.files[0].name}</strong>`;
    }
}

function log(msg, type = 'info') {
    const box = document.getElementById('logBox');
    const div = document.createElement('div');
    const time = new Date().toLocaleTimeString();

    div.className = `log-item log-${type}`;
    div.innerHTML = `<span class="log-time">${time}</span> <span class="log-msg">${msg}</span>`;

    // Append to end
    box.appendChild(div);
    // Auto scroll
    box.scrollTop = box.scrollHeight;
}

async function startSending() {
    const numbers = document.getElementById('numbersInput').value.split('\n').map(n => n.trim()).filter(n => n);
    const message = document.getElementById('messageInput').value;
    const delay = parseInt(document.getElementById('delaySelect').value) || 3000;

    if (numbers.length === 0) return alert('Enter at least one number');
    if (!message && currentTab === 'text') return alert('Enter a message');

    const btn = document.getElementById('sendBtn');
    btn.disabled = true;
    btn.innerHTML = '<i class="ph ph-spinner ph-spin"></i> Sending...';
    document.getElementById('progressContainer').style.display = 'block';

    let fileId = null;
    if (currentTab === 'media') {
        const fileInput = document.getElementById('fileInput');
        if (fileInput.files[0]) {
            log('Uploading file...', 'info');
            const formData = new FormData();
            formData.append('file', fileInput.files[0]);
            try {
                const up = await fetch('/upload', { method: 'POST', body: formData });
                const d = await up.json();
                if (d.success) fileId = d.fileId;
                else throw new Error(d.error);
            } catch (e) {
                log('Upload failed: ' + e.message, 'error');
                btn.disabled = false;
                btn.innerHTML = '<i class="ph-fill ph-paper-plane-right"></i> Start Campaign';
                return;
            }
        } else {
            alert('Please select a file');
            btn.disabled = false;
            return;
        }
    }

    log(`Starting campaign with ${delay}ms delay...`, 'info');

    for (let i = 0; i < numbers.length; i++) {
        const num = numbers[i];

        try {
            const body = { sessionId: currentSessionId, number: num, message, fileId };
            const res = await fetch('/api/send', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(body)
            });
            const d = await res.json();

            if (d.success) {
                log(`Sent to ${num}`, 'success');
                totalSentCount++;
                // document.getElementById('totalSent').innerText = totalSentCount;
            } else {
                log(`Failed ${num}: ${d.error}`, 'error');
            }
        } catch (e) { log(`Error ${num}: ${e.message}`, 'error'); }

        // Progress
        const p = Math.round(((i + 1) / numbers.length) * 100);
        document.getElementById('progressBar').style.width = p + '%';
        document.getElementById('progressText').innerText = p + '%';

        // Delay
        if (i < numbers.length - 1) {
            await new Promise(r => setTimeout(r, delay));
        }
    }

    if (fileId) await fetch(`/cleanup/${fileId}`, { method: 'DELETE' });

    log('Campaign Completed.', 'success');
    btn.disabled = false;
    btn.innerHTML = '<i class="ph-fill ph-paper-plane-right"></i> Start Campaign';
}

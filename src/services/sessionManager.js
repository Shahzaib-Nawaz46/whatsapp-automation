const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode');
const fs = require('fs');
const path = require('path');

const sessions = new Map();
const sessionData = new Map(); // Store QR, status, etc.

const SESSIONS_DIR = './.wwebjs_auth'; // Default wwebjs auth dir

/**
 * Initialize a session
 * @param {string} sessionId 
 */
const startSession = async (sessionId) => {
    if (sessions.has(sessionId)) {
        return sessions.get(sessionId);
    }

    console.log(`Starting session: ${sessionId}`);
    
    // Initialize session data
    sessionData.set(sessionId, {
        status: 'INITIALIZING',
        qr: null,
        ready: false,
        info: null
    });

    const client = new Client({
        authStrategy: new LocalAuth({ clientId: sessionId }),
        puppeteer: {
            headless: true,
            args: ['--no-sandbox', '--disable-setuid-sandbox']
        }
    });

    // Event Listeners
    client.on('qr', async (qr) => {
        try {
            const qrUrl = await qrcode.toDataURL(qr);
            const data = sessionData.get(sessionId);
            if (data) {
                data.qr = qrUrl;
                data.status = 'QR_READY';
                data.ready = false;
                sessionData.set(sessionId, data);
            }
        } catch (err) {
            console.error('Error generating QR:', err);
        }
    });

    client.on('ready', () => {
        console.log(`Session ${sessionId} is ready!`);
        const data = sessionData.get(sessionId);
        if (data) {
            data.status = 'READY';
            data.ready = true;
            data.qr = null;
            sessionData.set(sessionId, data);
        }
    });

    client.on('authenticated', () => {
        console.log(`Session ${sessionId} authenticated`);
        const data = sessionData.get(sessionId);
        if (data) {
            data.status = 'AUTHENTICATED';
            sessionData.set(sessionId, data);
        }
    });

    client.on('auth_failure', () => {
        console.error(`Session ${sessionId} auth failure`);
        const data = sessionData.get(sessionId);
        if (data) {
            data.status = 'AUTH_FAILURE';
            data.qr = null;
            sessionData.set(sessionId, data);
        }
    });

    client.on('disconnected', (reason) => {
        console.log(`Session ${sessionId} disconnected:`, reason);
        const data = sessionData.get(sessionId);
        if (data) {
            data.status = 'DISCONNECTED';
            data.ready = false;
            data.qr = null;
            sessionData.set(sessionId, data);
        }
        // Optional: Auto-destroy or keep for manual restart
        // destroySession(sessionId); 
    });

    try {
        await client.initialize();
    } catch (err) {
        console.error(`Failed to initialize session ${sessionId}:`, err);
        deleteSession(sessionId); // Clean up if init fails hard
        throw err;
    }

    sessions.set(sessionId, client);
    return client;
};

/**
 * Get session status
 * @param {string} sessionId 
 */
const getSessionStatus = (sessionId) => {
    return sessionData.get(sessionId) || { status: 'NOT_FOUND', ready: false };
};

/**
 * Get all sessions (ID and Status)
 */
const getAllSessions = () => {
    const list = [];
    sessionData.forEach((value, key) => {
        list.push({ id: key, ...value });
    });
    return list;
};

/**
 * Delete a session
 * @param {string} sessionId 
 */
const deleteSession = async (sessionId) => {
    const client = sessions.get(sessionId);
    if (client) {
        try {
            await client.destroy();
        } catch (err) {
            console.error(`Error destroying client ${sessionId}:`, err);
        }
        sessions.delete(sessionId);
    }
    
    sessionData.delete(sessionId);

    // Clean up auth files (Optional but good for storage)
    // Note: LocalAuth manages its own files, but sometimes we need to manually clean the folder if we want a hard reset
    const authPath = path.join(SESSIONS_DIR, `session-${sessionId}`);
    if (fs.existsSync(authPath)) {
        fs.rmSync(authPath, { recursive: true, force: true });
    }
    
    console.log(`Session ${sessionId} deleted`);
    return true;
};

/**
 * Get Client instance
 * @param {string} sessionId 
 */
const getClient = (sessionId) => {
    return sessions.get(sessionId);
};

// Start existing sessions from disk on startup
const restoreSessions = () => {
    if (fs.existsSync(SESSIONS_DIR)) {
        const files = fs.readdirSync(SESSIONS_DIR);
        files.forEach(file => {
            if (file.startsWith('session-')) {
                const sessionId = file.replace('session-', '');
                console.log(`Restoring session: ${sessionId}`);
                startSession(sessionId).catch(e => console.error(`Failed to restore ${sessionId}:`, e));
            }
        });
    }
};

module.exports = {
    startSession,
    getSessionStatus,
    getAllSessions,
    deleteSession,
    getClient,
    restoreSessions
};

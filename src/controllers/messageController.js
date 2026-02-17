const sessionManager = require('../services/sessionManager');
const { MessageMedia } = require('whatsapp-web.js');
const fs = require('fs');
const path = require('path');

exports.sendMessage = async (req, res) => {
    const { sessionId, number, message, fileId } = req.body;

    if (!sessionId || !number) {
        return res.status(400).json({ success: false, error: 'Session ID and Number are required' });
    }

    const client = sessionManager.getClient(sessionId);
    if (!client) {
        return res.status(404).json({ success: false, error: 'Session not active or found' });
    }

    // Check if session is ready (optional, but good practice)
    const status = sessionManager.getSessionStatus(sessionId);
    if (!status.ready) {
        return res.status(503).json({ success: false, error: 'Session is not ready (scan QR first)' });
    }

    try {
        const chatId = number.includes('@c.us') ? number : `${number}@c.us`;

        if (fileId) {
            // Logic for file sending (adapted from original)
            const filePath = path.join('uploads', fileId);
            const metaPath = filePath + '.meta';

            if (!fs.existsSync(filePath)) return res.json({ success: false, error: 'File not found' });

            let mimetype = 'application/octet-stream';
            let filename = 'file';

            if (fs.existsSync(metaPath)) {
                try {
                    const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8'));
                    mimetype = meta.mimetype;
                    filename = meta.originalname;
                } catch (e) { console.error('Error reading meta', e); }
            }

            const media = MessageMedia.fromFilePath(filePath);
            media.mimetype = mimetype;
            media.filename = filename;

            await client.sendMessage(chatId, media, {
                caption: message || undefined,
                sendMediaAsDocument: false // Or make this configurable
            });

        } else {
            if (!message) return res.status(400).json({ success: false, error: 'Message content required' });
            await client.sendMessage(chatId, message);
        }

        res.json({ success: true });

    } catch (err) {
        console.error('Send Error:', err);
        res.status(500).json({ success: false, error: err.message });
    }
};

// Re-use the existing file upload logic, but maybe move it to a separate controller?
// For now, we can keep the upload logic in the main app or a separate utility controller since it's session-agnostic until send time.

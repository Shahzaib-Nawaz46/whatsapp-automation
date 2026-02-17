const sessionManager = require('../services/sessionManager');

exports.createSession = async (req, res) => {
    const { sessionId } = req.body;
    if (!sessionId) return res.status(400).json({ error: 'Session ID is required' });

    try {
        await sessionManager.startSession(sessionId);
        res.json({ success: true, message: 'Session initialization started' });
    } catch (error) {
        res.status(500).json({ success: false, error: error.message });
    }
};

exports.getSessionStatus = (req, res) => {
    const { sessionId } = req.params;
    const status = sessionManager.getSessionStatus(sessionId);
    res.json(status);
};

exports.getAllSessions = (req, res) => {
    const sessions = sessionManager.getAllSessions();
    res.json(sessions);
};

exports.deleteSession = async (req, res) => {
    const { sessionId } = req.params;
    await sessionManager.deleteSession(sessionId);
    res.json({ success: true, message: 'Session deleted' });
};

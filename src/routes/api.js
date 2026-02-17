const express = require('express');
const router = express.Router();
const sessionController = require('../controllers/sessionController');
const messageController = require('../controllers/messageController');

// Session Routes
router.post('/sessions', sessionController.createSession);
router.get('/sessions', sessionController.getAllSessions);
router.get('/sessions/:sessionId', sessionController.getSessionStatus);
router.delete('/sessions/:sessionId', sessionController.deleteSession);

// Message Routes
router.post('/send', messageController.sendMessage);

module.exports = router;

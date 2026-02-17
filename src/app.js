const express = require('express');
const path = require('path');
const fs = require('fs');
const apiRoutes = require('./routes/api');
const uploadController = require('./controllers/uploadController');
const multer = require('multer');

const app = express();

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

// Ensure uploads directory exists
const uploadDir = path.join(process.cwd(), 'uploads');
if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir);
}

// Multer Setup
const upload = multer({ dest: 'uploads/' });

// API Routes
app.use('/api', apiRoutes);

// Upload Routes (kept separate for middleware simplicity)
app.post('/upload', upload.single('file'), uploadController.uploadFile);
app.delete('/cleanup/:fileId', uploadController.cleanupFile);

// Serve Frontend
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

module.exports = app;

const fs = require('fs');
const path = require('path');

exports.uploadFile = (req, res) => {
    if (!req.file) return res.json({ success: false, error: 'No file received' });

    // Save metadata so we know the original file type later
    const metaData = {
        originalname: req.file.originalname,
        mimetype: req.file.mimetype
    };
    try {
        fs.writeFileSync(req.file.path + '.meta', JSON.stringify(metaData));
        res.json({
            success: true,
            fileId: req.file.filename,
            filename: req.file.originalname
        });
    } catch (err) {
        console.error('Meta write error:', err);
        res.status(500).json({ success: false, error: 'Failed to save file metadata' });
    }
};

exports.cleanupFile = (req, res) => {
    const fileId = req.params.fileId;
    const filePath = path.join('uploads', fileId);
    try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
        if (fs.existsSync(filePath + '.meta')) fs.unlinkSync(filePath + '.meta');
        res.json({ success: true });
    } catch (e) {
        console.error('Cleanup error:', e);
        res.json({ success: false });
    }
};

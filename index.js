const app = require('./src/app');
const sessionManager = require('./src/services/sessionManager');

const PORT = 3000;

// Restore previous sessions on startup
sessionManager.restoreSessions();

app.listen(PORT, () => {
  console.log(`🚀 Server running on: http://localhost:${PORT}`);
  console.log(`📂 Managing sessions in: ${process.cwd()}/.wwebjs_auth`);
});

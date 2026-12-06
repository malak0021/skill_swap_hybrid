const fs = require('fs');
const path = require('path');

// Load server/.env without any extra dependency (Node >= 20.12). Real environment variables win over the file.
const envPath = path.join(__dirname, '.env');
if (fs.existsSync(envPath)) {
  if (typeof process.loadEnvFile === 'function') {
    try {
      process.loadEnvFile(envPath);
    } catch (err) {
      console.error('Could not read server/.env:', err.message);
      process.exit(1);
    }
  } else {
    console.warn('This Node.js version cannot load .env files (needs >= 20.12). Set environment variables manually.');
  }
}

let PORT;
let UPLOAD_DIR;
let createApp;
try {
  ({ PORT, UPLOAD_DIR } = require('./src/config/constants'));
  ({ createApp } = require('./src/app'));
} catch (err) {
  console.error('\nServer cannot start:\n' + err.message + '\n');
  process.exit(1);
}

const app = createApp();

app.listen(PORT, () => {
  console.log('===============================================');
  console.log(`Skill Swap Architecture Server running on http://localhost:${PORT}`);
  console.log(`Protected attachments directory: ${UPLOAD_DIR}`);
  console.log('===============================================');
});
const { PORT, UPLOAD_DIR } = require('./src/config/constants');
const { createApp } = require('./src/app');

const app = createApp();

app.listen(PORT, () => {
  console.log('===============================================');
  console.log(`Skill Swap Architecture Server running on http://localhost:${PORT}`);
  console.log(`Protected attachments directory: ${UPLOAD_DIR}`);
  console.log('===============================================');
});

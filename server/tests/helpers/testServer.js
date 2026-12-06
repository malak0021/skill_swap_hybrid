/**
 * Boots the real Express app on an ephemeral port against an isolated, empty
 * database + upload folder, so tests never touch server/database.json.
 *
 * IMPORTANT: call startTestServer() before requiring anything from src/ — the
 * config module reads the env vars once at load time. Each *.test.js file runs
 * in its own process (node --test), so this is safe.
 */
const fs = require('fs');
const os = require('os');
const path = require('path');

async function startTestServer() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skill-swap-test-'));
  process.env.SKILL_SWAP_DB_FILE = path.join(dir, 'database.json');
  process.env.SKILL_SWAP_UPLOAD_DIR = path.join(dir, 'uploads');
  // Test-only value (never used outside the test process). The app itself refuses to start without a real secret.
  process.env.SKILL_SWAP_SECRET =
    process.env.SKILL_SWAP_SECRET || 'test-only-secret-not-for-production-use-0123456789';

  const { createApp } = require('../../src/app');
  const app = createApp();
  const server = await new Promise((resolve) => {
    const s = app.listen(0, () => resolve(s));
  });
  const baseUrl = `http://127.0.0.1:${server.address().port}`;

  async function call(method, endpoint, { token, body } = {}) {
    const res = await fetch(`${baseUrl}${endpoint}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {})
      },
      body: body === undefined ? undefined : JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    return { status: res.status, data };
  }

  async function signUp(name, email, extra = {}) {
    const { status, data } = await call('POST', '/api/auth/signup', {
      body: { name, email, password: 'secret123', ...extra }
    });
    if (status !== 201) throw new Error(`signup failed: ${status} ${JSON.stringify(data)}`);
    return { token: data.token, user: data.user };
  }

  async function close() {
    await new Promise((resolve) => server.close(resolve));
    fs.rmSync(dir, { recursive: true, force: true });
  }

  return { baseUrl, call, signUp, close };
}

module.exports = { startTestServer };
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const { spawnSync } = require('child_process');

const serverDir = path.join(__dirname, '..');

function loadConstants(secret) {
  return spawnSync(process.execPath, ['-e', "require('./src/config/constants')"], {
    cwd: serverDir,
    env: { ...process.env, SKILL_SWAP_SECRET: secret },
    encoding: 'utf8'
  });
}

test('config refuses to load when SKILL_SWAP_SECRET is missing or empty', () => {
  const result = loadConstants('');
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /SKILL_SWAP_SECRET/);
});

test('config refuses a secret that is too short', () => {
  const result = loadConstants('short');
  assert.notEqual(result.status, 0);
});

test('config loads with a sufficiently long secret', () => {
  const result = loadConstants('x'.repeat(40));
  assert.equal(result.status, 0, result.stderr);
});
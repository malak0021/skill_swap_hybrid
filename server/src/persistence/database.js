const fs = require('fs');
const path = require('path');
const { DB_FILE } = require('../config/constants');

const DEFAULT_DATA = {
  users: [],
  swaps: [],
  messages: [],
  notifications: [],
  reviews: [],
  skillsCatalog: [],
  transactions: [],
  platform: { revenue: 0 }
};

// Single-process write queue to serialize read-modify-write operations (AD-04 / ASR-09)
let writeQueue = Promise.resolve();

function normalizeSchema(parsed) {
  const db = parsed && typeof parsed === 'object' ? parsed : {};
  if (!Array.isArray(db.users)) db.users = [];
  if (!Array.isArray(db.swaps)) db.swaps = [];
  if (!Array.isArray(db.messages)) db.messages = [];
  if (!Array.isArray(db.notifications)) db.notifications = [];
  if (!Array.isArray(db.reviews)) db.reviews = [];
  if (!Array.isArray(db.skillsCatalog)) db.skillsCatalog = [];
  if (!Array.isArray(db.transactions)) db.transactions = [];
  if (!db.platform || typeof db.platform !== 'object') db.platform = { revenue: 0 };
  if (!Number.isFinite(Number(db.platform.revenue))) db.platform.revenue = 0;

  // Idempotent migration: ensure new schema fields exist without overwriting data (QA-MOD-05)
  db.swaps = db.swaps.map(swap => ({
    ...swap,
    agendaVersion: typeof swap.agendaVersion === 'number' ? swap.agendaVersion : 0,
    confirmedBy: Array.isArray(swap.confirmedBy) ? swap.confirmedBy : [],
    meetingId: swap.meetingId || `meet_${swap.id}`,
    user1Id: swap.user1Id || swap.senderId,
    user2Id: swap.user2Id || swap.receiverId,
    user1Confirmation: Boolean(swap.user1Confirmation),
    user2Confirmation: Boolean(swap.user2Confirmation),
    exchangeMode: swap.exchangeMode || 'credits',
    sessionPrice: Number(swap.sessionPrice) || 0,
    platformFee: Number(swap.platformFee) || 0,
    providerPayout: Number(swap.providerPayout) || 0,
    paymentStatus: swap.paymentStatus || 'not_required',
    completedAt: swap.completedAt || null,
    sessionTimeZone: swap.sessionTimeZone || '',
    sessionStartUtc: swap.sessionStartUtc || null
  }));
  db.users = db.users.map(user => ({ ...user, credits: Number.isFinite(Number(user.credits)) ? Number(user.credits) : 20, walletBalance: Number.isFinite(Number(user.walletBalance)) ? Number(user.walletBalance) : 0, totalEarnings: Number.isFinite(Number(user.totalEarnings)) ? Number(user.totalEarnings) : 0, premiumUntil: user.premiumUntil || null }));

  return db;
}

function loadDB() {
  try {
    if (!fs.existsSync(DB_FILE)) {
      const initial = normalizeSchema({ ...DEFAULT_DATA });
      fs.writeFileSync(DB_FILE, JSON.stringify(initial, null, 2));
      return initial;
    }
    const raw = fs.readFileSync(DB_FILE, 'utf8');
    return normalizeSchema(JSON.parse(raw));
  } catch (err) {
    console.error('Error loading database:', err);
    return normalizeSchema({ ...DEFAULT_DATA });
  }
}

function saveDBAtomic(data) {
  const dir = path.dirname(DB_FILE);
  const tempFile = path.join(dir, `database.${process.pid}.${Date.now()}.tmp`);
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tempFile, DB_FILE);
}

/**
 * Runs an atomic read-modify-write operation inside the single-process lock queue.
 * Prevents concurrent API calls from overwriting each other's writes.
 */
function withDbTransaction(mutator) {
  const task = writeQueue.then(async () => {
    const db = loadDB();
    const result = await mutator(db);
    saveDBAtomic(db);
    return result;
  });

  // Keep queue alive even if one transaction rejects with a validation error
  writeQueue = task.catch(() => {});
  return task;
}

module.exports = {
  loadDB,
  saveDBAtomic,
  withDbTransaction
};
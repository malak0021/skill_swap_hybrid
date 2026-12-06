const express = require('express');
const { loadDB, withDbTransaction } = require('../../persistence/database');
const { requireAuth } = require('../../middleware/authMiddleware');
const { HttpError, sendError } = require('../../utils/HttpError');
const router = express.Router();

function tx(db, userId, type, amount, description, status = 'completed', currency = 'EGP', reference = '') {
  const item = { id: `txn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, userId, type, amount: Number(amount), currency, description, status, reference, createdAt: new Date().toISOString() };
  db.transactions.push(item);
  return item;
}

router.get('/', requireAuth, (req, res) => {
  const db = loadDB();
  const user = db.users.find(u => u.id === req.authUserId);
  if (!user) return res.status(404).json({ error: 'User not found.' });
  const transactions = db.transactions.filter(t => t.userId === user.id).sort((a,b) => new Date(b.createdAt)-new Date(a.createdAt));
  res.json({ walletBalance: Number(user.walletBalance)||0, credits: Number(user.credits)||0, totalEarnings: Number(user.totalEarnings)||0, premiumUntil: user.premiumUntil || null, transactions, platformRevenue: Number(db.platform?.revenue)||0 });
});

// Demo-only wallet funding. Replace this endpoint with a verified payment-provider webhook before production.
router.post('/demo-fund', requireAuth, async (req, res) => {
  const amount = Number(req.body?.amount);
  if (![100, 250, 500, 1000].includes(amount)) return res.status(400).json({ error: 'Choose a supported demo top-up amount.' });
  try {
    const result = await withDbTransaction(db => {
      const user = db.users.find(u => u.id === req.authUserId);
      if (!user) throw new HttpError(404, 'User not found.');
      user.walletBalance = (Number(user.walletBalance)||0) + amount;
      tx(db, user.id, 'wallet_topup', amount, 'Demo wallet top-up (test funds)', 'demo_completed');
      return { walletBalance: user.walletBalance };
    });
    res.json({ message: 'Demo funds added. No real payment was processed.', ...result });
  } catch (err) { sendError(res, err, 'Unable to add demo funds.'); }
});

router.post('/buy-credits', requireAuth, async (req, res) => {
  const credits = Number(req.body?.credits);
  const price = credits === 50 ? 50 : credits === 120 ? 100 : credits === 300 ? 200 : 0;
  if (!price) return res.status(400).json({ error: 'Choose a valid Credits bundle.' });
  try {
    const result = await withDbTransaction(db => {
      const user = db.users.find(u => u.id === req.authUserId);
      if (!user) throw new HttpError(404, 'User not found.');
      if ((Number(user.walletBalance)||0) < price) throw new HttpError(400, 'Insufficient wallet balance. Add demo funds first.');
      user.walletBalance -= price;
      user.credits = (Number(user.credits)||0) + credits;
      db.platform.revenue = (Number(db.platform.revenue)||0) + price;
      tx(db, user.id, 'credits_purchase', -price, `Purchased ${credits} Skill Credits`, 'demo_completed');
      tx(db, user.id, 'credits_grant', credits, `${credits} Skill Credits added to your balance`, 'completed', 'Credits');
      return { walletBalance: user.walletBalance, credits: user.credits };
    });
    res.json({ message: 'Credits added using demo wallet balance.', ...result });
  } catch (err) { sendError(res, err, 'Unable to purchase Credits.'); }
});

router.post('/premium', requireAuth, async (req, res) => {
  const price = 99;
  try {
    const result = await withDbTransaction(db => {
      const user = db.users.find(u => u.id === req.authUserId);
      if (!user) throw new HttpError(404, 'User not found.');
      if ((Number(user.walletBalance)||0) < price) throw new HttpError(400, 'Insufficient wallet balance. Add demo funds first.');
      user.walletBalance -= price;
      const base = user.premiumUntil && new Date(user.premiumUntil) > new Date() ? new Date(user.premiumUntil) : new Date();
      base.setDate(base.getDate() + 30);
      user.premiumUntil = base.toISOString();
      db.platform.revenue = (Number(db.platform.revenue)||0) + price;
      tx(db, user.id, 'premium_subscription', -price, 'Skill Swap Premium — 30 days', 'demo_completed');
      return { walletBalance: user.walletBalance, premiumUntil: user.premiumUntil };
    });
    res.json({ message: 'Premium activated with demo wallet funds.', ...result });
  } catch (err) { sendError(res, err, 'Unable to activate Premium.'); }
});
module.exports = router;

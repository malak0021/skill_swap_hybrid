const express = require('express');
const { loadDB, withDbTransaction } = require('../../persistence/database');
const { requireAuth } = require('../../middleware/authMiddleware');
const { HttpError, sendError } = require('../../utils/HttpError');

const router = express.Router();

// GET /api/notifications/:userId
router.get('/:userId', requireAuth, (req, res) => {
  const { userId } = req.params;
  if (req.authUserId !== userId) {
    return res.status(403).json({ error: 'Unauthorized to access notifications.' });
  }

  const db = loadDB();
  const list = db.notifications.filter(n => n.userId === userId).reverse();
  res.json(list);
});

// PUT /api/notifications/:id/read
router.put('/:id/read', requireAuth, async (req, res) => {
  const { id } = req.params;
  try {
    await withDbTransaction((db) => {
      const notif = db.notifications.find(n => n.id === id);
      if (notif) {
        if (notif.userId !== req.authUserId) {
          throw new HttpError(403, 'Unauthorized.');
        }
        notif.read = true;
      }
    });
    res.json({ ok: true });
  } catch (err) {
    sendError(res, err, 'Failed to update notification.');
  }
});

// PUT /api/notifications/read-all/:userId
router.put('/read-all/:userId', requireAuth, async (req, res) => {
  const { userId } = req.params;
  if (req.authUserId !== userId) {
    return res.status(403).json({ error: 'Unauthorized.' });
  }

  await withDbTransaction((db) => {
    db.notifications.forEach(n => {
      if (n.userId === userId) {
        n.read = true;
      }
    });
  });

  res.json({ ok: true });
});

module.exports = router;

/**
 * Swap HTTP layer: authentication, request validation, transaction handling and
 * response shaping only. All business rules live in swaps.service.js.
 */
const express = require('express');
const { loadDB, withDbTransaction } = require('../../persistence/database');
const { requireAuth } = require('../../middleware/authMiddleware');
const { sendError } = require('../../utils/HttpError');
const { getGoogleMeetIntegrationStatus } = require('./meetingService');
const service = require('./swaps.service');

const router = express.Router();

const VALID_STATUS_CHANGES = ['accepted', 'rejected', 'cancelled'];

// POST /api/swaps — Create a Swap Request
router.post('/', requireAuth, async (req, res) => {
  const senderId = req.authUserId;
  const { receiverId, skillOffered, skillWanted, note, exchangeMode, sessionPrice } = req.body || {};

  if (!receiverId) {
    return res.status(400).json({ error: 'Recipient ID is required.' });
  }
  if (senderId === receiverId) {
    return res.status(400).json({ error: 'You cannot send a swap request to yourself.' });
  }
  if (!skillOffered || !String(skillOffered).trim() || !skillWanted || !String(skillWanted).trim()) {
    return res.status(400).json({ error: 'Both offered and wanted skills must be specified.' });
  }

  try {
    const swap = await withDbTransaction((db) =>
      service.createSwapRequest(db, senderId, { receiverId, skillOffered, skillWanted, note, exchangeMode, sessionPrice })
    );
    res.status(201).json({ message: 'Swap request created', swap });
  } catch (err) {
    sendError(res, err, 'Failed to create swap request.');
  }
});

// GET /api/swaps/:userId — List user swaps with partner privacy
router.get('/:userId', requireAuth, (req, res) => {
  const { userId } = req.params;
  if (req.authUserId !== userId) {
    return res.status(403).json({ error: 'Unauthorized to view another user swaps.' });
  }
  res.json(service.listSwapsForUser(loadDB(), userId));
});

// PUT /api/swaps/:id/status — Enforced State Machine (AD-13)
router.put('/:id/status', requireAuth, async (req, res) => {
  const { status } = req.body || {};
  if (!VALID_STATUS_CHANGES.includes(status)) {
    return res.status(400).json({ error: 'Invalid status transition requested.' });
  }

  try {
    const swap = await withDbTransaction((db) =>
      service.changeSwapStatus(db, req.params.id, req.authUserId, status)
    );
    res.json({ message: `Swap status updated to ${status}`, swap });
  } catch (err) {
    sendError(res, err, 'Failed to update swap status.');
  }
});

// PUT /api/swaps/:id/schedule — Save session schedule & validate meeting URL
router.put('/:id/schedule', requireAuth, async (req, res) => {
  try {
    const swap = await withDbTransaction((db) =>
      service.scheduleSwap(db, req.params.id, req.authUserId, req.body || {})
    );
    res.json({ message: 'Session schedule updated successfully', swap });
  } catch (err) {
    sendError(res, err, 'Failed to schedule session.');
  }
});

// POST /api/swaps/:id/google-meet — Isolated Meeting Integration Check (AD-09)
router.post('/:id/google-meet', requireAuth, (req, res) => {
  const db = loadDB();
  const swap = db.swaps.find((s) => s.id === req.params.id);
  if (!swap) return res.status(404).json({ error: 'Swap not found.' });
  if (swap.senderId !== req.authUserId && swap.receiverId !== req.authUserId) {
    return res.status(403).json({ error: 'Unauthorized.' });
  }
  res.json(getGoogleMeetIntegrationStatus());
});

// PUT /api/swaps/:id/agenda — Duration Enforcement (AD-08) + Optimistic Concurrency Check (AD-11)
router.put('/:id/agenda', requireAuth, async (req, res) => {
  const { agenda } = req.body || {};
  if (!Array.isArray(agenda)) {
    return res.status(400).json({ error: 'Agenda must be an array of topics.' });
  }

  try {
    const swap = await withDbTransaction((db) =>
      service.updateAgenda(db, req.params.id, req.authUserId, req.body)
    );
    res.json({ message: 'Agenda updated successfully', swap });
  } catch (err) {
    sendError(res, err, 'Failed to update agenda.');
  }
});

// PUT /api/swaps/:id/complete — Mutual Completion Confirmation
router.put('/:id/complete', requireAuth, async (req, res) => {
  try {
    const swap = await withDbTransaction((db) =>
      service.confirmCompletion(db, req.params.id, req.authUserId)
    );
    res.json({
      message:
        swap.status === 'completed'
          ? 'Swap marked as fully completed.'
          : 'Your completion is confirmed. Waiting for partner confirmation.',
      swap
    });
  } catch (err) {
    sendError(res, err, 'Failed to confirm completion.');
  }
});

module.exports = router;

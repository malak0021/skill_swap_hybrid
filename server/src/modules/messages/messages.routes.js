const express = require('express');
const fs = require('fs');
const path = require('path');
const { UPLOAD_DIR } = require('../../config/constants');
const { loadDB, withDbTransaction } = require('../../persistence/database');
const { requireAuth } = require('../../middleware/authMiddleware');
const { upload } = require('./uploadMiddleware');
const { HttpError, sendError } = require('../../utils/HttpError');
const { isHttpUrl } = require('../../utils/url');
const { createNotification } = require('../notifications/notification.factory');
const { canUsersChat } = require('../swaps/swaps.service');

const router = express.Router();

function toAuthorizedAssetUrl(attachment) {
  if (!attachment || attachment.isVideoLink || !attachment.url) return attachment;
  if (attachment.url.startsWith('/uploads/materials/')) {
    const fname = path.basename(attachment.url);
    return { ...attachment, url: `/api/messages/attachment/${fname}` };
  }
  return attachment;
}

// POST /api/messages/upload — Upload learning material (authenticated, strict type & size)
router.post('/upload', requireAuth, (req, res) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'File upload rejected.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded or file format rejected.' });
    }

    const fileUrl = `/api/messages/attachment/${req.file.filename}`;
    res.json({
      attachmentId: 'att_' + Date.now(),
      fileName: req.file.filename,
      originalName: req.file.originalname,
      fileType: req.file.mimetype || path.extname(req.file.originalname).replace('.', ''),
      fileSize: req.file.size,
      url: fileUrl
    });
  });
});

// DELETE /api/messages/upload/:filename — Orphan cleanup if message creation fails (QA-AVL-05)
router.delete('/upload/:filename', requireAuth, (req, res) => {
  const safeName = path.basename(req.params.filename);
  const db = loadDB();
  const isReferenced = db.messages.some(
    m => m.attachment && (m.attachment.fileName === safeName || (m.attachment.url || '').endsWith(`/${safeName}`))
  );
  if (isReferenced) {
    return res.status(400).json({ error: 'Cannot delete an attachment already linked to a message.' });
  }
  const targetPath = path.join(UPLOAD_DIR, safeName);
  if (fs.existsSync(targetPath)) {
    fs.unlinkSync(targetPath);
  }
  res.json({ ok: true });
});

// GET /api/messages/attachment/:filename — Participant-only authorized file access (AD-05 / AS-05)
router.get('/attachment/:filename', requireAuth, (req, res) => {
  const safeName = path.basename(req.params.filename);
  const callerId = req.authUserId;
  const db = loadDB();

  const matchingMsg = db.messages.find(
    m =>
      m.attachment &&
      !m.attachment.isVideoLink &&
      (m.attachment.fileName === safeName || (m.attachment.url || '').endsWith(`/${safeName}`))
  );

  if (!matchingMsg) {
    return res.status(404).json({ error: 'Attachment not found.' });
  }

  if (matchingMsg.senderId !== callerId && matchingMsg.receiverId !== callerId) {
    return res.status(403).json({ error: 'Access denied. Only conversation participants can view this file.' });
  }

  const filePath = path.join(UPLOAD_DIR, safeName);
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'Attachment file is missing from storage.' });
  }

  res.sendFile(filePath);
});

// GET /api/messages/:userId — Fetch conversation history for authenticated user
router.get('/:userId', requireAuth, (req, res) => {
  const { userId } = req.params;
  if (req.authUserId !== userId) {
    return res.status(403).json({ error: 'Access denied. You can only read your own conversations.' });
  }

  const db = loadDB();
  const userMessages = db.messages
    .filter(m => m.senderId === userId || m.receiverId === userId)
    .map(m => ({ ...m, attachment: toAuthorizedAssetUrl(m.attachment) }));

  res.json(userMessages);
});

// POST /api/messages — Send message (text and/or attachment/video link)
// Only allowed between users who have an accepted swap (checked server-side, inside the transaction).
router.post('/', requireAuth, async (req, res) => {
  const senderId = req.authUserId;
  const { receiverId, text, attachment } = req.body || {};

  if (!receiverId) {
    return res.status(400).json({ error: 'Recipient ID is required.' });
  }
  if (senderId === receiverId) {
    return res.status(400).json({ error: 'Cannot message yourself.' });
  }
  if ((!text || !String(text).trim()) && !attachment) {
    return res.status(400).json({ error: 'Message text or attachment is required.' });
  }

  if (attachment && attachment.isVideoLink) {
    const url = String(attachment.url || '').trim();
    if (!isHttpUrl(url)) {
      return res.status(400).json({ error: 'Please provide a valid HTTP/HTTPS video URL.' });
    }
  }

  try {
    const createdMsg = await withDbTransaction((db) => {
      const sender = db.users.find(u => u.id === senderId);
      const receiver = db.users.find(u => u.id === receiverId);
      if (!sender || !receiver) {
        throw new HttpError(404, 'Participant not found.');
      }

      if (!canUsersChat(db, senderId, receiverId)) {
        throw new HttpError(
          403,
          'You can only message this user after a swap request between you has been accepted.'
        );
      }

      const newMsg = {
        id: 'msg_' + Date.now(),
        senderId,
        senderName: sender.name,
        receiverId,
        text: text ? String(text).trim() : '',
        attachment: attachment || null,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        createdAt: new Date().toISOString()
      };

      db.messages.push(newMsg);

      const previewText = attachment
        ? `[Attachment: ${attachment.originalName || 'File'}] ${newMsg.text}`
        : newMsg.text;

      db.notifications.push(
        createNotification({
          userId: receiverId,
          type: 'message',
          title: `New message from ${sender.name}`,
          message: previewText.length > 55 ? previewText.slice(0, 55) + '...' : previewText,
          link: 'messages',
          relatedId: senderId
        })
      );

      return newMsg;
    });

    res.status(201).json(createdMsg);
  } catch (err) {
    sendError(res, err, 'Failed to send message.');
  }
});

module.exports = router;
const express = require('express');
const { loadDB, withDbTransaction } = require('../../persistence/database');
const { requireAuth } = require('../../middleware/authMiddleware');
const { HttpError, sendError } = require('../../utils/HttpError');
const { createNotification } = require('../notifications/notification.factory');

const router = express.Router();

// POST /api/reviews — Atomic review creation + centralized rating recalculation (AD-07 / AS-12)
router.post('/', requireAuth, async (req, res) => {
  const reviewerId = req.authUserId;
  const { swapId, revieweeId, rating, comment } = req.body || {};

  if (!swapId || !revieweeId || rating === undefined) {
    return res.status(400).json({ error: 'Swap ID, reviewee, and rating are required.' });
  }
  if (reviewerId === revieweeId) {
    return res.status(400).json({ error: 'You cannot review yourself.' });
  }

  const numRating = Number(rating);
  if (!Number.isInteger(numRating) || numRating < 1 || numRating > 5) {
    return res.status(400).json({ error: 'Rating must be a whole number between 1 and 5.' });
  }

  try {
    const result = await withDbTransaction((db) => {
      const swap = db.swaps.find(s => s.id === swapId);
      if (!swap || swap.status !== 'completed') {
        throw new HttpError(400, 'Reviews can only be submitted after both participants complete the swap.');
      }

      const isParticipant =
        (swap.senderId === reviewerId && swap.receiverId === revieweeId) ||
        (swap.receiverId === reviewerId && swap.senderId === revieweeId);

      if (!isParticipant) {
        throw new HttpError(403, 'Reviewer and reviewee must be the participants of this swap.');
      }

      const duplicate = db.reviews.find(r => r.swapId === swapId && r.reviewerId === reviewerId);
      if (duplicate) {
        throw new HttpError(400, 'You have already submitted a review for this session.');
      }

      const reviewer = db.users.find(u => u.id === reviewerId);
      const revieweeIndex = db.users.findIndex(u => u.id === revieweeId);
      if (revieweeIndex === -1) {
        throw new HttpError(404, 'Reviewed user not found.');
      }

      const newReview = {
        id: 'rev_' + Date.now(),
        swapId,
        reviewerId,
        reviewerName: reviewer ? reviewer.name : 'A Member',
        revieweeId,
        rating: numRating,
        comment: comment && String(comment).trim() ? String(comment).trim() : 'Great skill swap session.',
        date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
      };

      db.reviews.push(newReview);

      const validReviews = db.reviews.filter(r => r.revieweeId === revieweeId);
      const totalScore = validReviews.reduce((sum, r) => sum + Number(r.rating), 0);
      const avg = validReviews.length > 0 ? Number((totalScore / validReviews.length).toFixed(1)) : 0.0;

      db.users[revieweeIndex].rating = avg;
      db.users[revieweeIndex].reviewsCount = validReviews.length;

      db.notifications.push(
        createNotification({
          userId: revieweeId,
          type: 'review_received',
          title: 'New Review Received',
          message: `${newReview.reviewerName} rated you ${numRating}/5: "${newReview.comment}"`,
          link: 'reviews',
          relatedId: newReview.id
        })
      );

      return {
        review: newReview,
        newRating: avg,
        reviewsCount: validReviews.length
      };
    });

    res.status(201).json({
      message: 'Review submitted successfully',
      ...result
    });
  } catch (err) {
    sendError(res, err, 'Failed to submit review.');
  }
});

// GET /api/reviews/:userId — Read persisted reviews for a user
router.get('/:userId', (req, res) => {
  const { userId } = req.params;
  const db = loadDB();
  const userReviews = db.reviews.filter(r => r.revieweeId === userId).reverse();
  res.json(userReviews);
});

module.exports = router;

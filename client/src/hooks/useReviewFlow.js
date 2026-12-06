import { useState } from 'react';
import { api } from '../services/api';

/** Review modal state + submission. Remembers which swaps were already reviewed. */
export function useReviewFlow({ refresh, showToast, handleUnauthorized }) {
  const [reviewModalSwap, setReviewModalSwap] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [submittedSwapIds, setSubmittedSwapIds] = useState(() => new Set());

  const markSubmitted = (swapId) => setSubmittedSwapIds((prev) => new Set(prev).add(swapId));

  const openReviewModal = (swap) => {
    setReviewModalSwap(swap);
    setReviewRating(5);
    setReviewComment('');
  };

  const closeReviewModal = () => setReviewModalSwap(null);

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (!reviewModalSwap) return;
    setReviewSubmitting(true);

    const revieweeId = reviewModalSwap.isSender ? reviewModalSwap.receiverId : reviewModalSwap.senderId;

    try {
      const data = await api.submitReview({
        swapId: reviewModalSwap.id,
        revieweeId,
        rating: Number(reviewRating),
        comment: reviewComment,
      });

      markSubmitted(reviewModalSwap.id);
      setReviewModalSwap(null);
      setReviewComment('');
      showToast(`Review submitted. Partner average rating is now ${data.newRating}.`);
      await refresh();
    } catch (err) {
      if (!handleUnauthorized(err)) {
        if (err.message?.includes('already submitted')) {
          markSubmitted(reviewModalSwap.id);
          setReviewModalSwap(null);
        }
        showToast(err.message, 'error');
      }
    } finally {
      setReviewSubmitting(false);
    }
  };

  return {
    reviewModalSwap,
    reviewRating,
    setReviewRating,
    reviewComment,
    setReviewComment,
    reviewSubmitting,
    submittedSwapIds,
    openReviewModal,
    closeReviewModal,
    handleSubmitReview,
  };
}

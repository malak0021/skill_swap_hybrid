import { Star } from 'lucide-react';
import { Button, Modal, Textarea } from '../ui';
import './modals.css';

export default function ReviewModal({
  swap,
  rating,
  onRatingChange,
  comment,
  onCommentChange,
  submitting,
  onClose,
  onSubmit,
}) {
  return (
    <Modal
      open={Boolean(swap)}
      onClose={onClose}
      size="sm"
      title="Rate Swap Session"
      description={swap ? `How was your experience learning from ${swap.partner?.name}?` : undefined}
      footer={
        <>
          <Button type="button" variant="secondary" onClick={onClose}>Cancel</Button>
          <Button type="submit" form="reviewForm" loading={submitting} icon={Star}>
            {submitting ? 'Saving...' : 'Submit Review'}
          </Button>
        </>
      }
    >
      {swap && (
        <form id="reviewForm" onSubmit={onSubmit} className="modal-stack">
          <div className="ui-field">
            <span className="ui-label">Star Rating (1 to 5)</span>
            <div className="modal-stars-row" role="radiogroup" aria-label="Star rating">
              {[1, 2, 3, 4, 5].map((star) => {
                const active = star <= rating;
                return (
                  <button
                    key={star}
                    type="button"
                    role="radio"
                    aria-checked={rating === star}
                    aria-label={`${star} ${star === 1 ? 'star' : 'stars'}`}
                    className={`modal-star-btn${active ? ' is-active' : ''}`}
                    onClick={() => onRatingChange(star)}
                  >
                    <Star size={18} strokeWidth={2} fill={active ? 'currentColor' : 'none'} />
                  </button>
                );
              })}
              <span className="modal-star-label">{rating} / 5</span>
            </div>
          </div>

          <Textarea
            label="Feedback & Review"
            required
            rows={3}
            placeholder="Share specific feedback on your session..."
            value={comment}
            onChange={(e) => onCommentChange(e.target.value)}
          />
        </form>
      )}
    </Modal>
  );
}

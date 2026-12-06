import { Star, UserRound } from 'lucide-react';
import { Card, EmptyState } from '../ui';
import './reviews.css';

export default function ReviewsView({ currentUser, reviews }) {
  const hasReviews = currentUser.reviewsCount > 0;

  return (
    <div className="rev">
      <Card padding="lg" className="rev-summary-card">
        <h2 className="rev-title">Peer Reviews &amp; Ratings</h2>
        <p className="rev-subtitle">
          Ratings and review counts are calculated directly from verified completed Skill Swap sessions.
        </p>

        <div className="rev-banner">
          <div className="rev-score-box">
            <div className="rev-score-value">{hasReviews ? currentUser.rating : '0.0'}</div>
            <div className="rev-score-count">
              {hasReviews
                ? `Based on ${currentUser.reviewsCount} ${currentUser.reviewsCount === 1 ? 'review' : 'reviews'}`
                : 'No reviews yet'}
            </div>
          </div>

          <div className="rev-banner-copy">
            {hasReviews ? (
              <p>
                Maintain your peer rating by attending scheduled sessions on time and collaborating clearly on agendas.
              </p>
            ) : (
              <p>
                You have not received any reviews yet. Complete a skill swap session with a peer to receive your first rating.
              </p>
            )}
          </div>
        </div>
      </Card>

      <div className="rev-list-section">
        <h3 className="rev-list-heading">Received Reviews ({reviews.length})</h3>

        {reviews.length === 0 ? (
          <EmptyState
            icon={Star}
            title="No reviews yet"
            description="Reviews submitted by your swap partners after completing sessions will appear here."
          />
        ) : (
          <div className="rev-list">
            {reviews.map((rev) => (
              <Card key={rev.id} padding="md" className="rev-item">
                <div className="rev-item-top">
                  <span className="rev-reviewer">
                    <UserRound size={15} strokeWidth={2} aria-hidden="true" />
                    <span>Reviewer: {rev.reviewerName}</span>
                  </span>

                  <span className="rev-stars" aria-label={`Rated ${rev.rating} out of 5`}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star
                        key={n}
                        size={15}
                        strokeWidth={2}
                        className={n <= rev.rating ? 'rev-star-filled' : 'rev-star-empty'}
                        fill={n <= rev.rating ? 'currentColor' : 'none'}
                        aria-hidden="true"
                      />
                    ))}
                    <span className="rev-rating-num">({rev.rating}/5)</span>
                  </span>
                </div>

                <p className="rev-comment">"{rev.comment}"</p>
                <span className="rev-date">{rev.date}</span>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

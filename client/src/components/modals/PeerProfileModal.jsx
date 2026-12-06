import { GraduationCap, Handshake, MessageCircle, Star } from 'lucide-react';
import { Badge, Button, Modal } from '../ui';
import './modals.css';

export default function PeerProfileModal({ student, onClose, onRequestSwap, onOpenChat }) {
  const hasReviews = student?.reviewsCount > 0;

  return (
    <Modal
      open={Boolean(student)}
      onClose={onClose}
      title={student?.name || 'Student Profile'}
      footer={
        student && (
          <>
            <Button variant="secondary" onClick={onClose}>Close</Button>
            <Button variant="secondary" icon={MessageCircle} onClick={() => onOpenChat(student)}>
              Chat
            </Button>
            <Button icon={Handshake} onClick={() => onRequestSwap(student)}>
              Request Swap
            </Button>
          </>
        )
      }
    >
      {student && (
        <div className="modal-stack">
          <div className="modal-peer-head">
            <div className="modal-peer-sub">
              <GraduationCap size={15} strokeWidth={2} aria-hidden="true" />
              <span>{student.faculty || 'University Peer'} • Age: {student.age ?? 'Not set'}</span>
            </div>
            <Badge tone={hasReviews ? 'brand' : 'neutral'} size="sm" icon={Star}>
              {hasReviews ? `${student.rating} (${student.reviewsCount})` : '0.0 (No reviews)'}
            </Badge>
          </div>

          <p className="modal-peer-bio">
            {student.bio || 'Student ready for reciprocal peer skill swapping.'}
          </p>

          <div className="modal-skill-box is-teach">
            <div className="modal-skill-label">Can Teach</div>
            <div className="modal-skill-val">{student.skillsToTeach?.join(', ') || 'None listed'}</div>
          </div>

          <div className="modal-skill-box">
            <div className="modal-skill-label">Wants to Learn</div>
            <div className="modal-skill-val">{student.skillsToLearn?.join(', ') || 'None listed'}</div>
          </div>
        </div>
      )}
    </Modal>
  );
}

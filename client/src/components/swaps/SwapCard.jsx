import {
  ArrowLeftRight,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  MessageCircle,
  Pencil,
  Star,
  Video,
  X,
} from 'lucide-react';
import { Badge, Button, Card } from '../ui';
import AgendaBuilder from './AgendaBuilder';
import { getJoinUrl } from '../../utils/meetingUrl';
import { formatLocalDateTime } from '../../utils/timezones';
import './agenda-edit.css';

export default function SwapCard({
  swap,
  currentUserId,
  hasSubmittedReview,
  onUpdateStatus,
  onOpenScheduleModal,
  onOpenChat,
  onAddAgendaItem,
  onEditAgendaItem,
  onRemoveAgendaItem,
  onConfirmAgenda,
  onConfirmCompletion,
  onOpenReviewModal,
  agendaError,
}) {
  const isIncoming = !swap.isSender;
  const partnerName = swap.partner?.name || 'Peer Member';
  const meetingDuration = Number(swap.sessionDuration) || 60;
  const isActiveOrDone =
    swap.status === 'accepted' || swap.status === 'scheduled' || swap.status === 'completed';
  const userConfirmedCompletion = (swap.confirmedBy || []).includes(currentUserId);
  const joinUrl = getJoinUrl(swap.meetingLink);
  const localStart = formatLocalDateTime(swap.sessionStartUtc);

  const statusTone =
    swap.status === 'completed' || swap.status === 'accepted' || swap.status === 'scheduled'
      ? 'brand'
      : swap.status === 'rejected' || swap.status === 'cancelled'
        ? 'danger'
        : 'neutral';

  return (
    <Card as="article" padding="none" className="swap-card">
      <div className="swap-card-body">
        <div className="swap-card-top">
          <div className="swap-direction">
            <Badge tone={isIncoming ? 'brand' : 'neutral'} appearance="soft" size="sm">
              {isIncoming ? 'Incoming' : 'Outgoing'}
            </Badge>
            <h3 className="swap-partner">
              {isIncoming ? `From: ${partnerName}` : `To: ${partnerName}`}
            </h3>
          </div>
          <Badge tone={statusTone} appearance={swap.status === 'completed' ? 'solid' : 'soft'} size="sm">
            {swap.status.toUpperCase()}
          </Badge>
        </div>

        <div className="swap-trade">
          <span>Teaching <strong>{swap.skillOffered}</strong></span>
          <ArrowLeftRight size={15} strokeWidth={2} className="swap-trade-icon" aria-hidden="true" />
          <span>Learning <strong>{swap.skillWanted}</strong></span>
        </div>

        {swap.note && <blockquote className="swap-note">{swap.note}</blockquote>}

        {isIncoming && swap.status === 'pending' && (
          <div className="swap-pending-actions">
            <Button icon={Check} onClick={() => onUpdateStatus(swap.id, 'accepted')}>
              Accept Swap
            </Button>
            <Button variant="danger" icon={X} onClick={() => onUpdateStatus(swap.id, 'rejected')}>
              Decline
            </Button>
          </div>
        )}

        {!isIncoming && swap.status === 'pending' && (
          <div className="swap-pending-actions">
            <Button variant="secondary" size="sm" icon={X} onClick={() => onUpdateStatus(swap.id, 'cancelled')}>
              Cancel Request
            </Button>
          </div>
        )}

        {swap.status === 'completed' && (
          <div className="swap-completed-summary">
            <div><CheckCircle2 size={17} /><strong>Completed</strong></div>
            <p>Completed on {swap.completedAt ? new Date(swap.completedAt).toLocaleDateString() : (swap.sessionDate || 'date not recorded')}.</p>
            <p>{swap.exchangeMode === 'paid' ? `Paid session · ${Number(swap.sessionPrice || 0).toLocaleString()} EGP · Platform fee: ${Number(swap.platformFee || 0).toLocaleString()} EGP · Provider receives: ${Number(swap.providerPayout || 0).toLocaleString()} EGP · Payment: ${swap.paymentStatus || 'pending'}` : `Credits session · ${swap.creditsAwarded || 10} credits awarded to the skill provider.`}</p>
            {hasSubmittedReview ? <Badge tone="brand" appearance="soft">Review Submitted</Badge> : <Button icon={Star} onClick={() => onOpenReviewModal(swap)}>Leave Review &amp; Rating</Button>}
          </div>
        )}

        {isActiveOrDone && swap.status !== 'completed' && (
          <div className="swap-workflow">
            {/* Contact info: Email only, NO PHONES */}
            <div className="swap-contact-bar">
              <div className="swap-contact-text">
                <Lock size={15} strokeWidth={2} aria-hidden="true" />
                <span>
                  Contact Email: <strong>{swap.partner?.email}</strong> (Use in-app private chat for messaging)
                </span>
              </div>
              <Button variant="primary" size="sm" icon={MessageCircle} onClick={() => onOpenChat(swap.partner?.id)}>
                Open In-App Chat
              </Button>
            </div>

            <div className="swap-meeting-meta"><span>Meeting ID: <strong>{swap.meetingId || swap.id}</strong></span><span>User 1 ID: <strong>{swap.user1Id || swap.senderId}</strong></span><span>User 2 ID: <strong>{swap.user2Id || swap.receiverId}</strong></span><span>Payment / Credits: <strong>{swap.exchangeMode === 'paid' ? `${swap.sessionPrice || 0} EGP · ${swap.paymentStatus || 'Awaiting payment'}` : '10 Credits on completion'}</strong></span><span>User 1: <strong>{swap.user1Confirmation ? 'Confirmed' : 'Waiting'}</strong></span><span>User 2: <strong>{swap.user2Confirmation ? 'Confirmed' : 'Waiting'}</strong></span></div>
            {/* Session Scheduling & Real Meeting URL */}
            <div className="swap-schedule-box">
              <div className="swap-schedule-head">
                <h4 className="swap-schedule-title">
                  <Calendar size={16} strokeWidth={2} aria-hidden="true" />
                  <span>Session Schedule &amp; Meeting Link</span>
                </h4>
                {swap.status !== 'completed' && (
                  <Button variant="secondary" size="sm" icon={Pencil} onClick={() => onOpenScheduleModal(swap)}>
                    Edit Schedule
                  </Button>
                )}
              </div>

              <div className="swap-schedule-meta">
                <div>
                  <span className="swap-meta-lbl">Date</span>
                  <span className="swap-meta-val">{swap.sessionDate || 'Not set'}</span>
                </div>
                <div>
                  <span className="swap-meta-lbl">Time</span>
                  <span className="swap-meta-val">{swap.sessionTime || 'Not set'}</span>
                </div>
                <div>
                  <span className="swap-meta-lbl">Time Zone</span>
                  <span className="swap-meta-val">{swap.sessionTimeZone ? swap.sessionTimeZone.replaceAll('_', ' ') : 'Not set'}</span>
                </div>
                <div>
                  <span className="swap-meta-lbl">Duration</span>
                  <span className="swap-meta-val">
                    <Clock size={13} strokeWidth={2} aria-hidden="true" /> {meetingDuration} min
                  </span>
                </div>
              </div>

              {localStart && (
                <p className="swap-local-time">Your local time: <strong>{localStart}</strong></p>
              )}

              <div>
                {joinUrl ? (
                  <a
                    href={joinUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="swap-join-link"
                  >
                    <Video size={15} strokeWidth={2} aria-hidden="true" />
                    <span>Join Meeting</span>
                  </a>
                ) : (
                  <p className="swap-no-link">
                    No valid meeting link saved yet. Click Edit Schedule to generate or paste a real Google Meet URL.
                  </p>
                )}
              </div>
            </div>

            <AgendaBuilder
              swap={swap}
              onAddAgendaItem={onAddAgendaItem}
              onEditAgendaItem={onEditAgendaItem}
              onRemoveAgendaItem={onRemoveAgendaItem}
              onConfirmAgenda={onConfirmAgenda}
              agendaError={agendaError}
            />

            <div className="swap-footer-actions">
              <Button type="button" variant={userConfirmedCompletion ? 'secondary' : 'primary'} disabled={userConfirmedCompletion} icon={CheckCircle2} onClick={() => onConfirmCompletion(swap.id)}>
                {userConfirmedCompletion ? 'Confirmed by You · Waiting for Partner' : 'Confirm Session Completed'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}
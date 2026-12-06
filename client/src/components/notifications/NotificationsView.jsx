import { ArrowRight, Bell, CheckCheck, Handshake, MessageCircle, Star, UserRound } from 'lucide-react';
import { Button, Card, EmptyState } from '../ui';
import { cleanLabelText, formatRelativeTime } from '../../utils/formatters';
import './notifications.css';

function getNotificationIcon(type) {
  switch (type) {
    case 'swap_request':
    case 'swap_accepted':
    case 'session_scheduled':
    case 'swap_completed':
      return Handshake;
    case 'message':
      return MessageCircle;
    case 'review_received':
      return Star;
    default:
      return UserRound;
  }
}

export default function NotificationsView({
  notifications,
  unreadCount,
  onMarkAllRead,
  onNotificationClick,
}) {
  return (
    <Card padding="lg" className="notif-card">
      <div className="notif-head">
        <div>
          <h2 className="notif-title">Notifications</h2>
          <p className="notif-subtitle">Select any notification to jump straight to the relevant swap, chat, or review.</p>
        </div>
        {unreadCount > 0 && (
          <Button variant="secondary" size="sm" icon={CheckCheck} onClick={onMarkAllRead}>
            Mark all as read
          </Button>
        )}
      </div>

      {notifications.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications yet"
          description="Alerts for new swap requests, messages, schedules, and reviews will appear here."
          bordered={false}
        />
      ) : (
        <div className="notif-list">
          {notifications.map((n) => {
            const TypeIcon = getNotificationIcon(n.type);
            return (
              <button
                key={n.id}
                type="button"
                onClick={() => onNotificationClick(n)}
                className={`notif-item${n.read ? '' : ' is-unread'}`}
              >
                <span className="notif-item-icon" aria-hidden="true">
                  <TypeIcon size={17} strokeWidth={2} />
                </span>

                <span className="notif-item-body">
                  <span className="notif-item-top">
                    {!n.read && <span className="notif-dot" aria-label="Unread" />}
                    <span className="notif-item-title">{cleanLabelText(n.title)}</span>
                  </span>
                  <span className="notif-item-msg">{n.message}</span>
                  <span className="notif-item-time">{formatRelativeTime(n.createdAt) || 'Earlier'}</span>
                </span>

                <ArrowRight size={16} strokeWidth={2} className="notif-arrow" aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}
    </Card>
  );
}
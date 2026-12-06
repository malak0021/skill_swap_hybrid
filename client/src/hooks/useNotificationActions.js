import { api } from '../services/api';
import { TABS } from '../config/constants';

/** Click / mark-all handlers for the notifications list. */
export function useNotificationActions({
  currentUser,
  students,
  setNotifications,
  setChatPartner,
  setActiveTab,
  handleUnauthorized,
}) {
  const handleNotificationClick = async (notif) => {
    if (!notif.read) {
      api.markNotificationRead(notif.id).catch(() => {});
      setNotifications((prev) => prev.map((n) => (n.id === notif.id ? { ...n, read: true } : n)));
    }
    if (notif.link === 'messages') {
      const partner = students.find((s) => s.id === notif.relatedId);
      if (partner) setChatPartner(partner);
      setActiveTab(TABS.messages);
    } else if ([TABS.swaps, TABS.reviews, TABS.profile].includes(notif.link)) {
      setActiveTab(notif.link);
    }
  };

  const handleMarkAllNotificationsRead = async () => {
    try {
      await api.markAllNotificationsRead(currentUser.id);
      setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    } catch (err) {
      handleUnauthorized(err);
    }
  };

  return { handleNotificationClick, handleMarkAllNotificationsRead };
}

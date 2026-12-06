/**
 * Single place that knows the shape of a notification record.
 * Every module that notifies a user builds the record through here so the
 * schema never drifts. `createdAt` (ISO string) is the source of truth for
 * time display; the client formats it as relative time.
 */
function createNotification({ userId, type, title, message, link, relatedId, id }) {
  return {
    id: id || 'notif_' + Date.now(),
    userId,
    type,
    title,
    message,
    read: false,
    link,
    relatedId,
    createdAt: new Date().toISOString()
  };
}

module.exports = { createNotification };
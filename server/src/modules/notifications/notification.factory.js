/**
 * Single place that knows the shape of a notification record.
 * Every module that notifies a user builds the record through here so the
 * schema (and the "Just now" label the UI expects) never drifts.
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
    time: 'Just now'
  };
}

module.exports = { createNotification };

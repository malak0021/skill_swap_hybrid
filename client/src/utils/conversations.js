/**
 * Swap statuses that unlock messaging. Mirrors CHAT_ALLOWED_SWAP_STATUSES on the server
 * (the server is the source of truth and enforces it; this only drives the UI).
 */
export const CHAT_SWAP_STATUSES = ['accepted', 'scheduled', 'completed'];

export function canChatWith(mySwaps, partnerId) {
  return (mySwaps || []).some((s) => s.partner?.id === partnerId && CHAT_SWAP_STATUSES.includes(s.status));
}

/**
 * Peers the user can chat with: anyone they exchanged a message with (history)
 * or share an accepted swap with (never the user themself).
 */
export function getConversationPartners({ students, messages, mySwaps, currentUserId }) {
  return (students || []).filter((st) => {
    if (st.id === currentUserId) return false;
    const hasMsg = (messages || []).some((m) => m.senderId === st.id || m.receiverId === st.id);
    return hasMsg || canChatWith(mySwaps, st.id);
  });
}

export const ACTIVE_SWAP_STATUSES = ['pending', 'accepted', 'scheduled'];

export function countActiveSwaps(mySwaps) {
  return (mySwaps || []).filter((s) => ACTIVE_SWAP_STATUSES.includes(s.status)).length;
}

export function countUnread(notifications) {
  return (notifications || []).filter((n) => !n.read).length;
}
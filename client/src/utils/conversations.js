/**
 * Peers the user can chat with: anyone they exchanged a message with
 * or share a swap with (never the user themself).
 */
export function getConversationPartners({ students, messages, mySwaps, currentUserId }) {
  return (students || []).filter((st) => {
    if (st.id === currentUserId) return false;
    const hasMsg = (messages || []).some((m) => m.senderId === st.id || m.receiverId === st.id);
    const hasSwap = (mySwaps || []).some((s) => s.partner?.id === st.id);
    return hasMsg || hasSwap;
  });
}

export const ACTIVE_SWAP_STATUSES = ['pending', 'accepted', 'scheduled'];

export function countActiveSwaps(mySwaps) {
  return (mySwaps || []).filter((s) => ACTIVE_SWAP_STATUSES.includes(s.status)).length;
}

export function countUnread(notifications) {
  return (notifications || []).filter((n) => !n.read).length;
}

/**
 * Swap domain service (state machine, scheduling, agenda, completion).
 *
 * Every function receives the already-loaded `db` object (the caller runs it inside
 * withDbTransaction) and mutates / returns plain data. No Express, no I/O —
 * which keeps the business rules unit-testable and the route layer thin.
 */
const { HttpError } = require('../../utils/HttpError');
const { createNotification } = require('../notifications/notification.factory');
const { validateRealMeetingUrl } = require('./meetingService');
const { isValidTimeZone, zonedTimeToUtcIso } = require('../../utils/timezone');

const ACTIVE_STATUSES = ['pending', 'accepted', 'scheduled'];
// A swap that was accepted (and therefore may be scheduled / completed) unlocks messaging between its two users.
const CHAT_ALLOWED_SWAP_STATUSES = ['accepted', 'scheduled', 'completed'];

function findSwapOrThrow(db, swapId) {
  const swap = db.swaps.find((s) => s.id === swapId);
  if (!swap) throw new HttpError(404, 'Swap not found.');
  return swap;
}

function assertParticipant(swap, actorId, message) {
  if (swap.senderId !== actorId && swap.receiverId !== actorId) {
    throw new HttpError(403, message);
  }
}

function addTransaction(db, userId, type, amount, description, status, reference) {
  if (!Array.isArray(db.transactions)) db.transactions = [];
  db.transactions.push({ id: `txn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`, userId, type, amount: Number(amount), currency: type.startsWith('credits') ? 'Credits' : 'EGP', description, status, reference, createdAt: new Date().toISOString() });
}

function sumAgenda(agenda) {
  return (agenda || []).reduce((sum, it) => sum + (Number(it.duration) || 0), 0);
}

// ---------------------------------------------------------------------------
// Messaging permission: two users may chat only if they share an accepted swap
// ---------------------------------------------------------------------------
function canUsersChat(db, userAId, userBId) {
  if (!userAId || !userBId || userAId === userBId) return false;
  return (db.swaps || []).some(
    (s) =>
      CHAT_ALLOWED_SWAP_STATUSES.includes(s.status) &&
      ((s.senderId === userAId && s.receiverId === userBId) ||
        (s.senderId === userBId && s.receiverId === userAId))
  );
}

// ---------------------------------------------------------------------------
// Create
// ---------------------------------------------------------------------------
function createSwapRequest(db, senderId, { receiverId, skillOffered, skillWanted, note, exchangeMode = 'credits', sessionPrice = 0 }) {
  const sender = db.users.find((u) => u.id === senderId);
  const receiver = db.users.find((u) => u.id === receiverId);
  if (!sender || !receiver) {
    throw new HttpError(404, 'Selected peer could not be found.');
  }

  const duplicate = db.swaps.find(
    (s) =>
      ((s.senderId === senderId && s.receiverId === receiverId) ||
        (s.senderId === receiverId && s.receiverId === senderId)) &&
      ACTIVE_STATUSES.includes(s.status)
  );
  if (duplicate) {
    throw new HttpError(400, 'An active swap request or session already exists with this user.');
  }

  const offered = String(skillOffered).trim();
  const wanted = String(skillWanted).trim();

  const mode = exchangeMode === 'paid' ? 'paid' : 'credits';
  if (!Number.isFinite(Number(sender.credits))) sender.credits = 20;
  const price = mode === 'paid' ? Math.max(0, Number(sessionPrice) || Number(receiver.hourlyRate) || 0) : 0;
  if (mode === 'paid' && (Number(sender.walletBalance) || 0) < price) throw new HttpError(400, `Insufficient wallet balance. You need ${price} EGP; add funds in Wallet first.`);
  if (mode === 'credits' && (Number(sender.credits) || 0) < 10) throw new HttpError(400, 'You need at least 10 credits to request a Credits session.');
  if (mode === 'paid' && price <= 0) throw new HttpError(400, 'This provider has not set a paid session price yet.');
  const swapId = 'swap_' + Date.now();
  const swap = {
    id: swapId,
    meetingId: 'meet_' + Date.now().toString(36),
    user1Id: senderId,
    user2Id: receiverId,
    user1Confirmation: false,
    user2Confirmation: false,
    exchangeMode: mode,
    sessionPrice: price,
    platformFee: mode === 'paid' ? Math.round(price * 0.10 * 100) / 100 : 0,
    providerPayout: mode === 'paid' ? Math.round(price * 0.90 * 100) / 100 : 0,
    paymentStatus: mode === 'paid' ? 'paid_held_in_escrow' : 'not_required',
    creditReward: mode === 'credits' ? 10 : 0,
    senderId,
    receiverId,
    skillOffered: offered,
    skillWanted: wanted,
    note: note && String(note).trim() ? String(note).trim() : 'Let us swap skills and learn together.',
    status: 'pending',
    sessionDate: '',
    sessionTime: '',
    sessionTimeZone: '',
    sessionStartUtc: null,
    sessionDuration: 30,
    meetingLink: '',
    agenda: [
      { id: 'ag_1', title: `Learn ${wanted}`, duration: 15 },
      { id: 'ag_2', title: `Teach ${offered}`, duration: 15 }
    ],
    agendaConfirmed: false,
    agendaVersion: 0,
    confirmedBy: [],
    completedAt: null,
    createdAt: new Date().toISOString()
  };

  if (mode === 'credits') { sender.credits = (Number(sender.credits) || 0) - 10; swap.creditsHeld = 10; addTransaction(db, senderId, 'credits_hold', -10, `10 Credits reserved for ${wanted} session`, 'held', swap.id); }
  if (mode === 'paid') { sender.walletBalance = (Number(sender.walletBalance)||0) - price; swap.paymentHeld = price; addTransaction(db, senderId, 'session_payment', -price, `Paid session booking for ${wanted}`, 'held_in_escrow', swap.id); }
  db.swaps.push(swap);
  db.notifications.push(
    createNotification({
      userId: receiverId,
      type: 'swap_request',
      title: 'New Skill Swap Request',
      message: `${sender.name} wants to swap ${swap.skillOffered} for ${swap.skillWanted}.`,
      link: 'swaps',
      relatedId: swap.id
    })
  );

  return swap;
}

// ---------------------------------------------------------------------------
// Status state machine (AD-13)
// ---------------------------------------------------------------------------
function changeSwapStatus(db, swapId, actorId, status) {
  const swap = findSwapOrThrow(db, swapId);
  assertParticipant(swap, actorId, 'Unauthorized to modify this swap.');

  if (swap.status !== 'pending') {
    throw new HttpError(400, `Cannot change swap status from '${swap.status}' to '${status}'.`);
  }
  if ((status === 'accepted' || status === 'rejected') && swap.receiverId !== actorId) {
    throw new HttpError(403, 'Only the recipient can accept or decline a pending swap request.');
  }
  if (status === 'cancelled' && swap.senderId !== actorId) {
    throw new HttpError(403, 'Only the sender can cancel a pending swap request.');
  }

  swap.status = status;
  if ((status === 'rejected' || status === 'cancelled') && swap.exchangeMode === 'paid' && swap.paymentHeld && !swap.paymentRefunded) {
    const requester = db.users.find((u) => u.id === swap.senderId);
    if (requester) requester.walletBalance = (Number(requester.walletBalance)||0) + Number(swap.paymentHeld);
    swap.paymentRefunded = true; swap.paymentStatus = 'refunded';
    const heldTx = (db.transactions || []).find(t => t.reference === swap.id && t.type === 'session_payment');
    if (heldTx) heldTx.status = 'refunded';
    addTransaction(db, swap.senderId, 'session_refund', Number(swap.paymentHeld), `Refund for cancelled session ${swap.id}`, 'completed', swap.id);
  }
  if ((status === 'rejected' || status === 'cancelled') && swap.exchangeMode === 'credits' && swap.creditsHeld && !swap.creditsRefunded) {
    const requester = db.users.find((u) => u.id === swap.senderId);
    if (requester) requester.credits = (Number(requester.credits) || 0) + Number(swap.creditsHeld);
    swap.creditsRefunded = true;
    swap.paymentStatus = 'credits_refunded';
    const heldTx = (db.transactions || []).find(t => t.reference === swap.id && t.type === 'credits_hold');
    if (heldTx) heldTx.status = 'refunded';
    addTransaction(db, swap.senderId, 'credits_refund', Number(swap.creditsHeld), `Refunded reserved Credits for ${swap.id}`, 'completed', swap.id);
  }

  if (status === 'accepted') {
    db.notifications.push(
      createNotification({
        userId: swap.senderId,
        type: 'swap_accepted',
        title: 'Swap Request Accepted',
        message: 'Your partner accepted your skill swap. Propose a schedule and agenda now.',
        link: 'swaps',
        relatedId: swap.id
      })
    );
  }

  return swap;
}

// ---------------------------------------------------------------------------
// Schedule + time zone + meeting link
// ---------------------------------------------------------------------------
function scheduleSwap(db, swapId, actorId, { sessionDate, sessionTime, sessionDuration, meetingLink, sessionTimeZone }) {
  const swap = findSwapOrThrow(db, swapId);
  assertParticipant(swap, actorId, 'Unauthorized to schedule this swap.');

  if (swap.status !== 'accepted' && swap.status !== 'scheduled') {
    throw new HttpError(400, 'Only accepted or scheduled swaps can be rescheduled.');
  }

  // Validate everything first so a rejected request never leaves a half-applied schedule.
  let nextDuration;
  if (sessionDuration !== undefined) {
    nextDuration = Number(sessionDuration);
    if (!Number.isInteger(nextDuration) || nextDuration <= 0) {
      throw new HttpError(400, 'Session duration must be a positive number of minutes.');
    }
  }

  let nextTimeZone;
  if (sessionTimeZone !== undefined) {
    if (!isValidTimeZone(sessionTimeZone)) {
      throw new HttpError(400, 'Please choose a valid time zone (for example "Africa/Cairo" or "UTC").');
    }
    nextTimeZone = String(sessionTimeZone).trim();
  }

  let nextMeetingLink;
  if (meetingLink !== undefined) {
    if (String(meetingLink).trim() === '') {
      nextMeetingLink = '';
    } else {
      const check = validateRealMeetingUrl(meetingLink);
      if (!check.valid) throw new HttpError(400, check.reason);
      nextMeetingLink = check.url;
    }
  }

  if (sessionDate) swap.sessionDate = String(sessionDate).trim();
  if (sessionTime) swap.sessionTime = String(sessionTime).trim();
  if (nextTimeZone !== undefined) swap.sessionTimeZone = nextTimeZone;
  if (nextDuration !== undefined) {
    swap.sessionDuration = nextDuration;
    swap.agendaConfirmed = sumAgenda(swap.agenda) === nextDuration;
  }
  if (nextMeetingLink !== undefined) swap.meetingLink = nextMeetingLink;

  // Date and time are wall-clock values in the chosen zone; store the exact UTC instant so both users agree.
  swap.sessionStartUtc =
    swap.sessionTimeZone && swap.sessionDate && swap.sessionTime
      ? zonedTimeToUtcIso(swap.sessionDate, swap.sessionTime, swap.sessionTimeZone)
      : null;

  swap.status = 'scheduled';

  const otherUserId = swap.senderId === actorId ? swap.receiverId : swap.senderId;
  const zoneLabel = swap.sessionTimeZone ? ` (${swap.sessionTimeZone})` : '';
  db.notifications.push(
    createNotification({
      userId: otherUserId,
      type: 'session_scheduled',
      title: 'Swap Session Scheduled',
      message: `Session agreed for ${swap.sessionDate || 'TBD'} at ${swap.sessionTime || 'TBD'}${zoneLabel}.`,
      link: 'swaps',
      relatedId: swap.id
    })
  );

  return swap;
}

// ---------------------------------------------------------------------------
// Agenda: duration enforcement (AD-08) + optimistic concurrency (AD-11)
// The endpoint replaces the full agenda, so adding, editing and deleting topics all use it.
// ---------------------------------------------------------------------------
function updateAgenda(db, swapId, actorId, { agenda, confirmAgenda, expectedVersion }) {
  const swap = findSwapOrThrow(db, swapId);
  assertParticipant(swap, actorId, 'Unauthorized to edit this agenda.');

  const currentVersion = typeof swap.agendaVersion === 'number' ? swap.agendaVersion : 0;
  if (typeof expectedVersion === 'number' && expectedVersion !== currentVersion) {
    throw new HttpError(
      409,
      'Your partner updated this agenda just now. The latest agenda has been loaded — please review before saving.'
    );
  }

  const cleanAgenda = agenda.map((item, index) => {
    const dur = Number(item.duration);
    if (!item.title || !String(item.title).trim() || !Number.isInteger(dur) || dur <= 0) {
      throw new HttpError(400, 'Each agenda topic must have a title and a positive integer duration.');
    }
    return {
      id: item.id || `ag_${Date.now()}_${index}`,
      title: String(item.title).trim(),
      duration: dur
    };
  });

  const totalDuration = sumAgenda(cleanAgenda);
  const targetDuration = Number(swap.sessionDuration) || 30;

  if (confirmAgenda) {
    if (totalDuration !== targetDuration) {
      throw new HttpError(
        400,
        `Total agenda duration (${totalDuration} min) must exactly match the meeting duration of ${targetDuration} minutes before confirmation.`
      );
    }
    swap.agendaConfirmed = true;
  } else {
    swap.agendaConfirmed = totalDuration === targetDuration;
  }

  swap.agenda = cleanAgenda;
  swap.agendaVersion = currentVersion + 1;

  return swap;
}

// ---------------------------------------------------------------------------
// Mutual completion
// ---------------------------------------------------------------------------
function confirmCompletion(db, swapId, actorId) {
  const target = findSwapOrThrow(db, swapId);
  assertParticipant(target, actorId, 'Unauthorized.');

  if (target.status !== 'accepted' && target.status !== 'scheduled' && target.status !== 'completed') {
    throw new HttpError(400, 'Only accepted or scheduled swaps can be completed.');
  }

  if (!Array.isArray(target.confirmedBy)) target.confirmedBy = [];
  if (actorId === target.user1Id || actorId === target.senderId) target.user1Confirmation = true;
  if (actorId === target.user2Id || actorId === target.receiverId) target.user2Confirmation = true;
  if (!target.confirmedBy.includes(actorId)) {
    target.confirmedBy.push(actorId);
  }

  if (
    target.status !== 'completed' &&
    target.confirmedBy.includes(target.senderId) &&
    target.confirmedBy.includes(target.receiverId)
  ) {
    target.status = 'completed';
    target.completedAt = new Date().toISOString();
    if (target.exchangeMode === 'credits' && !target.creditsAwarded) {
      const provider = db.users.find((u) => u.id === target.receiverId);
      if (provider) provider.credits = (Number(provider.credits) || 0) + 10;
      target.creditsAwarded = 10;
      target.paymentStatus = 'credits_settled';
      const heldCreditsTx = (db.transactions || []).find(t => t.reference === target.id && t.type === 'credits_hold');
      if (heldCreditsTx) heldCreditsTx.status = 'completed';
      addTransaction(db, target.receiverId, 'credits_earned', 10, `Earned 10 Credits for teaching ${target.skillWanted}`, 'completed', target.id);
    }
    if (target.exchangeMode === 'paid' && Number(target.paymentHeld) > 0 && !target.paidOut) {
      const provider = db.users.find((u) => u.id === target.receiverId);
      if (provider) { provider.walletBalance = (Number(provider.walletBalance)||0) + Number(target.providerPayout||0); provider.totalEarnings = (Number(provider.totalEarnings)||0) + Number(target.providerPayout||0); }
      db.platform = db.platform || { revenue: 0 };
      db.platform.revenue = (Number(db.platform.revenue)||0) + Number(target.platformFee||0);
      target.paidOut = true; target.paymentStatus = 'settled';
      const heldTx = (db.transactions || []).find(t => t.reference === target.id && t.type === 'session_payment');
      if (heldTx) heldTx.status = 'completed';
      addTransaction(db, target.receiverId, 'session_earning', Number(target.providerPayout||0), `Payout for completed session ${target.id}`, 'completed', target.id);
    }
    [target.senderId, target.receiverId].forEach((uId, idx) => {
      db.notifications.push(
        createNotification({
          id: `notif_${Date.now()}_${idx}`,
          userId: uId,
          type: 'swap_completed',
          title: 'Session Completed',
          message: 'Your swap session is complete. Leave a review for your partner.',
          link: 'reviews',
          relatedId: target.id
        })
      );
    });
  }

  return target;
}

// ---------------------------------------------------------------------------
// Read model: swaps of one user with partner privacy rules
// ---------------------------------------------------------------------------
function listSwapsForUser(db, userId) {
  return db.swaps
    .filter((s) => s.senderId === userId || s.receiverId === userId)
    .map((swap) => {
      const isSender = swap.senderId === userId;
      const partnerId = isSender ? swap.receiverId : swap.senderId;
      const partner = db.users.find((u) => u.id === partnerId);
      const isContactRevealed =
        swap.status === 'accepted' || swap.status === 'scheduled' || swap.status === 'completed';

      return {
        ...swap,
        meetingId: swap.meetingId || `meet_${swap.id}`,
        user1Id: swap.user1Id || swap.senderId,
        user2Id: swap.user2Id || swap.receiverId,
        user1Confirmation: Boolean(swap.user1Confirmation || (swap.confirmedBy || []).includes(swap.senderId)),
        user2Confirmation: Boolean(swap.user2Confirmation || (swap.confirmedBy || []).includes(swap.receiverId)),
        paymentStatus: swap.paymentStatus || (swap.exchangeMode === 'paid' ? 'awaiting_payment_gateway' : 'not_required'),
        agendaVersion: typeof swap.agendaVersion === 'number' ? swap.agendaVersion : 0,
        isSender,
        partner: partner
          ? {
              id: partner.id,
              name: partner.name,
              faculty: partner.faculty,
              age: partner.age ?? null,
              rating: partner.rating || 0.0,
              reviewsCount: partner.reviewsCount || 0,
              email: isContactRevealed ? partner.email : 'Visible after acceptance'
            }
          : null
      };
    });
}

module.exports = {
  CHAT_ALLOWED_SWAP_STATUSES,
  canUsersChat,
  createSwapRequest,
  changeSwapStatus,
  scheduleSwap,
  updateAgenda,
  confirmCompletion,
  listSwapsForUser
};
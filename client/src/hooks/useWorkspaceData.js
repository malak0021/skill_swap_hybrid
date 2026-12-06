import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import { POLL_INTERVAL_MS } from '../config/constants';

const EMPTY = [];

/**
 * Server state for the signed-in user: loading, live polling and the
 * `refresh()` function the action hooks call after every mutation.
 */
export function useWorkspaceData({ currentUser, setCurrentUser, handleUnauthorized, showToast }) {
  const userId = currentUser?.id;

  const [skillsOffered, setSkillsOffered] = useState(EMPTY);
  const [students, setStudents] = useState(EMPTY);
  const [matches, setMatches] = useState(EMPTY);
  const [mySwaps, setMySwaps] = useState(EMPTY);
  const [notifications, setNotifications] = useState(EMPTY);
  const [messages, setMessages] = useState(EMPTY);
  const [myReviews, setMyReviews] = useState(EMPTY);

  // Latest callbacks, so the polling interval never calls a stale closure.
  const handlersRef = useRef({ handleUnauthorized, showToast });
  handlersRef.current = { handleUnauthorized, showToast };

  const fetchAll = useCallback(async (id) => {
    const [skillsRes, studentsRes, matchesRes, swapsRes, notifsRes, msgsRes, reviewsRes] =
      await Promise.all([
        api.getSkills(),
        api.getStudents(),
        api.getMatches(id),
        api.getSwaps(id),
        api.getNotifications(id),
        api.getMessages(id),
        api.getReviews(id),
      ]);

    setSkillsOffered(skillsRes.skillsOffered || []);
    setStudents(studentsRes || []);
    setMatches(matchesRes.matches || []);
    setMySwaps(swapsRes || []);
    setNotifications(notifsRes || []);
    setMessages(msgsRes || []);
    setMyReviews(reviewsRes || []);

    return studentsRes || [];
  }, []);

  const syncSelf = useCallback(
    (studentList, id, { includeName }) => {
      const self = studentList.find((s) => s.id === id);
      if (!self) return;
      setCurrentUser((prev) =>
        prev
          ? {
              ...prev,
              rating: self.rating,
              reviewsCount: self.reviewsCount,
              age: self.age,
              credits: self.credits ?? prev.credits,
              walletBalance: self.walletBalance ?? prev.walletBalance,
              totalEarnings: self.totalEarnings ?? prev.totalEarnings,
              premiumUntil: self.premiumUntil ?? prev.premiumUntil,
              ...(includeName ? { name: self.name } : {}),
            }
          : null
      );
    },
    [setCurrentUser]
  );

  /** Full reload; surfaces errors as a toast. */
  const refresh = useCallback(
    async (id = userId) => {
      if (!id) return;
      try {
        const studentList = await fetchAll(id);
        syncSelf(studentList, id, { includeName: true });
      } catch (err) {
        if (!handlersRef.current.handleUnauthorized(err)) {
          handlersRef.current.showToast(err.message || 'Unable to load workspace data from server.', 'error');
        }
      }
    },
    [fetchAll, syncSelf, userId]
  );

  // Initial load whenever the signed-in user changes.
  useEffect(() => {
    if (userId) refresh(userId);
  }, [userId, refresh]);

  // Real-time polling (AS-02 / AD-10) — silent: only a 401 is acted upon.
  useEffect(() => {
    if (!userId) return undefined;
    const interval = setInterval(async () => {
      try {
        const studentList = await fetchAll(userId);
        syncSelf(studentList, userId, { includeName: false });
      } catch (err) {
        handlersRef.current.handleUnauthorized(err);
      }
    }, POLL_INTERVAL_MS);
    return () => clearInterval(interval);
  }, [userId, fetchAll, syncSelf]);

  return {
    skillsOffered,
    students,
    matches,
    mySwaps,
    notifications,
    messages,
    myReviews,
    setMessages,
    setNotifications,
    refresh,
  };
}

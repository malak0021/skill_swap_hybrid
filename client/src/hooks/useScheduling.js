import { useState } from 'react';
import { api } from '../services/api';
import { DEFAULT_SESSION_MINUTES, DEFAULT_SESSION_TIME } from '../config/constants';
import { validateMeetingUrl } from '../utils/meetingUrl';

/** Schedule modal: date / time / duration and the (validated) meeting link. */
export function useScheduling({ refresh, showToast, handleUnauthorized }) {
  const [schedulingSwap, setSchedulingSwap] = useState(null);
  const [scheduleForm, setScheduleForm] = useState({
    sessionDate: '',
    sessionTime: '',
    sessionDuration: DEFAULT_SESSION_MINUTES,
    meetingLink: '',
  });

  const openScheduleModal = (swap) => {
    setSchedulingSwap(swap);
    setScheduleForm({
      sessionDate: swap.sessionDate || new Date().toISOString().split('T')[0],
      sessionTime: swap.sessionTime || DEFAULT_SESSION_TIME,
      sessionDuration: swap.sessionDuration || DEFAULT_SESSION_MINUTES,
      meetingLink: swap.meetingLink || '',
    });
  };

  const closeScheduleModal = () => setSchedulingSwap(null);

  const handleSaveSchedule = async (e) => {
    e.preventDefault();
    if (!schedulingSwap) return;

    const payload = { ...scheduleForm };
    if (payload.meetingLink && payload.meetingLink.trim()) {
      const check = validateMeetingUrl(payload.meetingLink);
      if (!check.valid) {
        showToast(check.reason, 'error');
        return;
      }
      payload.meetingLink = check.url;
    }

    try {
      await api.scheduleSwap(schedulingSwap.id, payload);
      setSchedulingSwap(null);
      await refresh();
      showToast('Swap session scheduled successfully.');
    } catch (err) {
      if (!handleUnauthorized(err)) showToast(err.message, 'error');
    }
  };

  return {
    schedulingSwap,
    scheduleForm,
    setScheduleForm,
    openScheduleModal,
    closeScheduleModal,
    handleSaveSchedule,
  };
}

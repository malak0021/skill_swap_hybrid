import { useState } from 'react';
import { api } from '../services/api';

/**
 * Swap request lifecycle: open the request modal, send it, accept / decline /
 * cancel, and mutual completion confirmation.
 */
export function useSwapRequests({ currentUser, refresh, showToast, handleUnauthorized, onRequestSent }) {
  const [swapModalTarget, setSwapModalTarget] = useState(null);
  const [swapForm, setSwapForm] = useState({ skillOffered: '', skillWanted: '', note: '', exchangeMode: 'credits' });

  const openSwapModal = (targetStudent, preselectedWantedSkill = '') => {
    setSwapModalTarget(targetStudent);
    setSwapForm({
      skillOffered: currentUser.skillsToTeach?.[0] || '',
      skillWanted: preselectedWantedSkill || targetStudent.skillsToTeach?.[0] || '',
      note: 'Hello! I would love to connect and learn together.',
      exchangeMode: 'credits',
    });
  };

  const closeSwapModal = () => setSwapModalTarget(null);

  const reportError = (err) => {
    if (!handleUnauthorized(err)) showToast(err.message, 'error');
  };

  const handleSendSwapRequest = async (e) => {
    e.preventDefault();
    if (!swapForm.skillOffered || !swapForm.skillWanted) {
      showToast('Please specify both the skill you offer and the skill you want to learn.', 'error');
      return;
    }
    try {
      await api.createSwap({
        receiverId: swapModalTarget.id,
        skillOffered: swapForm.skillOffered,
        skillWanted: swapForm.skillWanted,
        note: swapForm.note,
        exchangeMode: swapForm.exchangeMode,
        sessionPrice: swapForm.exchangeMode === 'paid' ? Number(targetStudent.hourlyRate || 0) : 0,
      });
      setSwapModalTarget(null);
      await refresh();
      onRequestSent?.();
      showToast('Swap request sent successfully.');
    } catch (err) {
      reportError(err);
    }
  };

  const handleSwapStatus = async (swapId, status) => {
    try {
      await api.updateSwapStatus(swapId, status);
      await refresh();
      showToast(`Swap request ${status}.`);
    } catch (err) {
      reportError(err);
    }
  };

  const handleConfirmCompletion = async (swapId) => {
    try {
      const data = await api.confirmCompletion(swapId);
      await refresh();
      showToast(data.message);
    } catch (err) {
      reportError(err);
    }
  };

  return {
    swapModalTarget,
    swapForm,
    setSwapForm,
    openSwapModal,
    closeSwapModal,
    handleSendSwapRequest,
    handleSwapStatus,
    handleConfirmCompletion,
  };
}

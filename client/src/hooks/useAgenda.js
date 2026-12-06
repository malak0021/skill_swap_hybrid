import { useState } from 'react';
import { api } from '../services/api';
import { DEFAULT_SESSION_MINUTES } from '../config/constants';

const versionOf = (swap) => (typeof swap.agendaVersion === 'number' ? swap.agendaVersion : 0);

/**
 * Shared session agenda with duration enforcement (AD-08) and an optimistic
 * version check (AD-11): on a 409 the latest agenda is reloaded.
 * Add, edit and remove all save the full agenda through the same endpoint.
 */
export function useAgenda({ refresh, showToast, handleUnauthorized }) {
  const [agendaError, setAgendaError] = useState('');

  const handleAgendaError = async (err) => {
    if (handleUnauthorized(err)) return;
    setAgendaError(err.message);
    if (err.status === 409) await refresh();
  };

  const handleAddAgendaItem = async (swap, title, duration) => {
    setAgendaError('');
    const updated = [...(swap.agenda || []), { id: 'ag_' + Date.now(), title, duration }];
    try {
      await api.updateAgenda(swap.id, { agenda: updated, expectedVersion: versionOf(swap) });
      await refresh();
      return true;
    } catch (err) {
      await handleAgendaError(err);
      return false;
    }
  };

  const handleEditAgendaItem = async (swap, itemId, title, duration) => {
    setAgendaError('');
    const updated = (swap.agenda || []).map((it) => (it.id === itemId ? { ...it, title, duration } : it));
    try {
      await api.updateAgenda(swap.id, { agenda: updated, expectedVersion: versionOf(swap) });
      await refresh();
      showToast('Agenda topic updated.');
      return true;
    } catch (err) {
      await handleAgendaError(err);
      return false;
    }
  };

  const handleRemoveAgendaItem = async (swap, itemId) => {
    setAgendaError('');
    const updated = (swap.agenda || []).filter((it) => it.id !== itemId);
    try {
      await api.updateAgenda(swap.id, { agenda: updated, expectedVersion: versionOf(swap) });
      await refresh();
    } catch (err) {
      await handleAgendaError(err);
    }
  };

  const handleConfirmAgenda = async (swap) => {
    setAgendaError('');
    const currentAgenda = swap.agenda || [];
    const currentTotal = currentAgenda.reduce((s, it) => s + (Number(it.duration) || 0), 0);
    const meetingDuration = Number(swap.sessionDuration) || DEFAULT_SESSION_MINUTES;

    if (currentTotal !== meetingDuration) {
      setAgendaError(
        `Cannot confirm: total agenda duration is ${currentTotal} min, but must be exactly ${meetingDuration} minutes.`
      );
      return;
    }

    try {
      await api.updateAgenda(swap.id, {
        agenda: currentAgenda,
        confirmAgenda: true,
        expectedVersion: versionOf(swap),
      });
      await refresh();
      showToast('Agenda confirmed and locked to match meeting duration.');
    } catch (err) {
      await handleAgendaError(err);
    }
  };

  return { agendaError, handleAddAgendaItem, handleEditAgendaItem, handleRemoveAgendaItem, handleConfirmAgenda };
}
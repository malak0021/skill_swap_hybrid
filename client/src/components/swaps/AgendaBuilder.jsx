import { useState } from 'react';
import { AlertCircle, Check, Clock, ListChecks, Plus, Trash2 } from 'lucide-react';
import { Button } from '../ui';

export default function AgendaBuilder({
  swap,
  onAddAgendaItem,
  onRemoveAgendaItem,
  onConfirmAgenda,
  agendaError,
}) {
  const [title, setTitle] = useState('');
  const [duration, setDuration] = useState(15);
  const [localError, setLocalError] = useState('');

  const meetingDuration = Number(swap.sessionDuration) || 60;
  const agendaItems = swap.agenda || [];
  const allocatedMinutes = agendaItems.reduce((sum, it) => sum + (Number(it.duration) || 0), 0);
  const remainingMinutes = meetingDuration - allocatedMinutes;
  const isDurationExact = allocatedMinutes === meetingDuration;

  const handleAdd = async () => {
    setLocalError('');
    if (!title.trim()) {
      setLocalError('Please enter a topic name.');
      return;
    }
    if (allocatedMinutes + duration > meetingDuration) {
      setLocalError(
        `Cannot add topic: total duration would exceed ${meetingDuration} minutes.`
      );
      return;
    }
    const ok = await onAddAgendaItem(swap, title.trim(), duration);
    if (ok) {
      setTitle('');
      setDuration(15);
    }
  };

  const meterClass = isDurationExact
    ? 'is-exact'
    : remainingMinutes > 0
      ? 'is-under'
      : 'is-over';

  const activeError = localError || agendaError;

  return (
    <div className="agenda-box">
      <div className="agenda-head">
        <h4 className="agenda-title">
          <ListChecks size={16} strokeWidth={2} aria-hidden="true" />
          <span>Collaborative Session Agenda</span>
        </h4>
        <span className={`agenda-target${isDurationExact ? ' is-exact' : ''}`}>
          Target: {meetingDuration} min
        </span>
      </div>

      <div className={`agenda-meter ${meterClass}`} role="status" aria-live="polite">
        <Clock size={15} strokeWidth={2} aria-hidden="true" />
        <span>
          {isDurationExact
            ? `Allocated: ${allocatedMinutes} / ${meetingDuration} min — Exact match ready to confirm`
            : remainingMinutes > 0
              ? `Allocated: ${allocatedMinutes} / ${meetingDuration} min (${remainingMinutes} min remaining)`
              : `Allocated: ${allocatedMinutes} / ${meetingDuration} min (Exceeds limit by ${Math.abs(remainingMinutes)} min)`}
        </span>
      </div>

      {activeError && (
        <div className="agenda-error" role="alert">
          <AlertCircle size={15} strokeWidth={2} aria-hidden="true" />
          <span>{activeError}</span>
        </div>
      )}

      <div className="agenda-list">
        {agendaItems.length === 0 ? (
          <div className="agenda-empty">No agenda topics yet. Add topics totaling {meetingDuration} minutes.</div>
        ) : (
          agendaItems.map((item, idx) => (
            <div key={item.id || idx} className="agenda-item">
              <span className="agenda-item-name">
                <strong>{idx + 1}.</strong> {item.title}
              </span>
              <div className="agenda-item-right">
                <span className="agenda-item-dur">{item.duration} min</span>
                {swap.status !== 'completed' && (
                  <button
                    type="button"
                    className="agenda-remove-btn"
                    aria-label={`Remove topic ${item.title}`}
                    onClick={() => onRemoveAgendaItem(swap, item.id)}
                  >
                    <Trash2 size={14} strokeWidth={2} />
                  </button>
                )}
              </div>
            </div>
          ))
        )}
      </div>

      {swap.status !== 'completed' && (
        <div className="agenda-controls">
          <div className="agenda-add-row">
            <input
              type="text"
              className="agenda-input"
              aria-label="Agenda topic title"
              placeholder="Enter topic name..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
            <select
              className="agenda-select"
              aria-label="Topic duration"
              value={duration}
              onChange={(e) => setDuration(Number(e.target.value))}
            >
              <option value={5}>5 min</option>
              <option value={10}>10 min</option>
              <option value={15}>15 min</option>
              <option value={20}>20 min</option>
              <option value={25}>25 min</option>
              <option value={30}>30 min</option>
            </select>
            <Button type="button" size="sm" icon={Plus} onClick={handleAdd}>
              Add Topic
            </Button>
          </div>

          <Button
            type="button"
            variant={isDurationExact ? 'primary' : 'secondary'}
            disabled={!isDurationExact}
            icon={Check}
            onClick={() => onConfirmAgenda(swap)}
          >
            {swap.agendaConfirmed
              ? 'Agenda Confirmed (Matches Duration)'
              : 'Confirm Agenda (Exact Duration Required)'}
          </Button>
        </div>
      )}
    </div>
  );
}

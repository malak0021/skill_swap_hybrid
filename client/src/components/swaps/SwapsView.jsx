import { Compass, Handshake } from 'lucide-react';
import { Button, EmptyState } from '../ui';
import SwapCard from './SwapCard';
import './swaps.css';

const FILTERS = ['all', 'pending', 'scheduled', 'completed'];

export default function SwapsView({
  currentUserId,
  mySwaps,
  submittedSwapIds,
  swapsFilter,
  onFilterChange,
  onFindPeers,
  onUpdateStatus,
  onOpenScheduleModal,
  onOpenChat,
  onAddAgendaItem,
  onEditAgendaItem,
  onRemoveAgendaItem,
  onConfirmAgenda,
  onConfirmCompletion,
  onOpenReviewModal,
  agendaError,
}) {
  const filteredSwaps = mySwaps.filter((s) => {
    if (swapsFilter === 'all') return true;
    if (swapsFilter === 'pending') return s.status === 'pending';
    if (swapsFilter === 'scheduled') return s.status === 'scheduled' || s.status === 'accepted';
    if (swapsFilter === 'completed') return s.status === 'completed';
    return true;
  });

  return (
    <div className="swaps">
      <div className="swaps-head">
        <div>
          <h2 className="swaps-title">My Skill Swap Requests &amp; Sessions</h2>
          <p className="swaps-subtitle">Schedule sessions, collaborate on exact-duration agendas, and review completed swaps.</p>
        </div>

        <div className="swaps-filters" role="group" aria-label="Filter swap requests">
          {FILTERS.map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => onFilterChange(f)}
              className={`swaps-filter-btn${swapsFilter === f ? ' is-active' : ''}`}
              aria-pressed={swapsFilter === f}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {filteredSwaps.length === 0 ? (
        <EmptyState
          icon={Handshake}
          title={mySwaps.length === 0 ? 'No swap requests yet' : `No ${swapsFilter} swap requests`}
          description="Discover registered peers and propose your first skill exchange."
          action={
            <Button icon={Compass} onClick={onFindPeers}>
              Find Peers to Swap With
            </Button>
          }
        />
      ) : (
        <div className="swaps-list">
          {filteredSwaps.map((sw) => (
            <SwapCard
              key={sw.id}
              swap={sw}
              currentUserId={currentUserId}
              hasSubmittedReview={submittedSwapIds.has(sw.id)}
              onUpdateStatus={onUpdateStatus}
              onOpenScheduleModal={onOpenScheduleModal}
              onOpenChat={onOpenChat}
              onAddAgendaItem={onAddAgendaItem}
              onEditAgendaItem={onEditAgendaItem}
              onRemoveAgendaItem={onRemoveAgendaItem}
              onConfirmAgenda={onConfirmAgenda}
              onConfirmCompletion={onConfirmCompletion}
              onOpenReviewModal={onOpenReviewModal}
              agendaError={agendaError}
            />
          ))}
        </div>
      )}
    </div>
  );
}
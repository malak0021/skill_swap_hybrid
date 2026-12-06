import { GraduationCap, Handshake, MessageCircle, Search, Star, UserRound, Users, X } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input } from '../ui';
import { getInitials } from '../../utils/formatters';
import './peers.css';

export default function PeersView({
  currentUser,
  students,
  search,
  onSearchChange,
  onViewProfile,
  onRequestSwap,
  onOpenChat,
}) {
  const otherStudents = students.filter((s) => s.id !== currentUser.id);
  const filtered = otherStudents.filter(
    (s) =>
      s.name.toLowerCase().includes(search.toLowerCase()) ||
      (s.faculty || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="peers">
      <div className="peers-head">
        <div>
          <h2 className="peers-title">Campus Peer Directory</h2>
          <p className="peers-subtitle">Discover registered university students ready to collaborate and exchange skills.</p>
        </div>
        <Input
          fieldClassName="peers-search"
          icon={Search}
          type="text"
          aria-label="Search by student name or faculty"
          placeholder="Search by student name or faculty..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          endAdornment={
            search ? (
              <Button variant="ghost" size="sm" iconOnly icon={X} aria-label="Clear search" onClick={() => onSearchChange('')} />
            ) : undefined
          }
        />
      </div>

      {otherStudents.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No other students registered yet"
          description="When additional students join Skill Swap, they will appear in this directory."
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No matching peers found"
          description="Try searching with a different student name or faculty."
        />
      ) : (
        <div className="peers-grid">
          {filtered.map((st) => {
            const hasReviews = st.reviewsCount > 0;
            return (
              <Card key={st.id} as="article" padding="none" className="peer-card">
                <div className="peer-card-body">
                  <div className="peer-card-top">
                    <div className="peer-identity">
                      <span className="peer-avatar" aria-hidden="true">{getInitials(st.name)}</span>
                      <div className="peer-id-text">
                        <h3 className="peer-name">{st.name}</h3>
                        <p className="peer-sub">
                          <GraduationCap size={14} strokeWidth={2} aria-hidden="true" />
                          <span>{st.faculty || 'University Peer'} • Age: {st.age ?? 'Not set'}</span>
                        </p>
                      </div>
                    </div>
                    <Badge tone={hasReviews ? 'brand' : 'neutral'} size="sm" icon={Star}>
                      {hasReviews ? `${st.rating} (${st.reviewsCount})` : '0.0'}
                    </Badge>
                  </div>

                  <p className="peer-bio">{st.bio || 'Ready for peer skill swapping.'}</p>

                  <div className="peer-skills">
                    <div className="peer-skill-group">
                      <span className="peer-skill-label">Teaches</span>
                      <div className="peer-badges">
                        {(st.skillsToTeach || []).length > 0 ? (
                          st.skillsToTeach.map((sk) => (
                            <Badge key={sk} tone="brand" size="sm">{sk}</Badge>
                          ))
                        ) : (
                          <span className="peer-none">None listed</span>
                        )}
                      </div>
                    </div>
                    <div className="peer-skill-group">
                      <span className="peer-skill-label">Wants to learn</span>
                      <div className="peer-badges">
                        {(st.skillsToLearn || []).length > 0 ? (
                          st.skillsToLearn.map((sk) => (
                            <Badge key={sk} tone="neutral" appearance="outline" size="sm">{sk}</Badge>
                          ))
                        ) : (
                          <span className="peer-none">None listed</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="peer-actions">
                  <Button variant="secondary" icon={UserRound} onClick={() => onViewProfile(st)}>
                    Profile
                  </Button>
                  <Button icon={Handshake} fullWidth onClick={() => onRequestSwap(st)}>
                    Request Swap
                  </Button>
                  <Button variant="secondary" iconOnly icon={MessageCircle} aria-label={`Chat with ${st.name}`} onClick={() => onOpenChat(st)} />
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}

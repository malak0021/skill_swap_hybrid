import { GraduationCap, Handshake, SearchX, Search, Star, UserRound, X, Wallet } from 'lucide-react';
import { Badge, Button, Card, EmptyState, Input } from '../ui';
import './explore.css';

const CATEGORIES = ['All', 'Design', 'Programming', 'Language', 'Business', 'Music'];
const MAX_LEARN_BADGES = 3;

function getCategoryEmptyState(cat) {
  switch (cat) {
    case 'Design':
      return 'No design skills available right now.';
    case 'Programming':
      return 'No programming skills available right now.';
    case 'Language':
      return 'No language skills available right now.';
    case 'Business':
      return 'No business skills available right now.';
    case 'Music':
      return 'No music skills available right now.';
    default:
      return 'No skills available right now matching your criteria.';
  }
}

function SkillCard({ skill, peer, onRequestSwap, onViewProfile }) {
  const learn = skill.skillsToLearn || [];
  const hasReviews = skill.studentReviewsCount > 0;

  return (
    <Card as="article" padding="none" className="exp-card">
      <div className="exp-card-body">
        <div className="exp-card-top">
          <Badge tone="brand" size="sm" className="exp-category">{skill.category || 'Skill'}</Badge>
          <span className="exp-age">Age {skill.studentAge || '—'}</span>
        </div>

        <h4 className="exp-skill">{skill.skillName}</h4>

        <div className="exp-price-row">
          <span className="exp-price-icon"><Wallet size={16} /></span>
          <span className="exp-price-value">{Number(skill.hourlyRate) > 0 ? `${Number(skill.hourlyRate).toLocaleString()} EGP` : 'Free session'}</span>
          <span className="exp-price-unit">{Number(skill.hourlyRate) > 0 ? '/ hour' : 'Peer learning'}</span>
        </div>

        <ul className="exp-meta">
          <li>
            <UserRound size={15} strokeWidth={2} aria-hidden="true" />
            <span><span className="exp-meta-key">Offered by</span> <strong>{skill.studentName}</strong></span>
          </li>
          <li>
            <GraduationCap size={15} strokeWidth={2} aria-hidden="true" />
            <span>{skill.studentFaculty}</span>
          </li>
          <li className={hasReviews ? 'exp-rating' : undefined}>
            <Star size={15} strokeWidth={2} aria-hidden="true" />
            <span>
              {hasReviews
                ? `${skill.studentRating} (${skill.studentReviewsCount} ${skill.studentReviewsCount === 1 ? 'review' : 'reviews'})`
                : '0.0 (No reviews yet)'}
            </span>
          </li>
        </ul>

        {learn.length > 0 && (
          <div className="exp-learn">
            <p className="exp-learn-label">Wants to learn</p>
            <ul className="exp-learn-list">
              {learn.slice(0, MAX_LEARN_BADGES).map((s) => (
                <li key={s}><Badge tone="neutral" appearance="outline" size="sm">{s}</Badge></li>
              ))}
              {learn.length > MAX_LEARN_BADGES && (
                <li><Badge tone="neutral" size="sm">+{learn.length - MAX_LEARN_BADGES} more</Badge></li>
              )}
            </ul>
          </div>
        )}
      </div>

      <div className="exp-card-actions">
        <Button icon={Handshake} fullWidth onClick={() => { if (peer) onRequestSwap(peer, skill.skillName); }}>
          Request Session
        </Button>
        <Button variant="secondary" icon={UserRound} onClick={() => { if (peer) onViewProfile(peer); }}>
          Profile
        </Button>
      </div>
    </Card>
  );
}

export default function ExploreView({
  currentUser,
  skillsOffered,
  students,
  selectedCategory,
  onCategoryChange,
  search,
  onSearchChange,
  onRequestSwap,
  onViewProfile,
}) {
  const filtered = skillsOffered
    .filter((sk) => sk.studentId !== currentUser.id)
    .filter((sk) => {
      if (selectedCategory !== 'All' && sk.category !== selectedCategory) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return sk.skillName.toLowerCase().includes(q) || sk.studentName.toLowerCase().includes(q);
      }
      return true;
    });

  return (
    <div className="exp">
      <div className="exp-head">
        <div className="exp-head-copy">
          <h2 className="exp-title">Available Skills &amp; Swappers</h2>
          <p className="exp-subtitle">Find a skill to learn. Compare hourly rates, then request a session with a student tutor.</p>
        </div>
        <Input
          fieldClassName="exp-search"
          icon={Search}
          type="text"
          aria-label="Search skill or swapper"
          placeholder="Search skill or swapper..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          endAdornment={
            search ? (
              <Button variant="ghost" size="sm" iconOnly icon={X} aria-label="Clear search" onClick={() => onSearchChange('')} />
            ) : undefined
          }
        />
      </div>

      <div className="exp-toolbar">
        <div className="exp-chips" role="group" aria-label="Filter by category">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                className={`exp-chip${isSelected ? ' is-active' : ''}`}
                aria-pressed={isSelected}
                onClick={() => onCategoryChange(cat)}
              >
                {cat}
              </button>
            );
          })}
        </div>
        <p className="exp-count" role="status" aria-live="polite">
          {filtered.length} {filtered.length === 1 ? 'skill' : 'skills'}
        </p>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={SearchX}
          title={getCategoryEmptyState(selectedCategory)}
          description="Try switching categories or searching for a different skill term."
        />
      ) : (
        <div className="exp-grid">
          {filtered.map((sk) => (
            <SkillCard
              key={sk.id}
              skill={sk}
              peer={students.find((s) => s.id === sk.studentId)}
              onRequestSwap={onRequestSwap}
              onViewProfile={onViewProfile}
            />
          ))}
        </div>
      )}
    </div>
  );
}

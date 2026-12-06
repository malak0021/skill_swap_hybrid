import {
  AlertCircle,
  ArrowLeftRight,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Compass,
  GraduationCap,
  Handshake,
  MessageCircle,
  Pencil,
  Star,
  Users,
} from 'lucide-react';
import { Badge, Button, Card, CardBody, CardHeader, EmptyState } from '../ui';
import './dashboard.css';

function StatCard({ icon: Icon, label, value, caption }) {
  return (
    <Card as="article" padding="md" className="dash-stat">
      <span className="dash-stat-icon" aria-hidden="true">
        <Icon size={20} strokeWidth={2} />
      </span>
      <div className="dash-stat-body">
        <p className="dash-stat-label">{label}</p>
        <p className="dash-stat-value">{value}</p>
        {caption && <p className="dash-stat-caption">{caption}</p>}
      </div>
    </Card>
  );
}

function SkillList({ label, skills, tone, appearance = 'soft', emptyText = 'N/A' }) {
  return (
    <div className="dash-skill-row">
      <p className="dash-skill-label">{label}</p>
      {skills && skills.length > 0 ? (
        <ul className="dash-skill-list">
          {skills.map((skill) => (
            <li key={skill}>
              <Badge tone={tone} appearance={appearance} size="sm">{skill}</Badge>
            </li>
          ))}
        </ul>
      ) : (
        <p className="dash-skill-empty">{emptyText}</p>
      )}
    </div>
  );
}

function MatchCard({ match, partner, onRequestSwap, onOpenChat }) {
  const isFull = match.matchType === 'FULL_MATCH';
  const initial = match.partnerName ? match.partnerName[0].toUpperCase() : '?';

  return (
    <Card as="article" padding="none" className="dash-match">
      <div className="dash-match-top">
        <span className="dash-avatar" aria-hidden="true">{initial}</span>
        <div className="dash-match-id">
          <h4 className="dash-match-name">{match.partnerName}</h4>
          <p className="dash-match-faculty">
            <GraduationCap size={14} strokeWidth={2} aria-hidden="true" />
            <span>{match.partnerFaculty || 'University Peer'}</span>
          </p>
          <Badge
            tone="brand"
            appearance={isFull ? 'solid' : 'soft'}
            size="sm"
            icon={isFull ? ArrowLeftRight : ArrowRight}
            className="dash-match-badge"
          >
            {isFull ? 'Full match' : 'Partial match'}
          </Badge>
        </div>
      </div>

      <div className="dash-match-skills">
        <SkillList label="They teach you" skills={match.whatTheyTeachYou} tone="brand" />
        <SkillList label="You teach them" skills={match.whatYouTeachThem} tone="neutral" appearance="outline" />
      </div>

      <div className="dash-match-actions">
        <Button icon={Handshake} fullWidth onClick={() => { if (partner) onRequestSwap(partner); }}>
          Request Swap
        </Button>
        <Button variant="secondary" icon={MessageCircle} onClick={() => { if (partner) onOpenChat(partner); }}>
          Chat
        </Button>
      </div>
    </Card>
  );
}

export default function DashboardView({
  currentUser,
  matches,
  students,
  mySwaps,
  onExplore,
  onRequestSwap,
  onOpenChat,
  onEditProfile,
}) {
  const completedSwaps = mySwaps.filter((s) => s.status === 'completed').length;
  const teachSkills = currentUser.skillsToTeach || [];
  const learnSkills = currentUser.skillsToLearn || [];
  const hasReviews = currentUser.reviewsCount > 0;
  const missingAge = currentUser.age === null || currentUser.age === undefined || currentUser.age === '';

  return (
    <div className="dash">
      {missingAge && (
        <div className="dash-age-banner" role="status">
          <div className="dash-age-banner-text">
            <AlertCircle size={18} strokeWidth={2} aria-hidden="true" />
            <span>Please complete your age in your profile so peers can see accurate profile details.</span>
          </div>
          <Button variant="secondary" size="sm" onClick={onEditProfile}>Complete Profile</Button>
        </div>
      )}

      <Card as="section" tone="accent" padding="lg" className="dash-welcome" aria-labelledby="dash-welcome-title">
        <div className="dash-welcome-copy">
          <h2 id="dash-welcome-title" className="dash-welcome-title">Welcome back, {currentUser.name}</h2>
          <p className="dash-welcome-text">
            Connect with peer students to trade skills, share knowledge, and achieve your university goals.
          </p>
        </div>
        <Button variant="primary" icon={Compass} onClick={onExplore}>Explore Skills</Button>
      </Card>

      <section className="dash-stats" aria-label="Your statistics">
        <StatCard icon={Users} label="Matched Peers" value={matches.length} />
        <StatCard icon={CheckCircle2} label="Completed Swaps" value={completedSwaps} />
        <StatCard icon={BookOpen} label="Skills I Offer" value={teachSkills.length} />
        <StatCard
          icon={Star}
          label="Average Rating"
          value={hasReviews ? currentUser.rating : '0.0'}
          caption={hasReviews ? `${currentUser.reviewsCount} ${currentUser.reviewsCount === 1 ? 'review' : 'reviews'}` : 'No reviews yet'}
        />
      </section>

      <div className="dash-grid">
        <section className="dash-section" aria-labelledby="dash-matches-title">
          <div className="dash-section-head">
            <h3 id="dash-matches-title" className="dash-section-title">Recommended Peer Matches</h3>
            <p className="dash-section-note">Based on reciprocal skill overlap</p>
          </div>

          {matches.length === 0 ? (
            <EmptyState
              icon={Users}
              title="No mutual matches yet"
              description="No mutual matches found for your current skills."
              action={<Button icon={Compass} onClick={onExplore}>Explore Skills Catalog</Button>}
            />
          ) : (
            <div className="dash-match-grid">
              {matches.map((m) => (
                <MatchCard
                  key={m.partnerId}
                  match={m}
                  partner={students.find((s) => s.id === m.partnerId)}
                  onRequestSwap={onRequestSwap}
                  onOpenChat={onOpenChat}
                />
              ))}
            </div>
          )}
        </section>

        <aside className="dash-aside" aria-label="Your skills">
          <Card as="section" padding="none">
            <CardHeader
              title="Your skills"
              description="What matching is based on."
              action={<Button variant="ghost" size="sm" icon={Pencil} onClick={onEditProfile}>Edit</Button>}
            />
            <CardBody className="dash-aside-body">
              <SkillList label="I can teach" skills={teachSkills} tone="brand" emptyText="None listed yet" />
              <SkillList label="I want to learn" skills={learnSkills} tone="neutral" appearance="outline" emptyText="None listed yet" />
            </CardBody>
          </Card>
        </aside>
      </div>
    </div>
  );
}

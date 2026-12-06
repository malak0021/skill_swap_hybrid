import {
  AlertCircle,
  ArrowLeftRight,
  CalendarCheck,
  Eye,
  EyeOff,
  Lock,
  Mail,
  MessagesSquare,
  Star,
  UserRound,
  CalendarDays,
} from 'lucide-react';
import { Badge, Button, Card, Input } from '../ui';
import AuthLogo from './AuthLogo';
import './auth.css';

const FEATURES = [
  { icon: ArrowLeftRight, title: 'Share your expertise', text: 'Offer your skills as flexible one-to-one sessions.' },
  { icon: CalendarCheck, title: 'Set your own rate', text: 'Choose a fair hourly price or keep your sessions free.' },
  { icon: MessagesSquare, title: 'Chat and share', text: 'Message peers and share notes, files and videos.' },
  { icon: Star, title: 'Grow with every session', text: 'Build your reputation through real student reviews.' },
];

export default function AuthScreen({
  mode,
  onModeChange,
  name,
  onNameChange,
  age,
  onAgeChange,
  email,
  onEmailChange,
  password,
  onPasswordChange,
  confirmPassword,
  onConfirmPasswordChange,
  showPassword,
  onToggleShowPassword,
  rememberMe,
  onRememberMeChange,
  error,
  loading,
  onSubmit,
  onForgotPassword,
}) {
  const isSignup = mode === 'signup';
  const passwordToggle = (
    <Button
      variant="ghost"
      size="sm"
      iconOnly
      icon={showPassword ? EyeOff : Eye}
      onClick={onToggleShowPassword}
      aria-label={showPassword ? 'Hide password' : 'Show password'}
      aria-pressed={showPassword}
    />
  );

  return (
    <div className="auth-page">
      <aside className="auth-brand">
        <div className="auth-brand-inner">
          <div className="auth-wordmark">
            <AuthLogo size={44} arrow="#ddd6fe" book="#ffffff" lines="#7c3aed" />
            <span className="auth-wordmark-name">Skill Swap</span>
          </div>

          <div className="auth-brand-copy">
            <Badge tone="brand" appearance="outline" size="sm" className="auth-brand-pill">Campus Peer Learning</Badge>
            <h2 className="auth-brand-title">Turn your skills into opportunities.</h2>
            <p className="auth-brand-text">
              Learn from talented students, offer paid sessions, and build a trusted learning community on campus.
            </p>

            <ul className="auth-features">
              {FEATURES.map(({ icon: Icon, title, text }) => (
                <li key={title} className="auth-feature">
                  <span className="auth-feature-icon" aria-hidden="true">
                    <Icon size={18} strokeWidth={2} />
                  </span>
                  <span>
                    <strong>{title}</strong>
                    <span>{text}</span>
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </aside>

      <main className="auth-main">
        <Card as="section" padding="lg" className="auth-card" aria-labelledby="auth-heading">
          <div className="auth-segment" role="group" aria-label="Authentication mode">
            <button
              type="button"
              className={`auth-segment-btn${!isSignup ? ' is-active' : ''}`}
              aria-pressed={!isSignup}
              onClick={() => onModeChange('signin')}
            >
              Sign In
            </button>
            <button
              type="button"
              className={`auth-segment-btn${isSignup ? ' is-active' : ''}`}
              aria-pressed={isSignup}
              onClick={() => onModeChange('signup')}
            >
              Create Account
            </button>
          </div>

          <header className="auth-header">
            <h1 id="auth-heading" className="auth-title">
              {isSignup ? 'Join Skill Swap' : 'Welcome back'}
            </h1>
            <p className="auth-subtitle">
              {isSignup
                ? 'Join the campus peer learning community using your student email.'
                : 'Sign in to access your skills dashboard and swap sessions.'}
            </p>
          </header>

          {error && (
            <div className="auth-alert" role="alert">
              <AlertCircle size={18} strokeWidth={2} aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <form className="auth-form" onSubmit={onSubmit}>
            {isSignup && (
              <div className="auth-row">
                <Input
                  label="Full Name"
                  icon={UserRound}
                  type="text"
                  name="name"
                  autoComplete="name"
                  required
                  placeholder="e.g. Malak Mohamed"
                  value={name}
                  onChange={(e) => onNameChange(e.target.value)}
                />
                <Input
                  label="Age (Years)"
                  icon={CalendarDays}
                  type="number"
                  name="age"
                  min="16"
                  max="100"
                  inputMode="numeric"
                  placeholder="e.g. 21"
                  value={age}
                  onChange={(e) => onAgeChange(e.target.value)}
                />
              </div>
            )}

            <Input
              label="Email Address"
              icon={Mail}
              type="email"
              name="email"
              autoComplete="email"
              required
              placeholder="example@student.edu"
              value={email}
              onChange={(e) => onEmailChange(e.target.value)}
            />

            <Input
              label="Password"
              icon={Lock}
              type={showPassword ? 'text' : 'password'}
              name="password"
              autoComplete={isSignup ? 'new-password' : 'current-password'}
              required
              placeholder="Enter your password"
              hint={isSignup ? 'Use at least 6 characters.' : undefined}
              value={password}
              onChange={(e) => onPasswordChange(e.target.value)}
              endAdornment={passwordToggle}
            />

            {isSignup && (
              <Input
                label="Confirm Password"
                icon={Lock}
                type={showPassword ? 'text' : 'password'}
                name="confirmPassword"
                autoComplete="new-password"
                required
                placeholder="Re-enter your password"
                value={confirmPassword}
                onChange={(e) => onConfirmPasswordChange(e.target.value)}
              />
            )}

            {!isSignup && (
              <div className="auth-options">
                <label className="auth-check">
                  <input type="checkbox" checked={rememberMe} onChange={(e) => onRememberMeChange(e.target.checked)} />
                  <span>Remember Me</span>
                </label>
                <button type="button" className="auth-link" onClick={onForgotPassword}>
                  Forgot Password?
                </button>
              </div>
            )}

            <Button type="submit" size="lg" fullWidth loading={loading}>
              {loading ? 'Processing...' : isSignup ? 'Create Account' : 'Sign In'}
            </Button>
          </form>

          <p className="auth-switch">
            {isSignup ? 'Already have an account?' : "Don't have an account?"}{' '}
            <button type="button" className="auth-link" onClick={() => onModeChange(isSignup ? 'signin' : 'signup')}>
              {isSignup ? 'Sign In' : 'Create Account'}
            </button>
          </p>
        </Card>
      </main>
    </div>
  );
}

import { useState } from 'react';
import {
  Bell,
  ChevronDown,
  ChevronUp,
  Compass,
  GraduationCap,
  Handshake,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageCircle,
  Star,
  UserRound,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import AuthLogo from '../auth/AuthLogo';
import { getInitials } from '../../utils/formatters';
import './layout.css';

const PAGE_TITLES = {
  dashboard: 'Dashboard',
  explore: 'Explore Skills',
  students: 'Find Peers',
  swaps: 'Swap Requests',
  messages: 'Messages',
  notifications: 'Notifications',
  reviews: 'Reviews & Ratings',
  profile: 'My Profile',
  wallet: 'Wallet & Business',
};

export default function AppShell({
  currentUser,
  activeTab,
  onTabChange,
  unreadNotifsCount,
  activeSwapsCount,
  showUserMenu,
  onToggleUserMenu,
  onCloseUserMenu,
  userMenuRef,
  onRequestLogout,
  children,
}) {
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'explore', label: 'Explore Skills', icon: Compass },
    { id: 'students', label: 'Find Peers', icon: Users },
    { id: 'swaps', label: 'Swap Requests', icon: Handshake, badge: activeSwapsCount },
    { id: 'wallet', label: 'Wallet & Business', icon: Wallet },
    { id: 'messages', label: 'Messages', icon: MessageCircle },
    { id: 'notifications', label: 'Notifications', icon: Bell, badge: unreadNotifsCount },
    { id: 'reviews', label: 'Reviews & Ratings', icon: Star },
    { id: 'profile', label: 'My Profile', icon: UserRound },
  ];

  const handleNavSelect = (tabId) => {
    onTabChange(tabId);
    setMobileNavOpen(false);
  };

  return (
    <div className="shell">
      {mobileNavOpen && (
        <div
          className="shell-backdrop"
          onClick={() => setMobileNavOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside className={`shell-sidebar${mobileNavOpen ? ' is-open' : ''}`} aria-label="Primary navigation">
        <div className="shell-brand">
          <div className="shell-brand-left">
            <AuthLogo size={38} arrow="#7c3aed" book="#7c3aed" lines="#ffffff" />
            <div>
              <div className="shell-brand-name">Skill Swap</div>
              <div className="shell-brand-tag">Peer Exchange</div>
            </div>
          </div>
          <button
            type="button"
            className="shell-mobile-close"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation menu"
          >
            <X size={18} strokeWidth={2} />
          </button>
        </div>

        <nav className="shell-nav">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavSelect(item.id)}
                className={`shell-nav-btn${isActive ? ' is-active' : ''}`}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="shell-nav-label">
                  <Icon size={18} strokeWidth={2} aria-hidden="true" />
                  <span>{item.label}</span>
                </span>
                {item.badge > 0 && (
                  <span className={`shell-nav-badge${isActive ? ' is-active' : ''}`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="shell-user-wrap" ref={userMenuRef}>
          {showUserMenu && (
            <div className="shell-user-popover" role="menu" aria-label="Account menu">
              <div className="shell-user-popover-head">
                <div className="shell-user-popover-name">{currentUser.name}</div>
                <div className="shell-user-popover-email">{currentUser.email}</div>
                <div className="shell-user-popover-age">Credits: {Number(currentUser.credits ?? 20)} · Age: {currentUser.age !== undefined && currentUser.age !== null ? currentUser.age : 'Not set'}
                </div>
              </div>
              <div className="shell-user-popover-actions">
                <button
                  type="button"
                  role="menuitem"
                  className="shell-menu-item"
                  onClick={() => { handleNavSelect('profile'); onCloseUserMenu(); }}
                >
                  <UserRound size={15} strokeWidth={2} aria-hidden="true" />
                  <span>My Profile</span>
                </button>

                <button
                  type="button"
                  role="menuitem"
                  className="shell-menu-item is-danger"
                  onClick={() => { onCloseUserMenu(); onRequestLogout(); }}
                >
                  <LogOut size={15} strokeWidth={2} aria-hidden="true" />
                  <span>Log Out</span>
                </button>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={onToggleUserMenu}
            aria-expanded={showUserMenu}
            aria-haspopup="menu"
            className={`shell-avatar-btn${showUserMenu ? ' is-open' : ''}`}
          >
            <span className="shell-avatar-circle" aria-hidden="true">
              {currentUser.avatar ? <img src={currentUser.avatar} alt="" /> : getInitials(currentUser.name)}
            </span>
            <span className="shell-avatar-meta">
              <span className="shell-avatar-name">{currentUser.name}</span>
              <span className="shell-avatar-sub">
                {currentUser.reviewsCount > 0 ? (
                  <>
                    <Star size={12} strokeWidth={2} className="shell-star-inline" aria-hidden="true" />
                    <span>{currentUser.rating} ({currentUser.reviewsCount})</span>
                  </>
                ) : (
                  <span>0.0 (No reviews yet)</span>
                )}
              </span>
            </span>
            {showUserMenu ? (
              <ChevronUp size={16} strokeWidth={2} className="shell-chevron" aria-hidden="true" />
            ) : (
              <ChevronDown size={16} strokeWidth={2} className="shell-chevron" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onRequestLogout}
            className="shell-logout-btn"
          >
            <LogOut size={15} strokeWidth={2} aria-hidden="true" />
            <span>Log Out</span>
          </button>
        </div>
      </aside>

      <div className="shell-main">
        <header className="shell-topbar">
          <div className="shell-topbar-left">
            <button
              type="button"
              className="shell-menu-toggle"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu size={20} strokeWidth={2} />
            </button>
            <h1 className="shell-page-title">{PAGE_TITLES[activeTab] || 'Skill Swap'}</h1>
          </div>

          <div className="shell-topbar-right">
            <div className="shell-peer-pill">
              <GraduationCap size={15} strokeWidth={2} aria-hidden="true" />
              <span>{currentUser.faculty || 'University Peer'}</span>
              <span className="shell-dot" aria-hidden="true">•</span>
              <span>Age: {currentUser.age ?? 'Not set'}</span>
            </div>

            <button
              type="button"
              onClick={() => handleNavSelect('notifications')}
              className="shell-notif-btn"
              aria-label={`Notifications (${unreadNotifsCount} unread)`}
            >
              <Bell size={18} strokeWidth={2} aria-hidden="true" />
              {unreadNotifsCount > 0 && (
                <span className="shell-notif-badge">{unreadNotifsCount}</span>
              )}
            </button>
          </div>
        </header>

        <main className="shell-content">
          {children}
        </main>
      </div>
    </div>
  );
}

import { useEffect, useState } from 'react';
import { Toast } from './components/ui';
import AppShell from './components/layout/AppShell';
import AuthScreen from './components/auth/AuthScreen';
import DashboardView from './components/dashboard/DashboardView';
import ExploreView from './components/explore/ExploreView';
import PeersView from './components/peers/PeersView';
import SwapsView from './components/swaps/SwapsView';
import MessagesView from './components/messages/MessagesView';
import NotificationsView from './components/notifications/NotificationsView';
import ReviewsView from './components/reviews/ReviewsView';
import ProfileView from './components/profile/ProfileView';
import WalletView from './components/wallet/WalletView';
import {
  LogoutModal,
  PeerProfileModal,
  RequestSwapModal,
  ScheduleModal,
  ReviewModal,
  VideoLinkModal,
} from './components/modals';
import {
  useAgenda,
  useAuth,
  useChat,
  useNotificationActions,
  useProfileForm,
  useReviewFlow,
  useScheduling,
  useSwapRequests,
  useToast,
  useUserMenu,
  useWorkspaceData,
} from './hooks';
import { TABS } from './config/constants';
import { canChatWith, countActiveSwaps, countUnread, getConversationPartners } from './utils/conversations';

/**
 * Composition root. Contains no business logic: it wires the feature hooks
 * (state + server actions) to the presentational views and modals.
 */
export default function App() {
  const [activeTab, setActiveTab] = useState(TABS.dashboard);

  // Filters & search (pure UI state, owned by the views' parent)
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [skillSearch, setSkillSearch] = useState('');
  const [studentSearch, setStudentSearch] = useState('');
  const [swapsFilter, setSwapsFilter] = useState('all');

  // Modals owned at the root
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [viewingStudent, setViewingStudent] = useState(null);

  // --- Feature hooks ------------------------------------------------------
  const { toast, showToast, closeToast } = useToast();

  const auth = useAuth({
    showToast,
    onAuthenticated: (user) => setActiveTab(user.profileCompleted ? TABS.dashboard : TABS.profile),
  });
  const { currentUser, setCurrentUser, handleUnauthorized } = auth;

  const data = useWorkspaceData({ currentUser, setCurrentUser, handleUnauthorized, showToast });
  const { refresh } = data;
  const actionDeps = { currentUser, refresh, showToast, handleUnauthorized };

  const userMenu = useUserMenu();
  const profile = useProfileForm({ ...actionDeps, setCurrentUser });
  const requests = useSwapRequests({ ...actionDeps, onRequestSent: () => setActiveTab(TABS.swaps) });
  const scheduling = useScheduling(actionDeps);
  const agenda = useAgenda(actionDeps);
  const reviews = useReviewFlow(actionDeps);
  const chat = useChat({
    activeTab,
    messages: data.messages,
    setMessages: data.setMessages,
    showToast,
    handleUnauthorized,
  });
  const notificationActions = useNotificationActions({
    currentUser,
    students: data.students,
    setNotifications: data.setNotifications,
    setChatPartner: chat.setChatPartner,
    setActiveTab,
    handleUnauthorized,
  });

  // Whenever nobody is signed in (logout or expired session) reset per-user UI state.
  const { setChatPartner } = chat;
  useEffect(() => {
    if (!currentUser) {
      setActiveTab(TABS.dashboard);
      setChatPartner(null);
    }
  }, [currentUser, setChatPartner]);

  // --- Navigation helpers -------------------------------------------------
  // Chat is only available with peers whose swap request was accepted (the server enforces this too).
  const openChatWith = (partner) => {
    if (!partner) return;
    if (!canChatWith(data.mySwaps, partner.id)) {
      showToast('You can chat with this peer once your swap request with them has been accepted.', 'error');
      return;
    }
    chat.setChatPartner(partner);
    setViewingStudent(null);
    setActiveTab(TABS.messages);
  };

  const openSwapRequest = (peer, preselectedSkill = '') => {
    requests.openSwapModal(peer, preselectedSkill);
    setViewingStudent(null);
  };

  const handleConfirmLogout = () => {
    setShowLogoutModal(false);
    userMenu.closeUserMenu();
    auth.logout();
  };

  // --- Signed-out ---------------------------------------------------------
  if (!currentUser) {
    return (
      <>
        <Toast toast={toast} onClose={closeToast} />
        <AuthScreen
          {...auth.authForm}
          onForgotPassword={() =>
            showToast('Password reset instructions have been sent if your email is registered.', 'info')
          }
        />
      </>
    );
  }

  // --- Signed-in ----------------------------------------------------------
  const conversationPartners = getConversationPartners({
    students: data.students,
    messages: data.messages,
    mySwaps: data.mySwaps,
    currentUserId: currentUser.id,
  });
  const unreadNotifsCount = countUnread(data.notifications);

  return (
    <>
      <Toast toast={toast} onClose={closeToast} />

      <AppShell
        currentUser={currentUser}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        unreadNotifsCount={unreadNotifsCount}
        activeSwapsCount={countActiveSwaps(data.mySwaps)}
        showUserMenu={userMenu.showUserMenu}
        onToggleUserMenu={userMenu.toggleUserMenu}
        onCloseUserMenu={userMenu.closeUserMenu}
        userMenuRef={userMenu.userMenuRef}
        onRequestLogout={() => setShowLogoutModal(true)}
      >
        {activeTab === TABS.dashboard && (
          <DashboardView
            currentUser={currentUser}
            matches={data.matches}
            students={data.students}
            mySwaps={data.mySwaps}
            onExplore={() => setActiveTab(TABS.explore)}
            onRequestSwap={(partner) => openSwapRequest(partner)}
            onOpenChat={openChatWith}
            onEditProfile={() => setActiveTab(TABS.profile)}
          />
        )}

        {activeTab === TABS.explore && (
          <ExploreView
            currentUser={currentUser}
            skillsOffered={data.skillsOffered}
            students={data.students}
            selectedCategory={selectedCategory}
            onCategoryChange={setSelectedCategory}
            search={skillSearch}
            onSearchChange={setSkillSearch}
            onRequestSwap={(peer, skillName) => openSwapRequest(peer, skillName)}
            onViewProfile={setViewingStudent}
          />
        )}

        {activeTab === TABS.students && (
          <PeersView
            currentUser={currentUser}
            students={data.students}
            search={studentSearch}
            onSearchChange={setStudentSearch}
            onViewProfile={setViewingStudent}
            onRequestSwap={(st) => openSwapRequest(st)}
            onOpenChat={openChatWith}
          />
        )}

        {activeTab === TABS.swaps && (
          <SwapsView
            currentUserId={currentUser.id}
            mySwaps={data.mySwaps}
            submittedSwapIds={reviews.submittedSwapIds}
            swapsFilter={swapsFilter}
            onFilterChange={setSwapsFilter}
            onFindPeers={() => setActiveTab(TABS.students)}
            onUpdateStatus={requests.handleSwapStatus}
            onOpenScheduleModal={scheduling.openScheduleModal}
            onOpenChat={(partnerId) => {
              const partner = data.students.find((s) => s.id === partnerId);
              if (partner) openChatWith(partner);
            }}
            onAddAgendaItem={agenda.handleAddAgendaItem}
            onEditAgendaItem={agenda.handleEditAgendaItem}
            onRemoveAgendaItem={agenda.handleRemoveAgendaItem}
            onConfirmAgenda={agenda.handleConfirmAgenda}
            onConfirmCompletion={requests.handleConfirmCompletion}
            onOpenReviewModal={reviews.openReviewModal}
            agendaError={agenda.agendaError}
          />
        )}

        {activeTab === TABS.messages && (
          <MessagesView
            currentUser={currentUser}
            conversationPartners={conversationPartners}
            chatPartner={chat.chatPartner}
            canChat={chat.chatPartner ? canChatWith(data.mySwaps, chat.chatPartner.id) : false}
            onSelectPartner={chat.setChatPartner}
            messages={data.messages}
            newMsgText={chat.newMsgText}
            onMsgTextChange={chat.setNewMsgText}
            selectedFile={chat.selectedFile}
            onFileChange={chat.handleFileChange}
            onClearFile={chat.clearSelectedFile}
            videoLinkInput={chat.videoLinkInput}
            onClearVideoLink={() => chat.setVideoLinkInput('')}
            onOpenVideoLinkModal={() => chat.setShowVideoLinkModal(true)}
            uploadingAttachment={chat.uploadingAttachment}
            onSendMessage={chat.handleSendMessage}
            fileInputRef={chat.fileInputRef}
            chatMessagesEndRef={chat.chatMessagesEndRef}
            onBrowsePeers={() => setActiveTab(TABS.students)}
            onViewProfile={setViewingStudent}
          />
        )}

        {activeTab === TABS.notifications && (
          <NotificationsView
            notifications={data.notifications}
            unreadCount={unreadNotifsCount}
            onMarkAllRead={notificationActions.handleMarkAllNotificationsRead}
            onNotificationClick={notificationActions.handleNotificationClick}
          />
        )}

        {activeTab === TABS.reviews && <ReviewsView currentUser={currentUser} reviews={data.myReviews} />}

        {activeTab === TABS.wallet && (
          <WalletView currentUser={currentUser} onRefresh={refresh} showToast={showToast} />
        )}

        {activeTab === TABS.profile && (
          <ProfileView
            currentUser={currentUser}
            profileForm={profile.profileForm}
            onFormChange={profile.setProfileForm}
            onSaveProfile={profile.handleSaveProfile}
            profileSaveSuccess={profile.profileSaveSuccess}
            saving={profile.profileSaving}
          />
        )}
      </AppShell>

      <LogoutModal open={showLogoutModal} onClose={() => setShowLogoutModal(false)} onConfirm={handleConfirmLogout} />

      <PeerProfileModal
        student={viewingStudent}
        onClose={() => setViewingStudent(null)}
        onRequestSwap={(st) => openSwapRequest(st)}
        onOpenChat={openChatWith}
      />

      <RequestSwapModal
        targetStudent={requests.swapModalTarget}
        currentUser={currentUser}
        swapForm={requests.swapForm}
        onFormChange={requests.setSwapForm}
        onClose={requests.closeSwapModal}
        onSubmit={requests.handleSendSwapRequest}
      />

      <ScheduleModal
        swap={scheduling.schedulingSwap}
        scheduleForm={scheduling.scheduleForm}
        onFormChange={scheduling.setScheduleForm}
        onClose={scheduling.closeScheduleModal}
        onSubmit={scheduling.handleSaveSchedule}
      />

      <ReviewModal
        swap={reviews.reviewModalSwap}
        rating={reviews.reviewRating}
        onRatingChange={reviews.setReviewRating}
        comment={reviews.reviewComment}
        onCommentChange={reviews.setReviewComment}
        submitting={reviews.reviewSubmitting}
        onClose={reviews.closeReviewModal}
        onSubmit={reviews.handleSubmitReview}
      />

      <VideoLinkModal
        open={chat.showVideoLinkModal}
        videoLink={chat.videoLinkInput}
        onChange={chat.setVideoLinkInput}
        onCancel={chat.cancelVideoLink}
        onAttach={() => chat.setShowVideoLinkModal(false)}
      />
    </>
  );
}
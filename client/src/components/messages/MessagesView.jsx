import {
  CheckCheck,
  Compass,
  Download,
  ExternalLink,
  FileText,
  Image as ImageIcon,
  Link2,
  Lock,
  MessageCircle,
  Paperclip,
  Send,
  UserRound,
  Video,
  X,
} from 'lucide-react';
import { Button, Card, EmptyState } from '../ui';
import { getAuthorizedAssetUrl } from '../../services/api';
import { formatFileSize, getInitials } from '../../utils/formatters';
import './messages.css';

export default function MessagesView({
  currentUser,
  conversationPartners,
  chatPartner,
  canChat = true,
  onSelectPartner,
  messages,
  newMsgText,
  onMsgTextChange,
  selectedFile,
  onFileChange,
  onClearFile,
  videoLinkInput,
  onClearVideoLink,
  onOpenVideoLinkModal,
  uploadingAttachment,
  onSendMessage,
  fileInputRef,
  chatMessagesEndRef,
  onBrowsePeers,
  onViewProfile,
}) {
  const activeMessages = chatPartner
    ? messages.filter(
        (m) =>
          (m.senderId === currentUser.id && m.receiverId === chatPartner.id) ||
          (m.senderId === chatPartner.id && m.receiverId === currentUser.id)
      )
    : [];

  return (
    <Card padding="none" className="chat-shell">
      <aside className="chat-sidebar" aria-label="Conversations">
        <div className="chat-sidebar-head">
          Conversations ({conversationPartners.length})
        </div>

        <div className="chat-partner-list">
          {conversationPartners.length === 0 ? (
            <div className="chat-empty-side">
              <p>No active conversations yet. Chat unlocks once a swap request is accepted.</p>
              <Button size="sm" icon={Compass} onClick={onBrowsePeers}>Browse Peers</Button>
            </div>
          ) : (
            conversationPartners.map((p) => {
              const isSelected = chatPartner?.id === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onSelectPartner(p)}
                  className={`chat-partner-item${isSelected ? ' is-selected' : ''}`}
                >
                  <span className={`chat-avatar${isSelected ? ' is-selected' : ''}`} aria-hidden="true">
                    {getInitials(p.name)}
                  </span>
                  <span className="chat-partner-meta">
                    <span className="chat-partner-name">{p.name}</span>
                    <span className="chat-partner-sub">
                      {p.faculty || 'Peer Student'} • Age: {p.age ?? '—'}
                    </span>
                  </span>
                </button>
              );
            })
          )}
        </div>
      </aside>

      <section className="chat-main" aria-label="Active chat">
        <div className="chat-topbar">
          {chatPartner ? (
            <div className="chat-topbar-info">
              <span className="chat-avatar is-selected" aria-hidden="true">
                {getInitials(chatPartner.name)}
              </span>
              <div>
                <h2 className="chat-topbar-name">{chatPartner.name}</h2>
                <p className="chat-topbar-sub">
                  {chatPartner.faculty || 'University Peer'} • Age: {chatPartner.age ?? '—'}
                </p>
              </div>
            </div>
          ) : (
            <p className="chat-topbar-placeholder">
              Select a conversation to exchange messages and learning materials.
            </p>
          )}

          {chatPartner && (
            <Button variant="secondary" size="sm" icon={UserRound} onClick={() => onViewProfile(chatPartner)}>
              View Profile
            </Button>
          )}
        </div>

        <div className="chat-feed">
          {!chatPartner ? (
            <EmptyState
              icon={MessageCircle}
              title="No conversation selected"
              description="Choose a peer on the left or discover a new swap partner to share messages and learning files."
              bordered={false}
            />
          ) : activeMessages.length === 0 ? (
            <EmptyState
              icon={MessageCircle}
              title={`Start your conversation with ${chatPartner.name}`}
              description="Send a message, attach PDF/image/video materials, or share an educational video link."
              bordered={false}
            />
          ) : (
            activeMessages.map((m, i) => {
              const isMe = m.senderId === currentUser.id;
              const senderName = isMe ? currentUser.name : chatPartner.name;
              const hasAttachment = Boolean(m.attachment);
              const isVideoLink = hasAttachment && Boolean(m.attachment.isVideoLink);
              const isVideoFile = hasAttachment && !isVideoLink && m.attachment.fileType?.includes('video');
              const isImage = hasAttachment && m.attachment.fileType?.includes('image');
              const isPdf = hasAttachment && m.attachment.fileType?.includes('pdf');
              const assetUrl = hasAttachment && !isVideoLink ? getAuthorizedAssetUrl(m.attachment.url) : '';

              return (
                <div key={m.id || i} className={`chat-msg-row${isMe ? ' is-me' : ''}`}>
                  <div className={`chat-bubble${isMe ? ' is-me' : ''}`}>
                    {hasAttachment && (
                      <div className={`chat-att-box${isMe ? ' is-me' : ''}`}>
                        <div className="chat-att-head">
                          {isVideoLink ? (
                            <Link2 size={14} strokeWidth={2} aria-hidden="true" />
                          ) : isImage ? (
                            <ImageIcon size={14} strokeWidth={2} aria-hidden="true" />
                          ) : isPdf ? (
                            <FileText size={14} strokeWidth={2} aria-hidden="true" />
                          ) : (
                            <Video size={14} strokeWidth={2} aria-hidden="true" />
                          )}
                          <span className="chat-att-title">
                            {isVideoLink ? 'Video Link' : m.attachment.originalName}
                          </span>
                          <span className="chat-att-meta">
                            {isVideoLink
                              ? 'External Link'
                              : `${m.attachment.fileType || 'File'}${m.attachment.fileSize ? ` • ${formatFileSize(m.attachment.fileSize)}` : ''}`}
                          </span>
                        </div>

                        {isPdf && (
                          <div className="chat-att-actions">
                            <a
                              href={assetUrl}
                              target="_blank"
                              rel="noreferrer"
                              download={m.attachment.originalName}
                              className={`chat-att-link${isMe ? ' is-me' : ''}`}
                            >
                              <Download size={13} strokeWidth={2} aria-hidden="true" />
                              <span>Download PDF</span>
                            </a>
                          </div>
                        )}

                        {isImage && (
                          <div className="chat-att-media">
                            <img
                              src={assetUrl}
                              alt={m.attachment.originalName}
                              className="chat-att-img"
                            />
                            <a
                              href={assetUrl}
                              target="_blank"
                              rel="noreferrer"
                              className={`chat-att-sublink${isMe ? ' is-me' : ''}`}
                            >
                              <ExternalLink size={12} strokeWidth={2} aria-hidden="true" />
                              <span>Open full image</span>
                            </a>
                          </div>
                        )}

                        {isVideoFile && (
                          <div className="chat-att-media">
                            <video src={assetUrl} controls className="chat-att-video" />
                          </div>
                        )}

                        {isVideoLink && (
                          <div className="chat-att-actions">
                            <a
                              href={m.attachment.url}
                              target="_blank"
                              rel="noreferrer"
                              className={`chat-att-link${isMe ? ' is-me' : ''}`}
                            >
                              <ExternalLink size={13} strokeWidth={2} aria-hidden="true" />
                              <span>Open Video Link</span>
                            </a>
                          </div>
                        )}
                      </div>
                    )}

                    {m.text && <div className="chat-msg-text">{m.text}</div>}
                  </div>

                  <div className={`chat-msg-meta${isMe ? ' is-me' : ''}`}>
                    <span>{senderName} • {m.timestamp || 'Now'}</span>
                    {isMe && <CheckCheck size={12} strokeWidth={2} aria-label="Saved" />}
                  </div>
                </div>
              );
            })
          )}
          <div ref={chatMessagesEndRef} />
        </div>

        {canChat && selectedFile && (
          <div className="chat-pending-banner">
            <div className="chat-pending-info">
              <Paperclip size={14} strokeWidth={2} aria-hidden="true" />
              <strong>{selectedFile.name}</strong>
              <span>({formatFileSize(selectedFile.size)})</span>
            </div>
            <button type="button" className="chat-pending-remove" onClick={onClearFile}>
              <X size={14} strokeWidth={2} aria-hidden="true" />
              <span>Remove</span>
            </button>
          </div>
        )}

        {canChat && videoLinkInput && (
          <div className="chat-pending-banner">
            <div className="chat-pending-info">
              <Video size={14} strokeWidth={2} aria-hidden="true" />
              <span>Video Link: <strong>{videoLinkInput}</strong></span>
            </div>
            <button type="button" className="chat-pending-remove" onClick={onClearVideoLink}>
              <X size={14} strokeWidth={2} aria-hidden="true" />
              <span>Remove</span>
            </button>
          </div>
        )}

        {chatPartner && !canChat && (
          <div className="chat-pending-banner" role="status">
            <div className="chat-pending-info">
              <Lock size={14} strokeWidth={2} aria-hidden="true" />
              <span>
                Messaging with {chatPartner.name} is available once a swap request between you has been accepted.
              </span>
            </div>
          </div>
        )}

        {chatPartner && canChat && (
          <form onSubmit={onSendMessage} className="chat-composer">
            <input
              type="file"
              ref={fileInputRef}
              onChange={onFileChange}
              accept=".pdf,.png,.jpg,.jpeg,.webp,.mp4,.webm"
              className="ui-sr-only"
              aria-label="Attach learning material file"
            />

            <Button
              type="button"
              variant="secondary"
              iconOnly
              icon={Paperclip}
              title="Attach learning materials (PDF, Image, Video)"
              aria-label="Attach file"
              onClick={() => fileInputRef.current?.click()}
            />

            <Button
              type="button"
              variant="secondary"
              iconOnly
              icon={Video}
              title="Share educational video link"
              aria-label="Share video link"
              onClick={onOpenVideoLinkModal}
            />

            <input
              type="text"
              className="chat-input"
              aria-label="Message input"
              placeholder="Type a message or share learning resources..."
              value={newMsgText}
              onChange={(e) => onMsgTextChange(e.target.value)}
            />

            <Button type="submit" loading={uploadingAttachment} icon={Send}>
              {uploadingAttachment ? 'Uploading...' : 'Send'}
            </Button>
          </form>
        )}
      </section>
    </Card>
  );
}
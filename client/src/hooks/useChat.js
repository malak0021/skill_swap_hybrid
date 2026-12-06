import { useEffect, useRef, useState } from 'react';
import { api } from '../services/api';
import { MAX_UPLOAD_BYTES, TABS } from '../config/constants';

/**
 * Chat composer + active conversation: text, file attachments (with orphan
 * cleanup when sending fails) and shared video links.
 */
export function useChat({ activeTab, messages, setMessages, showToast, handleUnauthorized }) {
  const [chatPartner, setChatPartner] = useState(null);
  const [newMsgText, setNewMsgText] = useState('');
  const [selectedFile, setSelectedFile] = useState(null);
  const [videoLinkInput, setVideoLinkInput] = useState('');
  const [showVideoLinkModal, setShowVideoLinkModal] = useState(false);
  const [uploadingAttachment, setUploadingAttachment] = useState(false);
  const fileInputRef = useRef(null);
  const chatMessagesEndRef = useRef(null);

  // Auto-scroll the feed to the newest message.
  useEffect(() => {
    if (activeTab === TABS.messages && chatPartner) {
      chatMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [messages, chatPartner, activeTab]);

  const clearFileInput = () => {
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_UPLOAD_BYTES) {
      showToast('File size exceeds the 50MB limit.', 'error');
      return;
    }
    setSelectedFile(file);
  };

  const clearSelectedFile = () => {
    setSelectedFile(null);
    clearFileInput();
  };

  const cancelVideoLink = () => {
    setVideoLinkInput('');
    setShowVideoLinkModal(false);
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!chatPartner) return;
    if (!newMsgText.trim() && !selectedFile && !videoLinkInput.trim()) return;

    let attachment = null;
    let uploadedFileName = null;

    try {
      setUploadingAttachment(true);

      if (selectedFile) {
        const upload = await api.uploadAttachment(selectedFile);
        uploadedFileName = upload.fileName;
        attachment = {
          originalName: upload.originalName,
          fileName: upload.fileName,
          fileType: upload.fileType,
          fileSize: upload.fileSize,
          url: upload.url,
          isVideoLink: false,
        };
      } else if (videoLinkInput.trim()) {
        attachment = {
          originalName: 'Educational Video Link',
          url: videoLinkInput.trim(),
          fileType: 'video/link',
          isVideoLink: true,
        };
      }

      const sent = await api.sendMessage({
        receiverId: chatPartner.id,
        text: newMsgText.trim(),
        attachment,
      });

      setMessages((prev) => [...prev, sent]);
      setNewMsgText('');
      setSelectedFile(null);
      setVideoLinkInput('');
      clearFileInput();
    } catch (err) {
      if (uploadedFileName) api.deleteOrphanUpload(uploadedFileName).catch(() => {});
      if (!handleUnauthorized(err)) showToast(err.message || 'Error sending message.', 'error');
    } finally {
      setUploadingAttachment(false);
    }
  };

  return {
    chatPartner,
    setChatPartner,
    newMsgText,
    setNewMsgText,
    selectedFile,
    videoLinkInput,
    setVideoLinkInput,
    showVideoLinkModal,
    setShowVideoLinkModal,
    uploadingAttachment,
    fileInputRef,
    chatMessagesEndRef,
    handleFileChange,
    clearSelectedFile,
    cancelVideoLink,
    handleSendMessage,
  };
}

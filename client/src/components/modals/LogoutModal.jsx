import { LogOut } from 'lucide-react';
import { Button, Modal } from '../ui';
import './modals.css';

export default function LogoutModal({ open, onClose, onConfirm }) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title="Are you sure you want to log out?"
      description="You will need to sign in again to access your active skill swaps, scheduled sessions, and messages."
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant="danger" icon={LogOut} onClick={onConfirm}>Log Out</Button>
        </>
      }
    >
      <div className="modal-logout-icon" aria-hidden="true">
        <LogOut size={20} strokeWidth={2} />
      </div>
    </Modal>
  );
}

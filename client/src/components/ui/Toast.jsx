import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';
import './ui.css';

/**
 * Accessible non-blocking status toast (replaces browser alert dialogs).
 */
export default function Toast({ toast, onClose }) {
  if (!toast) return null;

  const isError = toast.type === 'error';
  const Icon = isError ? AlertCircle : toast.type === 'info' ? Info : CheckCircle2;

  return (
    <div className="ui-toast-wrap" role="status" aria-live="polite">
      <div className={`ui-toast ui-toast--${toast.type || 'success'}`}>
        <Icon size={18} strokeWidth={2} className="ui-toast-icon" aria-hidden="true" />
        <span className="ui-toast-msg">{toast.message}</span>
        <button
          type="button"
          className="ui-toast-close"
          onClick={onClose}
          aria-label="Dismiss notification"
        >
          <X size={16} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}

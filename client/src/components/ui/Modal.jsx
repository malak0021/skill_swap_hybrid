import { useEffect, useId, useRef } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import { cx } from './cx';
import Button from './Button';

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Modal (accessible dialog)
 * - open: boolean. Rendering is controlled by the parent.
 * - onClose: called on Escape, the close button, or overlay click.
 * - title: required for accessibility (used as the dialog's accessible name)
 * - description: optional supporting text under the title
 * - size: 'sm' | 'md' | 'lg' (max widths; always fits the viewport)
 * - footer: node rendered in a sticky action bar (usually Buttons)
 * - closeOnOverlay: set false for forms with unsaved input
 * - initialFocusRef: element to focus on open (defaults to first focusable)
 *
 * Behavior: portal to <body>, role="dialog" + aria-modal, focus trap,
 * Escape to close, body scroll lock, focus returns to the opener on close.
 * On screens <= 640px it becomes a full-width bottom sheet.
 */
export default function Modal({
  open,
  onClose,
  title,
  description,
  size = 'md',
  footer,
  closeOnOverlay = true,
  initialFocusRef,
  className,
  children,
}) {
  const dialogRef = useRef(null);
  const onCloseRef = useRef(onClose);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return undefined;

    const opener = document.activeElement;
    const dialog = dialogRef.current;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const focusables = () => Array.from(dialog.querySelectorAll(FOCUSABLE));
    const target = initialFocusRef?.current || focusables().find((el) => !el.hasAttribute('data-modal-close')) || dialog;
    target.focus();

    const onKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current?.();
        return;
      }
      if (e.key !== 'Tab') return;
      const items = focusables();
      if (items.length === 0) {
        e.preventDefault();
        dialog.focus();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = previousOverflow;
      if (opener && typeof opener.focus === 'function' && document.contains(opener)) opener.focus();
    };
  }, [open, initialFocusRef]);

  if (!open || typeof document === 'undefined') return null;

  const handleOverlayMouseDown = (e) => {
    if (closeOnOverlay && e.target === e.currentTarget) onClose?.();
  };

  return createPortal(
    <div className="ui-modal-overlay" onMouseDown={handleOverlayMouseDown}>
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        tabIndex={-1}
        className={cx('ui-modal', `ui-modal--${size}`, className)}
      >
        <div className="ui-modal-header">
          <div className="ui-modal-heading">
            <h2 className="ui-modal-title" id={titleId}>
              {title}
            </h2>
            {description && (
              <p className="ui-modal-description" id={descId}>
                {description}
              </p>
            )}
          </div>
          <Button variant="ghost" size="sm" iconOnly icon={X} onClick={onClose} aria-label="Close dialog" data-modal-close />
        </div>
        <div className="ui-modal-body">{children}</div>
        {footer && <div className="ui-modal-footer">{footer}</div>}
      </div>
    </div>,
    document.body
  );
}

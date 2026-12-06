import { cx } from './cx';
import Spinner from './Spinner';

/**
 * Button
 * - variant: 'primary' | 'accent' | 'secondary' | 'ghost' | 'danger'
 * - size: 'sm' | 'md' | 'lg'
 * - icon / iconRight: a Lucide component, e.g. icon={Plus}
 * - loading: shows a spinner, disables the button, sets aria-busy
 * - fullWidth: stretch to container width
 * - iconOnly: square button with no text; REQUIRES aria-label
 * Defaults to type="button" so it never submits a form by accident.
 */
export default function Button({
  variant = 'primary',
  size = 'md',
  icon: Icon,
  iconRight: IconRight,
  loading = false,
  fullWidth = false,
  iconOnly = false,
  type = 'button',
  disabled = false,
  className,
  children,
  ...rest
}) {
  const iconSize = size === 'lg' ? 20 : size === 'sm' ? 16 : 18;

  return (
    <button
      type={type}
      className={cx(
        'ui-btn',
        `ui-btn--${variant}`,
        `ui-btn--${size}`,
        fullWidth && 'ui-btn--full',
        iconOnly && 'ui-btn--icon-only',
        loading && 'is-loading',
        className
      )}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? (
        <Spinner size="sm" tone="current" decorative />
      ) : (
        Icon && <Icon size={iconSize} strokeWidth={2} aria-hidden="true" />
      )}
      {children != null && children !== false && <span className="ui-btn-label">{children}</span>}
      {IconRight && !loading && <IconRight size={iconSize} strokeWidth={2} aria-hidden="true" />}
    </button>
  );
}

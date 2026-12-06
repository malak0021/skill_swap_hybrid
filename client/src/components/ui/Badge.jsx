import { cx } from './cx';

/**
 * Badge: compact status / label pill.
 * - tone: 'neutral' | 'brand' | 'gold' | 'danger'
 * - appearance: 'soft' (tinted background) | 'solid' | 'outline'
 * - size: 'sm' | 'md'
 * - icon: a Lucide component
 * - dot: show a small status dot instead of an icon
 * Color is never the only signal: pair tone with readable text (e.g. "Pending").
 */
export default function Badge({
  tone = 'neutral',
  appearance = 'soft',
  size = 'md',
  icon: Icon,
  dot = false,
  className,
  children,
  ...rest
}) {
  return (
    <span
      className={cx('ui-badge', `ui-badge--${tone}`, `ui-badge--${appearance}`, `ui-badge--${size}`, className)}
      {...rest}
    >
      {dot && <span className="ui-badge-dot" aria-hidden="true" />}
      {!dot && Icon && <Icon size={size === 'sm' ? 12 : 14} strokeWidth={2.25} aria-hidden="true" />}
      {children}
    </span>
  );
}

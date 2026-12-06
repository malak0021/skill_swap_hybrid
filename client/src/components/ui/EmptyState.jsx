import { cx } from './cx';

/**
 * EmptyState: friendly placeholder for "nothing here yet" and "no results".
 * - icon: Lucide component (decorative)
 * - title: short headline
 * - description: one sentence explaining what to do next
 * - action: a node, usually a <Button>
 * - compact: smaller padding for use inside cards / panes
 * - bordered: dashed border (default true); set false inside an existing card
 */
export default function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact = false,
  bordered = true,
  as: Heading = 'h3',
  className,
  children,
}) {
  return (
    <div className={cx('ui-empty', compact && 'ui-empty--compact', bordered && 'ui-empty--bordered', className)}>
      {Icon && (
        <span className="ui-empty-icon" aria-hidden="true">
          <Icon size={compact ? 20 : 24} strokeWidth={1.75} />
        </span>
      )}
      {title && <Heading className="ui-empty-title">{title}</Heading>}
      {description && <p className="ui-empty-description">{description}</p>}
      {children}
      {action && <div className="ui-empty-action">{action}</div>}
    </div>
  );
}

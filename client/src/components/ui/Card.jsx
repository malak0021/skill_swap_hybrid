import { cx } from './cx';

/**
 * Card: the base surface for grouped content.
 * - as: element/tag to render (default 'div'; use 'section' or 'article' for semantics)
 * - padding: 'none' | 'sm' | 'md' | 'lg'
 * - tone: 'default' | 'muted' | 'accent' (brand-soft background)
 * - interactive: adds hover/focus styling. For a clickable card, render
 *   <Card as="button" interactive> or put a real link/button inside it;
 *   do not attach onClick to a plain div.
 *
 * Composition helpers (optional):
 *   <Card>
 *     <CardHeader title="Title" description="Helper text" action={<Button .../>} />
 *     <CardBody>...</CardBody>
 *     <CardFooter>...</CardFooter>
 *   </Card>
 * When using the helpers, set padding="none" on Card so sections own their padding.
 */
export function Card({
  as: Tag = 'div',
  padding = 'md',
  tone = 'default',
  interactive = false,
  className,
  children,
  ...rest
}) {
  return (
    <Tag
      className={cx(
        'ui-card',
        `ui-card--pad-${padding}`,
        tone !== 'default' && `ui-card--${tone}`,
        interactive && 'ui-card--interactive',
        className
      )}
      {...rest}
    >
      {children}
    </Tag>
  );
}

export function CardHeader({ title, description, action, as: Heading = 'h3', className, children }) {
  return (
    <div className={cx('ui-card-header', className)}>
      <div className="ui-card-heading">
        {title && <Heading className="ui-card-title">{title}</Heading>}
        {description && <p className="ui-card-description">{description}</p>}
        {children}
      </div>
      {action && <div className="ui-card-action">{action}</div>}
    </div>
  );
}

export function CardBody({ className, children, ...rest }) {
  return (
    <div className={cx('ui-card-body', className)} {...rest}>
      {children}
    </div>
  );
}

export function CardFooter({ className, children, ...rest }) {
  return (
    <div className={cx('ui-card-footer', className)} {...rest}>
      {children}
    </div>
  );
}

export default Card;

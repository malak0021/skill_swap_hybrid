import { useId } from 'react';
import { cx } from './cx';

/**
 * Shared label / hint / error wrapper used by Input, Select and Textarea.
 * Exported so custom controls can reuse the same layout:
 *   <Field label="Duration" hint="Minutes" htmlFor={id}> ...control... </Field>
 */
export function Field({ label, hint, error, required, htmlFor, hintId, errorId, className, children }) {
  return (
    <div className={cx('ui-field', error && 'has-error', className)}>
      {label && (
        <label className="ui-label" htmlFor={htmlFor}>
          {label}
          {required && (
            <span className="ui-required" aria-hidden="true">
              {' '}*
            </span>
          )}
        </label>
      )}
      {children}
      {hint && !error && (
        <p className="ui-hint" id={hintId}>
          {hint}
        </p>
      )}
      {error && (
        <p className="ui-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

// Wires id / aria attributes so labels, hints and errors are always associated.
function useFieldIds(id) {
  const auto = useId();
  const fieldId = id || auto;
  return { fieldId, hintId: `${fieldId}-hint`, errorId: `${fieldId}-error` };
}

function describedBy({ hint, error, hintId, errorId }) {
  if (error) return errorId;
  if (hint) return hintId;
  return undefined;
}

/**
 * Input
 * - label, hint, error: text. `error` marks the field invalid (aria-invalid).
 * - required: shows an asterisk and sets the native required attribute
 * - size: 'sm' | 'md' | 'lg'
 * - icon: Lucide component shown inside the start of the field
 * - endAdornment: node placed inside the end of the field (e.g. a show/hide
 *   password <Button variant="ghost" iconOnly aria-label="Show password" />)
 * All native input props (type, value, onChange, placeholder, ...) pass through.
 * Without a visible `label`, provide aria-label.
 */
export function Input({
  id,
  label,
  hint,
  error,
  required,
  size = 'md',
  icon: Icon,
  endAdornment,
  className,
  fieldClassName,
  ...rest
}) {
  const ids = useFieldIds(id);
  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={ids.fieldId} hintId={ids.hintId} errorId={ids.errorId} className={fieldClassName}>
      <div className={cx('ui-control', `ui-control--${size}`, Icon && 'has-icon', endAdornment && 'has-end')}>
        {Icon && <Icon className="ui-control-icon" size={16} strokeWidth={2} aria-hidden="true" />}
        <input
          id={ids.fieldId}
          className={cx('ui-input', className)}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy({ hint, error, ...ids })}
          {...rest}
        />
        {endAdornment && <span className="ui-control-end">{endAdornment}</span>}
      </div>
    </Field>
  );
}

/**
 * Select: native <select> with the same API as Input.
 * Pass <option> elements as children.
 */
export function Select({ id, label, hint, error, required, size = 'md', className, fieldClassName, children, ...rest }) {
  const ids = useFieldIds(id);
  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={ids.fieldId} hintId={ids.hintId} errorId={ids.errorId} className={fieldClassName}>
      <div className={cx('ui-control', `ui-control--${size}`, 'ui-control--select')}>
        <select
          id={ids.fieldId}
          className={cx('ui-input', className)}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy({ hint, error, ...ids })}
          {...rest}
        >
          {children}
        </select>
      </div>
    </Field>
  );
}

/**
 * Textarea: same API as Input. `rows` defaults to 3.
 */
export function Textarea({ id, label, hint, error, required, rows = 3, className, fieldClassName, ...rest }) {
  const ids = useFieldIds(id);
  return (
    <Field label={label} hint={hint} error={error} required={required} htmlFor={ids.fieldId} hintId={ids.hintId} errorId={ids.errorId} className={fieldClassName}>
      <div className="ui-control ui-control--textarea">
        <textarea
          id={ids.fieldId}
          rows={rows}
          className={cx('ui-input', className)}
          required={required}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy({ hint, error, ...ids })}
          {...rest}
        />
      </div>
    </Field>
  );
}

export default Input;

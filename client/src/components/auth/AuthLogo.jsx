/**
 * Flat (single-color, no gradient) version of the Skill Swap logo.
 * Same geometry as the logo used in the app shell; colors are props so it
 * works on both paper and brand backgrounds.
 * - arrow: color of the two exchange arrows
 * - book: fill of the open book
 * - lines: color of the book spine/page lines
 */
export default function AuthLogo({ size = 44, arrow = '#a78bfa', book = '#5b21b6', lines = '#ffffff', ...rest }) {
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" {...rest}>
      <path d="M 30 50 A 35 35 0 0 1 85 30 L 78 22 M 85 30 L 88 42" stroke={arrow} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <polygon points="82,18 95,30 83,43" fill={arrow} />
      <path d="M 90 70 A 35 35 0 0 1 35 90 L 42 98 M 35 90 L 32 78" stroke={arrow} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      <polygon points="38,102 25,90 37,77" fill={arrow} />
      <g transform="translate(42, 42)">
        <path d="M18 6 C13 3, 4 3, 2 5 L2 27 C4 25, 13 25, 18 28 C23 25, 32 25, 34 27 L34 5 C32 3, 23 3, 18 6 Z" fill={book} />
        <line x1="18" y1="6" x2="18" y2="28" stroke={lines} strokeWidth="2" strokeLinecap="round" />
        <line x1="6" y1="12" x2="14" y2="12" stroke={lines} strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
        <line x1="6" y1="17" x2="14" y2="17" stroke={lines} strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
        <line x1="22" y1="12" x2="30" y2="12" stroke={lines} strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
        <line x1="22" y1="17" x2="30" y2="17" stroke={lines} strokeWidth="1.5" strokeLinecap="round" opacity="0.8" />
      </g>
    </svg>
  );
}

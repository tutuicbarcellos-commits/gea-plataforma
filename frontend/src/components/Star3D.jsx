import { useId } from 'react';

/** Estrela tridimensional amarela (#FFDA26) com brilho no topo. */
export default function Star3D({ size = 36, className = '' }) {
  const id = useId();
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} className={`star-3d ${className}`} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={id} cx="35%" cy="28%" r="75%">
          <stop offset="0" style={{ stopColor: 'var(--color-white)' }} />
          <stop offset="0.3" style={{ stopColor: 'var(--color-yellow)' }} />
          <stop offset="1" style={{ stopColor: 'var(--color-yellow)' }} />
        </radialGradient>
      </defs>
      <path d="M24 3l5.6 12.6 13.7 1.4-10.3 9.1 3 13.6L24 33.3 11.9 39.7l3-13.6L4.7 17l13.7-1.4z" fill={`url(#${id})`} stroke="var(--color-yellow)" strokeWidth="1.5" strokeLinejoin="round" />
    </svg>
  );
}

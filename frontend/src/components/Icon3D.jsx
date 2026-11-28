import { useId } from 'react';

/** Icones ilustrados em estilo 3D: volume com degrade radial e luz no topo, usando somente a paleta oficial. */
export default function Icon3D({ tipo, size = 56 }) {
  const id = useId();
  const luz = `${id}-luz`;
  const base = `${id}-base`;
  const corpo = { stopColor: 'var(--color-white)' };

  if (tipo === 'calendario') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={base} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={corpo} />
            <stop offset="1" style={{ stopColor: 'var(--color-cyan)' }} />
          </linearGradient>
          <radialGradient id={luz} cx="30%" cy="25%" r="70%">
            <stop offset="0" style={{ stopColor: 'var(--color-cyan)' }} />
            <stop offset="1" style={{ stopColor: 'var(--color-blue)' }} />
          </radialGradient>
        </defs>
        <rect x="8" y="12" width="48" height="44" rx="12" fill={`url(#${base})`} />
        <rect x="8" y="12" width="48" height="16" rx="12" fill={`url(#${luz})`} />
        <rect x="18" y="6" width="6" height="12" rx="3" style={{ fill: 'var(--color-pink)' }} />
        <rect x="40" y="6" width="6" height="12" rx="3" style={{ fill: 'var(--color-pink)' }} />
        <rect x="16" y="34" width="8" height="7" rx="2" style={{ fill: 'var(--color-blue)' }} />
        <rect x="28" y="34" width="8" height="7" rx="2" style={{ fill: 'var(--color-turquoise)' }} />
        <rect x="40" y="34" width="8" height="7" rx="2" style={{ fill: 'var(--color-yellow)' }} />
        <rect x="16" y="45" width="8" height="7" rx="2" style={{ fill: 'var(--color-turquoise)' }} />
        <rect x="28" y="45" width="8" height="7" rx="2" style={{ fill: 'var(--color-pink)' }} />
      </svg>
    );
  }

  if (tipo === 'jornal') {
    return (
      <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={base} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" style={corpo} />
            <stop offset="1" style={{ stopColor: 'var(--color-surface-tint)' }} />
          </linearGradient>
        </defs>
        <rect x="8" y="10" width="48" height="46" rx="10" fill={`url(#${base})`} stroke="var(--color-blue)" strokeWidth="2" />
        <rect x="14" y="16" width="20" height="16" rx="4" style={{ fill: 'var(--color-pink)' }} />
        <rect x="38" y="16" width="12" height="4" rx="2" style={{ fill: 'var(--color-deep)' }} />
        <rect x="38" y="24" width="12" height="4" rx="2" style={{ fill: 'var(--color-deep)' }} />
        <rect x="14" y="38" width="36" height="4" rx="2" style={{ fill: 'var(--color-blue)' }} />
        <rect x="14" y="46" width="26" height="4" rx="2" style={{ fill: 'var(--color-turquoise)' }} />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 64 64" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={luz} cx="35%" cy="30%" r="70%">
          <stop offset="0" style={{ stopColor: 'var(--color-white)' }} />
          <stop offset="0.35" style={{ stopColor: 'var(--color-yellow)' }} />
          <stop offset="1" style={{ stopColor: 'var(--color-yellow)' }} />
        </radialGradient>
      </defs>
      <circle cx="32" cy="26" r="18" fill={`url(#${luz})`} />
      <rect x="22" y="42" width="20" height="8" rx="4" style={{ fill: 'var(--color-pink)' }} />
      <rect x="25" y="50" width="14" height="6" rx="3" style={{ fill: 'var(--color-blue)' }} />
      <path d="M26 24c2-5 5-7 8-7" fill="none" stroke="var(--color-white)" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

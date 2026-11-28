import Star3D from './Star3D.jsx';

/** Camadas decorativas do hero: formas organicas, geometricas, estrelas 3D, detalhes rosa e particulas. */
export default function HeroDecor() {
  return (
    <div className="hero-decor" aria-hidden="true">
      <svg className="hero-shape hero-shape-a" viewBox="0 0 400 300" focusable="false">
        <path d="M60 170c20-80 110-110 170-70s90 110 40 150-150 40-190 0S45 230 60 170z" style={{ fill: 'var(--color-turquoise)' }} />
      </svg>
      <svg className="hero-shape hero-shape-b" viewBox="0 0 300 260" focusable="false">
        <path d="M150 10c70 0 120 60 120 120s-40 120-120 120S30 230 30 130 80 10 150 10z" style={{ fill: 'var(--color-blue)' }} />
      </svg>
      <svg className="hero-shape hero-shape-c" viewBox="0 0 120 120" focusable="false">
        <rect x="10" y="10" width="100" height="100" rx="30" transform="rotate(18 60 60)" style={{ fill: 'var(--color-cyan)' }} />
      </svg>
      <svg className="hero-shape hero-shape-pink" viewBox="0 0 140 100" focusable="false">
        <path d="M10 60c10-30 50-40 70-20s40 30 50 0 20-20 0 10" fill="none" style={{ stroke: 'var(--color-pink)' }} strokeWidth="12" strokeLinecap="round" />
      </svg>
      <Star3D className="hero-3d-star hero-3d-star-a" size={46} />
      <Star3D className="hero-3d-star hero-3d-star-b" size={30} />
      <Star3D className="hero-3d-star hero-3d-star-c" size={22} />
      <span className="hero-particle p1" />
      <span className="hero-particle p2" />
      <span className="hero-particle p3" />
      <span className="hero-particle p4" />
      <span className="hero-particle p5" />
      <span className="hero-particle p6" />
    </div>
  );
}

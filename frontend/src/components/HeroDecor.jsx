const brilhos = [
  { x: 1802, y: 90, tamanho: 16 },
  { x: 1644, y: 191, tamanho: 8 },
  { x: 1782, y: 651, tamanho: 15 },
];

export default function HeroDecor() {
  return (
    <div className="hero-background" aria-hidden="true">
      <svg className="hero-artwork" viewBox="0 0 1942 809" focusable="false">
        <image href="/fundo-banner-gea.png" width="1942" height="809" />
        {brilhos.map(({ x, y, tamanho }, indice) => (
          <g key={x} transform={`translate(${x} ${y}) scale(${tamanho})`}>
            <path className="hero-star-glint" style={{ animationDelay: `${indice * 1.15}s` }}
              d="M0 -1.25 Q.12 -.14 .95 0 Q.12 .14 0 1.25 Q-.12 .14 -.95 0 Q-.12 -.14 0 -1.25Z" />
          </g>
        ))}
      </svg>
    </div>
  );
}

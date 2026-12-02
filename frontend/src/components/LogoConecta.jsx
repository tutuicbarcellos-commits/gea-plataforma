export default function LogoConecta({ className, tamanho, loading }) {
  return (
    <picture className="logo-responsiva">
      <source media="(min-width: 320px) and (max-width: 767px)" type="image/webp"
        srcSet="/logo-mobile-160.webp 160w, /logo-mobile-360.webp 360w" sizes={tamanho} />
      <img src="/logo-chapa-conecta-2027.png" width="1363" height="1154"
        alt="Logo da Chapa Connecta" className={className} loading={loading} />
    </picture>
  );
}

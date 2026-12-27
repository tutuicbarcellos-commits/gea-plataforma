export default function LogoConecta({ className, loading, alt = "Conecta GEA" }) {
  return <picture className="logo-responsiva"><img src="/conecta-gea.png" width="1254" height="1254"
    alt={alt} className={className} loading={loading} /></picture>;
}

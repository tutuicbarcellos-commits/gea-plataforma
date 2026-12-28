import LogoConecta from './LogoConecta.jsx';
import { NavLink, Link, useNavigate } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import { Menu, X, LogIn, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../hooks/useAuth.jsx';

import AdicionarTelaInicial from './AdicionarTelaInicial.jsx';

const links = [
  { to: '/', label: 'Início' },
  { to: '/busca', label: 'Buscar' },
  { to: '/calendario', label: 'Calendário' },
  { to: '/jornal', label: 'Jornal do GEA' },
  { to: '/vestibulares', label: 'Vestibulares' },
  { to: '/estudos', label: 'Central de Estudos' },
  { to: '/participacao', label: 'Central de sugestões' },
  { to: '/coordenacao', label: 'Coordenação' },
  { to: '/area-do-estudante', label: 'Minha área' },
];

export default function Header() {
  const [aberto, setAberto] = useState(false);
  const { usuarioLogado, eAdministrador, sair } = useAuth();
  const navigate = useNavigate();

  const botaoMenu = useRef(null);
  const cabecalho = useRef(null);

  useEffect(() => {
    if (!aberto) return;
    function fecharComEscape(evento) {
      if (evento.key === 'Escape') {
        setAberto(false);
        botaoMenu.current?.focus();
      }
    }
    const celular = window.matchMedia('(min-width: 320px) and (max-width: 767px)');
    function fecharAoSair(evento) {
      if (celular.matches && !cabecalho.current?.contains(evento.target)) setAberto(false);
    }
    document.addEventListener('pointerdown', fecharAoSair);
    document.addEventListener('focusin', fecharAoSair);
    document.addEventListener('keydown', fecharComEscape);
    return () => {
      document.removeEventListener('pointerdown', fecharAoSair);
      document.removeEventListener('focusin', fecharAoSair);
      document.removeEventListener('keydown', fecharComEscape);
    };
  }, [aberto]);

  async function encerrarSessao() {
    setAberto(false);
    await sair();
    navigate('/');
  }

  return (
    <header ref={cabecalho} className="site-header">
      <div className="container header-inner">
        <Link to="/" className="brand" aria-label="Página inicial da Chapa Connecta">
          <LogoConecta className="brand-logo" tamanho="52px" /><span className="marca-texto">Conecta<small>GEA</small></span>
        </Link>

        <button
          type="button"
          ref={botaoMenu}
          className="menu-toggle"
          aria-expanded={aberto}
          aria-controls="menu-principal"
          aria-label={aberto ? 'Fechar menu' : 'Abrir menu'}
          onClick={() => setAberto((v) => !v)}
        >
          {aberto ? <X size={22} aria-hidden="true" /> : <Menu size={22} aria-hidden="true" />}
        </button>

        <nav id="menu-principal" className={`main-nav ${aberto ? 'is-open' : ''}`} aria-label="Navegação principal">
          {links.map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === '/'} className="nav-link" onClick={() => setAberto(false)}>
              {item.label}
            </NavLink>
          ))}
          <AdicionarTelaInicial menuAberto={aberto} />
          {eAdministrador && (
            <NavLink to="/admin" className="nav-link" onClick={() => setAberto(false)}>
              <ShieldCheck size={16} aria-hidden="true" /> Painel
            </NavLink>
          )}
          {usuarioLogado ? (
            <button type="button" className="nav-link nav-button" onClick={encerrarSessao}>
              <LogOut size={16} aria-hidden="true" /> Sair
            </button>
          ) : (
            <NavLink to="/entrar" className="nav-link" onClick={() => setAberto(false)}>
              <LogIn size={16} aria-hidden="true" /> Entrar
            </NavLink>
          )}
        </nav>
      </div>
    </header>
  );
}



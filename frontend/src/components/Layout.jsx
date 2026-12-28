import Recursos from './Recursos.jsx';
import '../styles/navegacao-conecta.css';
import { NavLink } from 'react-router-dom';
import { House, BookOpen, CalendarDays, Newspaper, Menu } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import Header from './Header.jsx';
import Sidebar from './Sidebar.jsx';
import Topbar from './Topbar.jsx';
import Footer from './Footer.jsx';
import CookieNotice from './CookieNotice.jsx';
import { AvisoInstalacao, InstalacaoProvider } from './AdicionarTelaInicial.jsx';

export default function Layout() {
  return (
    <InstalacaoProvider>
    <div className="app-shell">
      <a className="skip-link" href="#conteudo">Pular para o conteúdo</a>
      <Sidebar />
      <div className="app-main">
        <Topbar />
        <Header />
        <main id="conteudo" className="site-main">
          <AvisoInstalacao />
          <Recursos />
          <Outlet />
        </main>
        <Footer />
      </div>
      <nav className="conecta-atalhos" aria-label="Atalhos no celular">
        {[[House, '/', 'Início'], [BookOpen, '/estudos', 'Estudos'], [CalendarDays, '/calendario', 'Calendário'], [Newspaper, '/jornal', 'Jornal']].map(([Icone, rota, nome]) =>
          <NavLink key={rota} to={rota} end={rota === '/'}><Icone size={20} aria-hidden="true" />{nome}</NavLink>)}<button type="button" onClick={() => document.querySelector('.menu-toggle')?.click()}><Menu size={20} aria-hidden="true"/>Mais</button>
      </nav>
      <CookieNotice />
    </div>
    </InstalacaoProvider>
  );
}




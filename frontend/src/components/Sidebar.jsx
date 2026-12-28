import LogoConecta from './LogoConecta.jsx';
import { NavLink, Link } from 'react-router-dom';
import { CalendarDays, Newspaper, Megaphone, UserRound, House, BookOpen, GraduationCap, MessagesSquare } from 'lucide-react';

const ITENS = [
  { to: '/', rotulo: 'Início', Icone: House, fim: true },
  { to: '/calendario', rotulo: 'Calendário', Icone: CalendarDays },
  { to: '/jornal', rotulo: 'Jornal do GEA', Icone: Newspaper },
  { to: '/vestibulares', rotulo: 'Vestibulares', Icone: GraduationCap },
  { to: '/estudos', rotulo: 'Central de Estudos', Icone: BookOpen },
  { to: '/participacao', rotulo: 'Sugestões', Icone: MessagesSquare },
  { to: '/coordenacao', rotulo: 'Coordenação', Icone: Megaphone },
  { to: '/area-do-estudante', rotulo: 'Minha área', Icone: UserRound },
];

export default function Sidebar() {
  return (
    <aside className="app-sidebar" aria-label="Navegação principal">
      <Link to="/" className="sidebar-brand">
        <LogoConecta className="sidebar-logo" tamanho="68px" alt="" /><span className="marca-texto">Conecta <small>GEA</small></span>
      </Link>
      <nav>
        <ul className="sidebar-list">
          {ITENS.map(({ to, rotulo, Icone, fim }) => (
            <li key={to}>
              <NavLink to={to} end={fim} className={({ isActive }) => `sidebar-link ${isActive ? 'is-active' : ''}`}>
                <Icone size={20} aria-hidden="true" />
                <span>{rotulo}</span>
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <nav aria-label="Ferramentas de estudo"><h2 className="sidebar-estudos">Estudos</h2><ul className="sidebar-list">{[['Trilhas','acervo',BookOpen],['Exercícios','praticar',BookOpen],['Resumos','acervo&etapa=Revisar',Newspaper],['Flashcards','cartao',MessagesSquare]].map(([nome,abrir,Icone]) => <li key={abrir}><Link className="sidebar-link" to={'/estudos?abrir='+abrir}><Icone size={20}/>{nome}</Link></li>)}</ul></nav>
      <svg className="sidebar-art" viewBox="0 0 240 150" aria-hidden="true" focusable="false">
        <path d="M0 70c40-30 80-30 120 0s80 30 120-5v85H0z" style={{ fill: 'var(--color-sky)' }} />
        <path d="M0 100c50-20 90-20 130 5s70 20 110-5v50H0z" style={{ fill: 'var(--color-pink)' }} />
        
      </svg>
    </aside>
  );
}





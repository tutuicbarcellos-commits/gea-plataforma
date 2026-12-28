import { lazy, Suspense } from 'react';
import { Routes, Route } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import RequireAuth from './components/RequireAuth.jsx';
import HomePage from './pages/HomePage.jsx';
import PlaceholderPage from './pages/PlaceholderPage.jsx';

const Vestibulares = lazy(() => import('./pages/Vestibulares.jsx'));
const EstudosPage = lazy(() => import('./pages/EstudosPage.jsx'));
const CalendarPage = lazy(() => import('./pages/CalendarPage.jsx'));
const JornalPage = lazy(() => import('./pages/JornalPage.jsx'));
const NoticiaPage = lazy(() => import('./pages/NoticiaPage.jsx'));
const CoordenacaoPage = lazy(() => import('./pages/CoordenacaoPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const StudentAreaPage = lazy(() => import('./pages/StudentAreaPage.jsx'));
const AdminPage = lazy(() => import('./pages/AdminPage.jsx'));
const ApresentacaoPage = lazy(() => import('./pages/PublicContentPages.jsx').then((m) => ({ default: m.ApresentacaoPage })));
const ParticipacaoPage = lazy(() => import('./pages/PublicContentPages.jsx').then((m) => ({ default: m.ParticipacaoPage })));
const SearchPage = lazy(() => import('./pages/SearchPage.jsx'));
const PrivacidadePage = lazy(() => import('./pages/PublicContentPages.jsx').then((m) => ({ default: m.PrivacidadePage })));

export default function App() {
  return (
    <Suspense fallback={<p className="muted container">Carregando...</p>}>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="calendario" element={<CalendarPage />} />
          <Route path="jornal" element={<JornalPage />} />
          <Route path="jornal/:id" element={<NoticiaPage />} />
          <Route path="apresentacao" element={<ApresentacaoPage />} />
          <Route path="participacao" element={<ParticipacaoPage />} />
          <Route path="coordenacao" element={<CoordenacaoPage />} />
          <Route path="privacidade" element={<PrivacidadePage />} />
          <Route path="busca" element={<SearchPage />} />
          <Route path="entrar" element={<LoginPage />} />
          <Route path="area-do-estudante" element={<RequireAuth><StudentAreaPage /></RequireAuth>} />
          <Route path="vestibulares" element={<Vestibulares />} />
          <Route path="estudos" element={<RequireAuth><EstudosPage /></RequireAuth>} />
          <Route path="admin" element={<RequireAuth admin><AdminPage /></RequireAuth>} />
          <Route path="*" element={<PlaceholderPage titulo="Página não encontrada" />} />
        </Route>
      </Routes>
    </Suspense>
  );
}


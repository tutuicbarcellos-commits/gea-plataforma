import { StrictMode, useEffect, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import ConfigMissing from './components/ConfigMissing.jsx';
import { AuthProvider } from './hooks/useAuth.jsx';
import { configuracaoOk } from './lib/supabase.js';
import './styles/tokens.css';
import './styles/app.css';
import './styles/pages.css';
import './styles/home.css';
import './styles/system.css';
import './styles/mobile.css';
import './styles/fidelidade.css';

// Inicia a transição quando o React conclui a primeira montagem.
function AberturaPronta() {
  useEffect(() => {
    const capa = document.getElementById('abertura-conecta');
    if (!capa) return;
    if (!window.matchMedia('(display-mode: standalone)').matches ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches || !capa.animate) {
      capa.remove();
      return;
    }
    const animacao = capa.animate(
      [{ opacity: 1, transform: 'scale(1)' }, { opacity: 0, transform: 'scale(1.018)' }],
      { duration: 320, easing: 'ease-out', fill: 'forwards' },
    );
    animacao.onfinish = () => capa.remove();
    return () => {
      animacao.onfinish = null;
      animacao.cancel();
    };
  }, []);
  return null;
}

const previaCentral = location.pathname === '/previa-estudos' &&
  (import.meta.env.DEV || location.hostname === 'gea-plataforma-git-cone-0244fc-tutuicbarcellos-commits-projects.vercel.app');
const PreviaCentral = lazy(() => import('./components/estudos/Dashboard.jsx').then(m => ({ default: m.PreviaCentral })));

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <AberturaPronta />
    <ErrorBoundary>
      {previaCentral ? <Suspense fallback={<p>Carregando a Central…</p>}><PreviaCentral /></Suspense> : configuracaoOk ? (
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
      ) : (
        <ConfigMissing />
      )}
    </ErrorBoundary>
  </StrictMode>,
);


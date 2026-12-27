import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, fireEvent, screen, waitFor, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from '../App.jsx';
import { AuthProvider } from '../hooks/useAuth.jsx';

vi.mock('../lib/supabase.js', () => {
  const consulta = () => {
    const builder = {};
    for (const metodo of ['select', 'eq', 'gte', 'lt', 'order', 'limit', 'insert', 'update', 'delete', 'ilike']) {
      builder[metodo] = () => builder;
    }
    builder.maybeSingle = () => Promise.resolve({ data: null, error: null });
    builder.then = (resolve, reject) => Promise.resolve({ data: [], error: null }).then(resolve, reject);
    return builder;
  };
  return {
    configuracaoOk: true,
    supabase: {
      from: () => consulta(),
      auth: {
        getSession: async () => ({ data: { session: null } }),
        onAuthStateChange: () => ({ data: { subscription: { unsubscribe() {} } } }),
        signOut: async () => ({}),
        signInWithPassword: async () => ({ data: null, error: null }),
        signUp: async () => ({ data: null, error: null }),
      },
    },
  };
});

function renderizar(rota) {
  return render(
    <MemoryRouter initialEntries={[rota]}>
      <AuthProvider>
        <App />
      </AuthProvider>
    </MemoryRouter>,
  );
}

window.matchMedia = window.matchMedia ?? ((consulta) => ({
  matches: false,
  media: consulta,
  addEventListener() {},
  removeEventListener() {},
}));

const ROTAS_PUBLICAS = [
  '/',
  '/calendario',
  '/jornal',
  '/jornal/123',
  '/apresentacao',
  '/participacao',
  '/coordenacao',
  '/privacidade',
  '/busca',
  '/entrar',
  '/rota-inexistente',
];

describe('rotas publicas', () => {
  afterEach(() => cleanup());

  for (const rota of ROTAS_PUBLICAS) {
    it(`renderiza ${rota} com titulo principal`, async () => {
      renderizar(rota);
      await waitFor(() => expect(document.querySelector('h1')).not.toBeNull());
    });
  }

  it('fecha o menu com Escape e permite buscar pelo menu', async () => {
    renderizar('/');
    const botao = screen.getByRole('button', { name: 'Abrir menu' });
    fireEvent.click(botao);
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(botao.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(botao);
    fireEvent.click(botao);
    fireEvent.click(screen.getByRole('link', { name: 'Buscar' }));
    const campo = await screen.findByLabelText('Buscar conteúdos, notícias e eventos', { selector: '#termo-busca' });
    fireEvent.change(campo, { target: { value: 'feira' } });
    fireEvent.click(screen.getByRole('button', { name: 'Buscar' }));
    expect(await screen.findByText('Resultados para "feira"')).toBeTruthy();
  });

  it.each(['/propostas', '/projetos'])('remove a página pública %s', async (rota) => {
    renderizar(rota);
    expect(await screen.findByRole('heading', { name: 'Página não encontrada' })).toBeTruthy();
  });

  it('envia a area do estudante para a entrada quando nao ha sessao', async () => {
    renderizar('/area-do-estudante');
    await waitFor(() => expect(screen.getByRole('heading', { name: /acesse sua área/i })).toBeTruthy(), { timeout: 4000 });
  });

  it('mostra o aviso de privacidade na primeira visita', async () => {
    window.localStorage.clear();
    renderizar('/');
    await waitFor(() => expect(document.querySelector('.privacy-notice')).not.toBeNull());
  });
});

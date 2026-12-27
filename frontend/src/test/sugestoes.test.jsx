import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import FormularioSugestao from '../components/FormularioSugestao.jsx';

const { auth, rpc, range } = vi.hoisted(() => ({
  auth: vi.fn(),
  rpc: vi.fn(),
  range: vi.fn(),
}));

vi.mock('../hooks/useAuth.jsx', () => ({ useAuth: auth }));
vi.mock('../lib/supabase.js', () => ({
  supabase: {
    rpc,
    from: () => {
      const consulta = { range };
      consulta.select = consulta.eq = consulta.order = () => consulta;
      return consulta;
    },
  },
}));

function renderizar() {
  return render(<MemoryRouter><FormularioSugestao /></MemoryRouter>);
}

function estudante() {
  auth.mockReturnValue({ session: { user: { id: 'estudante-a' } }, perfil: { id: 'estudante-a', papel: 'estudante' } });
  range.mockResolvedValue({ data: [], error: null });
}

function cota(usadas) {
  return { data: [{ limite: 3, usadas, disponiveis: 3 - usadas, reinicia_em: '2026-12-01T03:00:00Z' }] };
}

describe('Central de sugestões', () => {
  afterEach(() => {
    cleanup();
    vi.resetAllMocks();
  });

  it('pede autenticação sem consultar dados privados', () => {
    auth.mockReturnValue({ session: null });
    renderizar();
    expect(screen.getByRole('link', { name: 'Entrar para participar' }).getAttribute('href')).toBe('/entrar');
    expect(rpc).not.toHaveBeenCalled();
    expect(range).not.toHaveBeenCalled();
  });

  it('mostra o saldo, a data em Brasília e o histórico com estado', async () => {
    estudante();
    rpc.mockResolvedValue(cota(3));
    range.mockResolvedValue({ data: [{
      id: 'sugestao-a', mensagem: 'Sugestão de leitura', criado_em: '2026-11-27T15:00:00Z', estado: 'em_analise',
    }] });
    renderizar();
    const progresso = await screen.findByRole('progressbar');
    expect(progresso.value).toBe(3);
    expect(screen.getByText(/1 de dezembro de 2026/)).toBeTruthy();
    expect(screen.getByText('Em análise', {selector: '.sugestao-estado'})).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Enviar sugestão' }).disabled).toBe(true);
  });

  it('reconsulta a cota após enviar e desabilita novos envios quando ela acaba', async () => {
    estudante();
    rpc.mockResolvedValueOnce(cota(2)).mockResolvedValueOnce({ error: null }).mockResolvedValue(cota(3));
    renderizar();
    const mensagem = screen.getByLabelText('Sua sugestão');
    const enviar = screen.getByRole('button', { name: 'Enviar sugestão' });
    await waitFor(() => expect(enviar.disabled).toBe(false));
    fireEvent.change(mensagem, { target: { value: 'Mais livros para a biblioteca' } });
    fireEvent.click(enviar);
    expect(await screen.findByText('Sugestão enviada.')).toBeTruthy();
    expect(rpc).toHaveBeenCalledWith('enviar_sugestao', { texto: 'Mais livros para a biblioteca' });
    await waitFor(() => expect(screen.getByRole('progressbar').value).toBe(3));
    expect(enviar.disabled).toBe(true);
  });
});

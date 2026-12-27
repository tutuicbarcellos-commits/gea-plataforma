import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import Pesquisa from '../components/estudos/Pesquisa.jsx';
import { supabase } from '../lib/supabase.js';

vi.mock('../lib/supabase.js', () => ({
  supabase: {
    auth: { getSession: async () => ({ data: { session: { access_token: 'teste' } } }) },
    from: vi.fn()
  }
}));
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});
const video = {
  id: 'exemplo0001', titulo: 'Aula inicial', canal: 'Canal escolar', views: 1234,
  tempo: 300, data: '2026-01-01', score: 0.95
};
function iniciar(api) {
  vi.stubGlobal('fetch', vi.fn((url, opts) => {
    if (url === '/api/videoaulas') return api(opts);
    return Promise.resolve({ ok: true, json: async () => ({ query: { pages: [] } }) });
  }));
  render(<Pesquisa termo="Frações" ano={6} materias={['Matemática']} />);
}
it('ordena pelas visualizações e só incorpora o player ao clicar, permitindo favoritar e planejar', async () => {
  const upsert = vi.fn().mockResolvedValue({ error: null });
  const insert = vi.fn().mockResolvedValue({ error: null });
  supabase.from.mockImplementation(nome => nome === 'gea_pessoal' ? { upsert } : { insert });
  const api = vi.fn().mockResolvedValue({ ok: true, json: async () => [
    video, { ...video, id: 'exemplo0002', titulo: 'Mais popular', score: 0.8, views: 4500 }
  ] });
  iniciar(api);
  await screen.findByText('Aula inicial');
  expect(api.mock.calls[0][0].headers.Authorization).toBe('Bearer teste');
  expect(JSON.parse(api.mock.calls[0][0].body)).toEqual({ q: 'Frações', ano: 6 });
  const primeiro = () => within(screen.getAllByRole('article')[0]);
  expect(primeiro().getByText('Mais popular')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Ordenar'), { target: { value: 'Recomendadas' } });
  expect(primeiro().getByText('Aula inicial')).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Ordenar'), { target: { value: 'Mais vistas' } });
  expect(primeiro().getByText('Mais popular')).toBeTruthy();
  expect(screen.queryByTitle('Mais popular')).toBeNull();
  fireEvent.click(primeiro().getByText('Assistir'));
  expect(screen.getByTitle('Mais popular').src).toBe('https://www.youtube-nocookie.com/embed/exemplo0002');
  fireEvent.click(primeiro().getByText('Favoritar'));
  await screen.findByText('Vídeo salvo em Meu desempenho.');
  expect(upsert).toHaveBeenCalledWith({ chave: 'video:exemplo0002', valor: { titulo: 'Mais popular' } });
  expect(primeiro().getByText('Adicionar ao plano').disabled).toBe(true);
  fireEvent.change(screen.getByLabelText('Disciplina para o plano'), { target: { value: 'Matemática' } });
  fireEvent.click(primeiro().getByText('Adicionar ao plano'));
  await screen.findByText('Adicionado ao plano de hoje.');
  expect(insert).toHaveBeenCalledWith(expect.objectContaining({ ano: 6, disciplina: 'Matemática', tipo: 'tarefa' }));
});
it('distingue indisponibilidade da fonte, busca vazia e falha ao salvar', async () => {
  supabase.from.mockReturnValue({ upsert: async () => ({ error: true }) });
  iniciar(vi.fn().mockRejectedValueOnce(new Error('offline'))
    .mockResolvedValueOnce({ ok: true, json: async () => [] })
    .mockResolvedValueOnce({ ok: true, json: async () => [video] }));
  await screen.findByText('Videoaulas indisponíveis no momento.');
  fireEvent.click(screen.getByText('Consultar novamente'));
  await screen.findByText('Nenhuma aula compatível encontrada.');
  fireEvent.click(screen.getByText('Consultar novamente'));
  fireEvent.click(await screen.findByText('Favoritar'));
  expect(await screen.findByText('Falha ao salvar.')).toBeTruthy();
});

it('bloqueia consulta com dado pessoal antes de chamar o serviço', () => {
  const api=vi.fn(); vi.stubGlobal('fetch',api);
  render(<Pesquisa termo="aluno@example.test" ano={6} materias={['Matemática']} />);
  expect(screen.getByRole('alert').textContent).toContain('somente o assunto escolar');
  expect(api).not.toHaveBeenCalled();
  expect(screen.queryByRole('link')).toBeNull();
});

import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import AdicionarTelaInicial, { AvisoInstalacao, InstalacaoProvider } from '../components/AdicionarTelaInicial.jsx';
const CHAVE = 'gea-convite-instalacao-ate';
const tela = ({ celular = false, standalone = false } = {}) => vi.stubGlobal('matchMedia', query => ({
  matches: query.includes('standalone') ? standalone : celular,
  addEventListener: vi.fn(), removeEventListener: vi.fn(),
}));
const componentes = (menuAberto = true) => <InstalacaoProvider><AdicionarTelaInicial menuAberto={menuAberto}/><AvisoInstalacao/></InstalacaoProvider>;
beforeEach(() => { localStorage.clear(); tela(); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
it('mostra ajuda após o toque e recolhe quando o menu fecha', async () => {
  const { rerender } = render(componentes()); const botao = screen.getByRole('button', { name: 'Adicionar à tela inicial' });
  expect(botao.getAttribute('aria-expanded')).toBe('false'); fireEvent.click(botao);
  await waitFor(() => expect(botao.getAttribute('aria-expanded')).toBe('true'));
  rerender(componentes(false)); expect(botao.getAttribute('aria-expanded')).toBe('false');
});
it('abre convite nativo apenas ao toque e oculta aviso e menu após instalar', async () => {
  tela({ celular: true }); render(componentes());
  const evento = new Event('beforeinstallprompt', { cancelable: true });
  evento.prompt = vi.fn().mockResolvedValue({ outcome: 'accepted' }); fireEvent(window, evento);
  expect(evento.defaultPrevented).toBe(true); expect(evento.prompt).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button', { name: 'Instalar agora' })); expect(evento.prompt).toHaveBeenCalledTimes(1);
  await waitFor(() => expect(screen.queryByRole('complementary')).toBeNull());
  expect(screen.queryByRole('button')).toBeNull();
});
it('oculta aviso e menu quando já está instalado', () => {
  tela({ celular: true, standalone: true }); render(componentes()); expect(screen.queryByRole('button')).toBeNull();
});
it('exibe pergunta e usa o novo ícone no celular', () => {
  tela({ celular: true }); render(componentes()); const aviso = screen.getByRole('complementary', { name: 'Instalar Conecta GEA' });
  expect(within(aviso).getByText('Quer adicionar o Conecta à sua tela inicial?')).toBeTruthy();
  expect(aviso.querySelector('img').getAttribute('src')).toBe('/conecta-icon-192.png');
});
it('não exibe convite automático no desktop', () => { render(componentes()); expect(screen.queryByRole('complementary')).toBeNull(); });
it('adiar guarda preferência e mantém opção manual', () => {
  tela({ celular: true }); const r=render(componentes()); fireEvent.click(screen.getByRole('button',{name:'Agora não'}));
  expect(Number(localStorage.getItem(CHAVE))).toBeGreaterThan(Date.now()); expect(screen.queryByRole('complementary')).toBeNull();
  expect(screen.getByRole('button',{name:'Adicionar à tela inicial'})).toBeTruthy(); r.unmount(); render(componentes()); expect(screen.queryByRole('complementary')).toBeNull();
});
it('mostra instruções manuais sem convite nativo', async () => {
  tela({celular:true}); render(componentes()); const aviso=screen.getByRole('complementary');
  fireEvent.click(within(aviso).getByRole('button',{name:'Adicionar à tela inicial'}));
  await waitFor(()=>expect(within(aviso).getByRole('status').textContent).toContain('Abra o menu do navegador'));
});
it('appinstalled esconde todas as opções',()=>{tela({celular:true});render(componentes());fireEvent(window,new Event('appinstalled'));expect(screen.queryByRole('button')).toBeNull();});

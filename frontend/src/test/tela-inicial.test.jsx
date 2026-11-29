import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import AdicionarTelaInicial from '../components/AdicionarTelaInicial.jsx';

beforeEach(() => vi.stubGlobal('matchMedia', () => ({ matches: false })));
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

it('mostra ajuda somente após o toque e recolhe quando o menu fecha', () => {
  const { rerender } = render(<AdicionarTelaInicial menuAberto />);
  const botao = screen.getByRole('button', { name: 'Adicionar à tela inicial' });
  expect(botao.getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(botao);
  expect(botao.getAttribute('aria-expanded')).toBe('true');
  rerender(<AdicionarTelaInicial menuAberto={false} />);
  expect(botao.getAttribute('aria-expanded')).toBe('false');
});

it('abre o convite nativo ao toque e remove a opção após a instalação', () => {
  render(<AdicionarTelaInicial menuAberto />);
  const evento = new Event('beforeinstallprompt', { cancelable: true });
  evento.prompt = vi.fn().mockResolvedValue(undefined);
  fireEvent(window, evento);
  expect(evento.defaultPrevented).toBe(true);
  expect(evento.prompt).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button'));
  expect(evento.prompt).toHaveBeenCalledTimes(1);
  fireEvent(window, new Event('appinstalled'));
  expect(screen.queryByRole('button')).toBeNull();
});

it('oculta o botão quando o site abre pela versão instalada', () => {
  vi.stubGlobal('matchMedia', () => ({ matches: true }));
  render(<AdicionarTelaInicial menuAberto />);
  expect(screen.queryByRole('button')).toBeNull();
});

import { afterEach, it, expect } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { Foco } from '../components/estudos/Ferramentas.jsx';

afterEach(() => { cleanup(); sessionStorage.clear(); });
it('preserva a escolha sem som ao fechar e reabrir o modo foco', () => {
  const painel = render(<Foco/>);
  const caixa = screen.getByRole('checkbox', { name: 'Som suave ao terminar' });
  expect(caixa.checked).toBe(true);
  fireEvent.click(caixa);
  expect(caixa.checked).toBe(false);
  painel.unmount();
  render(<Foco/>);
  expect(screen.getByRole('checkbox', { name: 'Som suave ao terminar' }).checked).toBe(false);
});

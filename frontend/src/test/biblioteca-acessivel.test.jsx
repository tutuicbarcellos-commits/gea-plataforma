import { afterEach, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import Biblioteca from '../components/estudos/Biblioteca.jsx';
import { supabase } from '../lib/supabase.js';

vi.mock('../lib/supabase.js',()=>({supabase:{from:vi.fn(),rpc:vi.fn()}}));
afterEach(()=>{cleanup();vi.clearAllMocks()});

it('nomeia cada campo de reenvio pela identidade do material e indica os formatos permitidos', async()=>{
  const dados = ['Resumo A','Resumo B'].map((titulo, i)=>({
    id:String(i), titulo, arquivo:`${i}.pdf`,
    assunto:'Teste', disciplina:'Matemática', trimestre:1, estado:'Aguardando moderação'
  }));
  const chain={select:()=>chain,eq:()=>chain,order:()=>chain,range:async()=>({data:dados})};
  supabase.from.mockReturnValue(chain);
  render(<Biblioteca aluno="teste" ano={6} disciplinas={['Matemática']} admin={false} salvar={()=>{}} ocupado={false} versao={0} acervo={()=>{}}/>);
  const a=await screen.findByLabelText('Reenviar arquivo de Resumo A');
  const b=screen.getByLabelText('Reenviar arquivo de Resumo B');
  expect(a).not.toBe(b);
  expect(a.getAttribute('type')).toBe('file');
  expect(a.getAttribute('accept')).toBe('.pdf,.jpg,.jpeg,.png,.webp');
});

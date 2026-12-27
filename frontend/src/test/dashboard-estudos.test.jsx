import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import Dashboard from '../components/estudos/Dashboard.jsx';
import { Agenda } from '../components/estudos/Ferramentas.jsx';
import { supabase } from '../lib/supabase.js';

vi.mock('../lib/supabase.js', () => ({supabase:{from:vi.fn(),rpc:vi.fn()}}));
afterEach(() => {cleanup(); vi.resetAllMocks();});

describe('dashboard da Central de Estudos', () => {
  it('mantém a saudação, as disciplinas e o estado inicial vinculados ao perfil', async () => {
    const chain={select:()=>chain,eq:()=>chain,order:()=>chain,limit:async()=>({data:[]})};
    supabase.from.mockReturnValue(chain);
    supabase.rpc.mockResolvedValue({data:{recente:null,concluidas:0,minutos:0}});
    render(<Dashboard aluno="teste" ano={6} nome="Ana Maria" grade={[
      {ano:6, disciplina:'Ciências da Natureza'}, {ano:11, disciplina:'Química'},
    ]} rotulo={()=>'6º ano'} editar={()=>{}} />);
    expect(await screen.findByText('Sua primeira sessão')).toBeTruthy();
    expect(screen.getByRole('heading',{name:'Olá, Ana!'})).toBeTruthy();
    expect(screen.getByRole('button',{name:'Ciências da Natureza'})).toBeTruthy();
    expect(screen.queryByRole('button',{name:'Química'})).toBeNull();
    expect(screen.queryByRole('progressbar')).toBeNull();
  });

  it('só mostra os intervalos após virar um cartão disponível', async () => {
    const salvar=vi.fn(async acao=>{await acao();return true;});
    render(<Agenda tipo="cartao" ano={6} disciplinas={['Português']} hoje="2026-12-02"
      itens={[{id:'cartao',tipo:'cartao',disciplina:'Português',data:'2026-12-02',titulo:'Pergunta de teste',resposta:'Resposta de teste',revisoes:2}]}
      salvar={salvar} ocupado={false}/>);
    expect(screen.queryByRole('button',{name:'Bom'})).toBeNull();
    fireEvent.click(screen.getByRole('button',{name:'Virar cartão'}));
    expect(screen.getByText('Resposta de teste',{selector:'.ce-verso p'})).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:'Bom'}));
    expect(supabase.rpc).toHaveBeenCalledWith('estudos_revisar',{p_id:'cartao',p_nivel:3,p_revisoes:2});
  });
});

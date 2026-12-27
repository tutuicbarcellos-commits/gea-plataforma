import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import MotorEstudos from '../components/estudos/MotorEstudos.jsx';
import Fracoes from '../components/estudos/Fracoes.jsx';
import Movimento from '../components/estudos/Movimento.jsx';
import { supabase } from '../lib/supabase.js';

vi.mock('../lib/supabase.js', () => ({ supabase: { rpc: vi.fn(), from: vi.fn(), auth: { getSession: async()=>({data:{session:null}}) } } }));
afterEach(() => { cleanup(); vi.resetAllMocks(); });

describe('estudo individual', () => {
  it('atualiza a fração e restringe o numerador ao reduzir o inteiro', () => {
    render(<Fracoes />);
    fireEvent.change(screen.getByRole('slider'), {target: {value:'3'}});
    expect(screen.getByRole('status').textContent).toContain('75%');
    fireEvent.change(screen.getByLabelText(/Partes iguais do inteiro/), {target: {value:'2'}});
    expect(screen.getByRole('status').textContent).toContain('2/2');
  });

  it('calcula o movimento no sentido negativo e em repouso', () => {
    render(<Movimento />);
    fireEvent.change(screen.getByLabelText(/Velocidade/), {target:{value:'-4'}});
    expect(screen.getByRole('status').textContent).toContain('= -16 m');
    fireEvent.change(screen.getByLabelText(/Velocidade/), {target:{value:'0'}});
    expect(screen.getByRole('status').textContent).toContain('= 0 m');
  });

  it('permite pesquisar e guardar assunto sem material em um ano anterior', async () => {
    const insert = vi.fn(async () => ({ error:null }));
    const chain = { insert, select: () => chain, eq: () => chain, order: () => chain,
      range: async () => ({data:[]}), limit: async () => ({data:[]}) };
    supabase.from.mockReturnValue(chain);
    supabase.rpc.mockResolvedValue({data:[]});
    render(<MotorEstudos anoPerfil={7} aluno="conta" rotulo={n => n + 'º ano'} grade={[
      {ano:6,disciplina:'Português'}, {ano:7,disciplina:'Matemática'}, {ano:8,disciplina:'Filosofia'},
    ]} />);
    expect(screen.getByRole('option',{name:'8º ano'})).toBeTruthy();
    expect(screen.getByLabelText('Ano para consulta').value).toBe('7');
    fireEvent.change(screen.getByLabelText('Ano para consulta'),{target:{value:'6'}});
    fireEvent.change(screen.getByLabelText('Disciplina'),{target:{value:'Português'}});
    fireEvent.change(screen.getByLabelText('Etapa'),{target:{value:'Revisar'}});
    fireEvent.change(screen.getByRole('searchbox'),{target:{value:'Análise da oração reduzida de particípio'}});
    await waitFor(() => expect(supabase.rpc).toHaveBeenCalledWith('estudos_buscar_acervo', {
      p_ano:6,p_disciplina:'Português',p_etapa:'Revisar',p_termo:'Análise da oração reduzida de particípio',p_pagina:0,
    }));
    expect(await screen.findByText(/Ainda não há material/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:/Salvar “Análise da oração reduzida de particípio”/}));
    expect(insert).toHaveBeenCalledWith({ano:6, disciplina:'Português', assunto:'Análise da oração reduzida de particípio', estado:'salvo'});
    expect(await screen.findByText('Assunto salvo em Meu espaço de estudo.')).toBeTruthy();
  });
});


it('mantém a trilha de probabilidade mesmo com falha no acervo remoto',async()=>{
  const chain={select:()=>chain,eq:()=>chain,order:()=>chain,limit:async()=>({data:[]}),range:async()=>({data:[]})};
  supabase.from.mockReturnValue(chain);
  supabase.rpc.mockResolvedValue({error:{message:'offline'}});
  render(<MotorEstudos aluno="teste" anoPerfil={11} rotulo={()=>'2ª série'} grade={[{ano:11,disciplina:'Matemática'}]}
    inicial={{ano:11,disciplina:'Matemática',termo:'probabilidade'}}/>);
  expect(await screen.findByText(/Não foi possível pesquisar/)).toBeTruthy();
  expect(screen.getByText(/espaço amostral/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Etapa'),{target:{value:'Assistir'}});
  expect(screen.getByText(/Escolha uma videoaula nos resultados/)).toBeTruthy();
  fireEvent.change(screen.getByLabelText('Etapa'),{target:{value:'Testar'}});
  expect(screen.getByText('Iniciar simulado')).toBeTruthy();
  expect(screen.queryByText(/Escolha uma videoaula nos resultados/)).toBeNull();
  fireEvent.change(screen.getByRole('searchbox'),{target:{value:'trigonometria'}});
  expect(screen.getByRole('heading',{name:'Trigonometria'})).toBeTruthy();
  expect(screen.queryByRole('heading',{name:'Probabilidade'})).toBeNull();
});

it('não consulta videoaulas ao digitar de novo e evita registrar identificadores óbvios', async () => {
  const chain={select:()=>chain,eq:()=>chain,order:()=>chain,limit:async()=>({data:[]}),range:async()=>({data:[]})};
  supabase.from.mockReturnValue(chain);
  supabase.rpc.mockResolvedValue({data:[]});
  const sessao=vi.spyOn(supabase.auth,'getSession').mockResolvedValue({data:{session:null}});
  const registrarBusca=vi.fn();
  render(<MotorEstudos aluno="teste" anoPerfil={11} rotulo={()=>'2ª série'} grade={[{ano:11,disciplina:'Matemática'}]} registrarBusca={registrarBusca}/>);
  const campo=screen.getByRole('searchbox');
  fireEvent.change(campo,{target:{value:'probabilidade'}});
  expect(sessao).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole('button',{name:'Pesquisar materiais'}));
  await waitFor(()=>expect(sessao).toHaveBeenCalledTimes(1));
  fireEvent.change(campo,{target:{value:'trigonometria'}});
  fireEvent.change(campo,{target:{value:'probabilidade'}});
  expect(sessao).toHaveBeenCalledTimes(1);
  const sensivel='123.456.789-00';
  fireEvent.change(campo,{target:{value:sensivel}});
  expect(screen.getByText(/Remova dados pessoais/)).toBeTruthy();
  expect(screen.getByRole('button',{name:'Pesquisar materiais'}).disabled).toBe(true);
  await waitFor(()=>expect(supabase.rpc).toHaveBeenCalledWith('estudos_buscar_acervo',expect.objectContaining({p_termo:''})));
  expect(supabase.rpc.mock.calls.some(([,args])=>args.p_termo===sensivel)).toBe(false);
  expect(registrarBusca.mock.calls).toEqual([['probabilidade']]);
  sessao.mockRestore();
});

it('não exibe fontes antigas da Wikipédia mesmo quando o banco ainda as retorna',async()=>{
 const chain={select:()=>chain,eq:()=>chain,order:()=>chain,range:async()=>({data:[]}),limit:async()=>({data:[]})};
 supabase.from.mockReturnValue(chain);
 supabase.rpc.mockResolvedValue({data:[
  {id:1,titulo:'Material legado',fonte:'Wikipédia em português',ano:9,disciplina:'História',etapa:'Aprender',assunto:'Teste'},
  {id:2,titulo:'Material com link legado',fonte:'Colaborador',url:'https://pt.wikipedia.org/wiki/Teste',ano:9,disciplina:'História',etapa:'Aprender',assunto:'Teste'},
  {id:4,titulo:'Material Wikidata',fonte:'Colaborador',url:'https://www.wikidata.org/wiki/Q1',ano:9,disciplina:'História',etapa:'Aprender',assunto:'Teste'},
  {id:3,titulo:'Material escolar aprovado',fonte:'GEA',ano:9,disciplina:'História',etapa:'Aprender',assunto:'Teste'}
 ]});
 render(<MotorEstudos anoPerfil={9} aluno="teste" rotulo={String} grade={[]}/>);
 expect(await screen.findByText('Material escolar aprovado')).toBeTruthy();
 expect(screen.queryByText('Material legado')).toBeNull();
 expect(screen.queryByText('Material com link legado')).toBeNull();
 expect(screen.queryByText('Material Wikidata')).toBeNull();
});

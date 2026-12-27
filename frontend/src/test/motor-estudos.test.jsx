import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import MotorEstudos from '../components/estudos/MotorEstudos.jsx';
import Fracoes from '../components/estudos/Fracoes.jsx';
import Movimento from '../components/estudos/Movimento.jsx';
import { supabase } from '../lib/supabase.js';

vi.mock('../lib/supabase.js', () => ({ supabase: { rpc: vi.fn(), from: vi.fn() } }));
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
    expect(screen.getByLabelText('Ano para consulta').value).toBe('0');
    fireEvent.change(screen.getByLabelText('Ano para consulta'),{target:{value:'6'}});
    fireEvent.change(screen.getByLabelText('Disciplina'),{target:{value:'Português'}});
    fireEvent.change(screen.getByLabelText('Etapa'),{target:{value:'Revisar'}});
    fireEvent.change(screen.getByRole('searchbox'),{target:{value:'tema escolar inexistente zzq'}});
    await waitFor(() => expect(supabase.rpc).toHaveBeenCalledWith('estudos_buscar_acervo', {
      p_ano:6,p_disciplina:'Português',p_etapa:'Revisar',p_termo:'tema escolar inexistente zzq',p_pagina:0,
    }));
    expect(await screen.findByText(/Ainda não há material/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button',{name:/Salvar “tema escolar inexistente zzq”/}));
    expect(insert).toHaveBeenCalledWith({ano:6, disciplina:'Português', assunto:'tema escolar inexistente zzq', estado:'salvo'});
    expect(await screen.findByText('Assunto salvo em Meu espaço de estudo.')).toBeTruthy();
  });
});


import {filtrarAulas} from '../components/estudos/AcervoLocal.jsx';
import {gerar} from '../components/estudos/motorLocal.js';
it('encontra temas mesmo sem registros e respeita os filtros',()=>{
 const grade=[{ano:6,disciplina:'Ciências da Natureza'}];
 expect(filtrarAulas('fotossintese','Ciências da Natureza',6,grade,'')[0].titulo).toBe('Fotossíntese');
 expect(filtrarAulas('guerra fria','História',0,grade,'')).toHaveLength(1);
 expect(filtrarAulas('guerra fria','Matemática',0,grade,'')).toHaveLength(0);
 expect(filtrarAulas('equação de 2º grau','',0,grade,'')[0].titulo).toBe('Equação do segundo grau');
 for(const a of filtrarAulas('','',0,grade,'')){
  const [p,c,e,m]=gerar(a,0,0,3);
  expect([p,c,e,m].every(Boolean)).toBe(true);
  expect(c).not.toBe(e);
 }
});
it('abre a aula e explica a resposta quando a busca do topo não encontra registros',async()=>{
 const chain={select:()=>chain,eq:()=>chain,order:()=>chain,range:async()=>({data:[]}),limit:async()=>({data:[]})};
 supabase.from.mockReturnValue(chain);
 supabase.rpc.mockResolvedValue({data:[]});
 const fetchMock=vi.fn(async()=>({ok:true,json:async()=>({query:{pages:[]}})}));
 vi.stubGlobal('fetch',fetchMock);
 try{
 render(<MotorEstudos anoPerfil={9} aluno="teste" rotulo={String} grade={[]} inicial={{termo:'fotossintese'}}/>);
 await screen.findByText('Outras fontes de estudo');
 expect(fetchMock).not.toHaveBeenCalled();
 fireEvent.click(screen.getByText('Fotossíntese'));
 fireEvent.click(screen.getByRole('button',{name:'Da água'}));
 expect(screen.getByText(/Revise sua escolha/)).toBeTruthy();
 fireEvent.click(screen.getByRole('button',{name:'Do CO₂'}));
 expect(screen.getByText(/Acertou!/)).toBeTruthy();
 expect(screen.queryByText(/Ainda não há material/)).toBeNull();
 }finally{vi.unstubAllGlobals()}
});

it('omite materiais do banco que apontem para a Wikipédia',async()=>{ const chain={select:()=>chain,eq:()=>chain,order:()=>chain,range:async()=>({data:[]}),limit:async()=>({data:[]})}; supabase.from.mockReturnValue(chain); supabase.rpc.mockResolvedValue({data:[{id:1,titulo:'Material proibido',fonte:'Wikipédia',ano:9,disciplina:'História',etapa:'Aprender',assunto:'Teste',url:'https://pt.wikipedia.org/wiki/Teste'},{id:2,titulo:'Material autorizado',fonte:'GEA',ano:9,disciplina:'História',etapa:'Aprender',assunto:'Teste'}]}); render(<MotorEstudos anoPerfil={9} aluno="teste" rotulo={String} grade={[]}/>); expect(await screen.findByText('Material autorizado')).toBeTruthy(); expect(screen.queryByText('Material proibido')).toBeNull(); });

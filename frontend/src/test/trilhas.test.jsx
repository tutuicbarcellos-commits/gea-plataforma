import {it,expect,vi,afterEach} from 'vitest';
import {cleanup,render,screen,fireEvent} from '@testing-library/react';
import Trilha from '../components/estudos/Trilha.jsx';
import {aulas} from '../components/estudos/aulas.js';
import {buscarAula,gerar} from '../components/estudos/motorLocal.js';

vi.mock('../lib/supabase.js',()=>({supabase:{from:()=>({insert:async()=>({error:null})})}}));
afterEach(cleanup);
const etapas=['Aprender','Assistir','Praticar','Revisar','Testar'];
it('entende perguntas, erros e conflitos de disciplina',()=>{
  expect(buscarAula('Como calcular probablidade?').titulo).toBe('Probabilidade');
  expect(buscarAula('Não entendi trigonometria').titulo).toBe('Trigonometria');
  expect(buscarAula('probabilidade','História')).toBeNull();
  expect(buscarAula('equação do segundo grau').titulo).toBe('Equação do segundo grau');
});
it.each(aulas)('abre as cinco etapas e verifica as alternativas de $titulo',aula=>{
  expect(buscarAula(aula.titulo)).toBe(aula);
  for(let nivel=0;nivel<3;nivel++) for(let i=0;i<(aula.questoes?3:10);i++) {
    const [,certa,errada,motivo]=gerar(aula,i,nivel,2);
    expect(certa).not.toEqual(errada);
    expect(motivo).toBeTruthy();
  }
  render(<Trilha aula={aula} etapas={etapas} ano={11}/>);
  expect(screen.getByText(aula.conceito)).toBeTruthy();
  for(const etapa of etapas.slice(1)){
    fireEvent.click(screen.getByText(etapa));
    if(etapa==='Assistir') expect(screen.getByText(/Escolha uma videoaula nos resultados/)).toBeTruthy();
    if(etapa==='Revisar') expect(screen.getByText(aula.cartoes[0][0])).toBeTruthy();
    if(etapa==='Praticar') fireEvent.click(screen.getByText('Começar prática'));
    if(etapa==='Testar') fireEvent.click(screen.getByText('Iniciar simulado'));
    if(etapa==='Praticar'||etapa==='Testar') expect(screen.getAllByRole('radio')).toHaveLength(6);
  }
});
it('oculta correção até o encerramento e registra nota',async()=>{
  const aula=buscarAula('Genética');
  render(<Trilha aula={aula} etapas={etapas} etapa="Testar" ano={11}/>);
  fireEvent.click(screen.getByText('Iniciar simulado'));
  for(const [,certa] of aula.questoes) fireEvent.click(screen.getByLabelText(certa));
  expect(screen.queryByText(/Acertou/)).toBeNull();
  fireEvent.click(screen.getByText('Concluir e ver nota'));
  expect(await screen.findByText(/Resultado salvo/)).toBeTruthy();
  expect(screen.getByText(/3\/3 acertos/)).toBeTruthy();
});

import {beforeEach,vi,it,expect,afterEach} from 'vitest';
import {render,screen,fireEvent,cleanup,within} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import Vestibulares from '../pages/Vestibulares.jsx';
const db=vi.hoisted(()=>({id:'a',rows:new Map(),falha:false}));
vi.mock('../hooks/useAuth.jsx',()=>({useAuth:()=>({session:db.id?{user:{id:db.id}}:null})}));
vi.mock('../lib/supabase.js',()=>({supabase:{from:()=>{let aluno;const q={select:()=>q,eq:(k,v)=>{if(k==='aluno')aluno=v;return q},maybeSingle:async()=>({data:db.rows.get(aluno)}),upsert:async row=>{if(db.falha)return {error:true};db.rows.set(row.aluno,row);return {error:null}}};return q}}}));
const montar=()=>render(<MemoryRouter><Vestibulares/></MemoryRouter>);
const clicar=async texto=>fireEvent.click(await screen.findByText(texto));
const campo=(nome,value)=>fireEvent.change(screen.getByLabelText(nome),{target:{value}});
beforeEach(()=>vi.setSystemTime(new Date(2026,11,28,12)));
afterEach(()=>{vi.useRealTimers();cleanup();db.rows.clear();db.id='a';db.falha=false});
it('salva, reabre e separa contas',async()=>{
 montar();await clicar('Montar meu plano');campo('Curso desejado','Direito');campo('Seg','30');campo('Qua','60');
 fireEvent.click(within(screen.getByLabelText('Perfil do vestibulando')).getByText('UFRGS'));
 await clicar('Química');await clicar('Salvar perfil');
 expect(await screen.findByText('Direito')).toBeTruthy();
 await clicar('Seg · 30 min');expect(screen.getByRole('heading',{name:'Estequiometria'})).toBeTruthy();
 await clicar('Qua · 1 h');expect(screen.getByRole('heading',{name:'Interpretação de texto'})).toBeTruthy();
 cleanup();montar();expect(await screen.findByText('Direito')).toBeTruthy();
 cleanup();db.id='b';montar();expect(await screen.findByText('Montar meu plano')).toBeTruthy();expect(screen.queryByText('Direito')).toBeNull();
});
it('impede semana vazia e preserva formulário após falha',async()=>{
 montar();await clicar('Montar meu plano');await clicar('Salvar perfil');expect(await screen.findByRole('alert')).toBeTruthy();
 campo('Seg','45');db.falha=true;await clicar('Salvar perfil');await screen.findByText(/Não foi possível salvar/);expect(screen.getByLabelText('Seg').value).toBe('45');
 db.falha=false;await clicar('Salvar perfil');expect(await screen.findByText('Seg · 45 min')).toBeTruthy();
});
it('visitante consegue testar sem salvar',async()=>{
 db.id=null;montar();await clicar('Montar meu plano');campo('Dom','20');await clicar('Ver plano temporário');expect(await screen.findByText('Dom · 20 min')).toBeTruthy();expect(db.rows.size).toBe(0);
});
it('explica erros, permite repetir o salvamento e reordena a semana após recarregar',async()=>{
 montar();await clicar('Montar meu plano');campo('Seg','60');await clicar('Salvar perfil');
 await clicar('Fazer diagnóstico');
 for(const r of ['Concessão','R$ 20',/Ampliar ciclovias/,'Pampa','4',/Um celular projetado/])await clicar(r);
 await clicar('Conferir respostas e explicações');
 expect(screen.getByText(/25% é um quarto/)).toBeTruthy();
 db.falha=true;await clicar('Aplicar resultado ao plano');await screen.findByRole('alert');
 db.falha=false;await clicar('Aplicar resultado ao plano');await screen.findByText('Revisar dificuldade');
 cleanup();montar();await clicar('Seg · 1 h');expect(screen.getByRole('heading',{name:'Porcentagem'})).toBeTruthy();
 await clicar('Editar perfil');campo(/Meta de acertos/,90);await clicar('Salvar perfil');
 expect(await screen.findByText(/75% → 90%/)).toBeTruthy();
});
it('prioriza a prova escolhida e trata dúvidas como revisão nas duas provas',async()=>{
 montar();await clicar('Montar meu plano');campo('Seg','30');campo('Ter','30');
 fireEvent.click(within(screen.getByLabelText('Perfil do vestibulando')).getByText('UFRGS'));
 campo('Prova prioritária','ufrgs');await clicar('Salvar perfil');await clicar('Fazer diagnóstico');
 for(let i=0;i<12;i++)await clicar('Ainda não sei');
 await clicar('Aplicar resultado ao plano');await screen.findAllByText('Revisar dificuldade');
 await clicar('Seg · 30 min');expect(screen.getByRole('heading',{name:'Modernismo brasileiro'})).toBeTruthy();
 await clicar('Ter · 30 min');expect(screen.getByRole('heading',{name:'Interpretação de texto'})).toBeTruthy();
});

import {banco,indice,registrar,concluir,vencimento,extras,ids} from '../components/questoesVest.js';
import {roteiro} from '../components/PerfilVest.jsx';
it('valida o banco, a amostra e os quatro prazos',()=>{
 expect(Object.keys(banco)).toHaveLength(60);
 for(const t of Object.keys(extras)){
  expect(ids(t)).toHaveLength(5);
  for(const k of ids(t)){
   const [q,op,c,exp]=banco[k];
   expect(new Set(op).size).toBe(3);
   expect(q&&op[c]&&exp).toBeTruthy();
  }
 }
 const t='Genética';
 let p=registrar({}, {[t]:1,[t+'#1']:0},100);
 expect(indice(p,t)).toEqual({n:2,valor:50});
 for(const d of [101,107,115,130]){
  expect(vencimento(p.revisoes[t])).toBe(d);
  p=concluir(p,t,d);
 }
 expect(vencimento(p.revisoes[t])).toBe(Infinity);
 expect(indice(p,t).valor).toBe(50);
});
it('recupera atrasos em dias disponíveis e respeita pesos e foco',()=>{
 const provas={ufrgs:{temas:['Genética','Trigonometria']}};
 const p={exames:['ufrgs'],minutos:[60,0,0,0,0,0,0],foco:[],simples:true,pesos:{ufrgs:{Trigonometria:3}}};
 expect(roteiro(p,provas,100)[0]).toMatchObject({tema:'Trigonometria',blocos:4,dia:'Seg'});
 expect(roteiro({...p,agenda:{Genética:99}},provas,100)[0].tema).toBe('Genética');
});
it('conclui o diagnóstico completo e salva a causa de um erro',async()=>{
 montar();await clicar('Montar meu plano');campo('Seg','40');await clicar('Salvar perfil');
 await clicar('ENEM · 30 questões');
 for(let i=0;i<30;i++)await clicar('Ainda não sei');
 await clicar('Aplicar resultado ao plano');await clicar('Caderno de erros (30)');
 fireEvent.change(screen.getAllByLabelText('O que dificultou a resposta?')[0],{target:{value:'Cálculo'}});
 await screen.findByDisplayValue('Cálculo');
 cleanup();montar();expect(await screen.findByDisplayValue('Cálculo')).toBeTruthy();
});

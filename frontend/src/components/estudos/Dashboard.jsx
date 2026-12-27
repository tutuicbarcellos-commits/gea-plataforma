import AtividadeEstudo from "../AtividadeEstudo.jsx";
import Livros from "./Livros.jsx";
import "../../styles/inicio-painel.css";
import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Layers, ChartColumn, Route, FileText, ClipboardCheck, CalendarCheck, GalleryVerticalEnd, Bell, BookOpen, CalendarDays, ChevronRight, GraduationCap, Play, RotateCcw, Target, Timer } from 'lucide-react';
import { useSupabaseQuery } from '../../hooks/useSupabaseQuery.js';
import { supabase } from '../../lib/supabase.js';
import { Agenda, Biblioteca, Foco, Janela } from './Ferramentas.jsx';
import '../../styles/dashboard-estudos.css';
import './Central.css';

const Motor = lazy(() => import('./MotorEstudos.jsx'));
const materias = Object.entries({
  'Matemática':'calculadora','Português':'aberto','Física':'atomo','Química':'frasco','Biologia':'dna',
  'História':'templo','Geografia':'globo','Inglês':'idioma','Literatura':'literatura','Produção Textual':'caneta',
  'Filosofia':'cerebro','Sociologia':'grupo','Ensino Religioso':'saber','Artes':'paleta','Educação Física':'tenis','Ciências da Natureza':'microscopio',
});
const atalhos = [
  ['disciplinas','Minhas disciplinas','livros'],['biblioteca','Biblioteca colaborativa','pasta'],
  ['tarefa','Meu planejamento','calendario'],['cartao','Flashcards e revisões','fichas'],
  ['praticar','Exercícios e simulados','prancheta'],['desempenho','Meu desempenho','alvo'],
];
const titulos = Object.fromEntries(atalhos.map(([id,nome]) => [id,nome]));
Object.assign(titulos,{meta:'Metas de estudo',foco:'Modo foco',avisos:'Lembretes de estudo',acervo:'Pesquisa no acervo'});
const hojeBrasilia = () => new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date());
const dataCurta = data => new Intl.DateTimeFormat('pt-BR',{day:'numeric',month:'short'}).format(new Date(data+'T12:00:00'));
function Arte({nome,classe=''}) { return <img className={'ce-arte '+classe} alt="" width="96" height="96" loading="lazy" src={'/estudos/'+nome+'.webp'} />; }
function Barra({valor,rotulo}) { return <div className="ce-barra"><progress max="100" value={valor} aria-label={rotulo} /><span>{valor}%</span></div>; }

export default function Dashboard({ aluno, ano, nome, grade, rotulo, editar, admin }) {
  const params = new URLSearchParams(window.location.search);
  const entrada = params.get('abrir');
  const [modal, abrir] = useState(() => ['acervo','cartao','tarefa','meta','praticar','desempenho','foco'].includes(entrada) ? entrada : '');
  const [todas, expandir] = useState(false);
  const [filtros, filtrar] = useState(() => ({ disciplina: params.get('disciplina') || '', termo: params.get('termo') || '' }));
  const [versao, atualizar] = useState(0);
  const [aviso, informar] = useState('');
  const [ocupado, ocupar] = useState(false);
  const [hoje, mudarDia] = useState(hojeBrasilia);
  const trava=useRef(false);
  useEffect(() => {const t=setInterval(() => mudarDia(hojeBrasilia()),60000);return () => clearInterval(t);},[]);
  const agenda=useSupabaseQuery(() => supabase.from('estudos_agenda').select('*').eq('aluno',aluno).eq('ano',ano).order('data').order('id').limit(240),[aluno,ano,versao]);
  const resumo=useSupabaseQuery(() => supabase.rpc('estudos_resumo',{p_ano:ano}),[aluno,ano,versao]);
  const dados=resumo.data || {};
  const recente=dados.recente;
  const itens=agenda.data || [];
  const metas=itens.filter(i=>i.tipo==='meta');
  const tarefas=itens.filter(i=>i.tipo==='tarefa');
  const cartoes=itens.filter(i=>i.tipo==='cartao');
  const dia=tarefas.filter(i=>i.data===hoje);
  const revisoes=cartoes.filter(i=>i.data<=hoje);
  const disciplinas=materias.filter(([d])=>grade.some(i=>i.ano===ano && i.disciplina===d));
  const progresso=metas.length ? Math.round(100*metas.filter(i=>i.concluido).length/metas.length) : 0;

  const gradeRef=useRef(null);
  const atualiza=()=>atualizar(v=>v+1);
  function janela(id) { informar(''); abrir(id); }
  function buscar(novos={}) {filtrar(novos); janela('acervo');}
  function atalho(id) {
    if(id==='disciplinas') {gradeRef.current.focus(); gradeRef.current.scrollIntoView({block:'center'});}
    else if(id==='praticar') janela('praticar');
    else janela(id);
  }
  async function salvar(acao) {
    if(trava.current) return false;
    trava.current=true; ocupar(true); informar('');
    try {const {error}=await acao(); if(error) throw error; atualiza(); informar('Alteração salva.'); return true;}
    catch(e) {informar(e.code==='P0001' ? e.message : 'Não foi possível salvar. Confira a conexão e tente novamente.');return false;}
    finally {ocupar(false); trava.current=false;}
  }
  const ajudaCarga=agenda.loading ? 'Carregando…' : agenda.error ? 'Agenda indisponível.' : '';
  function retomar() {
    if(recente) buscar({ano:recente.ano,disciplina:recente.disciplina,termo:recente.assunto,diario:recente.estado==='em andamento'});
    else buscar();
  }
  return <div className="ce-dashboard">
      <div className="cx-layout">
        <div className="cx-primary">
          <section className="cx-banner">
            <Livros/>
            <h1><BookOpen/>Central de Estudos</h1>
            <p>Acesse conteúdos, exercícios e revisões<br/> para aprender, praticar e evoluir.</p>
            <div>
              <button onClick={()=>buscar()}><Play/>Começar a estudar</button>
              <button onClick={()=>atalho("disciplinas")}><Layers/>Minhas disciplinas</button>
            </div>
          </section>
          <nav className="cx-six" aria-label="Ferramentas de estudo">
            {[
              ["Exercícios",ClipboardCheck,()=>buscar({etapa:"Praticar"})],
              ["Resumos",FileText,()=>janela("biblioteca")],
              ["Flashcards",GalleryVerticalEnd,()=>janela("cartao")],
              ["Trilhas",Route,()=>buscar({etapa:"Aprender"})],
              ["Planejamento",CalendarCheck,()=>janela("tarefa")],
              ["Simulados",ChartColumn,()=>buscar({etapa:"Testar"})],
            ].map(([label,Icon,action])=><button key={label} onClick={action}><Icon/><span>{label}<ChevronRight/></span></button>)}
          </nav>
          <section className="inicio-painel cx-subjects" ref={gradeRef} tabIndex={-1}>
            <header><h2><BookOpen/>Minhas disciplinas</h2>
              <button onClick={()=>disciplinas.length>10?expandir(!todas):editar()} aria-expanded={disciplinas.length>10?todas:undefined}>{todas?"Mostrar menos":disciplinas.length+" disciplinas"}<ChevronRight size={16}/></button>
            </header>
            <div>{disciplinas.slice(0,todas?undefined:10).map(([d,arte])=><button key={d} onClick={()=>buscar({disciplina:d})}><Arte nome={arte}/>{d}</button>)}</div>
          </section>
        </div>
        <aside className="cx-stats">
          <section className="inicio-painel">
            <h2><Target/>Meu progresso</h2>
            <div className="inicio-meta"><strong style={{"--progresso":progresso+"%"}}><span>{progresso}%</span></strong>
              <div><strong>Metas de estudo</strong><p>{metas.filter(m=>m.concluido).length} de {metas.length} concluídas</p><button className="cx-link" onClick={()=>janela("meta")}>Ver metas</button></div>
            </div>
          </section>
          <AtividadeEstudo aluno={aluno} abrirMetas={()=>janela("meta")}/>
        </aside>
      </div>
      <section className="inicio-painel cx-extra">
        <h2>Olá, {nome?.trim().split(/\s+/)[0] || "estudante"}!</h2>
        <button onClick={editar} aria-label={"Alterar ano escolar: "+rotulo(ano)}><GraduationCap/>{rotulo(ano)}</button>
        <button onClick={retomar}>{recente?.assunto || "Sua primeira sessão"}</button>
        <button onClick={()=>janela("desempenho")}>Meu desempenho</button>
        <button onClick={()=>janela("avisos")}><Bell/>Lembretes</button>
      </section>
      <div className="ce-grade cx-bottom">
      <section className="ce-painel ce-revisoes"><header><RotateCcw/><h2>Próximas revisões</h2></header>
        {cartoes.slice(0,3).map(i=><div className="ce-linha" key={i.id}><Arte nome={materias.find(([d])=>d===i.disciplina)?.[1] || 'fichas'}/><span>{i.titulo}</span><small>{i.data<=hoje ? 'Disponível' : dataCurta(i.data)}</small></div>)}
        {!cartoes.length && <p>{ajudaCarga || 'Crie seu primeiro flashcard para programar uma revisão.'}</p>}
        <button className="ce-link" onClick={()=>janela('cartao')}>Ver todas as revisões <ChevronRight size={15}/></button></section>
      <section className="ce-painel ce-hoje"><header><CalendarDays/><h2>Plano de hoje</h2><small>{dataCurta(hoje)}</small></header>
        {dia.slice(0,3).map(i=><label className="ce-linha" key={i.id}><input type="checkbox" checked={i.concluido} disabled={ocupado} onChange={()=>salvar(()=>supabase.from('estudos_agenda').update({concluido:!i.concluido}).eq('id',i.id).select('id').single())}/>{i.titulo}</label>)}
        {!dia.length && <p>{ajudaCarga || 'Escolha uma tarefa para o seu dia.'}</p>}
        <button className="ce-link" onClick={()=>janela('tarefa')}>Ver planejamento completo <ChevronRight size={15}/></button></section>
      <section className="ce-painel ce-tempo"><Arte nome="relogio"/><header><Timer/><h2>Modo foco</h2></header><p>Estude com pausas programadas.</p>
        <button className="ce-iniciar" onClick={()=>janela('foco')}><Play size={14}/>Iniciar sessão</button></section>
    </div>
    {(agenda.error || resumo.error) && <p role="alert">Falha ao carregar o painel. <button onClick={atualiza}>Tentar novamente</button></p>}
    {!modal && aviso && <p role="status">{aviso}</p>}
    {modal && <Janela key={modal} titulo={titulos[modal]} fechar={()=>{abrir('');informar('');atualiza();}}>
      {['tarefa','meta','cartao'].includes(modal) && <Agenda tipo={modal} itens={itens.filter(i=>i.tipo===modal)} ano={ano} disciplinas={disciplinas.map(d=>d[0])} hoje={hoje} salvar={salvar} ocupado={ocupado}/>}
      {modal==='biblioteca' && <Biblioteca aluno={aluno} ano={ano} disciplinas={disciplinas.map(d=>d[0])} admin={admin} salvar={salvar} ocupado={ocupado} versao={versao} acervo={()=>buscar()}/>}
      {modal==='praticar' && <div className="ce-escolha"><p>Escolha uma etapa para ver as atividades disponíveis para seu ano.</p>
        <button onClick={()=>buscar({etapa:'Praticar'})}>Resolver exercícios</button>
        <button onClick={()=>buscar({etapa:'Testar'})}>Consultar testes e simulados</button></div>}
      {modal==='foco' && <Foco/>}
      {modal==='acervo' && <Suspense fallback={<p>Carregando acervo…</p>}><Motor aluno={aluno} anoPerfil={ano} grade={grade} rotulo={rotulo} inicial={filtros}/></Suspense>}
      {modal==='desempenho' && (resumo.error || agenda.error ? <p>Indicadores indisponíveis.</p> : resumo.loading || agenda.loading ? <p>Carregando…</p> : <dl className="ce-numeros">{Object.entries({'Sessões concluídas':dados.concluidas,'Minutos em sessões concluídas':dados.minutos,'Revisões de flashcards':cartoes.reduce((s,i)=>s+i.revisoes,0),'Metas concluídas':metas.filter(i=>i.concluido).length}).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>)}
      {modal==='avisos' && <><p>{ajudaCarga || (revisoes.length+' revisões disponíveis · '+dia.filter(i=>!i.concluido).length+' tarefas para hoje')}</p><button onClick={()=>janela('cartao')}>Abrir revisões</button><button onClick={()=>janela('tarefa')}>Abrir planejamento</button></>}
      {aviso && <p role="status">{aviso}</p>}
    </Janela>}
  </div>;
}





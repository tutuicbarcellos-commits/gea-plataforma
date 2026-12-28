import Offline from './Offline.jsx';
import { useEffect, useState } from 'react';
import { Bell, Users, BookOpen, Download } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { supabase } from '../lib/supabase.js';
import { useAuth } from '../hooks/useAuth.jsx';
import '../styles/recursos.css';

function Avisos(){
 const [msg,set]=useState(''),[busy,wait]=useState(false);
 async function mudar(ativar){
  wait(true); set('');
  try{
   if(!('Notification' in window && 'PushManager' in window && 'serviceWorker' in navigator)){
    set('Use um navegador compatível. No iPhone, adicione o Conecta à Tela de Início pelo Safari e abra pelo ícone.');return;
   }
   if(ativar && await Notification.requestPermission()!=='granted'){set('Permissão não concedida. Confira as permissões do site no navegador.');return}
   await navigator.serviceWorker.register('/avisos-sw.js');
   const reg=await navigator.serviceWorker.ready;
   let sub=await reg.pushManager.getSubscription();
   async function chamar(acao){
    const {data,error}=await supabase.functions.invoke('conecta-avisos',{body:{acao,sub:sub?.toJSON()}});
    if(error||!data)throw Error();return data;
   }
   if(ativar){
    const {key}=await chamar('chave');
    if(!sub)sub=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:key});
    await chamar('ativar');set('Avisos de novos eventos ativados neste aparelho.');
   }else{
    if(sub){await chamar('remover');await sub.unsubscribe()}
    set('Avisos desativados neste aparelho.');
   }
  }catch{set('Não foi possível confirmar a alteração. Verifique a conexão e as permissões e tente novamente.')}
  finally{wait(false)}
 }
 return <><p>Receba um aviso quando o GEA cadastrar um novo evento, mesmo com o site fechado.</p>
 <button disabled={busy} onClick={()=>mudar(true)}>Ativar neste aparelho</button> <button disabled={busy} onClick={()=>mudar(false)}>Desativar</button><p role="status">{msg}</p></>
}

function Sala({ano,materia}){
 const [itens,listar]=useState([]),[msg,set]=useState(''),[erro,falha]=useState(''),[alvo,responder]=useState(null),[busy,wait]=useState(false);
 useEffect(()=>{
  let ativo=true;
  async function ler(){
   const {data,error}=await supabase.from('gea_biblioteca').select('id,titulo,assunto,resumo,trimestre').eq('ano',ano).eq('disciplina',materia).like('titulo','[Sala] %').order('criado_em',{ascending:false}).limit(100);
   if(ativo){falha(error?'Não foi possível carregar a sala.':'');if(data)listar(data)}
  }
  ler();const t=setInterval(()=>{if(!document.hidden)ler()},30000);return ()=>{ativo=false;clearInterval(t)};
 },[ano,materia]);
 async function enviar(e){
  e.preventDefault();const form=e.currentTarget,d=new FormData(form);
  const assunto=alvo?.assunto||String(d.get('tema')).trim(),resumo=String(d.get('texto')).trim();
  if(assunto.length<2||resumo.length<2||/https?:|www\.|@|(?:\d[ .()-]*){9}/i.test(assunto+' '+resumo)){set('Escreva o tema e a mensagem sem links ou contatos.');return}
  wait(true);
  const {error}=await supabase.from('estudos_contribuicoes').insert({ano,disciplina:materia,assunto,resumo,trimestre:alvo?.trimestre||Number(d.get('tri')),titulo:'[Sala] '+(alvo?'Resposta '+alvo.id:'Pergunta · '+assunto),autorizado:true});
  wait(false);if(error){set('Envio não confirmado. Confira seu ano e o limite semanal de materiais.');return}
  form.reset();responder(null);set('Enviado para moderação. Acompanhe em Meus materiais.');
 }
 const perguntas=itens.filter(i=>i.titulo.startsWith('[Sala] Pergunta · '));
 return <><p>As mensagens passam pela moderação e ficam visíveis na biblioteca do seu ano. Evite dados pessoais.</p>
 {erro&&<p role="alert">{erro}</p>}
 {!erro&&!perguntas.length&&<p>Sem perguntas publicadas. Abra a primeira discussão.</p>}
 {perguntas.map(i=><article key={i.id}><strong>{i.assunto}</strong><p>{i.resumo}</p>
 {itens.filter(r=>r.titulo==='[Sala] Resposta '+i.id).map(r=><blockquote key={r.id}>{r.resumo}</blockquote>)}
 <button onClick={()=>{responder(i);set('');document.getElementById('gea-texto')?.focus()}}>Responder</button></article>)}
 <form onSubmit={enviar} key={alvo?.id||'nova'}>
 {alvo?<div>Respondendo sobre {alvo.assunto} <button type="button" onClick={()=>responder(null)}>Cancelar</button></div>:<>
 <label>Assunto<input required name="tema" maxLength={90}/></label>
 <label>Trimestre<select name="tri">{[1,2,3].map(n=><option key={n}>{n}</option>)}</select></label></>}
 <label>{alvo?'Sua resposta':'Sua pergunta'}<textarea required id="gea-texto" name="texto" maxLength={1000} rows={3}/></label>
 <label><input required type="checkbox"/> Autorizo compartilhar este texto com meu ano.</label>
 <button disabled={busy}>Enviar para moderação</button></form><p role="status">{msg}</p></>
}

function Salas({id}){
 const [ano,anoAtual]=useState(null),[grade,disciplinas]=useState([]),[materia,escolher]=useState(''),[msg,set]=useState('Carregando salas…');
 useEffect(()=>{let ativo=true;(async()=>{
 const {data,error}=await supabase.from('estudos_perfis').select('ano').eq('aluno',id).maybeSingle();
 if(!ativo)return;
 if(!data){set(error?'Falha ao consultar seu perfil.':'Escolha seu ano na Central de Estudos e reabra as salas.');return}
 const r=await supabase.from('estudos_curriculo').select('disciplina').eq('ano',data.ano).order('disciplina');
 if(!ativo)return;
 if(!r.data?.length){set('Disciplinas indisponíveis.');return}
 anoAtual(data.ano);disciplinas(r.data);escolher(r.data[0].disciplina);
 })();return()=>{ativo=false}},[id]);
 if(!materia)return <p>{msg} <Link to="/estudos">Central de Estudos</Link></p>;
 return <><label>Sala do {ano>9?(ano-9)+'º ano do Médio':ano+'º ano'}<select value={materia} onChange={e=>escolher(e.target.value)}>{grade.map(m=><option key={m.disciplina}>{m.disciplina}</option>)}</select></label><Sala key={materia} ano={ano} materia={materia}/></>
}

export default function Recursos(){
 const {session}=useAuth(),{pathname}=useLocation(),id=session?.user?.id;
 const [painel,abrir]=useState(''),[modo,mudar]=useState(()=>{try{return localStorage.getItem('gea-leitura')==='sim'}catch{return false}});
 useEffect(()=>{document.documentElement.classList.toggle('gea-leitura',modo);try{localStorage.setItem('gea-leitura',modo?'sim':'nao')}catch{}return()=>document.documentElement.classList.remove('gea-leitura')},[modo]);
 useEffect(()=>abrir(''),[pathname,id]);
 const alternar=p=>abrir(painel===p?'':p);
 return <section className="gea-utils" aria-label="Ferramentas do Conecta">
 <div className="gea-opcoes">
 <button aria-expanded={painel==="offline"} onClick={()=>alternar("offline")}><Download size={17}/>Estudos offline</button>
 <button aria-expanded={painel==='sala'} onClick={()=>alternar('sala')}><Users size={17}/>Salas de estudo</button>
 <button aria-expanded={painel==='avisos'} onClick={()=>alternar('avisos')}><Bell size={17}/>Avisos</button>
 <button aria-pressed={modo} onClick={()=>mudar(!modo)}><BookOpen size={17}/>{modo?'Leitura facilitada ativa':'Leitura facilitada'}</button></div>
 {painel==="offline"?<Offline key={id} id={id}/>:painel&&<div className="gea-recurso"><h2>{painel==='sala'?'Salas de estudo':'Notificações no celular'}</h2>
 {!id?<Link to="/entrar">Entrar para continuar</Link>:painel==='sala'?<Salas key={id} id={id}/>:<Avisos/>}</div>}
 </section>
}

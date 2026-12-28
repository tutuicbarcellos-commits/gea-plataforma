import {useEffect,useState} from 'react';
import {useAuth} from '../hooks/useAuth.jsx';
import {supabase} from '../lib/supabase.js';
import {catalogoAulas} from './estudos/catalogo.js';
import '../styles/perfil-vest.css';

const chave='vestibulares:perfil:v1';
const dias=['Seg','Ter','Qua','Qui','Sex','Sáb','Dom'];
const ano=new Date().getFullYear();
const inicial={curso:'',instituicoes:'',outras:'',ingresso:ano+1,exames:['enem'],foco:[],minutos:[0,0,0,0,0,0,0],meta:75};
const tempo=m=>[Math.floor(m/60)?Math.floor(m/60)+' h':'',m%60?m%60+' min':''].filter(Boolean).join(' ')||'0 min';
const total=p=>p.minutos.reduce((a,b)=>a+Number(b),0);
export function roteiro(p,provas){
 const temas=p.exames.flatMap(prova=>provas[prova].temas.map(tema=>({prova,tema,materia:catalogoAulas.find(a=>a.titulo===tema)?.disciplina})));
 const grupos=p.exames.map(k=>temas.filter(t=>t.prova===k).sort((a,b)=>Number(p.foco.includes(b.materia))-Number(p.foco.includes(a.materia))));
 grupos.sort((a,b)=>Number(p.foco.includes(b[0].materia))-Number(p.foco.includes(a[0].materia)));
 const fila=[];
 while(grupos.some(g=>g.length))for(const g of grupos)if(g.length)fila.push(g.shift());
 let i=0;
 return p.minutos.flatMap((m,d)=>Number(m)>0?[{dia:dias[d],tempo:tempo(m),...fila[i++%fila.length]}]:[]);
}
export default function PerfilVest(props){
 const {session,carregando}=useAuth();
 const id=session?.user?.id;
 return carregando?null:<Perfil key={id||'visitante'} id={id} {...props}/>;
}
function Perfil({id,provas,iniciar}){
 const [salvo,guardar]=useState(null),[p,alterar]=useState(inicial),[editar,abrir]=useState(false);
 const [estado,status]=useState(id?'lendo':''),[erro,avisar]=useState(''),[tentativa,reler]=useState(0);
 useEffect(()=>{
  if(!id)return;
  let ativo=true;
  async function ler(){
   status('lendo');
   try{
    const {data,error}=await supabase.from('gea_pessoal').select('valor').eq('aluno',id).eq('chave',chave).maybeSingle();
    if(!ativo)return;
    if(error)throw error;
    if(data){
     const v=data.valor;
     if(!Array.isArray(v.exames)||!v.exames.length||!v.exames.every(k=>['enem','ufrgs'].includes(k))||!Array.isArray(v.minutos)||v.minutos.length!==7||!Array.isArray(v.foco)||!['curso','instituicoes','outras'].every(k=>typeof v[k]==='string')||!v.minutos.every(Number.isFinite)||!Number.isFinite(v.meta)||!Number.isFinite(v.ingresso))throw Error();
     guardar(v);alterar(v);
    }
    status('');
   }catch{if(ativo)status('falha')}
  }
  ler();return()=>{ativo=false};
 },[id,tentativa]);
 const mudar=(k,v)=>alterar({...p,[k]:v});
 const opcoes=[...new Set(p.exames.flatMap(k=>provas[k].temas.map(t=>catalogoAulas.find(a=>a.titulo===t)?.disciplina)))];
 async function salvar(e){
  e.preventDefault();
  if(!p.exames.length||!total(p)){avisar('Escolha uma prova e reserve tempo em pelo menos um dia.');return}
  const valor={...p,curso:p.curso.trim(),instituicoes:p.instituicoes.trim(),outras:p.outras.trim(),foco:p.foco.filter(m=>opcoes.includes(m)),minutos:p.minutos.map(Number),meta:Number(p.meta),ingresso:Number(p.ingresso)};
  status('salvando');avisar('');
  try{
   if(id){
    const {error}=await supabase.from('gea_pessoal').upsert({aluno:id,chave,valor});
    if(error)throw error;
   }
   guardar(valor);alterar(valor);abrir(false);
  }catch{avisar('Não foi possível salvar. Suas escolhas continuam aqui para tentar novamente.')}
  finally{status('')}
 }
 if(estado==='lendo')return <p role="status">Consultando seu perfil…</p>;
 if(estado==='falha')return <p role="alert">Não foi possível carregar o perfil. <button onClick={()=>reler(tentativa+1)}>Tentar novamente</button></p>;
 return <section className="vp-box" aria-label="Perfil do vestibulando">
 <div className="vp-top"><div><h2>{salvo?.curso||'Meu perfil de vestibulando'}</h2>
 <p>{salvo?[salvo.instituicoes,'Ingresso em '+salvo.ingresso,tempo(total(salvo))+' por semana'].filter(Boolean).join(' · '):'Escolha suas provas e monte uma semana de revisão.'}</p></div>
 {!editar&&<button className="vp-cta" onClick={()=>abrir(true)}>{salvo?'Editar perfil':'Montar meu plano'}</button>}</div>
 {editar?<form onSubmit={salvar}>
 <fieldset disabled={estado==='salvando'}><legend>Objetivo</legend>
 <div className="vp-grid">
 <label>Curso desejado<input maxLength={100} placeholder="Ainda estou decidindo" value={p.curso} onChange={e=>mudar('curso',e.target.value)}/></label>
 <label>Universidades de interesse<input maxLength={240} placeholder="UFRGS, UFSM, USP…" value={p.instituicoes} onChange={e=>mudar('instituicoes',e.target.value)}/></label>
 <label>Ano de ingresso<input required type="number" min={ano} max={ano+10} value={p.ingresso} onChange={e=>mudar('ingresso',e.target.value)}/></label>
 <label>Meta de acertos no treino (%)<input required type="number" min="1" max="100" value={p.meta} onChange={e=>mudar('meta',e.target.value)}/></label></div>
 <p>Essa meta serve para a autoavaliação dos cartões. Ela não estima a nota oficial.</p>
 <h3>Provas para treinar</h3>
 {Object.keys(provas).map(k=><button type="button" key={k} aria-pressed={p.exames.includes(k)} onClick={()=>mudar('exames',p.exames.includes(k)?p.exames.filter(x=>x!==k):[...p.exames,k])}>{provas[k].nome}</button>)}
 <label>Outras provas de interesse (somente registro)<input maxLength={160} value={p.outras} onChange={e=>mudar('outras',e.target.value)}/></label>
 </fieldset>
 <fieldset disabled={estado==='salvando'}><legend>Minha semana · {tempo(total(p))}</legend>
 <p>Indique os minutos disponíveis em cada dia. Deixe zero para os dias livres.</p>
 <div className="vp-dias">{dias.map((d,i)=><label key={d}>{d}<input type="number" min="0" max="1440" value={p.minutos[i]} onChange={e=>mudar('minutos',p.minutos.map((v,j)=>j===i?e.target.value:v))}/></label>)}</div>
 <h3>Quais matérias precisam de mais atenção?</h3>
 <p>As matérias escolhidas aparecem primeiro na semana. As opções acompanham os temas disponíveis nas provas selecionadas.</p>
 {opcoes.map(m=><button type="button" key={m} aria-pressed={p.foco.includes(m)} onClick={()=>mudar('foco',p.foco.includes(m)?p.foco.filter(x=>x!==m):[...p.foco,m])}>{m}</button>)}</fieldset>
 {!id&&<p>Como visitante, seu plano dura até você sair da página. Entre na conta antes de preencher para salvar.</p>}
 {erro&&<p role="alert">{erro}</p>}
 <button className="vp-cta" disabled={!!estado}>{estado?'Salvando…':id?'Salvar perfil':'Ver plano temporário'}</button>
 <button type="button" disabled={!!estado} onClick={()=>{alterar(salvo||inicial);abrir(false);avisar('')}}>Cancelar</button>
 </form>:salvo&&<>
 <p>{salvo.exames.map(k=>provas[k].nome).join(' · ')} · Meta de {salvo.meta}% de acertos {salvo.outras&&' · Outros interesses: '+salvo.outras}</p>
 <h3>Minha semana de revisão</h3>
 <div className="vp-semana">{roteiro(salvo,provas).map(t=><button key={t.dia} onClick={()=>{iniciar(t.prova,t.tema);requestAnimationFrame(()=>document.querySelector('.vest-treino')?.scrollIntoView?.({block:'start'}))}}>
 <strong>{t.dia} · {t.tempo}</strong>{t.tema}<small>{provas[t.prova].nome} · {t.materia}</small></button>)}</div>
 <p>{id?'Perfil salvo na sua conta.':'Plano temporário de visitante.'} Selecione um dia para iniciar a revisão.</p></>}
 </section>
}

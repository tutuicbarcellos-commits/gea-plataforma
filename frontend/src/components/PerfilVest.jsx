import {ConfigVest,Contagem,PainelVest} from './PainelVest.jsx';
import {acerto,ids,indice,dia,data,registrar,concluir,vencimento} from './questoesVest.js';
import DiagnosticoVest from './DiagnosticoVest.jsx';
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
export function roteiro(p,provas,hoje=dia()){
 const fila=p.exames.flatMap(prova=>provas[prova].temas.map(tema=>{
  const materia=catalogoAulas.find(a=>a.titulo===tema)?.disciplina;
  const erro=ids(tema).some(k=>acerto(k,p.respostas)===false);
  const {valor}=indice(p,tema);
  const prazo=vencimento(p.revisoes?.[tema]);
  const antigo=p.agenda?.[tema];
  const feito=p.feitos?.[tema]??-1;
  const atraso=antigo<hoje&&antigo>feito?antigo:Infinity;
  const peso=Number(p.pesos?.[prova]?.[tema]??1);
  const pontos=(erro?200:valor===null?100:0)+(100-(valor??100))*0.5+20*Math.log2(1+peso)+Number(p.foco.includes(materia))*12;
  return {prova,tema,materia,erro,prazo,feito,atraso,pontos};
 }));
 const semana=[];
 let anterior;
 for(let i=0;i<7;i++){
  const quando=hoje+i,d=(quando+3)%7,m=p.minutos[d];
  if(!m)continue;
  const feito=fila.find(t=>t.feito===quando);
  const rank=t=>{
   const limite=Math.min(t.prazo,t.atraso);
   const alternar=anterior?anterior!==t.prova:p.prioridade===t.prova;
   return (limite<=quando?10000+Math.min(500,quando-limite)*100:0)+t.pontos+
    (alternar?(anterior?85:15):0)-(t.feito>=hoje-6&&t.prazo>quando?500:0);
  };
  fila.sort((a,b)=>rank(b)-rank(a));
  const t=feito||fila[0];
  fila.splice(fila.indexOf(t),1);
  anterior=t.prova;
  const bloco=p.simples?15:t.erro?20:30;
  semana.push({...t,quando,dia:dias[d],tempo:tempo(m),blocos:Math.ceil(m/bloco),bloco});
  if(!fila.length)fila.push(...semana.map(x=>({...x,prazo:Infinity,atraso:Infinity})));
 }
 return semana;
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
  for(const pesos of Object.values(valor.pesos||{}))if(Object.values(pesos).some(v=>v===''||Number(v)<0||Number(v)>100)){avisar('Preencha os pesos com valores de 0 a 100.');return}
  if(!valor.exames.includes(valor.prioridade))valor.prioridade='';
  if(salvo&&valor.meta!==salvo.meta)valor.historico=[{antes:salvo.meta,depois:valor.meta,data:new Date().toISOString()},...(salvo.historico||[])].slice(0,10);
  return persistir(valor);
 }
 async function persistir(valor){
  const agenda={};
  for(const t of roteiro(valor,provas)){
   if(t.feito!==t.quando)agenda[t.tema]??=Math.min(t.quando,t.atraso);
  }
  for(const [t,d] of Object.entries(valor.agenda||{})){
   if(d<dia()&&d>(valor.feitos?.[t]??-1)&&valor.exames.some(e=>provas[e].temas.includes(t)))agenda[t]=d;
  }
  valor={...valor,agenda};
  status('salvando');avisar('');
  try{
   if(id){
    const {error}=await supabase.from('gea_pessoal').upsert({aluno:id,chave,valor});
    if(error)throw error;
   }
   guardar(valor);alterar(valor);abrir(false);return true;
  }catch{avisar('Não foi possível salvar. Suas escolhas continuam aqui para tentar novamente.')}
  finally{status('')}
 }
 if(estado==='lendo')return <p role="status">Consultando seu perfil…</p>;
 if(estado==='falha')return <p role="alert">Não foi possível carregar o perfil. <button onClick={()=>reler(tentativa+1)}>Tentar novamente</button></p>;
 const semana=salvo?roteiro(salvo,provas):[];
 const temas=salvo?salvo.exames.flatMap(e=>provas[e].temas):[];
 return <section className={salvo?.simples?'vp-box vp-foco':'vp-box'} aria-label="Perfil do vestibulando">
 <div className="vp-top"><div><h2>{salvo?.curso||'Meu perfil de vestibulando'}</h2>
 <p>{salvo?[salvo.instituicoes,'Ingresso em '+salvo.ingresso,tempo(total(salvo))+' por semana'].filter(Boolean).join(' · '):'Escolha suas provas e monte uma semana de revisão.'}</p></div>
 {!editar&&<button className="vp-cta" disabled={!!estado} onClick={()=>abrir(true)}>{salvo?'Editar perfil':'Montar meu plano'}</button>}</div>
 {editar?<form onSubmit={salvar}>
 <fieldset disabled={estado==='salvando'}><legend>Objetivo</legend>
 <div className="vp-grid">
 <label>Curso desejado<input maxLength={100} placeholder="Ainda estou decidindo" value={p.curso} onChange={e=>mudar('curso',e.target.value)}/></label>
 <label>Universidades de interesse<input maxLength={240} placeholder="UFRGS, UFSM, USP…" value={p.instituicoes} onChange={e=>mudar('instituicoes',e.target.value)}/></label>
 <label>Ano de ingresso<input required type="number" min={ano} max={ano+10} value={p.ingresso} onChange={e=>mudar('ingresso',e.target.value)}/></label>
 <label>Meta de acertos no treino (%)<input required type="number" min="1" max="100" value={p.meta} onChange={e=>mudar('meta',e.target.value)}/></label></div>
 <p>Essa meta orienta os diagnósticos. Ela não estima a nota oficial.</p>
 <h3>Provas para treinar</h3>
 {Object.keys(provas).map(k=><button type="button" key={k} aria-pressed={p.exames.includes(k)} onClick={()=>mudar('exames',p.exames.includes(k)?p.exames.filter(x=>x!==k):[...p.exames,k])}>{provas[k].nome}</button>)}
 {p.exames.length>1&&<label>Prova prioritária<select value={p.prioridade||''} onChange={e=>mudar('prioridade',e.target.value)}>
 <option value="">Alternar sem preferência</option>{p.exames.map(k=><option key={k} value={k}>{provas[k].nome}</option>)}</select></label>}
 <label>Outras provas de interesse (somente registro)<input maxLength={160} value={p.outras} onChange={e=>mudar('outras',e.target.value)}/></label>
 </fieldset>
 <fieldset disabled={estado==='salvando'}><legend>Minha semana · {tempo(total(p))}</legend>
 <p>Indique os minutos disponíveis em cada dia. Deixe zero para os dias livres.</p>
 <div className="vp-dias">{dias.map((d,i)=><label key={d}>{d}<input type="number" min="0" max="1440" value={p.minutos[i]} onChange={e=>mudar('minutos',p.minutos.map((v,j)=>j===i?e.target.value:v))}/></label>)}</div>
 <h3>Quais matérias precisam de mais atenção?</h3>
 <p>As matérias escolhidas vêm primeiro em cada prova entre temas com o mesmo resultado. As opções acompanham os temas disponíveis nas provas selecionadas.</p>
 {opcoes.map(m=><button type="button" key={m} aria-pressed={p.foco.includes(m)} onClick={()=>mudar('foco',p.foco.includes(m)?p.foco.filter(x=>x!==m):[...p.foco,m])}>{m}</button>)}</fieldset>
 <ConfigVest p={p} alterar={alterar} provas={provas}/>
 {!id&&<p>Como visitante, seu plano dura até você sair da página. Entre na conta antes de preencher para salvar.</p>}
 {erro&&<p role="alert">{erro}</p>}
 <button className="vp-cta" disabled={!!estado}>{estado?'Salvando…':id?'Salvar perfil':'Ver plano temporário'}</button>
 <button type="button" disabled={!!estado} onClick={()=>{alterar(salvo||inicial);abrir(false);avisar('')}}>Cancelar</button>
 </form>:salvo&&<>
 <p>{salvo.exames.map(k=>provas[k].nome).join(' · ')} · Meta de {salvo.meta}% de acertos {salvo.outras&&' · Outros interesses: '+salvo.outras}</p>
 {!!salvo.historico?.length&&<details><summary>Histórico de metas</summary>{salvo.historico.map(h=><p key={h.data}>{new Date(h.data).toLocaleDateString('pt-BR')} · {h.antes}% → {h.depois}%</p>)}</details>}
 <Contagem p={salvo}/>
 <h3>Diagnóstico inicial</h3>
 <DiagnosticoVest perfil={salvo} provas={provas} ocupado={!!estado} aplicar={respostas=>persistir(registrar(salvo,respostas))}/>
 {erro&&<p role="alert">{erro}</p>}
 <PainelVest p={salvo} temas={temas} salvar={persistir} ocupado={!!estado}/>
 <h3>Minha semana de revisão</h3>
 <p>Atividades atrasadas passam para o próximo horário disponível. Revisões após 1, 7, 15 e 30 dias. Os erros, pesos e matérias escolhidas orientam as demais sessões.</p>
 <details><summary>Fila de revisões</summary>
 {temas.filter(t=>vencimento(salvo.revisoes?.[t])<Infinity).length===0&&<p>Aplique um diagnóstico ou conclua uma sessão para agendar revisões.</p>}
 {temas.filter(t=>vencimento(salvo.revisoes?.[t])<Infinity).sort((a,b)=>vencimento(salvo.revisoes[a])-vencimento(salvo.revisoes[b])).map(t=>{
 const r=salvo.revisoes[t],v=vencimento(r);
 return <article key={t}><strong>{t} · {r.etapa+1}/4</strong><p>{data(v)} {v<dia()?'· Atrasada':''}</p>
 <button onClick={()=>{iniciar(salvo.exames.find(e=>provas[e].temas.includes(t)),t);requestAnimationFrame(()=>document.querySelector('.vest-treino')?.scrollIntoView?.())}}>Abrir cartões</button>
 {v<=dia()&&salvo.feitos?.[t]!==dia()&&<button disabled={!!estado} onClick={()=>persistir(concluir(salvo,t))}>Registrar revisão</button>}</article>
 })}
 </details>
 <div className="vp-semana">{(salvo.simples?[semana.find(t=>t.feito!==t.quando)||semana[0]]:semana).filter(Boolean).map(t=><div key={t.dia}>
 <button onClick={()=>{iniciar(t.prova,t.tema);requestAnimationFrame(()=>document.querySelector('.vest-treino')?.scrollIntoView?.({block:'start'}))}}>
 <strong>{t.dia} · {t.tempo}</strong>{t.tema}<small>{data(t.quando)} · {provas[t.prova].nome} · {t.materia}</small>
 {t.erro&&<strong>Revisar dificuldade</strong>}
 {t.atraso<Infinity?<small>Reagendada de {data(t.atraso)}</small>:t.prazo<=t.quando&&<small>Revisão programada</small>}
 {t.blocos>1&&<small>{t.blocos} blocos de até {t.bloco} min</small>}</button>
 {t.feito===t.quando?<strong>Concluída</strong>:t.quando===dia()&&<button disabled={!!estado} onClick={()=>persistir(concluir(salvo,t.tema))}>Concluir sessão de hoje</button>}
 </div>)}</div>
 <p>{id?'Perfil salvo na sua conta.':'Plano temporário de visitante.'} Selecione um dia para iniciar a revisão.</p></>}
 </section>
}

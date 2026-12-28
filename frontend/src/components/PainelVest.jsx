import {catalogoAulas} from './estudos/catalogo.js';
import {useEffect,useState} from 'react';
import {acerto,banco,ids,indice,dia,data,vencimento,assunto} from './questoesVest.js';

export function ConfigVest({p,alterar,provas}){
 const [exame,trocar]=useState(p.exames[0]);
 const e=p.exames.includes(exame)?exame:p.exames[0];
 const mapa=p.pesos?.[e]||{};
 const definir=m=>alterar({...p,pesos:{...p.pesos,[e]:m}});
 return <fieldset><legend>Ritmo e objetivos</legend>
 <label>Data e hora da prova principal (hora local)<input type="datetime-local" max="2037-12-31T23:59" value={p.dataProva||''} onChange={ev=>alterar({...p,dataProva:ev.target.value})}/></label>
 <button type="button" aria-pressed={!!p.simples} onClick={()=>alterar({...p,simples:!p.simples})}>Modo de foco · {p.simples?'ativo':'ativar'}</button>
 <p>Blocos de até 15 minutos, uma atividade de cada vez e menos informações abertas.</p>
 {e&&<details><summary>Pesos por curso e prova</summary>
 <p>Confira o edital da sua edição. Os pesos orientam a ordem de revisão e não calculam a nota de ingresso. Cada prova guarda um conjunto de pesos para o objetivo atual.</p>
 <label>Prova dos pesos<select value={e} onChange={ev=>trocar(ev.target.value)}>{p.exames.map(x=><option key={x} value={x}>{provas[x].nome}</option>)}</select></label>
 {e==='ufrgs'&&<><a href="https://www.if.ufrgs.br/if/wp-content/uploads/ppc-fisica-2022-com-extensao-5.pdf#page=50" target="_blank" rel="noreferrer">Referência histórica da UFRGS · Bacharelado em Física, p. 50</a>
 <button type="button" onClick={()=>alterar({...p,curso:'Bacharelado em Física',instituicoes:'UFRGS',pesos:{...p.pesos,ufrgs:Object.fromEntries(provas.ufrgs.temas.map(t=>[t,['Trigonometria','Leis de Newton'].includes(t)?3:1]))}})}>Usar curso e pesos de Física da UFRGS</button></>}
 <div className="vp-grid">{provas[e].temas.map(t=><label key={t}>{t}<input type="number" min="0" max="100" step="any" value={mapa[t]??1} onChange={ev=>definir({...mapa,[t]:ev.target.value})}/></label>)}</div>
 <button type="button" onClick={()=>definir({})}>Restaurar pesos iguais</button></details>}
 </fieldset>
}
export function Contagem({p}){
 const [agora,set]=useState(()=>new Date());
 useEffect(()=>{const timer=setInterval(()=>set(new Date()),30000);return()=>clearInterval(timer)},[]);
 const fim=new Date(p.dataProva);
 if(!Number.isFinite(+fim))return null;
 const min=Math.ceil((fim-agora)/60000);
 let disponivel=0;
 for(let i=0;i<=dia(fim)-dia(agora)&&i<4000;i++){
  const d=new Date(agora.getFullYear(),agora.getMonth(),agora.getDate()+i);
  const janela=(Math.min(+fim,+new Date(d.getFullYear(),d.getMonth(),d.getDate()+1))-Math.max(+d,+agora))/60000;
  disponivel+=Math.max(0,Math.min(p.minutos[(d.getDay()+6)%7],Math.floor(janela)));
 }
 return <p>{min<=0?'A data informada já passou. Atualize seu objetivo.':`Faltam ${Math.floor(min/1440)} dias, ${Math.floor(min/60)%24} h e ${min%60} min · até ${(disponivel/60).toLocaleString('pt-BR',{maximumFractionDigits:1})} h de estudo na agenda até a prova.`}</p>
}
function Grafico({p,temas}){
 const [periodo,set]=useState(7);
 return <details><summary>Evolução semanal e mensal</summary>
 {[7,30].map(n=><button key={n} aria-pressed={periodo===n} onClick={()=>set(n)}>{n===7?'Semanal':'Mensal'}</button>)}
 <p>Acertos nos diagnósticos aplicados, em quatro períodos de {periodo} dias. Até 40 tentativas recentes.</p>
 {[3,2,1,0].map(i=>{
 const fim=dia()-periodo*i,inicio=fim-periodo+1;
 const notas=(p.tentativas||[]).filter(a=>a.d>=inicio&&a.d<=fim).flatMap(a=>Object.keys(a.r).filter(k=>temas.includes(assunto(k))).map(k=>acerto(k,a.r)));
 const valor=Math.round(100*notas.filter(Boolean).length/notas.length);
 return <div key={i}>{data(inicio)} a {data(fim)} · {notas.length?<><progress aria-label={'Acertos até '+data(fim)} max="100" value={valor}/> {valor}% ({notas.length} respostas)</>:'Sem respostas'}</div>
 })}</details>
}
export function PainelVest({p,temas,salvar,ocupado}){
 const erros=temas.flatMap(ids).filter(k=>acerto(k,p.respostas)===false);
 return <>
 <details><summary>Domínio por conteúdo e disciplina</summary>
 <p>Percentual de acertos nas últimas 20 respostas por tema. Com menos de cinco respostas, a estimativa é inicial.</p>
 {[...new Set(temas.map(t=>catalogoAulas.find(a=>a.titulo===t)?.disciplina))].map(m=>{
 const grupo=temas.filter(t=>catalogoAulas.find(a=>a.titulo===t)?.disciplina===m);
 const resultados=grupo.map(t=>indice(p,t)).filter(o=>o.n);
 const soma=resultados.reduce((v,o)=>v+o.n,0);
 return <details key={m}><summary>{m} · {soma?Math.round(resultados.reduce((v,o)=>v+o.valor*o.n,0)/soma)+'%':'Não avaliada'}</summary>
 {grupo.map(t=>{
 const {valor,n}=indice(p,t),v=vencimento(p.revisoes?.[t]);
 return <article key={t}><strong>{t}</strong>
 <p>{n?<><progress aria-label={t} value={valor} max="100"/> {valor}% · {n} {n===1?'resposta':'respostas'} · {n<5?'Estimativa inicial':valor>=90?'Consolidado':valor>=60?'Em evolução':valor>=40?'Revisar':'Prioridade'}</>:'Não avaliado'}</p>
 {Number.isFinite(v)&&<small>{v<dia()?'Revisão atrasada':'Próxima revisão'} · {data(v)}</small>}</article>
 })}
 </details>
 })}
 </details>
 <details><summary>Caderno de erros ({erros.length})</summary>
 {!erros.length&&<p>Nenhuma questão pendente.</p>}
 {erros.map(k=>{
 const [q,op,c,exp]=banco[k];
 return <article key={k}><strong>{assunto(k)}</strong><p>{q}</p><p>Você marcou “{op[p.respostas[k]]??'Ainda não sei'}”. A resposta é “{op[c]}”.</p><p>{exp}</p>
 <label>O que dificultou a resposta?<select disabled={ocupado} value={p.causas?.[k]||''} onChange={e=>salvar({...p,causas:{...p.causas,[k]:e.target.value}})}>
 <option value="">Escolha uma causa</option>{['Interpretação','Cálculo','Distração','Conhecimento'].map(c=><option key={c}>{c}</option>)}</select></label></article>
 })}
 </details>
 <Grafico p={p} temas={temas}/>
 </>
}

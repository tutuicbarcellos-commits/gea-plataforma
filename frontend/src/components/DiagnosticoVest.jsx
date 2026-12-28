import {useState} from 'react';
import {banco,ids,assunto,acerto} from './questoesVest.js';
export default function DiagnosticoVest({perfil,provas,aplicar,ocupado}){
 const temas=perfil.exames.flatMap(k=>provas[k].temas);
 const [sessao,set]=useState(null);
 const iniciar=lista=>set({lista,r:{}});
 const r=sessao?.r??perfil.tentativas?.[0]?.r??perfil.respostas??{};
 const lista=sessao?.lista??Object.keys(r).filter(k=>banco[k]&&temas.includes(assunto(k)));
 const k=lista.find(x=>acerto(x,r)===null);
 const certos=lista.filter(x=>acerto(x,r)).length;
 const alvo=Math.ceil(lista.length*perfil.meta/100);
 if(k){
  const [q,op]=banco[k];
  const pos=lista.indexOf(k);
  return <fieldset key={k}><legend>Questão {pos+1} de {lista.length} · {assunto(k)} · {['Básica','Básica','Intermediária','Intermediária','Desafio'][ids(assunto(k)).indexOf(k)]}</legend>
   <progress value={pos} max={lista.length} aria-label="Questões respondidas"/>
   <h3 aria-live="polite">{q}</h3>
   {[...op,'Ainda não sei'].map((o,i)=><button key={o} onClick={()=>set({lista,r:{...r,[k]:i}})}>{o}</button>)}
   {pos>0&&<button onClick={()=>{const anterior={...r};delete anterior[lista[pos-1]];set({lista,r:anterior})}}>Voltar uma questão</button>}
   <button onClick={()=>set(null)}>Cancelar diagnóstico</button>
  </fieldset>;
 }
 return <>
 {!!lista.length&&<>
 <p role="status">{certos} de {lista.length} acertos · {certos>=alvo?'Meta atingida':`Para atingir a meta de ${perfil.meta}%, acerte pelo menos ${alvo}.`} Sem equivalência com a nota oficial.</p>
 <details><summary>Conferir respostas e explicações</summary>
 {lista.map(x=>{
  const [q,op,c,exp]=banco[x];
  return <article key={x}><h4>{assunto(x)} · {acerto(x,r)?'Acertou':'Revisar'}</h4><p>{q}</p><p>Você marcou “{op[r[x]]??'Ainda não sei'}”.</p><strong>Resposta correta — {op[c]}</strong><p>{exp}</p></article>
 })}
 </details></>}
 {sessao?<><button className="vp-cta" disabled={ocupado} onClick={async()=>{if(await aplicar(r))set(null)}}>Aplicar resultado ao plano</button>
 <button disabled={ocupado} onClick={()=>set(null)}>Descartar resultado</button></>:<>
 <p>Teste rápido de {temas.length} questões ou diagnóstico completo por prova. Questões autorais. Termine antes de sair da página.</p>
 <button onClick={()=>iniciar(temas)}>{lista.length?'Refazer diagnóstico':'Fazer diagnóstico'}</button>
 {perfil.exames.map(e=><button key={e} onClick={()=>iniciar(provas[e].temas.flatMap(ids))}>{provas[e].nome} · 30 questões</button>)}
 {temas.some(t=>ids(t).some(x=>acerto(x,perfil.respostas)===false))&&<button onClick={()=>iniciar(temas.flatMap(ids).filter(x=>acerto(x,perfil.respostas)===false))}>Refazer meus erros</button>}
 </>}
 </>;
}

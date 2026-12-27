import {useState} from 'react';
import {buscarCatalogo} from './catalogo.js';
import {gerar} from './motorLocal.js';

export function filtrarAulas(termo,disciplina,ano,grade,etapa){
 return buscarCatalogo(termo,disciplina,ano,grade).filter(a=> etapa!=='Assistir' || a.video);
}
function Aula({a,etapa}){
 const [marcada,set]=useState('');
 const [pergunta,certa,outra,motivo]=gerar(a,0,0,3);
 const opcoes=[certa,outra];
 if(pergunta.length%2)opcoes.reverse();
 return <details><summary style={{cursor:'pointer',padding:'10px 0'}}><strong>{a.titulo}</strong> · {a.disciplina}</summary>
 {etapa!=='Testar'&&<><p>{a.conceito}</p><p><b>Exemplo</b> · {a.exemplo}</p></>}
 {a.video&&<a href={'https://www.youtube.com/watch?v='+a.video} target="_blank" rel="noopener noreferrer">Assistir à videoaula de {a.titulo}</a>}
 <p>{pergunta}</p><div className="est-acoes">{opcoes.map((v,i)=><button type="button" key={i} aria-pressed={marcada===v} onClick={()=>set(v)}>{v}</button>)}</div>
 {marcada&&<p role="status"><strong>{marcada===certa?'Acertou!':'Revise sua escolha.'}</strong> {motivo} Resposta correta: {certa}.</p>}
 </details>
}
export default function AcervoLocal({lista,etapa}){
 const [tudo,expandir]=useState(false);
 if(!lista.length)return null;
 return <section aria-label="Aulas complementares"><h3>Aulas complementares · {lista.length}</h3>
 <small>Abra um tema para estudar e praticar. A atividade rápida não entra no histórico.</small>
 {lista.slice(0,tudo?undefined:4).map(a=><Aula key={a.titulo} a={a} etapa={etapa}/>)}
 {lista.length>4&&<button onClick={()=>expandir(!tudo)}>{tudo?'Mostrar menos':'Ver todas as aulas'}</button>}
 </section>
}

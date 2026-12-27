import {useState} from 'react';
import {aulas} from './aulas.js';
import {normalizar,compativel,gerar} from './motorLocal.js';

const extras=[
 ['Biologia','Fotossíntese',['fotossintese','plantas','clorofila'],'Nos cloroplastos, a energia da luz permite produzir açúcares a partir de gás carbônico e água. O processo libera oxigênio.','Ao receber luz, uma folha pode produzir açúcares e armazenar parte deles como amido.','De onde vem o carbono dos açúcares produzidos pela planta?','Do gás carbônico','Da água','O carbono vem do CO₂ absorvido pela folha. A água fornece hidrogênio e, ao ser quebrada, libera oxigênio.'],
 ['História','Guerra Fria',['eua e urss','mundo bipolar'],'Após a Segunda Guerra Mundial, Estados Unidos e União Soviética disputaram influência econômica, política e militar. As duas potências evitaram uma guerra direta entre si, mas apoiaram lados opostos em conflitos regionais.','A corrida espacial foi uma forma de demonstrar capacidade científica e tecnológica.','O que a expressão Guerra Fria indica?','Ausência de guerra direta entre as duas superpotências','Ausência de qualquer conflito armado','Houve guerras como as da Coreia e do Vietnã. A rivalidade entre as superpotências também envolveu uma corrida nuclear.'],
 ['Ciências da Natureza','Ciclo da água',['evaporação','condensação','chuva'],'A água evapora, o vapor se resfria e se condensa em gotículas. A precipitação devolve água à superfície.','Na parte externa de um copo gelado, o vapor de água do ar se condensa.','Como se chama a passagem de vapor para líquido?','Condensação','Evaporação','A evaporação é o caminho inverso, do líquido para o gás.'],
 ['Português','Verbos',['verbo','conjugação'],'Verbos podem expressar ação, estado ou fenômeno da natureza e variam em tempo, modo, número e pessoa.','Na frase “Ontem estudamos”, o contexto indica uma ação concluída no passado.','Qual verbo indica futuro?','Estudaremos','Estudávamos','A terminação -remos indica o futuro do presente na primeira pessoa do plural.']
].map(([disciplina,titulo,termos,conceito,exemplo,...q])=>({disciplina,titulo,termos,conceito,exemplo,questoes:[q]}));

function palavras(s){
 return normalizar(s).replace(/\b2o? grau/g,'segundo grau').replace(/\b1o? grau/g,'primeiro grau').split(' ').filter(t=>t.length>1&&!['da','de','do','das','dos','sobre','como','quero','estudar','aprender','resumo','exercicios','videoaula'].includes(t))
}
export function filtrarAulas(termo,disciplina,ano,grade,etapa){
 const busca=palavras(termo);
 if(termo.trim()&&!busca.length)return [];
 return [...aulas,...extras].filter(a=>{
  if(disciplina&&!compativel(a,disciplina))return false;
  if(ano&&!grade.some(g=>g.ano===ano&&compativel(a,g.disciplina)))return false;
  if(etapa==='Assistir'&&!a.video)return false;
  const indice=palavras([a.titulo,a.disciplina,...a.termos].join(' '));
  return busca.every(t=>indice.some(i=>i.startsWith(t)))
 })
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

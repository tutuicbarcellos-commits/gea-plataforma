import PerfilVest from "../components/PerfilVest.jsx";
import {useState} from 'react';
import {useSearchParams} from 'react-router-dom';
import {ExternalLink,GraduationCap} from 'lucide-react';
import {catalogoAulas} from '../components/estudos/catalogo.js';
import {usePageMeta} from '../hooks/usePageMeta.js';
import '../styles/vestibulares.css';

const provas={
 enem:{nome:'ENEM',fonte:'Provas e gabaritos do Inep',url:'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos',temas:['Interpretação de texto','Porcentagem','Redação do ENEM','Biomas brasileiros','Estatística','Globalização']},
 ufrgs:{nome:'UFRGS',fonte:'Portal do candidato da UFRGS',url:'https://portalcandidato.ufrgs.br/',temas:['Modernismo brasileiro','Genética','Estequiometria','Trigonometria','Guerra Fria','Leis de Newton']}
};
function Treino({aula}){
 const [n,mudar]=useState(0),[aberto,mostrar]=useState(false),[revisar,marcar]=useState([]);
 const lista=aula.cartoes;
 function avaliar(dificil){if(dificil)marcar([...revisar,n]);mostrar(false);mudar(n+1)}
 return <article className="vest-treino">
 <small>{aula.disciplina} · Revisão do Conecta</small><h2>{aula.titulo}</h2>
 {n<lista.length?<><p>Cartão {n+1} de {lista.length}</p><progress aria-label="Cartões concluídos" value={n} max={lista.length}/>
 <h3>{lista[n][0]}</h3>
 {aberto?<><p role="status">{lista[n][1]}</p><button onClick={()=>avaliar(false)}>Acertei</button> <button onClick={()=>avaliar(true)}>Quero revisar</button></>:<button className="vest-principal" onClick={()=>mostrar(true)}>Conferir resposta</button>}</>:<>
 <h3>Revisão concluída</h3><p>Você marcou {revisar.length} de {lista.length} cartões para revisar.</p>
 {revisar.map(i=><details key={i}><summary>{lista[i][0]}</summary><p>{lista[i][1]}</p></details>)}
 <button onClick={()=>{mudar(0);marcar([])}}>Refazer treino</button></>}
 <details key={n}><summary>Consultar a aula</summary><p>{aula.conceito}</p><p>{aula.exemplo}</p><p>{aula.aprofundar}</p></details>
 </article>
}
export default function Vestibulares(){
 usePageMeta({titulo:'Central de Vestibulares',descricao:'Revise conteúdos para o ENEM e a UFRGS.'});
 const [params,set]=useSearchParams();
 const id=params.get('prova')==='ufrgs'?'ufrgs':'enem',p=provas[id];
 const tema=p.temas.includes(params.get('tema'))?params.get('tema'):p.temas[0];
 const aula=catalogoAulas.find(a=>a.titulo===tema);
 return <div className="vest-gea">
 <header><GraduationCap size={40} aria-hidden="true"/><h1>Central de Vestibulares</h1>
 <p>Escolha uma prova e treine com os cartões do Conecta.</p>
 {Object.entries(provas).map(([k,v])=><button key={k} aria-pressed={id===k} onClick={()=>set({prova:k})}>{v.nome}</button>)}</header>
 <PerfilVest provas={provas} iniciar={(prova,tema)=>set({prova,tema})}/>
 <div className="vest-corpo"><section><h2>Temas para revisar</h2>
 {p.temas.map(t=><button key={t} aria-pressed={tema===t} onClick={()=>set({prova:id,tema:t})}>{t}</button>)}
 <a href={p.url} target="_blank" rel="noreferrer">{p.fonte} <ExternalLink size={15}/></a></section>
 {aula?.cartoes?.length?<Treino key={id+tema} aula={aula}/>:<p>Treino indisponível para este assunto.</p>}</div>
 <p>O resultado vale para o treino atual. Trocar de tema ou prova reinicia os cartões.</p></div>
}

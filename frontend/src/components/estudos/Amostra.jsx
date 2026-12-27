import {useState} from "react";
import {buscarAulaCatalogo,buscarCatalogo} from "./catalogo.js";
import {consultaSegura,contemDadoPessoal} from "./consultaSegura.js";
import FontesEstudo from "./FontesEstudo.jsx";
const temas=[
 ["Equação do segundo grau","Para resolver x² − 5x + 6 = 0, procure dois números com soma 5 e produto 6. São 2 e 3. Assim, (x − 2)(x − 3) = 0."],
 ["Fotossíntese","Com energia da luz, a planta usa água e gás carbônico para formar açúcares e libera oxigênio."],
 ["Guerra Fria","Após a Segunda Guerra Mundial, Estados Unidos e União Soviética disputaram influência política, militar e econômica."],
 ["Frações","Em 3/4, o 4 indica quatro partes iguais e o 3 indica quantas foram escolhidas."],
 ["Ciclo da água","A água evapora, o vapor se condensa em nuvens e a água retorna à superfície como precipitação."],
 ["Verbos","Em ‘nós estudamos’, o verbo estudar concorda com o sujeito nós."]
];
export default function Amostra({modal,filtros,ano,grade}){
 const [texto,set]=useState(""),[ver,mudar]=useState(false);
 const [termo,digitar]=useState(filtros.termo||""),[pesquisado,pesquisar]=useState(filtros.termo||"");
 const [selecionado,selecionar]=useState(null);
 const encontrados=pesquisado&&!consultaSegura(pesquisado)?[]:buscarCatalogo(pesquisado,filtros.disciplina||"",ano,grade);
 const aula=selecionado||(consultaSegura(pesquisado)?buscarAulaCatalogo(pesquisado,filtros.disciplina||"",ano,grade):null);
 const exercicio=["praticar","erros"].includes(modal);
 return <article><small>Prévia interativa · Dados de exemplo</small>
 {modal==="biblioteca"?<><label>Meu resumo<textarea value={texto} onChange={e=>{set(e.target.value);mudar(false)}} placeholder="Escreva com suas palavras…"/></label><button className="button" disabled={!texto.trim()} onClick={()=>mudar(true)}>Pré-visualizar</button>{ver&&<p>Resumo para o {ano<=9?ano+"º ano":ano-9+"º do Ensino Médio"} · Sem publicação<br/>{texto}</p>}</>:
 exercicio?<><h3>Quanto é 1/2 + 1/4?</h3>{modal==="erros"&&<p>Resposta anterior de exemplo: 2/6</p>}{["2/6","3/4","2/4"].map(v=><button className="button" key={v} onClick={()=>set(v)}>{v}</button>)}{texto&&<p role="status">{texto==="3/4"?"Acertou!":"Tente outra vez."} Para somar, use partes de mesmo tamanho. Metade equivale a dois quartos. Assim, 2/4 + 1/4 = 3/4.</p>}</>:
 ["acervo","explorar"].includes(modal)?<>
 <form onSubmit={e=>{e.preventDefault();if(!consultaSegura(termo)&&termo.trim())return;selecionar(null);pesquisar(termo.trim())}}>
 <label>Pesquisar qualquer assunto<input type="search" value={termo} maxLength={100} onChange={e=>digitar(e.target.value)} placeholder="Ex.: movimento uniforme, genética, juros compostos"/></label>
 <button className="button" disabled={!!termo.trim()&&!consultaSegura(termo)}>Pesquisar</button>
 {contemDadoPessoal(termo)&&<p role="alert">Escreva apenas o assunto escolar, sem dados pessoais ou links.</p>}
 </form>
 {aula?<><h3>{aula.titulo}</h3><p>{aula.conceito}</p><h4>Exemplo resolvido</h4><p>{aula.exemplo}</p><details><summary>Confira se entendeu</summary><p>{aula.cartoes[0][0]}</p><details><summary>Ver resposta</summary><p>{aula.cartoes[0][1]}</p></details></details></>:pesquisado?<p role="status">Este assunto ainda não está no acervo interno.</p>:null}
 {encontrados.length>0&&<details open={!aula}><summary>{pesquisado?"Temas relacionados":"Explorar temas"}</summary>{encontrados.map(item=><button key={item.titulo} className="button" onClick={()=>selecionar(item)}>{item.titulo}</button>)}</details>}
 {consultaSegura(pesquisado)&&<FontesEstudo termo={pesquisado} disciplina={filtros.disciplina}/>}
 <p>Entre na Central para consultar videoaulas e salvar seu progresso. A prévia não envia buscas para serviços externos.</p>
 </>:
 modal==="cartao"?<><h3>Qual é o papel da luz na fotossíntese?</h3><button className="button" onClick={()=>mudar(!ver)}>{ver?"Voltar à pergunta":"Virar cartão"}</button>{ver&&<p>{temas[1][1]}</p>}</>:
 <><p>Entre na Central para acessar seus dados e usar esta ferramenta.</p><a href="/estudos">Entrar na Central</a></>}
 </article>
}

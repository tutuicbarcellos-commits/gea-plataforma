import {useState} from "react";
const temas=[
 ["Equação do segundo grau","Para resolver x² − 5x + 6 = 0, procure dois números com soma 5 e produto 6. São 2 e 3. Assim, (x − 2)(x − 3) = 0."],
 ["Fotossíntese","Com energia da luz, a planta usa água e gás carbônico para formar açúcares e libera oxigênio."],
 ["Guerra Fria","Após a Segunda Guerra Mundial, Estados Unidos e União Soviética disputaram influência política, militar e econômica."],
 ["Frações","Em 3/4, o 4 indica quatro partes iguais e o 3 indica quantas foram escolhidas."],
 ["Ciclo da água","A água evapora, o vapor se condensa em nuvens e a água retorna à superfície como precipitação."],
 ["Verbos","Em ‘nós estudamos’, o verbo estudar concorda com o sujeito nós."]
];
const normal=t=>t.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase();
export default function Amostra({modal,filtros,ano}){
 const [texto,set]=useState(""),[ver,mudar]=useState(false);
 const termo=filtros.termo||"";
 const tema=temas.find(([t])=>termo && normal(t).includes(normal(termo)));
 const exercicio=["praticar","erros"].includes(modal);
 return <article><small>Prévia interativa · Dados de exemplo</small>
 {modal==="explorar"?<>{temas.map(([nome,info])=><details key={nome}><summary>{nome}</summary><p>{info}</p></details>)}</>:modal==="biblioteca"?<><label>Meu resumo<textarea value={texto} onChange={e=>{set(e.target.value);mudar(false)}} placeholder="Escreva com suas palavras…"/></label><button className="button" disabled={!texto.trim()} onClick={()=>mudar(true)}>Pré-visualizar</button>{ver&&<p>Resumo para o {ano<=9?ano+"º ano":ano-9+"º do Ensino Médio"} · Sem publicação<br/>{texto}</p>}</>:
 exercicio?<><h3>Quanto é 1/2 + 1/4?</h3>{modal==="erros"&&<p>Resposta anterior de exemplo: 2/6</p>}{["2/6","3/4","2/4"].map(v=><button className="button" key={v} onClick={()=>set(v)}>{v}</button>)}{texto&&<p role="status">{texto==="3/4"?"Acertou!":"Tente outra vez."} Para somar, use partes de mesmo tamanho. Metade equivale a dois quartos. Assim, 2/4 + 1/4 = 3/4.</p>}</>:
 modal==="acervo"?<><h3>{termo||filtros.disciplina||"Acervo"}</h3><p>{tema?.[1]||"Na prévia, pesquise um dos temas sugeridos abaixo da busca."}</p></>:
 modal==="cartao"?<><h3>Qual é o papel da luz na fotossíntese?</h3><button className="button" onClick={()=>mudar(!ver)}>{ver?"Voltar à pergunta":"Virar cartão"}</button>{ver&&<p>{temas[1][1]}</p>}</>:
 <><p>Entre na Central para acessar seus dados e usar esta ferramenta.</p><a href="/estudos">Entrar na Central</a></>}
 </article>
}

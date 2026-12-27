import Canais from "./Canais.jsx";
import { Plano, Notas, Monitoria } from "./Apoio.jsx";
import { Favoritos } from "./Pesquisa.jsx";
import Erros from "./Erros.jsx";
import Biblioteca from "./Biblioteca.jsx";
import { Desempenho } from "./Trilha.jsx";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Bell,
  BookOpen,
  CalendarDays,
  ChevronRight,
  GraduationCap, Layers, ChartColumn, Route, FileText, ClipboardCheck, CalendarCheck, GalleryVerticalEnd,
  Play,
  RotateCcw,
  Search,
  Target,
  Timer,
} from "lucide-react";
import { useSupabaseQuery } from "../../hooks/useSupabaseQuery.js";
import { supabase } from "../../lib/supabase.js";
import { Agenda, Foco, Janela } from "./Ferramentas.jsx";
import "../../styles/dashboard-estudos.css";
import {MemoryRouter} from "react-router-dom";
import Sidebar from "../Sidebar.jsx";
import AtividadeEstudo from "../AtividadeEstudo.jsx";
import "../../styles/inicio-painel.css";
import "../../styles/navegacao-conecta.css";
import "./Central.css";
import Livros from "./Livros.jsx";
import { consultaSegura } from "./consultaSegura.js";
const Amostra = lazy(() => import("./Amostra.jsx"));

const Motor = lazy(() => import("./MotorEstudos.jsx"));
const materias = Object.entries({
  Matemática: "calculadora",
  Português: "aberto",
  Física: "atomo",
  Química: "frasco",
  Biologia: "dna",
  História: "templo",
  Geografia: "globo",
  Inglês: "idioma",
  Literatura: "literatura",
  "Produção Textual": "caneta",
  Filosofia: "cerebro",
  Sociologia: "grupo",
  "Ensino Religioso": "saber",
  Artes: "paleta",
  "Educação Física": "tenis",
  "Ciências da Natureza": "microscopio",
});
const atalhos = [
  ["disciplinas", "Minhas disciplinas", "livros"],
  ["biblioteca", "Biblioteca colaborativa", "pasta"],
  ["tarefa", "Meu planejamento", "calendario"],
  ["cartao", "Flashcards e revisões", "fichas"],
  ["praticar", "Exercícios e simulados", "prancheta"],
  ["desempenho", "Meu desempenho", "alvo"],
];
const titulos = Object.fromEntries(atalhos.map(([id, nome]) => [id, nome]));
Object.assign(titulos, {
  ajuda: "Aluno Ajuda Aluno",
  erros: "Meus erros",
  meta: "Metas de estudo",
  foco: "Modo foco",
  avisos: "Lembretes de estudo",
  acervo: "Pesquisa no acervo",
});
const hojeBrasilia = () =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(
    new Date(),
  );
const dataCurta = (data) =>
  new Intl.DateTimeFormat("pt-BR", { day: "numeric", month: "short" }).format(
    new Date(data + "T12:00:00"),
  );
function Arte({ nome, classe = "" }) {
  return (
    <img
      className={"ce-arte " + classe}
      alt=""
      width="96"
      height="96"
      loading="lazy"
      src={"/estudos/" + nome + ".webp"}
    />
  );
}

export default function Dashboard({
  aluno,
  ano,
  nome,
  grade,
  rotulo,
  editar,
  admin,
  demonstracao = false,
}) {
  const params = new URLSearchParams(window.location.search);
  const entrada = demonstracao ? "" : params.get("abrir");
  const [modal, abrir] = useState(() =>
    [
      "erros",
      "biblioteca",
      "acervo",
      "cartao",
      "tarefa",
      "meta",
      "praticar",
      "desempenho",
      "foco",
    ].includes(entrada)
      ? entrada
      : "",
  );
  const [termo, digitar] = useState("");
  const [historico, memorizar] = useState([]);
  const [filtros, filtrar] = useState(() => ({
    etapa: params.get("etapa") === "Revisar" ? "Revisar" : "",
    disciplina: params.get("disciplina") || "",
    termo: params.get("termo") || "",
    externa: !!params.get("termo"),
  }));
  const [versao, atualizar] = useState(0);
  const [aviso, informar] = useState("");
  const [ocupado, ocupar] = useState(false);
  const [hoje, mudarDia] = useState(hojeBrasilia);
  const trava = useRef(false);
  useEffect(() => {
    const t = setInterval(() => mudarDia(hojeBrasilia()), 60000);
    return () => clearInterval(t);
  }, []);
  const agenda = useSupabaseQuery(
    () => demonstracao ? Promise.resolve({data:[]}) :
      supabase
        .from("estudos_agenda")
        .select("*")
        .eq("aluno", aluno)
        .eq("ano", ano)
        .order("data")
        .order("id")
        .limit(240),
    [aluno, ano, versao],
  );
  const resumo = useSupabaseQuery(
    () => demonstracao ? Promise.resolve({data:{recente:{assunto:"Equação do segundo grau",disciplina:"Matemática"},assunto_total:4,assunto_concluidas:2}}) : supabase.rpc("estudos_resumo", { p_ano: ano }),
    [aluno, ano, versao],
  );
  const dados = resumo.data || {};
  const recente = dados.recente;
  const itens = agenda.data || [];
  const metas = itens.filter((i) => i.tipo === "meta");
  const tarefas = itens.filter((i) => i.tipo === "tarefa");
  const cartoes = itens.filter((i) => i.tipo === "cartao");
  const dia = tarefas.filter((i) => i.data === hoje);
  const revisoes = cartoes.filter((i) => i.data <= hoje);
  const disciplinas = materias.filter(([d]) =>
    grade.some((i) => i.ano === ano && i.disciplina === d),
  );
  const progresso = metas.length
    ? Math.round((100 * metas.filter((i) => i.concluido).length) / metas.length)
    : 0;
  const [todas, expandir] = useState(false);
  const gradeRef = useRef(null);
  const atualiza = () => atualizar((v) => v + 1);
  function janela(id) {
    informar("");
    abrir(id);
  }
  function buscar(novos = {}) {
    if (consultaSegura(novos.termo))
      memorizar((lista) =>
        [novos.termo, ...lista.filter((t) => t !== novos.termo)].slice(0, 6),
      );
    filtrar(novos);
    janela("acervo");
    window.scrollTo(0, 0);
  }
  function atalho(id) {
    if (id === "disciplinas") {
      gradeRef.current.focus();
      gradeRef.current.scrollIntoView({ block: "center" });
    } else if (id === "praticar") janela("praticar");
    else janela(id);
  }
  async function salvar(acao) {
    if (trava.current) return false;
    trava.current = true;
    ocupar(true);
    informar("");
    try {
      const { error } = await acao();
      if (error) throw error;
      atualiza();
      informar("Alteração salva.");
      return true;
    } catch (e) {
      informar(
        e.code === "P0001"
          ? e.message
          : "Não foi possível salvar. Confira a conexão e tente novamente.",
      );
      return false;
    } finally {
      ocupar(false);
      trava.current = false;
    }
  }
  const ajudaCarga = agenda.loading
    ? "Carregando…"
    : agenda.error
      ? "Agenda indisponível."
      : "";
  function retomar() {
    if (recente)
      buscar({
        ano: recente.ano,
        disciplina: recente.disciplina,
        termo: recente.assunto,
        diario: recente.estado === "em andamento",
      });
    else buscar();
  }
  if (!demonstracao && modal === "acervo")
    return (
      <section className="ce-dashboard pagina-acervo">
        <button
          className="button"
          onClick={() => {
            janela("");
            atualiza();
          }}
        >
          ← Voltar à Central de Estudos
        </button>
        <h1>Pesquisa no acervo</h1>
        <Suspense fallback={<p>Carregando acervo…</p>}>
          <Motor
            aluno={aluno}
            anoPerfil={ano}
            grade={grade}
            rotulo={rotulo}
            inicial={filtros}
            historico={historico}
            registrarBusca={(texto) =>
              consultaSegura(texto) && memorizar((lista) =>
                [texto, ...lista.filter((t) => t !== texto)].slice(0, 6),
              )
            }
          />
        </Suspense>
      </section>
    );
  return (
    <div className="ce-dashboard">
      {demonstracao && <header className="topbar cx-bar">
        <form className="topbar-search" role="search" onSubmit={e=>{e.preventDefault();buscar({termo:termo.trim()})}}>
          <Search size={19}/><input aria-label="Buscar conteúdos" type="search" maxLength={80} value={termo} onChange={e=>digitar(e.target.value)} placeholder="Buscar conteúdos, exercícios e materiais"/>
        </form>
        <button aria-label="Abrir lembretes" onClick={()=>janela("avisos")}><Bell/></button>
        <a className="topbar-profile" href="/estudos"><span className="topbar-avatar">G</span><span>Gea Conecta</span></a>
      </header>}
      <div className="cx-layout">
        <div className="cx-primary">
          <section className="cx-banner">
            <Livros/>
            <h1><BookOpen/>Central de Estudos</h1>
            <p>Acesse conteúdos, exercícios e revisões<br/> para aprender, praticar e evoluir.</p>
            <div>
              <button onClick={()=>demonstracao?janela("explorar"):buscar()}><Play/>Começar a estudar</button>
              <button onClick={()=>atalho("disciplinas")}><Layers/>Minhas disciplinas</button>
            </div>
          </section>
          <nav className="cx-six" aria-label="Ferramentas de estudo">
            {[
              ["Exercícios",ClipboardCheck,()=>demonstracao?janela("praticar"):buscar({etapa:"Praticar"})],
              ["Resumos",FileText,()=>janela("biblioteca")],
              ["Flashcards",GalleryVerticalEnd,()=>janela("cartao")],
              ["Trilhas",Route,()=>demonstracao?janela("explorar"):buscar({etapa:"Aprender"})],
              ["Planejamento",CalendarCheck,()=>janela("tarefa")],
              ["Simulados",ChartColumn,()=>demonstracao?janela("praticar"):buscar({etapa:"Testar"})],
            ].map(([label,Icon,action])=><button key={label} onClick={action}><Icon/><span>{label}<ChevronRight/></span></button>)}
          </nav>
          <section className="inicio-painel cx-subjects" ref={gradeRef} tabIndex={-1}>
            <header><h2><BookOpen/>Minhas disciplinas</h2>
              <button onClick={()=>disciplinas.length>10?expandir(!todas):editar()} aria-expanded={disciplinas.length>10?todas:undefined}>{todas?"Mostrar menos":disciplinas.length+" disciplinas"}<ChevronRight size={16}/></button>
            </header>
            <div>{disciplinas.slice(0,todas?undefined:10).map(([d,arte])=><button key={d} onClick={()=>buscar({disciplina:d})}><Arte nome={arte}/>{d}</button>)}</div>
          </section>
        </div>
        <aside className="cx-stats">
          <section className="inicio-painel">
            <h2><Target/>Meu progresso</h2>
            <div className="inicio-meta"><strong style={{"--progresso":progresso+"%"}}><span>{progresso}%</span></strong>
              <div><strong>Metas de estudo</strong><p>{metas.filter(m=>m.concluido).length} de {metas.length} concluídas</p><button className="cx-link" onClick={()=>janela("meta")}>Ver metas</button></div>
            </div>
          </section>
          <AtividadeEstudo aluno={demonstracao?null:aluno} abrirMetas={()=>janela("meta")}/>
        </aside>
      </div>
      <section className="inicio-painel cx-extra">
        <h2>Olá, {nome?.trim().split(/\s+/)[0] || "estudante"}!</h2>
        <button onClick={editar} aria-label={"Alterar ano escolar: "+rotulo(ano)}><GraduationCap/>{rotulo(ano)}</button>
        <button onClick={retomar}>{recente?.assunto || "Sua primeira sessão"}</button>
        <button onClick={()=>janela("erros")}>Meus erros</button>
        <button onClick={()=>janela("biblioteca")}>Compartilhar resumo</button>
        <button onClick={()=>janela("desempenho")}>Meu desempenho</button>
        <button onClick={()=>janela("ajuda")}>Aluno Ajuda Aluno</button>
        <button onClick={()=>janela("avisos")}><Bell/>Lembretes</button>
      </section>
      <div className="ce-grade cx-bottom">
        <section className="ce-painel ce-revisoes">
          <header>
            <RotateCcw />
            <h2>Próximas revisões</h2>
          </header>
          {cartoes.slice(0, 3).map((i) => (
            <div className="ce-linha" key={i.id}>
              <Arte
                nome={
                  materias.find(([d]) => d === i.disciplina)?.[1] || "fichas"
                }
              />
              <span>{i.titulo}</span>
              <small>{i.data <= hoje ? "Disponível" : dataCurta(i.data)}</small>
            </div>
          ))}
          {!cartoes.length && (
            <p>
              {ajudaCarga ||
                "Crie seu primeiro flashcard para programar uma revisão."}
            </p>
          )}
          <button className="ce-link" onClick={() => janela("cartao")}>
            Ver todas as revisões <ChevronRight size={15} />
          </button>
        </section>
        <section className="ce-painel ce-hoje">
          <header>
            <CalendarDays />
            <h2>Plano de hoje</h2>
            <small>{dataCurta(hoje)}</small>
          </header>
          {dia.slice(0, 3).map((i) => (
            <label className="ce-linha" key={i.id}>
              <input
                type="checkbox"
                checked={i.concluido}
                disabled={ocupado}
                onChange={() =>
                  salvar(() =>
                    supabase
                      .from("estudos_agenda")
                      .update({ concluido: !i.concluido })
                      .eq("id", i.id)
                      .select("id")
                      .single(),
                  )
                }
              />
              {i.titulo}
            </label>
          ))}
          {!dia.length && (
            <p>{ajudaCarga || "Escolha uma tarefa para o seu dia."}</p>
          )}
          <button className="ce-link" onClick={() => janela("tarefa")}>
            Ver planejamento completo <ChevronRight size={15} />
          </button>
        </section>
        <section className="ce-painel ce-tempo">
          <Arte nome="relogio" />
          <header>
            <Timer />
            <h2>Modo foco</h2>
          </header>
          <p>Estude com pausas programadas.</p>
          <button className="ce-iniciar" onClick={() => janela("foco")}>
            <Play size={14} />
            Iniciar sessão
          </button>
        </section>
      </div>
      {(agenda.error || resumo.error) && (
        <p role="alert">
          Falha ao carregar o painel.{" "}
          <button onClick={atualiza}>Tentar novamente</button>
        </p>
      )}
      {!modal && aviso && <p role="status">{aviso}</p>}
      {demonstracao && modal && modal !== "foco" ? <Janela titulo={titulos[modal] || "Explorar"} fechar={()=>abrir("")}><Suspense fallback={<p role="status">Carregando…</p>}><Amostra key={modal} modal={modal} filtros={filtros} ano={ano} grade={grade} /></Suspense></Janela> : modal && (
        <Janela
          key={modal}
          titulo={titulos[modal]}
          fechar={() => {
            abrir("");
            informar("");
            atualiza();
          }}
        >
          {["tarefa", "meta", "cartao"].includes(modal) && (
            <Agenda
              tipo={modal}
              itens={itens.filter((i) => i.tipo === modal)}
              ano={ano}
              disciplinas={disciplinas.map((d) => d[0])}
              hoje={hoje}
              salvar={salvar}
              ocupado={ocupado}
            />
          )}
          {modal === "ajuda" && (
            <Monitoria
              {...{ ano, admin, versao, salvar, ocupado }}
              disciplinas={disciplinas.map((d) => d[0])}
            />
          )}
          {modal === "tarefa" && (
            <Plano
              {...{ ano, aluno, hoje, salvar, ocupado }}
              disciplinas={disciplinas.map((d) => d[0])}
            />
          )}
          {modal === "desempenho" && <Notas />}
          {modal === "erros" && <Erros aluno={aluno} buscar={buscar} />}
          {modal === "biblioteca" && admin && <Canais/>}
          {modal === "biblioteca" && (
            <Biblioteca
              aluno={aluno}
              ano={ano}
              disciplinas={disciplinas.map((d) => d[0])}
              admin={admin}
              salvar={salvar}
              ocupado={ocupado}
              versao={versao}
              acervo={() => buscar()}
            />
          )}
          {modal === "praticar" && (
            <div className="ce-escolha">
              <p>
                Escolha uma etapa para ver as atividades disponíveis para seu
                ano.
              </p>
              <button onClick={() => buscar({ etapa: "Praticar" })}>
                Resolver exercícios
              </button>
              <button onClick={() => buscar({ etapa: "Testar" })}>
                Consultar testes e simulados
              </button>
            </div>
          )}
          {modal === "foco" && <Foco />}

          {modal === "desempenho" && <Favoritos />}
          {modal === "desempenho" && (
            <Desempenho aluno={aluno} retomar={buscar} />
          )}
          {modal === "desempenho" &&
            (resumo.error || agenda.error ? (
              <p>Indicadores indisponíveis.</p>
            ) : resumo.loading || agenda.loading ? (
              <p>Carregando…</p>
            ) : (
              <dl className="ce-numeros">
                {Object.entries({
                  "Sessões concluídas": dados.concluidas,
                  "Minutos em sessões concluídas": dados.minutos,
                  "Revisões de flashcards": cartoes.reduce(
                    (s, i) => s + i.revisoes,
                    0,
                  ),
                  "Metas concluídas": metas.filter((i) => i.concluido).length,
                }).map(([k, v]) => (
                  <div key={k}>
                    <dt>{k}</dt>
                    <dd>{v}</dd>
                  </div>
                ))}
              </dl>
            ))}
          {modal === "avisos" && (
            <>
              <p>
                {ajudaCarga ||
                  revisoes.length +
                    " revisões disponíveis · " +
                    dia.filter((i) => !i.concluido).length +
                    " tarefas para hoje"}
              </p>
              <button onClick={() => janela("cartao")}>Abrir revisões</button>
              <button onClick={() => janela("tarefa")}>
                Abrir planejamento
              </button>
            </>
          )}
          {aviso && <p role="status">{aviso}</p>}
        </Janela>
      )}
    </div>
  );
}

export function PreviaCentral(){
 const [ano,trocar]=useState(11);
 const [aberto,exibir]=useState(false);
 const rotulo=n=>n<10?n+"º ano":n-9+"ª série EM";
 const grade=materias.filter(([d])=>ano>=10?d!=="Ciências da Natureza":!["Física","Química","Biologia","Literatura","Produção Textual","Sociologia"].includes(d)).map(([disciplina])=>({ano,disciplina}));
 return <MemoryRouter initialEntries={["/estudos"]}><div className="app-shell cx-demo" onClickCapture={e=>{
 const a=e.target.closest(".app-sidebar a");
 if(a){e.preventDefault();window.location.assign(a.href)}
}}><Sidebar/><div className="app-main"><main className="site-main">
 <Dashboard key={ano} demonstracao nome="Ana" ano={ano} grade={grade} rotulo={rotulo} editar={()=>exibir(true)}/>
 {aberto&&<Janela titulo="Ano escolar" fechar={()=>exibir(false)}><article>{[6,7,8,9,10,11,12].map(n=><button key={n} className="button" onClick={()=>{trocar(n);exibir(false)}}>{rotulo(n)}</button>)}</article></Janela>}<small>Prévia com dados de exemplo · <a href="/estudos">Entrar na Central</a></small></main></div></div></MemoryRouter>
}

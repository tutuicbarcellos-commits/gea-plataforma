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
  GraduationCap,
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
function Barra({ valor, rotulo }) {
  return (
    <div className="ce-barra">
      <progress max="100" value={valor} aria-label={rotulo} />
      <span>{valor}%</span>
    </div>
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
}) {
  const params = new URLSearchParams(window.location.search);
  const entrada = params.get("abrir");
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
    () =>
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
    () => supabase.rpc("estudos_resumo", { p_ano: ano }),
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
  const pesquisa = useRef(null);
  const gradeRef = useRef(null);
  const atualiza = () => atualizar((v) => v + 1);
  function janela(id) {
    informar("");
    abrir(id);
  }
  function buscar(novos = {}) {
    if (novos.termo)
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
  if (modal === "acervo")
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
              memorizar((lista) =>
                [texto, ...lista.filter((t) => t !== texto)].slice(0, 6),
              )
            }
          />
        </Suspense>
      </section>
    );
  return (
    <div className="ce-dashboard">
      <header className="ce-cab">
        <Arte nome="aberto" />
        <div>
          <h1>Conecta Estudos</h1>
          <p>Seu espaço para aprender, praticar, revisar e evoluir.</p>
        </div>
        <button
          aria-label="Abrir lembretes de estudo"
          onClick={() => janela("avisos")}
        >
          <Bell size={19} />
        </button>
      </header>
      <div className="ce-intro">
        <section className="ce-hero">
          <img
            className="ce-mesa"
            src="/estudos/mesa.webp"
            alt=""
            fetchPriority="high"
          />
          <button
            className="ce-ano"
            onClick={editar}
            aria-label={"Alterar ano escolar: " + rotulo(ano)}
          >
            <GraduationCap size={19} />
            {ano < 10 ? ano + "º ano" : ano - 9 + "ª série EM"}
          </button>
          <div className="ce-saudacao">
            <h2>
              Olá, <mark>{nome?.trim().split(/\s+/)[0] || "estudante"}!</mark>
            </h2>
            <p>
              Pesquise por assunto. A busca consulta YouTube e Wikipédia. Não
              inclua dados pessoais.
            </p>
            <form
              role="search"
              onSubmit={(e) => {
                e.preventDefault();
                buscar({ termo: termo.trim(), externa: true });
              }}
            >
              <button aria-label="Pesquisar no acervo">
                <Search size={19} />
              </button>
              <input
                ref={pesquisa}
                aria-label="O que você quer aprender hoje?"
                type="search"
                maxLength={100}
                value={termo}
                onChange={(e) => digitar(e.target.value)}
                placeholder="O que você quer aprender hoje?"
              />
            </form>
          </div>
        </section>
        <section className="ce-continuar">
          <h2>
            <Play size={17} /> Continue estudando
          </h2>
          <Arte
            nome={
              materias.find(([d]) => d === recente?.disciplina)?.[1] || "dna"
            }
          />
          <div className="ce-recente">
            <strong>
              {resumo.loading
                ? "Carregando…"
                : resumo.error
                  ? "Histórico indisponível"
                  : recente?.assunto || "Sua primeira sessão"}
            </strong>
            <small>
              {recente?.disciplina || "Escolha um assunto para começar."}
            </small>
            {recente && (
              <>
                <Barra
                  valor={Math.round(
                    (100 * dados.assunto_concluidas) /
                      Math.max(1, dados.assunto_total),
                  )}
                  rotulo="Sessões do assunto concluídas"
                />
                <small>das sessões concluídas</small>
              </>
            )}
          </div>
          <button onClick={retomar}>
            <Play size={15} />
            {recente ? "Retomar estudo" : "Começar a estudar"}
          </button>
        </section>
      </div>
      <nav className="ce-atalhos" aria-label="Ferramentas de estudo">
        {atalhos.map(([id, titulo, arte]) => (
          <button
            key={id}
            className={"ce-tile ce-" + id}
            onClick={() => atalho(id)}
          >
            <Arte nome={arte} />
            <span>{titulo}</span>
            <ChevronRight className="ce-seta" size={19} />
          </button>
        ))}
      </nav>
      <div className="est-acoes">
        <button className="button" onClick={() => janela("erros")}>
          Meus erros
        </button>{" "}
        <button className="button" onClick={() => janela("biblioteca")}>
          Compartilhar resumo
        </button>{" "}
        <button className="button" onClick={() => janela("ajuda")}>
          Aluno Ajuda Aluno
        </button>
      </div>
      <div className="ce-grade">
        <section className="ce-painel ce-materias" ref={gradeRef} tabIndex="-1">
          <header>
            <BookOpen />
            <h2>Minhas disciplinas</h2>
            <small>{disciplinas.length} disciplinas</small>
          </header>
          <div>
            {disciplinas.map(([d, arte]) => (
              <button key={d} onClick={() => buscar({ disciplina: d })}>
                <Arte nome={arte} />
                <span>{d}</span>
              </button>
            ))}
          </div>
        </section>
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
        <section className="ce-painel ce-meta">
          <Arte nome="foguete" />
          <header>
            <Target />
            <h2>Metas de estudo</h2>
          </header>
          <p>
            {ajudaCarga ||
              (metas.length
                ? metas.filter((i) => !i.concluido).length + " em andamento"
                : "Defina seu próximo objetivo.")}
          </p>
          {metas.length > 0 && (
            <Barra valor={progresso} rotulo="Metas concluídas" />
          )}
          <button className="ce-link" onClick={() => janela("meta")}>
            Minhas metas <ArrowRight size={14} />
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
      {modal && (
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

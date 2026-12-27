import Banco from "./Banco.jsx";
import Pesquisa from "./Pesquisa.jsx";
import FontesEstudo from "./FontesEstudo.jsx";
import Trilha from "./Trilha.jsx";
import { buscarAulaCatalogo, buscarCatalogo } from "./catalogo.js";
import { consultaSegura, contemDadoPessoal } from "./consultaSegura.js";
import { compativel, intencao } from "./motorLocal.js";
import { useEffect, useRef, useState } from "react";
import { BookOpen, ExternalLink, Search } from "lucide-react";
import { supabase } from "../../lib/supabase.js";
import { useSupabaseQuery } from "../../hooks/useSupabaseQuery.js";
import Fracoes from "./Fracoes.jsx";
import Movimento from "./Movimento.jsx";
import Leitura from "./Leitura.jsx";
import Diario from "./Diario.jsx";
import "../../styles/motor-estudos.css";

const etapas = ["Aprender", "Assistir", "Praticar", "Revisar", "Testar"];
const tamanhoPagina = 12;

export default function MotorEstudos({
  aluno,
  anoPerfil,
  grade,
  rotulo,
  inicial = {},
  historico = [],
  registrarBusca,
}) {
  const [ano, setAno] = useState(inicial.ano ?? anoPerfil);
  const [disciplina, setDisciplina] = useState(inicial.disciplina || "");
  const [etapa, setEtapa] = useState(
    inicial.etapa || intencao(inicial.termo || ""),
  );
  const [termo, setTermo] = useState(inicial.termo || "");
  const [externa, confirmar] = useState(
    consultaSegura(inicial.termo || "") ? inicial.termo.trim() : "",
  );
  const [consulta, setConsulta] = useState(consultaSegura(inicial.termo || "") ? inicial.termo.trim() : "");
  const [pagina, setPagina] = useState(0);
  const [versao, setVersao] = useState(0);
  const [recarregar, setRecarregar] = useState(0);
  const [aberto, setAberto] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState("");

  const cache = useRef(new Map());
  const campo = useRef(null);
  useEffect(() => {
    if (inicial.diario)
      document.querySelector(".est-diario")?.scrollIntoView({ block: "start" });
  }, [inicial.diario]);
  const anos = [...new Set(grade.map((item) => item.ano))].sort(
    (a, b) => a - b,
  );
  const disciplinas = [
    ...new Set(
      grade
        .filter((item) => !ano || item.ano === ano)
        .map((item) => item.disciplina),
    ),
  ];
  const anoAssunto =
    ano ||
    (grade.some((i) => i.ano === anoPerfil && i.disciplina === disciplina)
      ? anoPerfil
      : grade.find((i) => i.disciplina === disciplina)?.ano);

  useEffect(() => {
    const timer = setTimeout(() => {
      setConsulta(consultaSegura(termo) ? termo.trim() : "");
      setPagina(0);
    }, 250);
    return () => clearTimeout(timer);
  }, [termo]);

  const temaValido = consultaSegura(termo);
  const correspondencias = temaValido ? buscarCatalogo(termo, disciplina, ano, grade) : [];
  const aula = temaValido ? buscarAulaCatalogo(termo, disciplina, ano, grade) : null;
  const materiaDaSerie =
    aula &&
    grade.find(
      (i) => i.ano === (ano || anoPerfil) && compativel(aula, i.disciplina),
    )?.disciplina;
  const opcoes = buscarCatalogo("", disciplina, ano, grade);
  const assunto = consulta;
  function trocarEtapa(nome) {
    setEtapa(nome);
    setPagina(0);
    setAberto(null);
  }
  const resultados = useSupabaseQuery(
    async (sinal) => {
      const chave = JSON.stringify([ano, disciplina, etapa, assunto, pagina]);
      const anterior = cache.current.get(chave);
      if (anterior && anterior.vence > Date.now()) return anterior.resposta;
      const consultaAcervo = supabase.rpc("estudos_buscar_acervo", {
        p_ano: ano,
        p_disciplina: disciplina,
        p_etapa: etapa,
        p_termo: assunto,
        p_pagina: pagina,
      });
      const resposta = await (consultaAcervo.abortSignal?.(sinal) ??
        consultaAcervo);
      if (!sinal.aborted && !resposta.error) {
        if (cache.current.size >= 32)
          cache.current.delete(cache.current.keys().next().value);
        cache.current.set(chave, { resposta, vence: Date.now() + 120000 });
      }
      return resposta;
    },
    [ano, disciplina, etapa, assunto, pagina, recarregar],
  );
  const buscando = resultados.loading || (temaValido ? termo.trim() : "") !== consulta;
  // A origem do material pode vir de registros antigos; não basta remover a API.
  // O último resultado é reservado à paginação e não deve entrar nesta página.
  const materiaisVisiveis = (resultados.data || []).slice(0, tamanhoPagina).filter(item =>
    !/wikip[eé]dia|wikimedia|wikidata/i.test([item.fonte, item.url].join(" ")),
  );

  function pesquisar(item) {
    setAno(item.ano);
    setDisciplina(item.disciplina);
    setTermo(item.assunto);
    confirmar(consultaSegura(item.assunto) ? item.assunto.trim() : "");
    setEtapa("");
    setPagina(0);
    setAberto(null);
    campo.current?.focus();
  }

  async function registrar(estado, assunto, materia, anoRegistro = anoAssunto) {
    if (!consultaSegura(assunto)) return;
    setOcupado(true);
    setAviso("");
    try {
      const { error } = await supabase
        .from("estudos_sessoes")
        .insert({ ano: anoRegistro, disciplina: materia, assunto, estado });
      if (error) throw error;
      setVersao((v) => v + 1);
      setAviso(
        estado === "salvo"
          ? "Assunto salvo em Meu espaço de estudo."
          : "Sessão iniciada. Use Meu espaço de estudo para anotar e concluir.",
      );
    } catch (erro) {
      const duplicado =
        estado === "salvo"
          ? "Esse assunto já está salvo."
          : "Conclua sua sessão em andamento para iniciar outra.";
      setAviso(
        erro.code === "23505"
          ? duplicado
          : erro.message?.includes("Limite de sessões")
            ? "Você atingiu o limite de registros por hora. Tente mais tarde."
            : "Não foi possível registrar o assunto. Tente novamente.",
      );
    } finally {
      setOcupado(false);
    }
  }

  return (
    <div className="est-motor">
      <section className="est-busca" aria-labelledby="est-busca-titulo">
        <BookOpen aria-hidden="true" size={32} />
        <h2 id="est-busca-titulo">O que você quer estudar?</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!temaValido) return;
            if (!etapa) trocarEtapa(intencao(termo));
            confirmar(termo.trim());
            registrarBusca?.(termo.trim());
            setConsulta(termo.trim());
            setPagina(0);
            document.getElementById("est-resultados")?.focus();
          }}
        >
          <label className="est-pesquisa">
            <Search aria-hidden="true" size={20} />
            <span className="visually-hidden">Pesquisar assunto no acervo</span>
            <input
              ref={campo}
              type="search"
              maxLength={100}
              placeholder="Pesquise um assunto"
              value={termo}
              onChange={(e) => {
                setTermo(e.target.value);
                confirmar("");
                setAberto(null);
              }}
            />
          </label>
          <button disabled={!temaValido}>
            Pesquisar materiais
          </button>
          <small> Pesquise por assunto ou escreva sua dúvida.</small>
        </form>
        {historico.some(consultaSegura) && (
          <div className="est-acoes">
            <span>Buscas recentes</span>
            {historico.filter(consultaSegura).map((t) => (
              <button
                key={t}
                onClick={() => {
                  confirmar(t);
                  setTermo(t);
                  setPagina(0);
                  setAberto(null);
                }}
              >
                {t}
              </button>
            ))}
          </div>
        )}
        <div className="est-filtros">
          <label>
            Ano para consulta
            <select
              value={ano}
              onChange={(e) => {
                setAno(Number(e.target.value));
                setDisciplina("");
                setPagina(0);
                setAberto(null);
              }}
            >
              <option value={0}>Todos os anos</option>
              {anos.map((n) => (
                <option key={n} value={n}>
                  {rotulo(n)}
                </option>
              ))}
            </select>
          </label>
          <label>
            Disciplina
            <select
              value={disciplina}
              onChange={(e) => {
                setDisciplina(e.target.value);
                setPagina(0);
                setAberto(null);
              }}
            >
              <option value="">Todas as disciplinas</option>
              {disciplinas.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label>
            Etapa
            <select
              value={etapa}
              onChange={(e) => {
                trocarEtapa(e.target.value);
              }}
            >
              <option value="">Todas as etapas</option>
              {etapas.map((e) => (
                <option key={e}>{e}</option>
              ))}
            </select>
          </label>
        </div>
      </section>
      <small>
        Ao confirmar a pesquisa, a Central consulta videoaulas do YouTube. Escreva somente o assunto escolar.
      </small>
      {contemDadoPessoal(termo) && <p role="alert">Remova dados pessoais ou links da busca e tente novamente.</p>}
      <div id="est-resultados" tabIndex={-1}>
        {(correspondencias.length > 1 || (!aula && correspondencias.length > 0)) && <div className="est-acoes" aria-label="Temas relacionados">{correspondencias.filter(item=>item!==aula).slice(0,5).map(item=><button key={item.titulo} onClick={()=>{setTermo(item.titulo);confirmar(item.titulo);setConsulta(item.titulo);setPagina(0);}}>{item.titulo}</button>)}</div>}
        {aula ? (
          <Trilha
            key={aula.titulo + ano}
            aula={aula}
            ano={ano || anoPerfil}
            disciplinaRegistro={materiaDaSerie}
            materiaAgenda={
              grade.find(
                (i) => i.ano === anoPerfil && compativel(aula, i.disciplina),
              )?.disciplina
            }
            anoPerfil={anoPerfil}
            etapa={etapa}
            etapas={etapas}
            trocar={trocarEtapa}
            buscarVideos={externa !== termo.trim() ? () => { setTermo(aula.titulo); setConsulta(aula.titulo); confirmar(aula.titulo); registrarBusca?.(aula.titulo); setPagina(0); } : undefined}
          />
        ) : (
          opcoes.length > 0 && (
            <details open={!termo.trim()}>
              <summary>Explorar trilhas disponíveis</summary>
              <section className="trilha-local">
                <h3>
                  {termo.trim()
                    ? "Outros temas com trilha completa"
                    : "Escolha uma trilha"}
                </h3>
                <nav>
                  {opcoes.map((item) => (
                    <button
                      key={item.titulo}
                      onClick={() => {
                        confirmar(item.titulo);
                        setTermo(item.titulo);
                        setPagina(0);
                        setAberto(null);
                        registrarBusca?.(item.titulo);
                      }}
                    >
                      {item.titulo}
                    </button>
                  ))}
                </nav>
              </section>
            </details>
          )
        )}
        <Banco
          ano={ano || anoPerfil}
          disciplina={disciplina}
          termo={consulta}
        />
        {externa.length >= 2 &&
          externa === termo.trim() &&
          consultaSegura(externa) && (
            <Pesquisa
              key={externa + ano + disciplina}
              termo={externa}
              ano={ano}
              anoPerfil={anoPerfil}
              disciplina={disciplina}
              materias={grade
                .filter((x) => x.ano === anoPerfil)
                .map((x) => x.disciplina)}
              sugerida={
                grade.find(
                  (x) =>
                    x.ano === anoPerfil &&
                    (x.disciplina === disciplina ||
                      x.disciplina === materiaDaSerie),
                )?.disciplina
              }
            />
          )}
      </div>
      <div className="est-colunas">
        <section className="card est-acervo" aria-labelledby="extras">
          <h2 id="extras">Materiais do acervo escolar</h2>

          {aula && materiaDaSerie && !disciplina && (
            <div className="est-acoes">
              <button
                disabled={ocupado}
                onClick={() =>
                  registrar(
                    "salvo",
                    aula.titulo,
                    materiaDaSerie,
                    ano || anoPerfil,
                  )
                }
              >
                Salvar assunto
              </button>
              <button
                disabled={ocupado}
                onClick={() =>
                  registrar(
                    "em andamento",
                    aula.titulo,
                    materiaDaSerie,
                    ano || anoPerfil,
                  )
                }
              >
                Iniciar sessão
              </button>
            </div>
          )}
          {buscando ? (
            <p role="status">Pesquisando materiais…</p>
          ) : resultados.error ? (
            <p role="alert">
              Não foi possível pesquisar.{" "}
              <button onClick={() => setRecarregar((v) => v + 1)}>
                Tentar novamente
              </button>
            </p>
          ) : (
            <>
              {!aula && !materiaisVisiveis.length && (
                <p>Ainda não há material interno para essa seleção. Consulte as videoaulas e os portais educacionais, ou ajuste os filtros.</p>
              )}
              <ul className="est-lista">
                {materiaisVisiveis.map((item) => (
                  <li key={item.id}>
                    <small>
                      {item.etapa} · {item.disciplina} · {rotulo(item.ano)}
                    </small>
                    <h3>{item.titulo}</h3>
                    <p>
                      {item.assunto} · {item.fonte}
                    </p>
                    <div className="est-acoes">
                      {item.url && (
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Abrir na fonte{" "}
                          <ExternalLink size={14} aria-label="em outra aba" />
                        </a>
                      )}
                      {(item.ferramenta || item.leitura) && (
                        <button
                          aria-expanded={aberto === item.id}
                          onClick={() =>
                            setAberto(aberto === item.id ? null : item.id)
                          }
                        >
                          {aberto === item.id
                            ? "Fechar"
                            : item.leitura
                              ? "Ler material"
                              : "Abrir laboratório"}
                        </button>
                      )}
                      <button
                        disabled={ocupado}
                        onClick={() =>
                          registrar(
                            "em andamento",
                            item.assunto,
                            item.disciplina,
                            item.ano,
                          )
                        }
                      >
                        Estudar agora
                      </button>
                      <button
                        disabled={ocupado}
                        onClick={() =>
                          registrar(
                            "salvo",
                            item.assunto,
                            item.disciplina,
                            item.ano,
                          )
                        }
                      >
                        Salvar assunto
                      </button>
                    </div>
                    {aberto === item.id && item.ferramenta === "fracoes" && (
                      <Fracoes />
                    )}
                    {aberto === item.id && item.ferramenta === "movimento" && (
                      <Movimento />
                    )}
                    {aberto === item.id && item.leitura && (
                      <Leitura id={item.id} />
                    )}
                  </li>
                ))}
              </ul>
              <div className="est-acoes">
                {pagina > 0 && (
                  <button onClick={() => setPagina(pagina - 1)}>
                    Página anterior
                  </button>
                )}
                {resultados.data?.length > tamanhoPagina && (
                  <button onClick={() => setPagina(pagina + 1)}>
                    Próxima página
                  </button>
                )}
              </div>
            </>
          )}
          {temaValido && (
            <>
              {temaValido && (
                <FontesEstudo
                  termo={aula?.titulo || termo.trim()}
                  disciplina={disciplina || aula?.disciplina}
                  serie={ano ? rotulo(ano) : null}
                />
              )}
              {disciplina ? (
                <div className="est-acoes">
                  <small>
                    Registrar em {rotulo(anoAssunto)} · {disciplina}
                  </small>
                  <button
                    disabled={ocupado}
                    onClick={() => registrar("salvo", termo.trim(), disciplina)}
                  >
                    Salvar “{termo.trim()}” para depois
                  </button>
                  <button
                    disabled={ocupado}
                    onClick={() =>
                      registrar("em andamento", termo.trim(), disciplina)
                    }
                  >
                    Estudar esse assunto
                  </button>
                </div>
              ) : (
                <p>
                  Para registrar seu próprio assunto, selecione uma disciplina.
                </p>
              )}
            </>
          )}
          {(ano || disciplina || etapa || termo) ? <button type="button" onClick={()=>{setAno(0);setDisciplina("");setEtapa("");setTermo("");setConsulta("");confirmar("");setPagina(0);setAberto(null);campo.current?.focus();}}>Limpar busca e filtros</button> : null}
          <p role="status">{aviso}</p>
        </section>
        <Diario
          aluno={aluno}
          versao={versao}
          renovar={() => setVersao((v) => v + 1)}
          pesquisar={pesquisar}
        />
      </div>
    </div>
  );
}

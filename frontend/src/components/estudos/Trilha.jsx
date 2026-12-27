import { useState, useEffect, useRef } from "react";
import { gerar } from "./motorLocal.js";
import { supabase } from "../../lib/supabase.js";
import { useSupabaseQuery } from "../../hooks/useSupabaseQuery.js";

const leituras = {
  Probabilidade: [
    "OBMEP • Probabilidade condicional",
    "https://portaldaobmep.impa.br/index.php/modulo/ver?modulo=47",
  ],
  Trigonometria: [
    "OBMEP • Razões trigonométricas e leis dos senos e cossenos",
    "https://portaldaobmep.impa.br/index.php/modulo/ver?modulo=18&tipo=7",
  ],
  "Leis de Newton": [
    "PhET • Simulador de forças e movimento (inglês)",
    "https://phet.colorado.edu/en/simulations/forces-and-motion-basics?locale=en",
  ],
  Genética: [
    "NHGRI • Alelos (inglês)",
    "https://www.genome.gov/genetics-glossary/Allele",
  ],
  "Simple past": [
    "British Council • Simple past e past continuous",
    "https://learnenglish.britishcouncil.org/free-resources/grammar/a1-a2/past-continuous-past-simple",
  ],
};

export function Evolucao({ data }) {
  const dataBR = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Sao_Paulo",
  });
  const porSemana = new Map();
  let certas = 0,
    total = 0;
  for (const item of data) {
    const dia = new Date(dataBR.format(new Date(item.criado)) + "T00:00:00Z");
    dia.setUTCDate(dia.getUTCDate() - ((dia.getUTCDay() + 6) % 7));
    const inicio = dia.toISOString().slice(0, 10);
    const semana = porSemana.get(inicio) || { acertos: 0, total: 0 };
    semana.acertos += item.acertos;
    semana.total += item.total;
    certas += item.acertos;
    total += item.total;
    porSemana.set(inicio, semana);
  }
  if (!total) return null;
  return (
    <figure style={{ margin: "1rem 0" }}>
      <figcaption>
        <strong>Evolução semanal</strong>
        <br />
        {certas} acertos em {total} questões (
        {Math.round((100 * certas) / total)}%) · {total - certas} erros
      </figcaption>
      <small>
        Semanas com atividade no histórico exibido, a partir de segunda-feira.
      </small>
      {[...porSemana]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([inicio, s]) => {
          const legenda = "Semana de " + inicio.split("-").reverse().join("/");
          return (
            <div key={inicio} style={{ marginTop: 12 }}>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  justifyContent: "space-between",
                  gap: 6,
                }}
              >
                <span>{legenda}</span>
                <strong>
                  {s.acertos}/{s.total} ·{" "}
                  {Math.round((100 * s.acertos) / s.total)}%
                </strong>
              </div>
              <meter
                aria-label={legenda}
                max={s.total}
                min={0}
                value={s.acertos}
                style={{ width: "100%", height: 18 }}
              />
            </div>
          );
        })}
    </figure>
  );
}

export function Desempenho({ aluno, retomar }) {
  const { data, loading, error } = useSupabaseQuery(
    () =>
      supabase
        .from("estudos_resultados")
        .select("assunto,acertos,total,criado,disciplina,tipo")
        .eq("aluno", aluno)
        .order("criado", { ascending: false })
        .limit(100),
    [aluno],
  );
  if (loading) return <p>Consultando atividades…</p>;
  if (error) return <p>Histórico indisponível. Confira a migração 0012.</p>;
  const resumo = new Map();
  for (const item of data) {
    const chave = JSON.stringify([item.disciplina, item.assunto]);
    const soma = resumo.get(chave) || { assunto: item.assunto, disciplina: item.disciplina, certas: 0, total: 0 };
    soma.certas += item.acertos;
    soma.total += item.total;
    resumo.set(chave, soma);
  }
  return (
    <section>
      <h3>Últimas 100 atividades</h3>
      <Evolucao data={data} />
      {!data.length && (
        <p>Conclua uma prática ou um teste para ver seus acertos.</p>
      )}
      {data.length > 0 && (
        <details>
          <summary>Histórico por data</summary>
          <ol>
            {data.map((item, i) => (
              <li key={i}>
                {new Date(item.criado).toLocaleDateString("pt-BR")} ·{" "}
                {item.disciplina} · {item.assunto} ·{" "}
                {item.tipo === "teste" ? "Simulado" : "Prática"} ·{" "}
                {item.acertos}/{item.total}
              </li>
            ))}
          </ol>
        </details>
      )}
      {Array.from(resumo, ([chave, { assunto, disciplina, certas, total }]) => (
        <p key={chave}>
          <strong>{assunto}</strong> · {disciplina} · {certas}/{total} acertos (
          {Math.round((100 * certas) / total)}%){" "}
          <progress
            aria-label={"Acertos em " + assunto + " · " + disciplina}
            max={total}
            value={certas}
          />
          <button
            onClick={() =>
              retomar({
                termo: assunto,
                disciplina,
                etapa: certas / total < 0.7 ? "Aprender" : "Testar",
              })
            }
          >
            {certas / total < 0.7 ? "Rever exemplos" : "Novo teste"}
          </button>
        </p>
      ))}
    </section>
  );
}

function Atividade({ aula, teste, ano }) {
  const [simples, simplificar] = useState(false);
  const [atual, ir] = useState(0);
  const [fonte, redimensionar] = useState(100);
  const leitura = simples
    ? { fontSize: fonte + "%", lineHeight: 1.75, letterSpacing: "0.02em" }
    : undefined;
  const ajuste = (
    <div>
      <label>
        <input
          type="checkbox"
          checked={simples}
          onChange={(e) => simplificar(e.target.checked)}
        />{" "}
        Estudo simplificado (uma questão por vez)
      </label>
      {simples && (
        <label>
          Tamanho da letra{" "}
          <select
            value={fonte}
            onChange={(e) => redimensionar(Number(e.target.value))}
          >
            {[100, 125, 150, 175, 200].map((n) => (
              <option key={n} value={n}>
                {n}%
              </option>
            ))}
          </select>
        </label>
      )}
    </div>
  );
  const [quantidade, quantificar] = useState(aula.questoes ? Math.min(aula.questoes.length, 3) : 3);
  const [nivel, graduar] = useState(ano >= 10 ? 1 : 0);
  const [minutos, ajustar] = useState(0);
  const [prazo, marcar] = useState(0);
  const [segundos, contar] = useState(0);
  const [lista, definir] = useState([]);
  const [respostas, responder] = useState({});
  const [fim, finalizar] = useState(false);
  const [aviso, avisar] = useState("");
  const trava = useRef(false);
  const acertos = lista.filter(
    ({ dados }, i) => dados[1] === respostas[i],
  ).length;
  const completo =
    lista.length > 0 && Object.keys(respostas).length === lista.length;
  function iniciar() {
    const base = 2 + Math.floor(Math.random() * 8);
    const perguntas = Array.from({ length: quantidade }, (_, i) => {
      const dados = gerar(aula, i, nivel, base);
      const opcoes = dados.slice(1, 3);
      if (Math.random() < 0.5) opcoes.reverse();
      return { dados, opcoes };
    });
    contar(minutos * 60);
    marcar(minutos ? Date.now() + minutos * 60000 : 0);
    ir(0);
    definir(perguntas);
    responder({});
    finalizar(false);
    avisar("");
  }
  async function concluir() {
    if (trava.current) return;
    trava.current = true;
    finalizar(true);
    avisar("Salvando…");
    try {
      const { error } = await supabase.from("estudos_resultados").insert({
        respostas: lista.map(
          ({ dados: [pergunta, certa, , motivo], opcoes }, i) => ({
            pergunta,
            certa,
            motivo,
            opcoes,
            escolha: respostas[i] ?? "",
          }),
        ),
        ano,
        assunto: aula.titulo,
        disciplina: aula.disciplina,
        acertos,
        total: lista.length,
        tipo: teste ? "teste" : "pratica",
      });
      if (error) throw error;
      avisar("Resultado salvo em Meu desempenho.");
    } catch {
      avisar(
        "Resultado disponível nesta tela. Não foi possível salvar no histórico.",
      );
    } finally {
      trava.current = false;
    }
  }
  useEffect(() => {
    if (!prazo || fim) return;
    const timer = setInterval(() => {
      const saldo = Math.max(0, Math.ceil((prazo - Date.now()) / 1000));
      contar(saldo);
      if (!saldo) concluir();
    }, 500);
    return () => clearInterval(timer);
  }, [prazo, fim, respostas]);
  if (!lista.length)
    return (
      <div className="ce-form">
        {ajuste}
        <small>Atividades autorais de prática. Para questões oficiais, acesse o banco de provas.</small>
        <label>
          Questões
          <select
            value={quantidade}
            onChange={(e) => quantificar(Number(e.target.value))}
          >
            {(aula.questoes ? Array.from({length: Math.min(aula.questoes.length, 10)}, (_, i) => i + 1) : [1, 3, 5, 10]).map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
        {!aula.questoes && (
          <label>
            Nível
            <select
              value={nivel}
              onChange={(e) => graduar(Number(e.target.value))}
            >
              <option value="0">Básico</option>
              <option value="1">Intermediário</option>
              <option value="2">Avançado</option>
            </select>
          </label>
        )}
        {teste && (
          <label>
            Tempo
            <select
              value={minutos}
              onChange={(e) => ajustar(Number(e.target.value))}
            >
              <option value={0}>Livre</option>
              <option value={5}>5 minutos</option>
              <option value={15}>15 minutos</option>
            </select>
          </label>
        )}
        <button onClick={iniciar}>
          {teste ? "Iniciar simulado" : "Começar prática"}
        </button>
      </div>
    );
  return (
    <>
      {ajuste}
      {simples && (
        <p aria-live="polite">
          Questão {atual + 1} de {lista.length} ·{" "}
          {Object.keys(respostas).length} respondidas
        </p>
      )}
      {prazo > 0 && !fim && (
        <p role="timer">
          {Math.floor(segundos / 60)} min {segundos % 60} s restantes
        </p>
      )}
      {lista.map(
        ({ dados: [pergunta, certa, , motivo], opcoes }, i) =>
          (!simples || atual === i) && (
            <fieldset key={i} style={leitura}>
              <legend style={simples ? { fontSize: "inherit" } : undefined}>
                {i + 1}. {pergunta}
              </legend>
              {opcoes.map((opcao) => (
                <label
                  key={opcao}
                  style={simples ? { fontSize: "inherit" } : undefined}
                >
                  <input
                    type="radio"
                    name={"item" + i}
                    checked={respostas[i] === opcao}
                    disabled={fim || (!teste && respostas[i] !== undefined)}
                    onChange={() => responder({ ...respostas, [i]: opcao })}
                  />{" "}
                  {opcao}
                </label>
              ))}
              {!teste && !respostas[i] && (
                <details>
                  <summary>Dica</summary>
                  {aula.conceito}
                </details>
              )}
              {(fim || (!teste && respostas[i])) && (
                <div role="status">
                  <p style={simples ? { fontSize: "inherit" } : undefined}>
                    Sua resposta: {respostas[i] ?? "Em branco"}
                    <br />
                    <strong>
                      {respostas[i] === certa
                        ? "Acertou!"
                        : "Resposta correta: " + certa}
                    </strong>
                  </p>
                  <strong>Como resolver</strong>
                  <br />
                  {motivo}
                </div>
              )}
            </fieldset>
          ),
      )}
      {simples && (
        <div className="est-acoes">
          <button disabled={!atual} onClick={() => ir(atual - 1)}>
            Anterior
          </button>
          <button
            disabled={atual === lista.length - 1}
            onClick={() => ir(atual + 1)}
          >
            Próxima
          </button>
          {!fim && !completo && atual === lista.length - 1 && (
            <button
              onClick={() =>
                ir(lista.findIndex((_, i) => respostas[i] === undefined))
              }
            >
              Ir à primeira pendente
            </button>
          )}
        </div>
      )}
      {!fim ? (
        <button disabled={!completo} onClick={concluir}>
          Concluir e ver nota
        </button>
      ) : (
        <div role="status">
          <h4>
            {acertos}/{lista.length} acertos ·{" "}
            {Math.round((acertos * 100) / lista.length)}%
          </h4>
          <p>
            {acertos === lista.length
              ? "Experimente o próximo nível ou outro assunto."
              : "Releia as explicações das questões que errou e pratique novamente."}
          </p>
          <p>{aviso}</p>
          <button disabled={trava.current} onClick={() => definir([])}>
            Tentar novamente
          </button>
        </div>
      )}
    </>
  );
}

function Cartao({ par, ano, disciplina }) {
  const [estado, mudar] = useState("");
  async function guardar() {
    mudar("Salvando…");
    try {
      const { error } = await supabase.from("estudos_agenda").insert({
        ano,
        disciplina,
        tipo: "cartao",
        titulo: par[0],
        resposta: par[1],
      });
      if (error) throw error;
      mudar("Adicionado à agenda");
    } catch {
      mudar("Falha ao salvar. Tentar novamente");
    }
  }
  return (
    <details>
      <summary>{par[0]}</summary>
      <p>{par[1]}</p>
      <button
        disabled={
          !disciplina ||
          estado === "Salvando…" ||
          estado === "Adicionado à agenda"
        }
        onClick={guardar}
      >
        {!disciplina
          ? "Disciplina fora da grade do perfil"
          : estado || "Adicionar às revisões"}
      </button>
    </details>
  );
}

export default function Trilha({
  aula,
  etapa,
  etapas,
  trocar,
  ano,
  materiaAgenda,
  disciplinaRegistro,
  anoPerfil,
  buscarVideos,
}) {
  const [indice, selecionar] = useState(0);
  useEffect(() => selecionar(0), [etapa]);
  const atual = etapa || etapas[indice];
  return (
    <article className="trilha-local">
      <small>{aula.disciplina} · Material autoral da Central</small>
      <h3>{aula.titulo}</h3>
      <nav aria-label="Etapas do assunto">
        {etapas.map((nome, i) => (
          <button
            key={nome}
            aria-pressed={nome === atual}
            onClick={() => (etapa ? trocar(nome) : selecionar(i))}
          >
            {nome}
          </button>
        ))}
      </nav>
      {atual === "Aprender" && (
        <>
          <p>{aula.conceito}</p>
          <h4>Exemplo resolvido</h4>
          <p>{aula.exemplo}</p>
          {aula.aprofundar && (
            <details open={ano >= 10}>
              <summary>Passo a passo</summary>
              <p>{aula.aprofundar}</p>
            </details>
          )}
          <details>
            <summary>Confira se entendeu</summary>
            <p>{aula.cartoes[0][0]}</p>
            <details>
              <summary>Ver resposta</summary>
              {aula.cartoes[0][1]}
            </details>
          </details>
        </>
      )}
      {atual === "Aprender" && leituras[aula.titulo] && (
        <p>
          <a
            href={leituras[aula.titulo][1]}
            target="_blank"
            rel="noopener noreferrer"
          >
            {leituras[aula.titulo][0]}
          </a>
        </p>
      )}
      {atual === "Assistir" && (
        <>
          <p>Escolha uma videoaula nos resultados de pesquisa e retorne para praticar.</p>
          {buscarVideos && <button onClick={buscarVideos}>Pesquisar videoaulas deste assunto</button>}
        </>
      )}
      {atual === "Revisar" && (
        <>
          <p>{aula.conceito}</p>
          {aula.cartoes.map((par) => (
            <Cartao
              key={par[0]}
              par={par}
              ano={anoPerfil}
              disciplina={materiaAgenda}
            />
          ))}
        </>
      )}
      {["Praticar", "Testar"].includes(atual) && (
        <Atividade
          key={atual}
          aula={{...aula, disciplina: disciplinaRegistro || aula.disciplina}}
          ano={ano}
          teste={atual === "Testar"}
        />
      )}
    </article>
  );
}

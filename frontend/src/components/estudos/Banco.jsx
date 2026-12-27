import { useRef, useState } from "react";
import { supabase } from "../../lib/supabase.js";
import { useSupabaseQuery } from "../../hooks/useSupabaseQuery.js";
import { provasOficiais } from "./FontesEstudo.jsx";
import { normalizar } from "./motorLocal.js";

function Questao({ item }) {
  const [escolha, marcar] = useState("");
  const [estado, situacao] = useState("");
  const trava = useRef(false);
  const { ano, assunto, disciplina, pergunta, opcoes, correta, motivo } = item;
  async function registrar() {
    if (!escolha || trava.current) return;
    trava.current = true;
    situacao("salvando");
    try {
      const { error } = await supabase.from("estudos_resultados").insert({
        ano,
        assunto,
        disciplina,
        tipo: "pratica",
        total: 1,
        acertos: Number(escolha === correta),
        respostas: [
          { pergunta, opcoes, certa: correta, motivo, escolha, id: item.id },
        ],
      });
      if (error) throw error;
      situacao("salvo");
    } catch {
      situacao("falha");
    } finally {
      trava.current = false;
    }
  }
  return (
    <article className="card">
      <small>
        {item.instituicao} · {item.ano_prova} · Questão {item.numero} ·{" "}
        {item.nivel}
      </small>
      <h4>{assunto}</h4>
      <fieldset disabled={!!estado}>
        <legend style={{ whiteSpace: "pre-wrap" }}>{pergunta}</legend>
        {opcoes.map((op) => (
          <label key={op} style={{ display: "block" }}>
            <input
              type="radio"
              name={item.id}
              checked={escolha === op}
              onChange={() => marcar(op)}
            />{" "}
            {op}
          </label>
        ))}
      </fieldset>
      {!estado ? (
        <button disabled={!escolha} onClick={registrar}>
          Conferir resposta
        </button>
      ) : (
        <>
          <p role="status">
            <strong>
              {escolha === correta
                ? "Acertou!"
                : "Resposta correta: " + correta}
            </strong>{" "}
            {motivo}
          </p>
          {estado === "salvando" ? (
            "Salvando…"
          ) : estado === "falha" ? (
            <p role="alert">
              Falha ao salvar.{" "}
              <button onClick={registrar}>Tentar salvar novamente</button>
            </p>
          ) : (
            <p>
              {escolha === correta
                ? "Resposta registrada."
                : "Registrado em Meus erros."}
            </p>
          )}
          {estado !== "salvando" && (
            <button
              onClick={() => {
                marcar("");
                situacao("");
              }}
            >
              Refazer questão
            </button>
          )}
        </>
      )}
      <p>
        <a href={item.fonte} target="_blank" rel="noreferrer">
          Fonte original
        </a>{" "}
        · {item.licenca}
      </p>
    </article>
  );
}

function Lote({ ano, disciplina, termo }) {
  const [pagina, ir] = useState(0);
  const { loading, error, data } = useSupabaseQuery(
    async (sinal) => {
      const termos = normalizar(termo)
        .split(" ")
        .filter(
          (t) =>
            t.length > 2 &&
            !["das", "dos", "sobre", "questoes", "exercicios"].includes(t),
        );
      let consulta = supabase.from("gea_questoes").select("*").eq("ano", ano);
      if (disciplina) consulta = consulta.eq("disciplina", disciplina);
      for (const palavra of termos)
        consulta = consulta.like("indice", "%" + palavra + "%");
      return await consulta
        .order("id")
        .range(pagina * 5, pagina * 5 + 5)
        .abortSignal(sinal);
    },
    [ano, disciplina, termo, pagina],
  );
  if (loading) return <p>Consultando questões…</p>;
  if (error)
    return <p>Não foi possível consultar o banco de questões agora. Use as fontes oficiais abaixo.</p>;
  return (
    <>
      {!data.length && <p>Nenhuma questão importada para estes filtros.</p>}
      {data.slice(0, 5).map((item) => (
        <Questao key={item.id} item={item} />
      ))}
      {pagina > 0 && <button onClick={() => ir(pagina - 1)}>Anterior</button>}
      {data.length > 5 && (
        <button onClick={() => ir(pagina + 1)}>Próximas questões</button>
      )}
    </>
  );
}
export default function Banco({ ano, disciplina, termo = "" }) {
  const [aberto, abrir] = useState(false);
  return (
    <section className="card">
      <button aria-expanded={aberto} onClick={() => abrir(!aberto)}>
        {aberto
          ? "Ocultar questões de provas"
          : "Praticar com questões de provas"}
      </button>
      {aberto && (<>
        <small>Questões oficiais só são exibidas após importação e conferência da fonte, do gabarito e da permissão de uso.</small>
        <Lote
          key={JSON.stringify([ano, disciplina, termo])}
          {...{ ano, disciplina, termo }}
        />
        <ul>{provasOficiais.map(p=><li key={p.url}><a href={p.url} target="_blank" rel="noopener noreferrer">{p.nome}</a></li>)}</ul>
      </>)}
    </section>
  );
}

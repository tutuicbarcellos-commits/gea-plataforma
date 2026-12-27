import { useState, useEffect } from "react";
import ConsultaExterna from "./ConsultaExterna.jsx";
import { supabase } from "../../lib/supabase.js";
import { useSupabaseQuery } from "../../hooks/useSupabaseQuery.js";
const ordens = {
  Recomendadas: (a, b) => b.score - a.score,
  "Mais vistas": (a, b) => b.views - a.views,
  Recentes: (a, b) => b.data.localeCompare(a.data),
  "Curtas primeiro": (a, b) => a.tempo - b.tempo,
  "Longas primeiro": (a, b) => b.tempo - a.tempo,
};
export function Favoritos() {
  const r = useSupabaseQuery(
    () =>
      supabase
        .from("gea_pessoal")
        .select("chave,valor")
        .like("chave", "video:%"),
    [],
  );
  return (
    <details>
      <summary>Videoaulas salvas</summary>
      {r.loading
        ? "Abrindo…"
        : r.error
          ? "Favoritos indisponíveis"
          : r.data.length
            ? r.data.map((i) => (
                <p key={i.chave}>
                  <a
                    target="_blank"
                    rel="noreferrer"
                    href={
                      "https://www.youtube.com/watch?v=" +
                      encodeURIComponent(i.chave.slice(6))
                    }
                  >
                    {String(i.valor?.titulo)}
                  </a>
                </p>
              ))
            : "Nenhum vídeo salvo."}
    </details>
  );
}
export default function Pesquisa({ termo, ano, materias, sugerida }) {
  const [videos, set] = useState([]),
    [aviso, msg] = useState("Consultando videoaulas…"),
    [ordem, ordenar] = useState("Recomendadas"),
    [ativo, abrir] = useState(""),
    [disc, s] = useState(sugerida || ""),
    [t, atualizar] = useState(0);
  useEffect(() => {
    const c = new AbortController();
    async function buscar() {
      try {
        const { data } = await supabase.auth.getSession();
        const r = await fetch("/api/videoaulas", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + data.session.access_token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ q: termo, ano }),
          signal: c.signal,
        });
        const json = await r.json();
        if (!c.signal.aborted) {
          set(Array.isArray(json) ? json : []);
          msg(
            r.ok && Array.isArray(json)
              ? json.length
                ? ""
                : "Nenhuma aula compatível encontrada."
              : json.erro || "Fonte indisponível.",
          );
        }
      } catch {
        if (!c.signal.aborted) msg("Videoaulas indisponíveis no momento.");
      }
    }
    buscar();
    return () => c.abort();
  }, [termo, ano, t]);
  async function guardar(v, agenda) {
    const r = agenda
      ? await supabase
          .from("estudos_agenda")
          .insert({
            tipo: "tarefa",
            titulo: "Assistir https://youtu.be/" + v.id + " · " + termo,
            ano,
            disciplina: disc,
          })
      : await supabase
          .from("gea_pessoal")
          .upsert({ chave: "video:" + v.id, valor: { titulo: v.titulo } });
    msg(
      r.error
        ? "Falha ao salvar."
        : agenda
          ? "Adicionado ao plano de hoje."
          : "Vídeo salvo em Meu desempenho.",
    );
  }
  return (
    <section className="card ce-fontes">
      <h3>Videoaulas sobre {termo}</h3>
      <p role="status">{aviso}</p>
      {!videos.length && aviso !== "Consultando videoaulas…" && (
        <button onClick={() => atualizar(t + 1)}>Consultar novamente</button>
      )}
      {!!videos.length && (
        <>
          <label>
            Ordenar{" "}
            <select value={ordem} onChange={(e) => ordenar(e.target.value)}>
              {Object.keys(ordens).map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            {" "}
            Disciplina para o plano{" "}
            <select value={disc} onChange={(e) => s(e.target.value)}>
              <option value="">Selecione</option>
              {materias.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <div className="ce-videos">
            {[...videos]
              .sort(ordens[ordem])
              .slice(0, 6)
              .map((v) => (
                <article key={v.id}>
                  {ativo === v.id ? (
                    <iframe
                      title={v.titulo}
                      allowFullScreen
                      src={"https://www.youtube-nocookie.com/embed/" + v.id}
                    />
                  ) : (
                    <button onClick={() => abrir(v.id)}>
                      <img
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        src={v.imagem}
                        alt=""
                      />
                      Assistir
                    </button>
                  )}
                  <h4>{v.titulo}</h4>
                  <p>
                    {v.canal} · {v.views.toLocaleString("pt-BR")} visualizações
                    · {Math.ceil(v.tempo / 60)} min ·{" "}
                    {new Date(v.data).toLocaleDateString("pt-BR")}
                  </p>
                  <button onClick={() => guardar(v, false)}>Favoritar</button>{" "}
                  <button disabled={!disc} onClick={() => guardar(v, true)}>
                    Adicionar ao plano
                  </button>
                </article>
              ))}
          </div>
        </>
      )}
      <ConsultaExterna termo={termo} />
    </section>
  );
}

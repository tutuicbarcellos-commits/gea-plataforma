import { useState, useEffect } from "react";
import { supabase } from "../../lib/supabase.js";
import { consultaSegura } from "./consultaSegura.js";
import { useSupabaseQuery } from "../../hooks/useSupabaseQuery.js";
const ordens = {
  Recomendadas: (a, b) => b.score - a.score,
  "Mais vistas": (a, b) => b.views - a.views,
  Recentes: (a, b) => (b.data || "").localeCompare(a.data || ""),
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
          : r.data?.length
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
export default function Pesquisa({ termo, ano, anoPerfil = ano, disciplina = "", materias = [], sugerida }) {
  const [videos, set] = useState([]),
    [aviso, msg] = useState("Consultando videoaulas…"),
    [ordem, ordenar] = useState("Mais vistas"),
    [ativo, abrir] = useState(""),
    [disc, s] = useState(sugerida || ""),
    [t, atualizar] = useState(0);
  const segura = consultaSegura(termo);
  useEffect(() => {
    if (!segura) return;
    const c = new AbortController();
    set([]); abrir(""); msg("Consultando videoaulas…");
    async function buscar() {
      try {
        const { data } = await supabase.auth.getSession();
        if (c.signal.aborted) return;
        if (!data.session?.access_token) {
          if (!c.signal.aborted) msg("Entre na Central para consultar videoaulas.");
          return;
        }
        const r = await fetch("/api/videoaulas", {
          method: "POST",
          headers: {
            Authorization: "Bearer " + data.session.access_token,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ q: termo, ano, ...(disciplina ? {disciplina} : {}) }),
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
  }, [termo, ano, disciplina, t, segura]);
  async function guardar(v, agenda) {
    if (!segura) return;
    let r;
    try { r = agenda
      ? await supabase
          .from("estudos_agenda")
          .insert({
            tipo: "tarefa",
            titulo: "Assistir https://youtu.be/" + v.id + " · " + termo,
            ano: anoPerfil,
            disciplina: disc,
          })
      : await supabase
          .from("gea_pessoal")
          .upsert({ chave: "video:" + v.id, valor: { titulo: v.titulo } });
    } catch { r = {error: true}; }
    msg(
      r.error
        ? "Falha ao salvar."
        : agenda
          ? "Adicionado ao plano de hoje."
          : "Vídeo salvo em Meu desempenho.",
    );
  }
  if (!segura) return <p role="alert">Pesquise somente o assunto escolar, sem dados pessoais ou links.</p>;
  return (
    <section className="card ce-fontes" aria-label="Videoaulas">
      <h3>Videoaulas sobre {termo}</h3>
      <small>Resultados filtrados por assunto. Visualizações indicam popularidade, não garantem qualidade.</small>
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
                      referrerPolicy="strict-origin-when-cross-origin"
                      src={"https://www.youtube-nocookie.com/embed/" + encodeURIComponent(v.id)}
                    />
                  ) : (
                    <button aria-label={"Assistir " + v.titulo} onClick={() => abrir(v.id)}>
                      {v.imagem && <img
                        loading="lazy"
                        referrerPolicy="no-referrer"
                        src={v.imagem}
                        alt=""
                      />}
                      Assistir
                    </button>
                  )}
                  <h4>{v.titulo}</h4>
                  <p>
                    {v.canal} · {Number(v.views || 0).toLocaleString("pt-BR")} visualizações
                    · {Math.ceil(v.tempo / 60)} min{v.data ? " · " + new Date(v.data).toLocaleDateString("pt-BR") : ""}
                  </p>
                  <a href={"https://www.youtube.com/watch?v="+encodeURIComponent(v.id)} target="_blank" rel="noopener noreferrer">Abrir no YouTube</a>{" "}
                  <button aria-label={"Favoritar " + v.titulo} onClick={() => guardar(v, false)}>Favoritar</button>{" "}
                  <button aria-label={"Adicionar " + v.titulo + " ao plano"} disabled={!disc} onClick={() => guardar(v, true)}>
                    Adicionar ao plano
                  </button>
                </article>
              ))}
          </div>
        </>
      )}
      {!videos.length && aviso !== "Consultando videoaulas…" && <p>Você pode usar os portais da seção Materiais do acervo escolar enquanto não há videoaulas disponíveis.</p>}
    </section>
  );
}

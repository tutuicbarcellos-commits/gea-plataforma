import { normalizar } from "./motorLocal.js";
import { useMemo, useState } from "react";
import { supabase } from "../../lib/supabase.js";
import { useSupabaseQuery } from "../../hooks/useSupabaseQuery.js";
const dia = new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" });
function Nota({ id }) {
  const [msg, set] = useState("");
  const r = useSupabaseQuery(async () => {
    const digest = await crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(id),
    );
    const chave =
      "erro:" +
      Array.from(new Uint8Array(digest), (x) =>
        x.toString(16).padStart(2, "0"),
      ).join("");
    const { data, error } = await supabase
      .from("gea_pessoal")
      .select("valor")
      .eq("chave", chave)
      .maybeSingle();
    return { data: { chave, nota: data?.valor?.nota || "" }, error };
  }, [id]);
  if (r.loading || r.error)
    return <p>{r.loading ? "Abrindo…" : "Anotação indisponível."}</p>;
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const nota = e.currentTarget.elements.nota.value;
        set("Salvando…");
        const { error } = await supabase
          .from("gea_pessoal")
          .upsert({ chave: r.data.chave, valor: { nota } });
        set(error ? "Falha ao salvar." : "Anotação salva.");
      }}
    >
      <label>
        Anotação privada
        <textarea name="nota" maxLength={2500} defaultValue={r.data.nota} />
      </label>
      <button disabled={msg === "Salvando…"}>Salvar anotação</button>
      <p role="status">{msg}</p>
    </form>
  );
}
function Rever({ q, buscar }) {
  const [nota, abrir] = useState(false);
  const [resp, set] = useState(""),
    [aviso, msg] = useState("");
  async function tentar(x) {
    set(x);
    msg("Salvando…");
    const { error } = await supabase
      .from("estudos_resultados")
      .insert({
        ano: q.ano,
        assunto: q.assunto,
        disciplina: q.disciplina,
        tipo: "pratica",
        total: 1,
        acertos: Number(x === q.certa),
        respostas: [{ ...q.item, escolha: x }],
      });
    msg(
      error
        ? "Não foi possível registrar a tentativa."
        : "Tentativa registrada.",
    );
  }
  return (
    <article className="card">
      <small>
        {q.disciplina} · {q.assunto} · {q.n} tentativa(s)
      </small>
      <h3>{q.item.pergunta}</h3>
      <p>
        {q.estado} · {q.acertos}/{q.n} acertos · Último erro em{" "}
        {q.dataErro.split("-").reverse().join("/")}
      </p>
      <details
        onToggle={(e) => {
          if (e.currentTarget.open) abrir(true);
        }}
      >
        <summary>Minhas anotações</summary>
        {nota && <Nota id={q.key} />}
      </details>
      <details>
        <summary>Entender meu erro</summary>
        <p>Sua última resposta incorreta: {q.erro || "Em branco"}</p>
        <p>Resposta correta: {q.certa}</p>
        <p>{q.item.motivo}</p>
      </details>
      <details>
        <summary>Refazer questão</summary>
        {q.item.opcoes.map((x) => (
          <button disabled={!!resp} key={x} onClick={() => tentar(x)}>
            {x}
          </button>
        ))}
        {resp && (
          <p role="status">
            {resp === q.certa ? "Acertou!" : "Resposta correta: " + q.certa}.{" "}
            {q.item.motivo} {aviso}
          </p>
        )}
      </details>
      <button onClick={() => buscar({ termo: q.assunto, etapa: "Assistir" })}>
        Revisar com vídeo
      </button>
    </article>
  );
}
export function agrupar(data) {
  const itens = new Map();
  for (const r of [...data].reverse())
    for (const item of r.respostas || []) {
      if (
        typeof item?.pergunta !== "string" ||
        !Array.isArray(item.opcoes) ||
        !item.opcoes.every((x) => typeof x === "string") ||
        typeof item.certa !== "string" ||
        typeof item.motivo !== "string" ||
        typeof item.escolha !== "string"
      )
        continue;
      const key = JSON.stringify([
        r.ano,
        r.disciplina,
        r.assunto,
        item.pergunta,
        item.certa,
      ]);
      const q = itens.get(key) || {
        ...r,
        item,
        key,
        certa: item.certa,
        n: 0,
        acertos: 0,
        dias: new Set(),
      };
      q.n++;
      if (item.escolha === item.certa) q.acertos++;
      if (item.escolha !== item.certa) {
        q.dataErro = dia.format(new Date(r.criado));
        q.erro = item.escolha;
        q.dias.clear();
        q.estado = "Precisa revisar";
      } else if (q.estado) {
        q.dias.add(
          new Date(r.criado).toLocaleDateString("pt-BR", {
            timeZone: "America/Sao_Paulo",
          }),
        );
        q.estado =
          q.dias.size >= 3
            ? "Superado"
            : q.dias.size === 2
              ? "Melhorando"
              : "Em revisão";
      }
      itens.set(key, q);
    }
  return [...itens.values()]
    .filter((q) => q.estado)
    .sort((a, b) => b.dataErro.localeCompare(a.dataErro));
}
export default function Erros({ aluno, buscar }) {
  const [f, set] = useState(""),
    [de, inicio] = useState(""),
    [ate, fim] = useState(""),
    [estado, status] = useState("");
  const r = useSupabaseQuery(
    () =>
      supabase
        .from("estudos_resultados")
        .select("*")
        .eq("aluno", aluno)
        .order("criado", { ascending: false })
        .limit(300),
    [aluno],
  );
  const erros = useMemo(() => agrupar(r.data || []), [r.data]);
  if (r.error || r.loading)
    return (
      <p>
        {r.loading ? "Carregando…" : "Não foi possível consultar o histórico."}
      </p>
    );
  const filtrados = erros.filter(
    (q) =>
      (!de || q.dataErro >= de) &&
      (!ate || q.dataErro <= ate) &&
      (!estado || estado === q.estado) &&
      normalizar(q.disciplina + " " + q.assunto).includes(normalizar(f)),
  );
  return (
    <div className="ce-form">
      <p>
        Últimas 300 atividades concluídas. As tentativas antigas que só
        guardavam a nota não têm resolução individual.
      </p>
      <input
        placeholder="Disciplina ou assunto"
        aria-label="Filtrar erros"
        value={f}
        onChange={(e) => set(e.target.value)}
      />
      <label>
        Último erro a partir de
        <input
          type="date"
          value={de}
          onChange={(e) => inicio(e.target.value)}
        />
      </label>
      <label>
        Até
        <input
          type="date"
          value={ate}
          min={de}
          onChange={(e) => fim(e.target.value)}
        />
      </label>
      <label>
        Situação
        <select value={estado} onChange={(e) => status(e.target.value)}>
          <option value="">Todas</option>
          {["Precisa revisar", "Em revisão", "Melhorando", "Superado"].map(
            (s) => (
              <option key={s}>{s}</option>
            ),
          )}
        </select>
      </label>
      {!filtrados.length && <p>Nenhum erro encontrado nesses filtros.</p>}
      {filtrados.map((q) => (
        <Rever key={q.key} q={q} buscar={buscar} />
      ))}
    </div>
  );
}

import { useState } from "react";
import { useSupabaseQuery } from "../../hooks/useSupabaseQuery.js";
import { supabase } from "../../lib/supabase.js";
import { normalizar } from "./motorLocal.js";
const data = (d) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: "America/Sao_Paulo" }).format(
    new Date(d),
  );
export function distribuir(min, taxa, modo = "Rotina") {
  const p =
    taxa < 0.5
      ? [40, 30, 20, 10]
      : taxa < 0.8
        ? [20, 15, 45, 20]
        : [10, 10, 60, 20];
  // Mover cinco pontos percentuais sem zerar um bloco curto.
  if (modo === "Pré-prova") {
    p[0] -= 5;
    p[3] += 5;
  }
  if (modo === "Recuperação") {
    p[1] -= 5;
    p[0] += 5;
  }
  const partes = p
    .slice(0, 3)
    .map((v) => Math.max(1, Math.floor((min * v) / 100)));
  return [...partes, min - partes.reduce((a, b) => a + b, 0)];
}
export function datasDisponiveis(hoje, fim, semana) {
  const inicio = Date.parse(hoje),
    limite = Date.parse(fim);
  if (!semana.length || !(limite > inicio)) return [];
  const dias = [];
  for (let d = inicio; d < limite && dias.length < 30; d += 86400000) {
    const dia = new Date(d);
    if (semana.includes(dia.getUTCDay()))
      dias.push(dia.toISOString().slice(0, 10));
  }
  return dias;
}
export function redistribuir(itens, hoje, semana) {
  const ocupados = new Set(itens.map((i) => i.data));
  const atrasadas = itens.filter((i) => i.data < hoje && !i.concluido);
  const limite = new Date(Date.parse(hoje) + 210 * 86400000)
    .toISOString()
    .slice(0, 10);
  const datas = datasDisponiveis(hoje, limite, semana).filter(
    (d) => !ocupados.has(d),
  );
  return atrasadas
    .slice(0, datas.length)
    .map((item, i) => ({ ...item, nova: datas[i] }));
}

function Atrasadas({ ano, aluno, hoje, salvar, ocupado }) {
  const [semana, selecionar] = useState([1, 2, 3, 4, 5]);
  const [aviso, msg] = useState("");
  const consulta = useSupabaseQuery(
    () =>
      supabase
        .from("estudos_agenda")
        .select("id,data,titulo,concluido")
        .eq("aluno", aluno)
        .eq("ano", ano)
        .eq("tipo", "tarefa")
        .order("data")
        .limit(240),
    [ano, aluno, ocupado],
  );
  if (consulta.loading) return null;
  if (consulta.error)
    return <p>Não foi possível consultar tarefas atrasadas.</p>;
  const itens = consulta.data || [];
  const total = itens.filter((i) => i.data < hoje && !i.concluido).length;
  if (!total) return aviso ? <p role="status">{aviso}</p> : null;
  const plano = redistribuir(itens, hoje, semana);
  async function aplicar() {
    let n = 0;
    await salvar(async () => {
      for (const t of plano) {
        const r = await supabase
          .from("estudos_agenda")
          .update({ data: t.nova })
          .eq("aluno", aluno)
          .eq("id", t.id)
          .eq("data", t.data)
          .eq("concluido", false)
          .select("id")
          .single();
        if (r.error) return r;
        n++;
      }
      return { error: null };
    });
    msg(
      n +
        " de " +
        plano.length +
        " tarefas reagendadas. Confira a agenda atualizada.",
    );
  }
  return (
    <details>
      <summary>Redistribuir tarefas atrasadas ({total})</summary>
      <p>
        Uma tarefa por dia livre entre as próximas 30 datas escolhidas. Confira
        os prazos antes de confirmar.
      </p>
      {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d, i) => (
        <label key={d}>
          <input
            type="checkbox"
            checked={semana.includes(i)}
            onChange={(e) =>
              selecionar(
                e.target.checked
                  ? [...semana, i]
                  : semana.filter((x) => x !== i),
              )
            }
          />
          {d}{" "}
        </label>
      ))}
      {plano.map((t) => (
        <p key={t.id}>
          {t.titulo} · {t.data} → {t.nova}
        </p>
      ))}
      {plano.length < total && (
        <p>
          {total - plano.length} tarefa(s) sem data disponível neste período.
        </p>
      )}
      <button disabled={ocupado || !plano.length} onClick={aplicar}>
        Confirmar redistribuição
      </button>
      {aviso && <p role="status">{aviso}</p>}
    </details>
  );
}
export function Plano({ ano, aluno, disciplinas, hoje, salvar, ocupado }) {
  const [aviso, msg] = useState("");
  const [assuntos, digitar] = useState(""),
    [dias, definir] = useState([]),
    [fim, ate] = useState(""),
    [modalidade, modo] = useState("Pré-prova"),
    [disc, s] = useState(disciplinas[0]),
    [m, min] = useState(45),
    [dif, nivel] = useState(0.6);
  const eventos = useSupabaseQuery(
    () =>
      supabase
        .from("eventos")
        .select("id,titulo,inicio")
        .gte("inicio", new Date().toISOString())
        .order("inicio")
        .limit(30),
    [],
  );
  const notas = useSupabaseQuery(
    () =>
      supabase
        .from("estudos_resultados")
        .select("assunto,total,acertos")
        .eq("aluno", aluno)
        .eq("disciplina", disc)
        .order("criado", { ascending: false })
        .limit(100),
    [aluno, disc],
  );
  function criar(e) {
    e.preventDefault();
    const temas = [
      ...new Set(
        assuntos
          .split(/[,\n]/)
          .map((t) => t.trim())
          .filter(Boolean),
      ),
    ]
      .map((t) => {
        const itens = (notas.data || []).filter(
          (i) => normalizar(i.assunto) === normalizar(t),
        );
        const n = itens.reduce((a, i) => a + i.total, 0);
        return {
          t,
          taxa: n >= 5 ? itens.reduce((a, i) => a + i.acertos, 0) / n : dif,
        };
      })
      .sort((a, b) => a.taxa - b.taxa);
    const semana = Array.from({ length: 7 }, (_, i) => i).filter(
      (i) => e.currentTarget.elements["dia" + i].checked,
    );
    if (!temas.length || temas.some((x) => !normalizar(x.t)))
      return msg("Informe pelo menos um assunto válido.");
    if (!semana.length) return msg("Escolha pelo menos um dia da semana.");
    if (fim <= hoje)
      return msg(
        "Escolha uma data futura para incluir pelo menos um dia de preparação.",
      );
    const datas = datasDisponiveis(hoje, fim, semana);
    if (!datas.length)
      return msg(
        "Não há dias disponíveis antes da prova. Ajuste as datas ou os dias da semana.",
      );
    msg(
      datas.length < temas.length
        ? "Faltou espaço para " +
            temas
              .slice(datas.length)
              .map((x) => x.t)
              .join(", ") +
            ". Ajuste o período para incluir todos os assuntos."
        : "",
    );
    const blocos = [];
    for (const dia of datas) {
      const { t, taxa } = temas[blocos.length % temas.length];
      const partes = distribuir(m, taxa, modalidade);
      blocos.push({
        ano,
        tipo: "tarefa",
        data: dia,
        disciplina: disc,
        titulo:
          modalidade +
          " · " +
          t.slice(0, 70) +
          " · " +
          partes
            .map(
              (v, i) =>
                ["Teoria", "Vídeo", "Prática", "Revisão"][i] + " " + v + " min",
            )
            .join(", "),
      });
    }
    definir(blocos);
  }
  return (
    <details>
      <summary>Plano automático, recuperação e pré-prova</summary>
      <Atrasadas {...{ ano, aluno, hoje, salvar, ocupado }} />
      <form
        className="ce-form"
        onSubmit={criar}
        onChange={() => {
          definir([]);
          msg("");
        }}
      >
        <select
          aria-label="Objetivo"
          value={modalidade}
          onChange={(e) => modo(e.target.value)}
        >
          {["Pré-prova", "Recuperação", "Rotina"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          aria-label="Matéria do plano"
          value={disc}
          onChange={(e) => s(e.target.value)}
        >
          {disciplinas.map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <label>
          Assuntos separados por vírgula
          <textarea
            required
            maxLength={500}
            value={assuntos}
            onChange={(e) => digitar(e.target.value)}
          />
        </label>
        <label>
          Usar data do calendário
          <select defaultValue="" onChange={(e) => ate(e.target.value)}>
            <option value="">Escolher manualmente</option>
            {eventos.data?.map((i) => (
              <option key={i.id} value={data(i.inicio)}>
                {i.titulo}
              </option>
            ))}
          </select>
        </label>
        <label>
          Data da prova ou fim do plano
          <input
            required
            type="date"
            value={fim}
            min={hoje}
            onChange={(e) => ate(e.target.value)}
          />
        </label>
        <label>
          Minutos por dia
          <input
            required
            type="number"
            min="10"
            max="180"
            value={m}
            onChange={(e) => min(+e.target.value)}
          />
        </label>
        <label>
          Dificuldade quando há menos de cinco respostas
          <select value={dif} onChange={(e) => nivel(+e.target.value)}>
            <option value="0.3">Alta</option>
            <option value="0.6">Média</option>
            <option value="0.9">Baixa</option>
          </select>
        </label>
        <div>
          {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d, i) => (
            <label key={i}>
              <input type="checkbox" name={"dia" + i} defaultChecked />
              {d}{" "}
            </label>
          ))}
        </div>
        <small>
          Recuperação reforça a teoria e pré-prova reserva mais tempo para
          revisão. Até 30 sessões antes da data escolhida, uma por dia
          disponível. Os assuntos com menor acerto vêm primeiro. Confira se
          todos cabem no plano.
        </small>
        <button disabled={!disc || notas.loading}>Montar prévia</button>
      </form>
      {aviso && <p role="status">{aviso}</p>}
      {dias.map((d) => (
        <p key={d.data}>
          {d.data} · {d.titulo}
        </p>
      ))}
      {dias.length > 0 && (
        <button
          disabled={ocupado}
          onClick={async () => {
            if (
              await salvar(() => supabase.from("estudos_agenda").insert(dias))
            )
              definir([]);
          }}
        >
          Adicionar sessões à agenda
        </button>
      )}
    </details>
  );
}
export function Notas() {
  const [saida, set] = useState("");
  return (
    <details>
      <summary>Calculadora de notas</summary>
      <form
        className="ce-form"
        onSubmit={(e) => {
          e.preventDefault();
          const d = Object.fromEntries(new FormData(e.currentTarget)),
            linhas = d.itens
              .split(";")
              .map((t) => t.trim().replace(",", ".").split(":").map(Number));
          if (
            linhas.some(
              ([n, p = 1]) =>
                !Number.isFinite(n) ||
                n < 0 ||
                n > 10 ||
                !Number.isFinite(p) ||
                p <= 0,
            )
          )
            return set("Confira notas e pesos.");
          const soma = linhas.reduce((a, [n, p = 1]) => a + n * p, 0),
            peso = linhas.reduce((a, [, p = 1]) => a + p, 0);
          const falta = (d.meta * (peso + Number(d.p)) - soma) / d.p;
          set(
            "Média " +
              (soma / peso).toFixed(2) +
              " · " +
              ((soma / peso) * 10).toFixed(1) +
              "% · " +
              (falta > 10
                ? "A meta exige mais de 10 nessa avaliação."
                : "Nota mínima na próxima: " +
                  (Math.ceil(Math.max(0, falta) * 100) / 100).toFixed(2)),
          );
        }}
      >
        <label>
          Notas de 0 a 10, com peso opcional
          <input required name="itens" placeholder="6:2; 8:1; 7" />
        </label>
        <label>
          Meta
          <input
            type="number"
            name="meta"
            step=".01"
            min="0"
            max="10"
            required
          />
        </label>
        <label>
          Peso da próxima prova ou recuperação
          <input
            required
            type="number"
            name="p"
            min=".01"
            step=".01"
            defaultValue="1"
          />
        </label>
        <small>Simulação por média ponderada, sem substituição de notas.</small>
        <button>Calcular</button>
        <output>{saida}</output>
      </form>
    </details>
  );
}
export function Monitoria({
  disciplinas,
  ano,
  admin,
  salvar,
  ocupado,
  versao,
}) {
  const r = useSupabaseQuery(
    () =>
      supabase
        .from("gea_monitorias")
        .select("*")
        .order("criado", { ascending: false })
        .limit(50),
    [versao],
  );
  return (
    <div className="ce-form">
      <form
        className="ce-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = e.currentTarget;
          if (
            await salvar(() =>
              supabase
                .from("gea_monitorias")
                .insert({ ...Object.fromEntries(new FormData(f)), ano }),
            )
          )
            f.reset();
        }}
      >
        <label>
          Disciplina
          <select name="disciplina">
            {disciplinas.map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </label>
        <label>
          Em que precisa de ajuda? Não informe dados pessoais.
          <textarea name="assunto" required maxLength={300} />
        </label>
        <button disabled={ocupado}>Solicitar monitoria supervisionada</button>
      </form>
      {r.error
        ? "Pedidos indisponíveis."
        : r.data?.map((i) => (
            <article key={i.id}>
              <b>
                {i.disciplina} · {i.assunto}
              </b>
              {i.retorno?.match(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}\|/) ? (
                <p>
                  Monitoria em{" "}
                  <time dateTime={i.retorno.slice(0, 16)}>
                    {i.retorno.slice(0, 10).split("-").reverse().join("/")} às{" "}
                    {i.retorno.slice(11, 16)}
                  </time>{" "}
                  (horário de Brasília) · {i.retorno.slice(17)}
                </p>
              ) : (
                <p>{i.retorno || "Aguardando orientação da escola"}</p>
              )}
              {admin && (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const retorno =
                      e.currentTarget.horario.value +
                      "|" +
                      e.currentTarget.retorno.value.trim();
                    salvar(() =>
                      supabase
                        .from("gea_monitorias")
                        .update({ retorno })
                        .eq("id", i.id)
                        .select()
                        .single(),
                    );
                  }}
                >
                  <label>
                    Horário da monitoria em Brasília
                    <input
                      required
                      type="datetime-local"
                      name="horario"
                      min={data(Date.now()) + "T00:00"}
                    />
                  </label>
                  <input
                    name="retorno"
                    required
                    maxLength={230}
                    placeholder="Local na escola e orientações"
                  />
                  <button disabled={ocupado}>Orientar aluno</button>
                </form>
              )}
            </article>
          ))}
    </div>
  );
}

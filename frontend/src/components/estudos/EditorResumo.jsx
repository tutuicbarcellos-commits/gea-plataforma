import { useRef, useState } from "react";
import { supabase } from "../../lib/supabase.js";
export function Formatado({ texto }) {
  return (
    <div style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
      {texto.split("\n").map((linha, i) => {
        const Tag = linha.startsWith("# ")
          ? "h4"
          : linha.startsWith("## ")
            ? "h5"
            : "div";
        const conteudo = linha.replace(/^#{1,2} /, "").replace(/^- /, "• ");
        return (
          <Tag key={i}>
            {conteudo
              .split(/(\*\*[^*]+\*\*|_[^_]+_|==[^=]+==)/)
              .map((parte, j) => {
                if (j % 2 === 0) return parte;
                if (parte.startsWith("_"))
                  return <em key={j}>{parte.slice(1, -1)}</em>;
                return parte.startsWith("==") ? (
                  <mark key={j}>{parte.slice(2, -2)}</mark>
                ) : (
                  <strong key={j}>{parte.slice(2, -2)}</strong>
                );
              })}
            {!linha && <br />}
          </Tag>
        );
      })}
    </div>
  );
}
export default function EditorResumo({ aluno, ano }) {
  const caixa = useRef(null);
  const [texto, ver] = useState(""),
    [aviso, msg] = useState(""),
    [busy, bloquear] = useState(false);
  function formatar(a, b) {
    const c = caixa.current;
    if (c.value.length + a.length + b.length > 16000) return;
    const start = c.selectionStart,
      end = c.selectionEnd;
    c.setRangeText(a + c.value.slice(start, end) + b, start, end, "end");
    c.focus();
    c.setSelectionRange(start + a.length, end + a.length);
    ver(c.value);
  }
  async function rascunho(acao) {
    const f = caixa.current.form,
      chave = "rascunho:resumo:" + ano;
    const valor = Object.fromEntries(
      ["titulo", "assunto", "disciplina", "trimestre", "resumo"].map((k) => [
        k,
        f.elements.namedItem(k).value,
      ]),
    );
    if (
      acao === "Restaurar" &&
      (valor.resumo || valor.titulo || valor.assunto) &&
      !window.confirm("Substituir os campos atuais pelo rascunho salvo?")
    )
      return;
    bloquear(true);
    try {
      const tabela = supabase.from("gea_pessoal");
      if (acao === "Salvar") {
        const { error } = await tabela.upsert({ aluno, chave, valor });
        if (error) throw error;
        msg("Rascunho privado salvo. Cada ano guarda um rascunho por conta.");
      } else {
        const { data, error } = await tabela
          .select("valor")
          .eq("aluno", aluno)
          .eq("chave", chave)
          .maybeSingle();
        if (error) throw error;
        if (!data) return msg("Nenhum rascunho salvo para este ano.");
        if (!caixa.current) return;
        for (const k of Object.keys(valor))
          f.elements.namedItem(k).value = String(data.valor?.[k] ?? "");
        ver(caixa.current.value);
        msg("Rascunho recuperado.");
      }
    } catch {
      msg("Falha ao acessar o rascunho. Tente novamente.");
    } finally {
      bloquear(false);
    }
  }
  return (
    <div>
      <div className="est-acoes">
        {[
          ["Título", "# ", ""],
          ["Subtítulo", "## ", ""],
          ["Negrito", "**", "**"],
          ["Itálico", "_", "_"],
          ["Destaque", "==", "=="],
          ["Lista", "- ", ""],
        ].map(([nome, a, b]) => (
          <button type="button" key={nome} onClick={() => formatar(a, b)}>
            {nome}
          </button>
        ))}
      </div>
      <label>
        Seu resumo
        <textarea
          ref={caixa}
          rows={6}
          required
          name="resumo"
          minLength={2}
          maxLength={16000}
          onChange={(e) => ver(e.target.value)}
        />
      </label>
      <details>
        <summary>Prévia</summary>
        <Formatado texto={texto} />
      </details>
      {["Salvar", "Restaurar"].map((a) => (
        <button
          type="button"
          key={a}
          disabled={busy}
          onClick={() => rascunho(a)}
        >
          {a} rascunho
        </button>
      ))}
      <small role="status">{aviso}</small>
    </div>
  );
}

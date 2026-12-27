import Colecao,{lerCartoes} from './Colecao.jsx'
import EditorResumo, { Formatado } from "./EditorResumo.jsx";
import { useState } from "react";
import { supabase } from "../../lib/supabase.js";
import { useSupabaseQuery } from "../../hooks/useSupabaseQuery.js";
const bucket = () => supabase.storage.from("gea-resumos");
const dominiosBloqueados = ["wikipedia.org", "wikimedia.org", "wikidata.org"];
// Retorna uma URL HTTPS normalizada ou null, sem consultar serviços externos.
export function linkBiblioteca(url) {
  if (typeof url !== "string") return null;
  try {
    const u = new URL(url);
    const host = u.hostname.toLowerCase().replace(/\.$/, "");
    if (u.protocol !== "https:" || u.username || u.password || !host ||
        dominiosBloqueados.some(d => host === d || host.endsWith("." + d)))
      return null;
    return u.href;
  } catch { return null; }
}
const formatos = {
  "application/pdf": ["pdf", "255044462d"],
  "image/png": ["png", "89504e470d0a1a0a"],
  "image/jpeg": ["jpg", "ffd8ff"],
  "image/webp": ["webp", "52494646"],
};
async function conferir(file) {
  const tipo = formatos[file.type];
  if (!tipo || file.size > 10485760)
    throw Error("Use PDF, JPG, PNG ou WebP de até 10 MB.");
  const hex = Array.from(
    new Uint8Array(await file.slice(0, 12).arrayBuffer()),
    (v) => v.toString(16).padStart(2, "0"),
  ).join("");
  if (
    !hex.startsWith(tipo[1]) ||
    (tipo[0] === "webp" && !hex.endsWith("57454250"))
  )
    throw Error("Formato do arquivo inválido.");
  return tipo[0];
}
export default function Biblioteca({
  aluno,
  ano,
  disciplinas,
  admin,
  salvar,
  ocupado,
  versao,
  acervo,
}) {
  const [aba, set] = useState("Meus materiais"),
    [tipo, mudar] = useState("Resumo"),
    [pagina, paginar] = useState(0),
    [aviso, msg] = useState(""),
    [q, buscar] = useState(""),
    [disc, filtrar] = useState(""),
    [tri, trimestre] = useState("");
  const fila = aba === "Moderação",
    favoritos = aba === "Favoritos",
    denuncias = admin && aba === "Denúncias",
    publico = aba === "Publicados" || favoritos;
  async function denunciar(e, id) {
    e.preventDefault();
    const f = e.currentTarget;
    const motivo = f.elements.motivo.value.trim();
    if (motivo.length < 5) {
      msg("Informe o motivo com pelo menos cinco caracteres.");
      return;
    }
    const ok = await salvar(async () => {
      const r = await supabase
        .from("gea_denuncias")
        .insert({ material: id, motivo });
      if (r.error?.code === "23505")
        throw { code: "P0001", message: "Você já denunciou esse material." };
      return r;
    });
    if (ok) {
      f.reset();
      msg("Denúncia enviada à moderação.");
    }
  }
  async function marcar(id) {
    const chave = "resumo:" + id;
    const ok = await salvar(() =>
      favoritos
        ? supabase
            .from("gea_pessoal")
            .delete()
            .eq("aluno", aluno)
            .eq("chave", chave)
        : supabase.from("gea_pessoal").upsert({ aluno, chave, valor: { id } }),
    );
    if (ok) msg(favoritos ? "Removido dos favoritos." : "Salvo nos favoritos.");
  }
  const lista = useSupabaseQuery(() => {
    let r = denuncias
      ? supabase.from("gea_revisar_denuncias").select("*")
      : publico
        ? supabase
            .from(favoritos ? "gea_resumos_favoritos" : "gea_biblioteca")
            .select("*")
            .eq("ano", ano)
        : supabase.from("estudos_contribuicoes").select("*");
    if (!publico && !denuncias)
      r = fila ? r.eq("estado", "Aguardando moderação") : r.eq("autor", aluno);
    if (disc) r = r.eq("disciplina", disc);
    if (tri) r = r.eq("trimestre", Number(tri));
    const termo = q.replace(/[^\p{L}\p{N} ]/gu, "").trim();
    if (termo)
      r = r.or("titulo.ilike.*" + termo + "*,assunto.ilike.*" + termo + "*");
    return r
      .order(denuncias ? "denunciado_em" : "criado_em", { ascending: false })
      .order(denuncias ? "denuncia_id" : "id")
      .range(pagina * 8, pagina * 8 + 8);
  }, [aluno, ano, aba, pagina, versao, q, disc, tri]);
  function trocar(a) {
    set(a);
    paginar(0);
    buscar("");
    filtrar("");
    trimestre("");
  }
  const [versaoEditor, limparEditor] = useState(0);
  async function enviar(e) {
    e.preventDefault();
    const form = e.currentTarget,
      d = Object.fromEntries(new FormData(form)),
      file = d.file;
    delete d.file;
    msg("");
    try {
      if(tipo==='Flashcards'){
        lerCartoes(d.resumo)
        d.titulo='[Flashcards] '+d.titulo.slice(0,147)
      }
      if (file) d.arquivo = crypto.randomUUID() + "." + (await conferir(file));
      if (d.url) {
        d.url = linkBiblioteca(d.url);
        if (!d.url) throw Error("Use um link HTTPS válido de uma fonte educacional permitida. Wikipédia, Wikimedia e Wikidata não são aceitas.");
      }
      const ok = await salvar(async () => {
        const r = await supabase
          .from("estudos_contribuicoes")
          .insert({ ...d, ano, autorizado: true });
        if (!r.error && file) {
          const upload = await bucket().upload(d.arquivo, file);
          if (upload.error) {
            msg("Envio incompleto. Reenvie o arquivo em Meus materiais.");
            return upload;
          }
        }
        return r;
      });
      trocar("Meus materiais");
      if (ok) {
        form.reset();
        limparEditor((n) => n + 1);
        msg("Material recebido. Aguarde a moderação.");
      }
    } catch (err) {
      msg(err.message);
    }
  }
  return (
    <div className="ce-form">
      <details open>
        <summary>
          <strong>Compartilhar resumo</strong>
        </summary>
        <form className="ce-form" onSubmit={enviar}>
          <label>
            Formato
            <select value={tipo} onChange={(e) => mudar(e.target.value)}>
              {["Resumo", "Flashcards", "Arquivo", "Link"].map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          <label>
            Título
            <input required name="titulo" minLength={2} maxLength={160} />
          </label>
          <label>
            Assunto
            <input required name="assunto" minLength={2} maxLength={100} />
          </label>
          <label>
            Disciplina
            <select required name="disciplina">
              {disciplinas.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
          <label>
            Trimestre
            <select name="trimestre">
              {[1, 2, 3].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </label>
          {tipo === 'Flashcards' ? <label>Um cartão por linha, até 20. Separe pergunta e resposta com ::<textarea rows={6} name="resumo" placeholder="Quanto é 2 + 2? :: 4" required maxLength={16000}/></label> : tipo === "Resumo" ? (
            <EditorResumo
              key={aluno + ano + versaoEditor}
              aluno={aluno}
              ano={ano}
            />
          ) : tipo === "Link" ? (
            <label>
              Link HTTPS
              <input
                required
                type="url"
                name="url"
                pattern="https://.+"
                maxLength={1500}
              />
            </label>
          ) : (
            <label>
              Arquivo até 10 MB
              <input
                required
                name="file"
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.webp"
              />
            </label>
          )}
          <label>
            <input type="checkbox" required /> Sou autor ou tenho autorização
            para compartilhar. Removi dados pessoais.
          </label>
          <button disabled={ocupado}>Enviar para moderação</button>
        </form>
      </details>
      <p role="status">{aviso}</p>
      <div className="est-acoes">
        {[
          "Meus materiais",
          "Publicados",
          "Favoritos",
          ...(admin ? ["Moderação", "Denúncias"] : []),
        ].map((a) => (
          <button key={a} aria-pressed={aba === a} onClick={() => trocar(a)}>
            {a}
          </button>
        ))}
        <button onClick={acervo}>Consultar acervo</button>
      </div>
      <h3>{aba}</h3>
      <input
        aria-label="Filtrar materiais"
        placeholder="Título ou assunto"
        value={q}
        onChange={(e) => {
          buscar(e.target.value);
          paginar(0);
        }}
      />
      <select
        aria-label="Filtrar disciplina"
        value={disc}
        onChange={(e) => {
          filtrar(e.target.value);
          paginar(0);
        }}
      >
        <option value="">Todas as disciplinas</option>
        {disciplinas.map((d) => (
          <option key={d}>{d}</option>
        ))}
      </select>
      <select
        aria-label="Filtrar trimestre"
        value={tri}
        onChange={(e) => {
          trimestre(e.target.value);
          paginar(0);
        }}
      >
        <option value="">Todos os trimestres</option>
        {[1, 2, 3].map((t) => (
          <option key={t} value={t}>
            {t}º trimestre
          </option>
        ))}
      </select>
      {lista.loading
        ? "Carregando…"
        : lista.error
          ? "Não foi possível consultar a biblioteca. Confira a aplicação das migrações 0013 e 0014."
          : !lista.data.length
            ? "Nenhum item encontrado."
            : lista.data.slice(0, 8).map((i) => (
                <article className="card" key={i.denuncia_id || i.id}>
                  <strong>{i.titulo}</strong>
                  <p>
                    {i.assunto} · {i.disciplina} · {i.trimestre}º trimestre ·{" "}
                    {i.estado || "Aprovado"}
                  </p>
                  {i.resumo && i.titulo.startsWith('[Flashcards] ') && <Colecao item={i} publico={publico} salvar={salvar} ocupado={ocupado}/>}
                  {i.resumo && (
                    <details>
                      <summary>Ler resumo</summary>
                      <Formatado texto={i.resumo} />
                    </details>
                  )}
                  {aba === "Meus materiais" && i.resumo && (
                    <details>
                      <summary>Editar resumo</summary>
                      <form
                        className="ce-form"
                        onSubmit={async (e) => {
                          e.preventDefault();
                          const p_resumo =
                            e.currentTarget.elements.texto.value.trim();
                          if (
                            await salvar(() =>
                              supabase.rpc("gea_revisar_material", {
                                p_id: i.id,
                                p_resumo,
                              }),
                            )
                          )
                            msg("Nova versão enviada à moderação.");
                        }}
                      >
                        <label>
                          Texto atualizado
                          <textarea
                            name="texto"
                            defaultValue={i.resumo}
                            required
                            minLength={2}
                            maxLength={16000}
                            rows={6}
                          />
                        </label>
                        <small>
                          A versão anterior sai do acervo até a nova aprovação.
                        </small>
                        <button disabled={ocupado}>
                          Reenviar para moderação
                        </button>
                      </form>
                    </details>
                  )}
                  {(aba === "Meus materiais" || admin) &&
                    i.estado !== "Arquivado" && (
                      <button
                        disabled={ocupado}
                        onClick={async () => {
                          if (
                            window.confirm(
                              "Arquivar o material e retirá-lo da biblioteca?",
                            ) &&
                            (await salvar(() =>
                              supabase.rpc("gea_revisar_material", {
                                p_id: i.id,
                                p_resumo: null,
                              }),
                            ))
                          )
                            msg("Material arquivado.");
                        }}
                      >
                        Arquivar material
                      </button>
                    )}
                  {i.url && (linkBiblioteca(i.url) ? (
                    <a href={linkBiblioteca(i.url)} target="_blank" rel="noopener noreferrer">
                      Abrir link
                    </a>
                  ) : <small>Link indisponível por não atender às regras de fontes da biblioteca.</small>)}
                  {i.arquivo && (
                    <>
                      <button
                        onClick={async () => {
                          const { data, error } =
                            await bucket().createSignedUrl(i.arquivo, 60, {
                              download: true,
                            });
                          if (error) msg("Arquivo indisponível.");
                          else location.assign(data.signedUrl);
                        }}
                      >
                        Baixar arquivo
                      </button>
                      {!fila &&
                        !publico &&
                        i.estado === "Aguardando moderação" && (
                          <details>
                            <summary>Recuperar envio interrompido</summary>
                            <input
                              type="file"
                              aria-label={`Reenviar arquivo de ${i.titulo}`}
                              accept=".pdf,.jpg,.jpeg,.png,.webp"
                              onChange={async (e) => {
                                const f = e.target.files[0];
                                if (!f) return;
                                try {
                                  if (
                                    !i.arquivo.endsWith(
                                      "." + (await conferir(f)),
                                    )
                                  )
                                    throw Error("Use o mesmo formato.");
                                  const r = await bucket().upload(i.arquivo, f);
                                  msg(
                                    r.error
                                      ? "Arquivo já recebido ou indisponível para reenvio."
                                      : "Arquivo recebido.",
                                  );
                                } catch (err) {
                                  msg(err.message);
                                }
                              }}
                            />
                          </details>
                        )}
                    </>
                  )}
                  {publico && (
                    <>
                      <button disabled={ocupado} onClick={() => marcar(i.id)}>
                        {favoritos
                          ? "Remover dos favoritos"
                          : "Salvar nos favoritos"}
                      </button>
                      <details>
                        <summary>Denunciar material</summary>
                        <form
                          className="ce-form"
                          onSubmit={(e) => denunciar(e, i.id)}
                        >
                          <label>
                            Descreva o problema sem incluir dados pessoais
                            <textarea
                              name="motivo"
                              minLength={5}
                              maxLength={500}
                              required
                            />
                          </label>
                          <button disabled={ocupado}>Enviar denúncia</button>
                        </form>
                      </details>
                    </>
                  )}
                  {denuncias && (
                    <>
                      <p>Motivo da denúncia: {i.motivo}</p>
                      <button
                        disabled={ocupado}
                        onClick={() =>
                          salvar(() =>
                            supabase
                              .from("gea_denuncias")
                              .update({ analisada: true })
                              .eq("id", i.denuncia_id)
                              .select("id")
                              .single(),
                          )
                        }
                      >
                        Marcar como analisada
                      </button>
                    </>
                  )}
                  {fila &&
                    [true, false].map((sim) => (
                      <button
                        key={String(sim)}
                        disabled={ocupado || (sim && !!i.url && !linkBiblioteca(i.url))}
                        onClick={() =>
                          salvar(() =>
                            supabase.rpc("gea_moderar_revisao", {
                              p_revisao: i.revisao,
                              p_id: i.id,
                              p_aprovar: sim,
                            }),
                          )
                        }
                      >
                        {sim ? "Aprovar" : "Reprovar"}
                      </button>
                    ))}
                </article>
              ))}
      {pagina > 0 && (
        <button onClick={() => paginar(pagina - 1)}>Anterior</button>
      )}
      {lista.data?.length > 8 && (
        <button onClick={() => paginar(pagina + 1)}>Próxima</button>
      )}
    </div>
  );
}

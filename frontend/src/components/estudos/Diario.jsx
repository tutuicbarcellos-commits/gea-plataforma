import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { useSupabaseQuery } from '../../hooks/useSupabaseQuery.js';

function SessaoAtiva({ sessao, alterar, ocupado }) {
  const chave = 'gea:rascunho:' + sessao.aluno + ':' + sessao.id;
  const [base, definirBase] = useState(sessao);
  const [rascunho] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(chave)); } catch { return null; }
  });
  const [nota, setNota] = useState(rascunho?.nota ?? sessao.nota);
  const [conflito, bloquear] = useState(Boolean(rascunho && rascunho.versao !== sessao.versao && rascunho.nota !== sessao.nota));
  const [falhou, falhar] = useState(false);
  const [concluindo, fechar] = useState(false);
  const atual = useRef(nota);
  const trava = useRef(false);
  function guardar(texto, origem) {
    try {
      if (texto === origem.nota) sessionStorage.removeItem(chave);
      else sessionStorage.setItem(chave, JSON.stringify({ nota: texto, versao: origem.versao }));
    } catch { /* O salvamento remoto funciona mesmo sem armazenamento local. */ }
  }
  async function enviar(fim = false) {
    if (trava.current || conflito || ocupado) return;
    trava.current = true;
    fechar(fim);
    const valores = fim ? { nota, estado: 'concluído' } : { nota };
    const gravado = await alterar(base, valores);
    if (gravado) {
      const nova = { ...base, ...valores, ...gravado };
      definirBase(nova);
      guardar(atual.current, nova);
      falhar(false);
    } else {
      falhar(true);
      fechar(false);
    }
    trava.current = false;
  }
  useEffect(() => {
    if (ocupado || concluindo || conflito || falhou || nota === base.nota) return;
    const timer = setTimeout(() => enviar(), 900);
    return () => clearTimeout(timer);
  }, [nota, base, ocupado, concluindo, conflito, falhou]);
  return <article className="est-ativa">
    <h3>{sessao.assunto}</h3>
    <p>{sessao.disciplina} · Sessão em andamento</p>
    <label>Anotações privadas
      <textarea maxLength={3000} rows={4} value={nota} disabled={concluindo} onChange={e => {
        atual.current = e.target.value;
        setNota(atual.current);
        guardar(atual.current, base);
        falhar(false);
      }} />
    </label>
    <div className="est-acoes">
      {conflito && <div role="alert">Rascunho local de uma versão anterior. Texto salvo no servidor: {base.nota}
        <button onClick={() => { guardar(nota, base); bloquear(false); }}>Usar meu rascunho e substituir a versão salva</button>
        <button onClick={() => { atual.current = base.nota; setNota(base.nota); guardar(base.nota, base); bloquear(false); }}>Descartar rascunho</button>
      </div>}
      {!conflito && nota !== base.nota && <small>{falhou ? 'Alteração ainda não salva.' : 'Salvamento automático pendente…'}</small>}
      <button disabled={ocupado || conflito || concluindo} onClick={() => enviar()}>Salvar anotação</button>
      <button disabled={ocupado || conflito || concluindo} onClick={() => enviar(true)}>Concluir sessão</button>
    </div>
  </article>;
}

export default function Diario({ aluno, versao, renovar, pesquisar }) {
  const [aba, setAba] = useState('salvo');
  const [pagina, setPagina] = useState(0);
  const [ocupado, setOcupado] = useState(false);
  const [aviso, setAviso] = useState('');
  const ativas = useSupabaseQuery(() => supabase.from('estudos_sessoes').select('*')
    .eq('aluno', aluno).eq('estado', 'em andamento').limit(1), [aluno, versao]);
  const lista = useSupabaseQuery(() => supabase.from('estudos_sessoes').select('*').eq('aluno', aluno)
    .eq('estado', aba).order(aba === 'salvo' ? 'criado_em' : 'fim', { ascending: false })
    .order('id').range(pagina * 6, pagina * 6 + 6), [aluno, aba, pagina, versao]);

  async function alterar(item, valores) {
    setOcupado(true);
    setAviso('');
    try {
      const base = supabase.from('estudos_sessoes');
      const acao = valores ? base.update(valores) : base.delete();
      const { data, error } = await acao.eq('aluno', aluno).eq('id', item.id).eq('estado', item.estado).eq('versao', item.versao).select('id,versao').single();
      if (error) throw error;
      setAviso(valores ? 'Alteração salva.' : 'Assunto removido.');
      if (!valores || valores.estado) renovar();
      return data;
    } catch (erro) {
      if (erro.code === 'PGRST116') {
        setAviso('A sessão mudou em outra aba. Copie sua anotação e recarregue a página para ver a versão salva.');
        return;
      }
      setAviso(erro.code === '23505' ? 'Conclua a sessão em andamento antes de iniciar outra.' : 'Não foi possível salvar a alteração. Confira sua conexão e tente novamente.');
    } finally { setOcupado(false); }
  }

  const ativa = ativas.data?.[0];
  return <section className="card est-diario">
    <h2>Meu espaço de estudo</h2>
    {ativas.error || lista.error ? <p role="alert">Não foi possível carregar suas sessões. <button onClick={renovar}>Tentar novamente</button></p> : null}
    {ativa && !ativas.error && <SessaoAtiva key={ativa.id} sessao={ativa} alterar={alterar} ocupado={ocupado} />}
    <label>Consultar
      <select value={aba} onChange={e => {setAba(e.target.value); setPagina(0); setAviso('');}}>
        <option value="salvo">Assuntos para depois</option>
        <option value="concluído">Histórico de sessões</option>
      </select>
    </label>
    {lista.loading ? <p role="status">Carregando…</p> : !lista.error && <>
      {!lista.data?.length && <p>{pagina > 0 ? 'Fim da lista.' : aba === 'salvo' ? 'Salve um assunto na pesquisa para retomá-lo aqui.' : 'Ao concluir uma sessão, suas anotações aparecerão aqui.'}</p>}
      <ul className="est-lista">{lista.data?.slice(0, 6).map(item => <li key={item.id}>
        <strong>{item.assunto}</strong><small>{item.disciplina} · {new Date(item.fim || item.criado_em).toLocaleDateString('pt-BR')}</small>
        {item.nota && <p className="est-nota">{item.nota}</p>}
        <div className="est-acoes">
          <button onClick={() => pesquisar(item)}>Pesquisar assunto</button>
          {aba === 'salvo' && <button disabled={ocupado || Boolean(ativa)} onClick={() => alterar(item, {estado:'em andamento'})}>Iniciar sessão</button>}
          {aba === 'salvo' && <button disabled={ocupado} onClick={() => alterar(item, null)}>Remover</button>}
        </div>
      </li>)}</ul>
      <div className="est-acoes">
        {pagina > 0 && <button onClick={() => setPagina(pagina - 1)}>Anteriores</button>}
        {lista.data?.length > 6 && <button onClick={() => setPagina(pagina + 1)}>Mais assuntos</button>}
      </div>
    </>}
    <p role="status">{aviso}</p>
  </section>;
}


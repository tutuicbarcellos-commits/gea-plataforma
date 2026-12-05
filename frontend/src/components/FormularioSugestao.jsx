import { useEffect, useId, useState } from 'react';
import { Link } from 'react-router-dom';
import { Send } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { dataSugestao, ESTADOS_SUGESTAO } from '../lib/sugestoes.js';
import { useAuth } from '../hooks/useAuth.jsx';
import { useSupabaseQuery } from '../hooks/useSupabaseQuery.js';
import Feedback from './Feedback.jsx';
import '../styles/sugestoes.css';

const ERROS = {
  SUGESTAO_LIMITE: 'Seu limite de sugestões foi atingido.',
  SUGESTAO_DUPLICADA: 'Você já enviou essa sugestão neste mês.',
  SUGESTAO_INTERVALO: 'Aguarde 30 segundos entre envios.',
  SUGESTAO_INVALIDA: 'Escreva uma mensagem com 5 a 2.000 caracteres.',
  SUGESTAO_SEM_ACESSO: 'Entre com sua conta de estudante para enviar.',
};
const POR_PAGINA = 15;

export default function FormularioSugestao() {
  const { carregando, session, perfil, erroPerfil } = useAuth();
  const aluno = session?.user?.id;

  if (carregando) return <p role="status">Carregando sua conta...</p>;
  if (!aluno) {
    return (
      <section className="card">
        <h2>Acesse suas sugestões</h2>
        <Link className="button button-primary" to="/entrar" state={{ from: { pathname: '/participacao' } }}>
          Entrar para participar
        </Link>
      </section>
    );
  }
  if (erroPerfil) return <p role="alert">Não foi possível verificar sua conta. Recarregue a página para tentar novamente.</p>;
  if (perfil?.id !== aluno || perfil.papel !== 'estudante') {
    return <p>O envio de sugestões está disponível para contas de estudante.</p>;
  }
  return <PainelEstudante key={aluno} aluno={aluno} />;
}

function PainelEstudante({ aluno }) {
  const id = useId();
  const [filtro, filtrar] = useState('');
  const [mensagem, setMensagem] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [status, setStatus] = useState(null);
  const [revisao, setRevisao] = useState(0);
  const [pagina, setPagina] = useState(0);
  const cota = useSupabaseQuery(() => supabase.rpc('cota_sugestoes'), [revisao]);
  const inicio = pagina * POR_PAGINA;
  const historico = useSupabaseQuery(
    () => supabase.from('sugestoes').select('id, mensagem, criado_em, estado').eq('aluno_id', aluno)
      .order('criado_em', { ascending: false }).order('id').range(inicio, inicio + POR_PAGINA),
    [aluno, pagina, revisao],
  );
  const saldo = cota.data?.[0];
  const reiniciaEm = saldo?.reinicia_em;

  useEffect(() => {
    const atualizar = () => setRevisao((valor) => valor + 1);
    const aoVoltar = () => { if (!document.hidden) atualizar(); };
    const intervalo = window.setInterval(aoVoltar, 60000);
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      window.clearInterval(intervalo);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, []);

  const disponivel = !cota.error && saldo?.disponiveis > 0;

  async function enviar(evento) {
    evento.preventDefault();
    if (enviando || cota.loading || !disponivel) return;
    setEnviando(true);
    setStatus(null);
    const { error } = await supabase.rpc('enviar_sugestao', { texto: mensagem });
    if (error) {
      setStatus({ tipo: 'erro', texto: ERROS[error.message] ?? 'Não foi possível enviar. Tente novamente.' });
    } else {
      setMensagem('');
      setPagina(0);
      setStatus({ tipo: 'sucesso', texto: 'Sugestão enviada.' });
    }
    setRevisao((valor) => valor + 1);
    setEnviando(false);
  }

  return (
    <div className="sugestoes-painel">
      <form className="card" onSubmit={enviar}>
        <h2><Send size={20} aria-hidden="true" /> Enviar sugestão</h2>
        {cota.loading && !saldo && <p role="status">Carregando limite mensal...</p>}
        {!cota.loading && (cota.error || !saldo) && (
          <div role="status">
            <p>Não foi possível consultar seu limite mensal.</p>
            <button className="button button-outline" type="button" onClick={() => setRevisao((valor) => valor + 1)}>Tentar novamente</button>
          </div>
        )}
        {saldo && !cota.error && (
          <div className="sugestoes-cota">
            <p id={id + '-cota'} role="status">
              <strong>{saldo.usadas} de {saldo.limite} usadas</strong>
              {' · '}{saldo.disponiveis} {saldo.disponiveis === 1 ? 'disponível' : 'disponíveis'}
            </p>
            <progress aria-labelledby={id + '-cota'} max={Math.max(1, saldo.limite)} value={Math.min(saldo.usadas, saldo.limite)} />
            <p className="muted">
              {saldo.limite === 0 ? 'Envios suspensos pela administração. ' : ''}
              A cota mensal é renovada em {dataSugestao.format(new Date(reiniciaEm))}, à meia-noite no horário de Brasília.
            </p>
          </div>
        )}
        <div className="field">
          <label htmlFor={id}>Sua sugestão</label>
          <textarea id={id} required minLength={5} maxLength={2000} rows={5} value={mensagem}
            onChange={(evento) => setMensagem(evento.target.value)} disabled={!disponivel || enviando} />
        </div>
        <button type="submit" className="button button-primary" disabled={!disponivel || cota.loading || enviando}>
          {enviando ? 'Enviando...' : 'Enviar sugestão'}
        </button>
        <Feedback status={status} />
      </form>

      <section className="card" aria-labelledby={id + '-historico'}>
        <h2 id={id + '-historico'}>Minhas sugestões</h2><label>Estado nesta página<select value={filtro} onChange={e => filtrar(e.target.value)}><option value="">Todos os estados</option>{Object.entries(ESTADOS_SUGESTAO).map(([valor,nome]) => <option key={valor} value={valor}>{nome}</option>)}</select></label>
        {historico.loading && !historico.data && <p role="status">Carregando sugestões...</p>}
        {historico.error && <p role="alert">Não foi possível carregar suas sugestões.</p>}
        {!historico.loading && !historico.error && historico.data?.length === 0 && <p>Nenhuma sugestão para exibir.</p>}
        {!historico.error && (
          <ul className="list sugestoes-lista">
            {historico.data?.slice(0, POR_PAGINA).filter(item => !filtro || item.estado === filtro).map((item) => (
              <li key={item.id}>
                <span className="status-pill sugestao-estado" data-estado={item.estado}>{ESTADOS_SUGESTAO[item.estado]}</span>
                <time dateTime={item.criado_em} className="muted">{dataSugestao.format(new Date(item.criado_em))}</time>
                <p className="sugestao-texto">{item.mensagem}</p>
              </li>
            ))}
          </ul>
        )}
        <div className="sugestoes-paginacao">
          {pagina > 0 && <button type="button" className="button button-outline" disabled={historico.loading} onClick={() => setPagina(pagina - 1)}>Anteriores</button>}
          {historico.data?.length > POR_PAGINA && <button type="button" className="button button-outline" disabled={historico.loading} onClick={() => setPagina(pagina + 1)}>Próximas</button>}
        </div>
      </section>
    </div>
  );
}


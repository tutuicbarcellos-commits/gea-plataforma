import { useState } from 'react';
import { MessagesSquare } from 'lucide-react';
import { supabase } from '../../lib/supabase.js';
import { dataSugestao, ESTADOS_SUGESTAO } from '../../lib/sugestoes.js';
import { useSupabaseQuery } from '../../hooks/useSupabaseQuery.js';
import Feedback from '../Feedback.jsx';
import '../../styles/sugestoes.css';

const POR_PAGINA = 20;

export default function SugestoesAdmin() {
  const [filtro, setFiltro] = useState('');
  const [pagina, setPagina] = useState(0);
  const [revisao, setRevisao] = useState(0);
  const [salvando, setSalvando] = useState(null);
  const [status, setStatus] = useState(null);
  const inicio = pagina * POR_PAGINA;
  const lista = useSupabaseQuery(() => {
    const consulta = supabase.from('sugestoes').select('id, mensagem, criado_em, estado')
      .order('criado_em', { ascending: false }).order('id').range(inicio, inicio + POR_PAGINA);
    return filtro ? consulta.eq('estado', filtro) : consulta;
  }, [filtro, pagina, revisao]);
  const config = useSupabaseQuery(() => supabase.from('sugestoes_config').select('limite').eq('id', true).single(), []);

  async function mudarEstado(evento, item) {
    const estado = evento.target.value;
    setSalvando(item.id);
    setStatus(null);
    const { error } = await supabase.from('sugestoes').update({ estado })
      .eq('id', item.id).eq('estado', item.estado).select('id').single();
    setStatus(error
      ? { tipo: 'erro', texto: 'Não foi possível alterar o estado. Confira a lista e tente novamente.' }
      : { tipo: 'sucesso', texto: 'Estado atualizado.' });
    setRevisao((valor) => valor + 1);
    setSalvando(null);
  }

  return (
    <section id="sugestoes" className="admin-section" aria-labelledby="t-sugestoes">
      <h2 id="t-sugestoes" className="section-title"><MessagesSquare size={22} aria-hidden="true" /> Sugestões</h2>
      {config.loading && <p role="status">Carregando limite mensal...</p>}
      {config.error && <p role="alert">Não foi possível carregar o limite mensal.</p>}
      {config.data?.limite != null && <LimiteMensal inicial={config.data.limite} />}
      <div className="card">
        <div className="field">
          <label htmlFor="sugestoes-filtro">Filtrar por estado</label>
          <select id="sugestoes-filtro" value={filtro} onChange={(evento) => {
            setFiltro(evento.target.value);
            setPagina(0);
          }}>
            <option value="">Todos os estados</option>
            {Object.entries(ESTADOS_SUGESTAO).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
          </select>
        </div>
        <Feedback status={status} />
        {lista.loading && <p role="status">Carregando sugestões...</p>}
        {lista.error && <p role="alert">Não foi possível carregar as sugestões.</p>}
        {!lista.loading && !lista.error && lista.data?.length === 0 && <p>Nenhuma sugestão nesta página.</p>}
        {!lista.loading && !lista.error && (
          <ul className="list sugestoes-lista">
            {lista.data?.slice(0, POR_PAGINA).map((item, indice) => (
              <li key={item.id}>
                <time dateTime={item.criado_em} className="muted">{dataSugestao.format(new Date(item.criado_em))}</time>
                <p className="sugestao-texto">{item.mensagem}</p>
                <select aria-label={`Estado da sugestão ${inicio + indice + 1}`} value={item.estado}
                  onChange={(evento) => mudarEstado(evento, item)} disabled={Boolean(salvando)}>
                  {Object.entries(ESTADOS_SUGESTAO).map(([valor, rotulo]) => <option key={valor} value={valor}>{rotulo}</option>)}
                </select>
              </li>
            ))}
          </ul>
        )}
        <div className="sugestoes-paginacao">
          {pagina > 0 && <button type="button" className="button button-outline" disabled={lista.loading} onClick={() => setPagina(pagina - 1)}>Anteriores</button>}
          {lista.data?.length > POR_PAGINA && <button type="button" className="button button-outline" disabled={lista.loading} onClick={() => setPagina(pagina + 1)}>Próximas</button>}
        </div>
      </div>
    </section>
  );
}

function LimiteMensal({ inicial }) {
  const [limite, setLimite] = useState(inicial);
  const [salvando, setSalvando] = useState(false);
  const [status, setStatus] = useState(null);

  async function salvar(evento) {
    evento.preventDefault();
    setSalvando(true);
    setStatus(null);
    const { error } = await supabase.from('sugestoes_config').update({ limite: Number(limite) })
      .eq('id', true).select('limite').single();
    setSalvando(false);
    setStatus(error
      ? { tipo: 'erro', texto: 'Não foi possível salvar o limite.' }
      : { tipo: 'sucesso', texto: 'Limite mensal atualizado.' });
  }

  return (
    <form className="card section-gap" onSubmit={salvar}>
      <div className="field">
        <label htmlFor="sugestoes-limite">Limite mensal por estudante</label>
        <input id="sugestoes-limite" type="number" required min={0} max={2147483647} step={1}
          value={limite} onChange={(evento) => setLimite(evento.target.value)} disabled={salvando} />
        <p className="muted">Use zero para suspender os envios. Alterações valem para o mês atual.</p>
      </div>
      <button type="submit" className="button button-primary" disabled={salvando}>Salvar limite</button>
      <Feedback status={status} />
    </form>
  );
}

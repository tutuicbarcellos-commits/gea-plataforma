import { useState } from 'react';
import { carregarCapas } from '../lib/capas.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import { Link } from 'react-router-dom';
import { Newspaper } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { comCancelamento, useSupabaseQuery } from '../hooks/useSupabaseQuery.js';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonLines } from '../components/Skeleton.jsx';

const formatarData = (valor) =>
  new Date(valor).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });

export default function JornalPage() {
  usePageMeta({ titulo: 'Jornal do GEA', descricao: 'Notícias, comunicados e eventos publicados pelo Grêmio Estudantil.' });
  const [pagina, setPagina] = useState(0);
  const [termo, pesquisar] = useState('');
  const [consultaTitulo, aplicar] = useState('');
  const porPagina = 12;
  const { data, loading, error } = useSupabaseQuery(
    (sinal) => {
      const consulta = supabase.from('noticias').select('id, titulo, resumo, publicado_em, imagem_url').eq('publicado', true)
        .order('publicado_em', { ascending: false }).order('id');
      if (consultaTitulo) consulta.ilike('titulo', '%' + consultaTitulo + '%');
      const inicio = pagina * porPagina;
      const lote = pagina === 0 ? consulta.limit(porPagina + 1) : consulta.range(inicio, inicio + porPagina);
      return carregarCapas(comCancelamento(lote, sinal));
    },
    [pagina, consultaTitulo],
  );
  const celular = window.matchMedia('(min-width: 320px) and (max-width: 767px)').matches;
  const noticias = data ?? [];

  return (
    <div className="container jornal-painel">
      <h1><Newspaper aria-hidden="true"/> Jornal do GEA</h1>
      <p className="muted">Notícias do colégio, comunicados do Grêmio e eventos.</p>

      <form className="jornal-pesquisa" onSubmit={e => { e.preventDefault(); aplicar(termo.trim()); setPagina(0); }}><input type="search" value={termo} onChange={e => pesquisar(e.target.value)} aria-label="Pesquisar título no jornal" placeholder="Pesquisar no jornal" maxLength={100}/><button className="button button-outline">Pesquisar</button></form>
      {loading && <SkeletonLines linhas={4} />}
      {error && <p className="feedback feedback-erro">Não foi possível carregar o jornal.</p>}
      {!loading && !error && noticias.length === 0 && (
        <EmptyState icon={Newspaper} title={consultaTitulo ? 'Nenhuma notícia encontrada' : 'Nenhuma notícia publicada'} text="As novidades aparecerão aqui assim que forem publicadas." />
      )}

      <div className="editorial-colunas"><div><div className="news-grid news-grid-page">
        {noticias.slice(0, porPagina).map((item, indice) => (
          <Link key={item.id} to={`/jornal/${item.id}`} className="news-card news-card-full">
            {item.imagem_url && <img src={item.imagem_url} loading={celular && indice > 0 ? 'lazy' : undefined} alt={item.titulo} className="news-image" />}
            <span className="muted">{formatarData(item.publicado_em)}</span>
            <h3>{item.titulo}</h3>
            <p>{item.resumo}</p>
          </Link>
        ))}
      </div>
      </div><aside className="editorial-lateral"><section className="card"><h2>Em destaque</h2>{noticias.slice(0,4).map(n => <Link key={n.id} to={'/jornal/'+n.id}>{n.titulo}</Link>)}</section><Link className="inicio-chamada" to="/calendario">Acompanhe os próximos eventos</Link></aside></div><div className="sugestoes-paginacao">
        {pagina > 0 && <button className="button button-outline" disabled={loading} onClick={() => setPagina(pagina - 1)}>Página anterior</button>}
        {noticias.length > porPagina && <button className="button button-outline" disabled={loading} onClick={() => setPagina(pagina + 1)}>Próxima página</button>}
      </div>
    </div>
  );
}



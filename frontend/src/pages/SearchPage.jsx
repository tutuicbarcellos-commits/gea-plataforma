import { Link, useSearchParams } from 'react-router-dom';
import { Search, Newspaper, CalendarDays } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { useSupabaseQuery } from '../hooks/useSupabaseQuery.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonLines } from '../components/Skeleton.jsx';
import { consultaSegura, contemDadoPessoal } from '../components/estudos/consultaSegura.js';

const formatarData = (valor) =>
  new Date(valor).toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });

export default function SearchPage() {
  usePageMeta({ titulo: 'Busca', descricao: 'Resultados da busca no GEA.', privada: true });
  const [params, setParams] = useSearchParams();
  // Remove caracteres de padrao do LIKE para que a busca seja literal
  const termo = (params.get('q') ?? '').trim().slice(0, 80).replace(/[%_*,()]/g, '');
  const valido = consultaSegura(termo);

  const noticias = useSupabaseQuery(
    () => valido
      ? supabase.from('noticias').select('id, titulo, resumo, publicado_em').eq('publicado', true).ilike('titulo', `%${termo}%`).limit(10)
      : Promise.resolve({ data: [], error: null }),
    [termo, valido],
  );
  const eventos = useSupabaseQuery(
    () => valido
      ? supabase.from('eventos').select('id, titulo, inicio, categoria').ilike('titulo', `%${termo}%`).order('inicio').limit(10)
      : Promise.resolve({ data: [], error: null }),
    [termo, valido],
  );

  const carregando = noticias.loading || eventos.loading;
  const total = (noticias.data?.length ?? 0) + (eventos.data?.length ?? 0);

  return (
    <div className="container">
      <h1>Busca</h1>
      <form className="mobile-search-form" role="search" onSubmit={(evento) => {
        evento.preventDefault();
        const q = new FormData(evento.currentTarget).get('q').trim();
        if (!consultaSegura(q)) {
          const campo=evento.currentTarget.elements.namedItem('q');
          campo.setCustomValidity('Digite somente o assunto, sem dados pessoais ou links.');
          campo.reportValidity();
          return;
        }
        setParams({ q });
      }}>
        <div className="field">
          <label htmlFor="termo-busca">Buscar conteúdos, notícias e eventos</label>
          <input key={params.toString()} id="termo-busca" name="q" type="search" minLength={2} maxLength={80}
            defaultValue={params.get('q') ?? ''} onChange={e=>e.target.setCustomValidity('')} required />
        </div>
        <button type="submit" className="button button-primary">Buscar</button>
      </form>
      <p className="muted">
        {valido ? `Resultados para "${termo}"` : contemDadoPessoal(termo) ? 'Remova dados pessoais ou links da busca.' : 'Digite pelo menos duas letras na barra de busca.'}
      </p>

      {valido && <Link className="button" to={"/estudos?abrir=acervo&termo="+encodeURIComponent(termo)}>Estudar “{termo}” na Central</Link>}
      {valido && carregando && <SkeletonLines linhas={4} />}
      {valido && !carregando && total === 0 && (
        <EmptyState icon={Search} title="Sem notícias ou eventos" text="Tente outras palavras." />
      )}

      {valido && !carregando && (noticias.data?.length ?? 0) > 0 && (
        <section className="card section-gap" aria-labelledby="resultado-noticias">
          <h2 id="resultado-noticias"><Newspaper size={18} aria-hidden="true" /> Notícias</h2>
          <ul className="list">
            {noticias.data.map((item) => (
              <li key={item.id} className="list-block">
                <Link className="text-link" to={`/jornal/${item.id}`}>{item.titulo}</Link>
                <span className="muted">{formatarData(item.publicado_em)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {valido && !carregando && (eventos.data?.length ?? 0) > 0 && (
        <section className="card section-gap" aria-labelledby="resultado-eventos">
          <h2 id="resultado-eventos"><CalendarDays size={18} aria-hidden="true" /> Compromissos</h2>
          <ul className="list">
            {eventos.data.map((item) => (
              <li key={item.id} className="list-block">
                <Link className="text-link" to="/calendario">{item.titulo}</Link>
                <span className="muted">{formatarData(item.inicio)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

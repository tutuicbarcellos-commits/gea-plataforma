import CentralSetores from '../components/CentralSetores.jsx';
import { useAuth } from '../hooks/useAuth.jsx';
import { Mail, Phone, Clock, Megaphone, Inbox } from 'lucide-react';
import { supabase } from '../lib/supabase.js';
import { useSupabaseQuery } from '../hooks/useSupabaseQuery.js';
import { usePageMeta } from '../hooks/usePageMeta.js';
import EmptyState from '../components/EmptyState.jsx';
import { SkeletonLines } from '../components/Skeleton.jsx';
import { Link } from 'react-router-dom';

const formatarData = (valor) =>
  new Date(valor).toLocaleDateString('pt-BR', { day: '2-digit', month: 'long' });

export default function CoordenacaoPage() {
  const { session } = useAuth();
  usePageMeta({
    titulo: 'Central Institucional',
    descricao: 'Contatos, horários de atendimento e comunicados da Coordenação Pedagógica.',
  });
  const contato = useSupabaseQuery(() => supabase.from('coordenacao').select('*').eq('id', 1), []);
  const comunicados = useSupabaseQuery(
    () => supabase.from('comunicados').select('*').eq('publicado', true).order('fixado', { ascending: false }).order('criado_em', { ascending: false }),
    [],
  );
  const info = contato.data?.[0];
  const temContato = info && (info.email || info.telefone || info.horario_atendimento);

  return (
    <div className="container">
      <h1>Central Institucional</h1>
      <p className="muted">Consulte os setores e os comunicados da escola.</p>
      <CentralSetores usuario={session?.user?.id} />

      <div className="grid-two section-gap">
        <section className="card" aria-labelledby="contato-titulo">
          <h2 id="contato-titulo">Contato da Coordenação Pedagógica</h2>
          {contato.loading && <SkeletonLines linhas={3} />}
          {!contato.loading && !temContato && (
            <EmptyState icon={Inbox} title="Informações não cadastradas" text="Os contatos e horários serão exibidos aqui quando forem cadastrados pela administração." />
          )}
          {temContato && (
            <ul className="list">
              {info.email && <li><Mail size={18} aria-hidden="true" /> {info.email}</li>}
              {info.telefone && <li><Phone size={18} aria-hidden="true" /> {info.telefone}</li>}
              {info.horario_atendimento && <li><Clock size={18} aria-hidden="true" /> {info.horario_atendimento}</li>}
            </ul>
          )}
        </section>

        <section className="card">
          <h2>Dúvidas e sugestões</h2>
          <Link className="button button-primary" to="/participacao">Abrir central de sugestões</Link>
        </section>
      </div>

      <section className="card section-gap" aria-labelledby="comunicados-titulo">
        <h2 id="comunicados-titulo"><Megaphone size={20} aria-hidden="true" /> Comunicados da coordenação</h2>
        {comunicados.loading && <SkeletonLines linhas={3} />}
        {!comunicados.loading && (comunicados.data ?? []).length === 0 && (
          <EmptyState icon={Inbox} title="Nenhum comunicado cadastrado" />
        )}
        <ul className="list">
          {(comunicados.data ?? []).map((c) => (
            <li key={c.id} className="list-block">
              <span className="muted">{formatarData(c.criado_em)}{c.fixado ? ' | Fixado' : ''}</span>
              <strong>{c.titulo}</strong>
              <span>{c.mensagem}</span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}


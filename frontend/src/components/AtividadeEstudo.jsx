import { BookOpen, Check, Flame, Trophy, Target } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSupabaseQuery } from '../hooks/useSupabaseQuery.js';
import { supabase } from '../lib/supabase.js';

const dia = data => new Intl.DateTimeFormat('sv-SE', {timeZone:'America/Sao_Paulo'}).format(new Date(data));
export default function AtividadeEstudo({ aluno, abrirMetas }) {
  const inicio = new Date();
  inicio.setDate(inicio.getDate() - 6);
  inicio.setHours(0,0,0,0);
  const sessoes = useSupabaseQuery(() => aluno
    ? supabase.from('estudos_sessoes').select('fim').eq('aluno',aluno).eq('estado','concluído').gte('fim',inicio.toISOString())
    : Promise.resolve({data:[]}), [aluno]);
  const dias = Array.from({length:7}, (_,i) => {const d=new Date(inicio);d.setDate(d.getDate()+i);return d;});
  const ativos = new Set((sessoes.data || []).map(s => dia(s.fim)));
  return <>
    <section className="inicio-painel atividade-painel"><h2><Flame/>Sequência de estudos</h2>
      <p><strong>{ativos.size} dias</strong> com estudos nos últimos 7 dias</p>
      <div className="atividade-dias">{dias.map(d => <span key={dia(d)}><b className={ativos.has(dia(d)) ? 'ativo' : ''} title={d.toLocaleDateString('pt-BR')}>{d.toLocaleDateString('pt-BR',{weekday:'narrow'})}</b>{ativos.has(dia(d)) && <Check size={16} aria-label="Atividade concluída"/>}</span>)}</div>
      {sessoes.error && <p role="status">Histórico indisponível.</p>}
    </section>
    <section className="inicio-painel"><h2><Trophy/>Conquistas</h2><div className="conquistas-grade">
      <div><BookOpen/><strong>Primeiro conteúdo</strong><small>{sessoes.data?.length ? 'Concluído nesta semana' : 'Estude um conteúdo para começar'}</small></div>
      <div><Target/><strong>Metas pessoais</strong>{abrirMetas ? <button className="cx-link" onClick={abrirMetas}>Acompanhar metas</button> : <Link to="/estudos?abrir=meta">Acompanhar metas</Link>}</div>
    </div></section>
  </>;
}

import { useSupabaseQuery } from '../hooks/useSupabaseQuery.js';
import { supabase } from '../lib/supabase.js';
import { BookOpen, Clock, Layers } from 'lucide-react';

export default function PerfilEstudos({ aluno }) {
  const sessoes = useSupabaseQuery(() => supabase.from('estudos_sessoes').select('disciplina,inicio,fim,estado').eq('aluno',aluno).order('criado_em',{ascending:false}).limit(500), [aluno]);
  const dados=sessoes.data || [];
  const completas=dados.filter(s=>s.estado==='concluído');
  const minutos=s => s.inicio && s.fim ? Math.max(0,(new Date(s.fim)-new Date(s.inicio))/60000) : 0;
  const dias=Array.from({length:7},(_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);return d;});
  const chave=d=>new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Sao_Paulo'}).format(new Date(d));
  const tempos=dias.map(d=>Math.round(completas.filter(s=>s.fim && chave(s.fim)===chave(d)).reduce((t,s)=>t+minutos(s),0)));
  const maximo=Math.max(60,...tempos);
  const materias=[...new Set(dados.map(s=>s.disciplina))];
  return <div className="perfil-estudos">
    {sessoes.loading && <p role="status">Carregando atividade de estudos…</p>}
    {sessoes.error && <p role="status">Histórico de estudos indisponível.</p>}
    <div className="perfil-metricas">{[[BookOpen,completas.length,'Sessões concluídas'],[Clock,Math.round(completas.reduce((t,s)=>t+minutos(s),0)),'Minutos de estudo'],[Layers,materias.length,'Disciplinas estudadas']].map(([Icone,valor,nome])=><section className="card" key={nome}><Icone aria-hidden="true"/><strong>{valor}</strong><span>{nome}</span></section>)}</div>
    <div className="grid-two section-gap"><section className="card"><h2>Atividade de estudos</h2><p>Tempo de estudo nos últimos sete dias</p><div className="perfil-grafico">{dias.map((d,i)=><div key={chave(d)}><small>{tempos[i]} min</small><span style={{height:Math.max(2,tempos[i]/maximo*145)+'px'}}/><b>{d.toLocaleDateString('pt-BR',{weekday:'short'})}</b></div>)}</div></section>
    <section className="card"><h2>Progresso por disciplina</h2>{materias.length ? materias.map(m=>{const total=dados.filter(s=>s.disciplina===m);const n=total.filter(s=>s.estado==='concluído').length;return <label className="perfil-progresso" key={m}><b>{m}</b><progress max={total.length} value={n}/><small>{n} de {total.length} sessões</small></label>;}) : <p>Seus estudos aparecerão aqui ao iniciar uma sessão.</p>}</section></div>
    <small>Resumo das últimas 500 sessões registradas.</small>
  </div>;
}

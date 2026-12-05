import { useState } from 'react';
import { BookOpen, CalendarDays, Compass } from 'lucide-react';
import { useSupabaseQuery } from '../hooks/useSupabaseQuery.js';
import { supabase } from '../lib/supabase.js';

const setores = [
  ['pedagogia', 'Coordenação Pedagógica', 'Orientações acadêmicas e materiais de estudo.', BookOpen],
  ['soe', 'Serviço de Orientação Educacional', 'Orientações sobre organização, adaptação escolar e hábitos de estudo.', Compass],
  ['sct', 'Serviço de Coordenação de Turno', 'Horários, atividades e comunicados de turno.', CalendarDays],
];

export default function CentralSetores({ usuario }) {
  const [setor, selecionar] = useState('pedagogia');
  return <section aria-label="Setores escolares">
    <div className="grid-two">{setores.map(([id, nome, descricao, Icone]) => <section key={id} className="card">
      <Icone aria-hidden="true" /><h2>{nome}</h2><p>{descricao}</p>
      {usuario && <button aria-pressed={setor === id} onClick={() => selecionar(id)}>Ver comunicados de {nome}</button>}
    </section>)}</div>
    {usuario && <Publicacoes key={usuario + setor} setor={setor} />}
  </section>;
}

function Publicacoes({ setor }) {
  const [versao, renovar] = useState(0);
  const [envio, informar] = useState('');
  const [ocupado, ocupar] = useState(false);
  const permissoes = useSupabaseQuery(() => supabase.from('institucional_permissoes').select('acao').eq('setor', setor).eq('acao','publicar'), [setor]);
  const turmas = useSupabaseQuery(() => supabase.from('institucional_turmas').select('id,nome,ano_letivo').eq('ativa', true).order('nome'), []);
  const lista = useSupabaseQuery(() => supabase.from('institucional_publicacoes').select('id,titulo,texto,criado_em').eq('setor',setor).order('criado_em',{ascending:false}).limit(30), [setor,versao]);
  async function publicar(evento) {
    evento.preventDefault();
    if (ocupado) return;
    const form = evento.currentTarget;
    const campos = new FormData(form);
    ocupar(true);
    try {
      const {error} = await supabase.from('institucional_publicacoes').insert({setor, titulo:campos.get('titulo').trim(), texto:campos.get('texto').trim(), turma:campos.get('turma') === 'escola' ? null : campos.get('turma')});
      if (error) throw error;
      form.reset();
      informar('Comunicado publicado.');
      renovar(v => v + 1);
    } catch { informar('Falha ao publicar o comunicado.'); }
    finally { ocupar(false); }
  }
  return <section className="card section-gap">
    <h2>{setores.find(item => item[0] === setor)[1]} · Comunicados</h2>
    {lista.loading ? <p role="status">Carregando comunicados…</p> : lista.error ? <p role="status">Consulta indisponível. <button onClick={() => renovar(v => v + 1)}>Tentar novamente</button></p> :
      lista.data?.length ? lista.data.map(item => <article key={item.id}><h3>{item.titulo}</h3><p>{item.texto}</p></article>) : <p>Nenhum comunicado disponível para sua conta.</p>}
    {permissoes.data?.length > 0 && <form className="ce-form" onSubmit={publicar}>
      <h3>Publicar comunicado</h3>
      <label>Título<input name="titulo" required maxLength={140} /></label>
      <label>Comunicado<textarea name="texto" required maxLength={4000} /></label>
      <label>Público<select name="turma" required defaultValue=""><option value="" disabled>Selecione o público</option>
        <option value="escola">Toda a escola</option>{turmas.data?.map(t => <option key={t.id} value={t.id}>{t.nome} · {t.ano_letivo}</option>)}</select></label>
      <button disabled={ocupado}>Publicar comunicado</button><p role="status">{envio}</p>
    </form>}
  </section>;
}

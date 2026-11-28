import { useEffect, useState } from 'react';
import { Info, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase.js';
import Feedback from '../Feedback.jsx';

const sucesso = (texto) => ({ tipo: 'sucesso', texto });
const erro = (texto) => ({ tipo: 'erro', texto });

export function ApresentacaoForm() {
  const [dados, setDados] = useState({ titulo: '', texto: '' });
  const [carregado, setCarregado] = useState(false);
  const [status, setStatus] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    supabase.from('apresentacao').select('*').eq('id', 1).then(({ data }) => {
      const info = data?.[0];
      if (info) setDados({ titulo: info.titulo ?? '', texto: info.texto ?? '' });
      setCarregado(true);
    });
  }, []);

  const alterar = (campo) => (e) => setDados({ ...dados, [campo]: e.target.value });

  async function enviar(e) {
    e.preventDefault();
    setEnviando(true);
    setStatus(null);
    const { error } = await supabase
      .from('apresentacao')
      .update({ titulo: dados.titulo, texto: dados.texto || null, atualizado_em: new Date().toISOString() })
      .eq('id', 1);
    setEnviando(false);
    setStatus(error ? erro('Não foi possível atualizar a apresentação.') : sucesso('Apresentação atualizada.'));
  }

  return (
    <form className="card admin-form" onSubmit={enviar}>
      <h2><Info size={20} aria-hidden="true" /> Apresentação do GEA</h2>
      {!carregado && <p className="muted">Carregando...</p>}
      <div className="field"><label htmlFor="ap-titulo">Título</label><input id="ap-titulo" required value={dados.titulo} onChange={alterar('titulo')} /></div>
      <div className="field"><label htmlFor="ap-texto">Texto de apresentação</label><textarea id="ap-texto" rows={8} value={dados.texto} onChange={alterar('texto')} /></div>
      <button type="submit" className="button button-primary" disabled={enviando || !carregado}><Save size={18} aria-hidden="true" /> Atualizar apresentação</button>
      <Feedback status={status} />
    </form>
  );
}

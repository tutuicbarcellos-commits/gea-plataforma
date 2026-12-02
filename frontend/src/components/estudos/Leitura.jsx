import { useState } from 'react';
import { supabase } from '../../lib/supabase.js';
import { useSupabaseQuery } from '../../hooks/useSupabaseQuery.js';

export default function Leitura({ id }) {
  const [tentativa, tentar] = useState(0);
  const { data, error, loading } = useSupabaseQuery(() => supabase.from('estudos_recursos')
    .select('texto,permissao_texto').eq('id', id).single(), [id, tentativa]);
  if (loading) return <p role="status">Abrindo leitura…</p>;
  if (error) return <p role="alert">Leitura indisponível. <button onClick={() => tentar(v => v + 1)}>Tentar novamente</button></p>;
  return <div><p className="est-nota">{data.texto}</p><small>{data.permissao_texto}</small></div>;
}

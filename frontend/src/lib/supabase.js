import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const configuracaoOk = Boolean(url && publishableKey);

function obterCliente() {
  if (!configuracaoOk) return null;
  const cacheLocal = import.meta.env.DEV && typeof window !== 'undefined';
  const anterior = cacheLocal && globalThis.__geaSupabase;
  if (anterior && anterior.url === url && anterior.publishableKey === publishableKey) {
    return anterior.cliente;
  }

  const cliente = createClient(url, publishableKey, {
    db: { timeout: 15000, retry: true },
  });
  if (cacheLocal) globalThis.__geaSupabase = { url, publishableKey, cliente };
  return cliente;
}

export const supabase = obterCliente();

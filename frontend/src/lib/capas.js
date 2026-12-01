import { supabase } from './supabase.js';

const prefixo = '/storage/v1/object/public/noticias/';
const arquivo = /^[\w-]+\.(?:png|jpe?g|webp)$/i;

export function caminhoDaCapa(valor) {
  if (!valor) return null;
  if (arquivo.test(valor)) return valor;
  try {
    const url = new URL(valor);
    const projeto = new URL(import.meta.env.VITE_SUPABASE_URL);
    if (url.origin !== projeto.origin || !url.pathname.startsWith(prefixo)) return null;
    return decodeURIComponent(url.pathname.slice(prefixo.length));
  } catch {
    return null;
  }
}

// A API assina somente os arquivos que a política de leitura permite.
export async function carregarCapas(consulta) {
  const resultado = await consulta;
  if (resultado.error || !resultado.data?.length) return resultado;
  const caminhos = [...new Set(resultado.data.map(n => caminhoDaCapa(n.imagem_url)).filter(Boolean))];
  const assinadas = new Map();
  if (caminhos.length) {
    const { data } = await supabase.storage.from('noticias').createSignedUrls(caminhos, 300);
    for (const item of data ?? []) {
      if (item.signedUrl && !item.error) assinadas.set(item.path, item.signedUrl);
    }
  }
  return {
    ...resultado,
    data: resultado.data.map(n => {
      const caminho = caminhoDaCapa(n.imagem_url);
      const externa = /^https:\/\//i.test(n.imagem_url ?? '') ? n.imagem_url : null;
      return { ...n, imagem_url: caminho ? assinadas.get(caminho) ?? null : externa };
    }),
  };
}

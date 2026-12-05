import { useEffect, useState } from 'react';

export default function ConsultaExterna({ termo }) {
  const [tentativa, repetir] = useState(0);
  const [dados, atualizar] = useState({ estado: 'buscando', artigos: [] });
  useEffect(() => {
    const controle = new AbortController();
    let ativo = true;
    const limite = setTimeout(() => controle.abort(), 12000);
    atualizar({ estado: 'buscando', artigos: [] });
    async function consultar() {
      try {
        const params = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: termo,
          gsrnamespace: '0', gsrlimit: '3', prop: 'extracts', exintro: '1', explaintext: '1',
          exlimit: '3', exchars: '750', format: 'json', formatversion: '2', origin: '*' });
        const resposta = await fetch('https://pt.wikipedia.org/w/api.php?' + params,
          { signal: controle.signal, credentials: 'omit', referrerPolicy: 'no-referrer' });
        if (!resposta.ok) throw Error();
        const json = await resposta.json();
        if (json.error) throw Error();
        const artigos = (json.query?.pages || []).sort((a,b) => a.index - b.index);
        if (ativo) atualizar({ estado: 'pronto', artigos });
      } catch {
        if (ativo) atualizar({ estado: 'erro', artigos: [] });
      } finally { clearTimeout(limite); }
    }
    consultar();
    return () => { ativo = false; clearTimeout(limite); controle.abort(); };
  }, [termo, tentativa]);
  return <section aria-label="Leituras sobre o assunto">
    <h3>Leituras sobre “{termo}”</h3>
    <p role="status">{dados.estado === 'buscando' ? 'Buscando leituras…' : dados.estado === 'erro' ?
      'A fonte está indisponível.' : dados.artigos.length ? 'Fonte: Wikipédia em português' : 'Nenhuma leitura encontrada. Experimente outro termo.'}</p>
    {dados.estado === 'erro' && <button onClick={() => repetir(n => n + 1)}>Tentar novamente</button>}
    <ul className="est-lista">{dados.artigos.map(item => <li key={item.pageid}>
      <h4><a href={'https://pt.wikipedia.org/?curid=' + item.pageid} target="_blank" rel="noopener noreferrer">{item.title}</a></h4>
      <p>{item.extract}</p>
    </li>)}</ul>
    {!!dados.artigos.length && <small>Textos de colaboradores da Wikipédia · <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br" target="_blank" rel="noopener noreferrer">CC BY-SA</a></small>}
  </section>;
}

import { useEffect, useRef, useState } from 'react';

export default function ConsultaExterna({ termo }) {
  const [estado, mudar] = useState('inicial');
  const [artigo, mostrar] = useState(null);
  const pedido = useRef(null);
  useEffect(() => () => pedido.current?.abort(), []);

  async function consultar() {
    pedido.current?.abort();
    const controle = new AbortController();
    pedido.current = controle;
    mudar('carregando');
    const limite = setTimeout(() => controle.abort(), 12000);
    try {
      const params = new URLSearchParams({ action:'query', generator:'search', gsrsearch:termo,
        gsrnamespace:'0', gsrlimit:'1', prop:'extracts', exintro:'1', explaintext:'1',
        exchars:'1600', format:'json', formatversion:'2', origin:'*' });
      const resposta = await fetch('https://pt.wikipedia.org/w/api.php?' + params, {
        signal:controle.signal, credentials:'omit', referrerPolicy:'no-referrer',
      });
      if (!resposta.ok) throw Error();
      const dados = await resposta.json();
      if (dados.error) throw Error();
      const pagina = dados.query?.pages?.[0];
      mostrar(pagina);
      mudar(pagina?.extract?.trim() ? 'pronto' : 'vazio');
    } catch {
      mudar('erro');
    } finally {
      clearTimeout(limite);
    }
  }

  return <section aria-label="Leitura complementar">
    <h3>Leitura complementar</h3>
    {estado === 'pronto' ? <article>
      <h4>{artigo.title}</h4><p className="est-nota">{artigo.extract}</p>
      <small>Trecho de colaboradores da <a href={'https://pt.wikipedia.org/?curid='+artigo.pageid} target="_blank" rel="noopener noreferrer">Wikipédia em português</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br" target="_blank" rel="noopener noreferrer">CC BY-SA</a></small>
    </article> : <>
      <p role="status">{estado === 'erro' ? 'Não foi possível carregar a leitura.' : estado === 'vazio' ? 'A fonte não retornou um trecho para este assunto.' :
        estado === 'carregando' ? 'Buscando leitura…' : 'Consulte a Wikipédia para ler uma introdução aqui. A consulta envia o termo pesquisado à fonte.'}</p>
      <button type="button" disabled={estado === 'carregando'} onClick={consultar}>Carregar leitura sobre “{termo}”</button>
    </>}
  </section>;
}

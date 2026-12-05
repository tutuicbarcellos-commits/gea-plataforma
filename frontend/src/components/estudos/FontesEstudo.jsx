const materiais = [
  { termos: ['probabilidade', 'probabilidades', 'chance'], titulo: 'Introdução à probabilidade teórica', fonte: 'Khan Academy', url: 'https://pt.khanacademy.org/math/pt-9-ano/probabilidade-e-estistica-9ano/pt-probabilidade-bsica-3/v/basic-probability' },
  { termos: ['bioma', 'biomas', 'vegetacao'], titulo: 'IBGE Explica: Biomas', fonte: 'IBGE', url: 'https://youtu.be/uHYgh89B67w' },
  { termos: ['tectonica', 'tectonicas', 'terremoto'], titulo: 'Placas tectônicas', fonte: 'Khan Academy', url: 'https://pt.khanacademy.org/science/7-ano/a-terra-dinamica/movimentos-da-terra-placas-tectonicas/v/placas-tectonicas' },
  { termos: ['clima', 'relevo'], titulo: 'Relevo e clima do Brasil', fonte: 'IBGE Educa', url: 'https://educa.ibge.gov.br/jovens/conheca-o-brasil/territorio/19634-relevo-e-clima.html' },
];

export default function FontesEstudo({ termo, disciplina, serie }) {
  const palavras = termo.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/\W+/);
  const encontrados = materiais.filter(item => item.termos.some(t => palavras.includes(t)));
  const pesquisa = [termo, disciplina, serie, 'videoaula em português'].filter(Boolean).join(' ');
  return <section aria-label="Fontes de estudo">
    {encontrados.length > 0 && <><h3>Para estudar agora</h3><ul>{encontrados.map(item =>
      <li key={item.url}><a href={item.url} target="_blank" rel="noopener noreferrer">{item.titulo}</a> · {item.fonte}</li>)}</ul></>}
    <a href={'https://www.youtube.com/results?search_query=' + encodeURIComponent(pesquisa)} target="_blank" rel="noopener noreferrer">Buscar videoaulas sobre “{termo}” no YouTube</a>
  </section>;
}

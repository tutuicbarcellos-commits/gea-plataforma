import { useMemo } from "react";
const portais = [
  {nome:"Portal da OBMEP",url:"https://portaldaobmep.impa.br/",disciplinas:["Matemática"],descricao:"Aulas de matemática do IMPA."},
  {nome:"Khan Academy Brasil",url:"https://pt.khanacademy.org/brasil",disciplinas:["Matemática","Português","Ciências da Natureza","Física","Química","Biologia","Produção Textual"],descricao:"Cursos e atividades de aprendizagem."},
  {nome:"IBGE Educa",url:"https://educa.ibge.gov.br/",disciplinas:["Geografia","História","Sociologia","Ciências da Natureza"],descricao:"Informações educacionais sobre o Brasil."},
  {nome:"Portal do Professor • MEC",url:"https://portaldoprofessor.mec.gov.br/recursos.html",disciplinas:[],descricao:"Recursos educacionais pesquisáveis."},
  {nome:"Toda Matéria",url:"https://www.todamateria.com.br/materias/",disciplinas:[],descricao:"Índice de matérias do ensino fundamental e médio."}
];
export const provasOficiais = [
  {nome:"INEP • Provas e gabaritos do ENEM",url:"https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/"},
  {nome:"UFRGS • COPERSE",url:"https://www.ufrgs.br/coperse/"},
];
export default function FontesEstudo({ termo="", disciplina="", serie }) {
  const encontrados = useMemo(()=>portais.filter(p=>!disciplina||!p.disciplinas.length||p.disciplinas.includes(disciplina)),[disciplina]);
  if (/@|https?:|\d{7}/i.test(termo)) return null;
  return <details aria-label="Portais de estudo"><summary>Outras fontes de estudo</summary>
    <p>Consulte estes portais para encontrar leituras e exercícios adicionais. Os links abrem os índices oficiais ou educacionais; não são resultados específicos verificados para este assunto.</p>
    <ul>{encontrados.map(item=><li key={item.url}><a href={item.url} target="_blank" rel="noopener noreferrer">{item.nome}</a> · {item.descricao}</li>)}</ul>
  </details>
}

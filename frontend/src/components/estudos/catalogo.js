import { aulas } from './aulas.js';
import { catalogoNovasAulas } from './catalogoDados.js';

const aliases = {
  'Equação do segundo grau':['equação quadrática','equação 2 grau','equações de 2º grau','fórmula de bhaskara','equação de bhaskara'],
  'Equação do primeiro grau':['equação linear','equação 1 grau','equações de 1º grau'],
  'Trigonometria':['relações trigonométricas','razões trigonométricas'],
  'Cinemática':['mru','muv','mu','movimento retilíneo uniforme','movimento uniformemente variado'],
  'Genética':['primeira lei de mendel','1ª lei de mendel','lei da segregação','cruzamentos mendelianos'],
  'Revolução Francesa':['antigo regime','revolucao de 1789'],
  'Ligações químicas':['ligacao metalica','ligacoes ionicas e covalentes','ligações covalentes','ligações iônicas'],
  'Interpretação de texto':['compreensão textual','interpretação textual'],
  'Simple past':['past simple','verbo no passado'],
  'Leis de Newton':['leis do movimento','segunda lei de newton','terceira lei de newton'],
  'Redação do ENEM':['redacao dissertativa argumentativa','redação dissertativo argumentativa','proposta de intervenção']
};
const semAcento = s=>String(s??'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
export function normalizarCatalogo(s){
 return semAcento(s)
 .replace(/\b1\s*[º°ªoa]?\s*(?=grau\b|lei\b)/g,'primeiro ')
 .replace(/\b2\s*[º°ªoa]?\s*(?=grau\b|lei\b)/g,'segundo ')
 .replace(/\bprimeira\b/g,'primeiro').replace(/\bsegunda\b/g,'segundo')
 .replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
}
const ignorar = new Set('a o as os de da do das dos e em por para com um uma uns umas ao aos na no nas nos se que qual quais como sobre quero estudar estudo aprender entendi nao entender me explique explica explicacao calcular exercicios exercicio questoes questao simulado simulados teste testar praticar revisao revisar resumo resumos flashcard flashcards video videoaula videoaulas videos assistir conteudo material materia introducao'.split(' '));
const palavras = s=>normalizarCatalogo(s).split(' ').filter(t=>t&&!ignorar.has(t));
const chave = a=>normalizarCatalogo(a.disciplina)+'|'+normalizarCatalogo(a.titulo);
const ciencias = ['Fisica','Quimica','Biologia','Ciencias da Natureza'].map(semAcento);
const grupoPort = ['Português','Produção Textual','Literatura'].map(semAcento);
function compativel(a,disciplina){
 if(!disciplina)return true;
 const d=semAcento(disciplina),ad=semAcento(a.disciplina);
 return d===ad || (ciencias.includes(ad)&&d==='ciencias da natureza') ||
  (ad==='ciencias da natureza'&&ciencias.includes(d)) ||
  (d==='portugues'&&grupoPort.includes(ad));
}
export const catalogoAulas = [...new Map([...aulas,...catalogoNovasAulas].map(a=>[chave(a),{
 ...a,termos:[...new Set([...a.termos,...(aliases[a.titulo]||[])])]
}])).values()];

const indice = new Map(catalogoAulas.map(a=>[a,{
 disciplina:normalizarCatalogo(a.disciplina),
 nomes:[a.titulo,...a.termos].filter(t=>normalizarCatalogo(t)!==normalizarCatalogo(a.disciplina))
 .map(t=>({normal:normalizarCatalogo(t),tokens:palavras(t)})).filter(t=>t.tokens.length)
}]));

function distancia(a,b){
 // Levenshtein com uma troca de dois caracteres adjacentes.
 const m=Array.from({length:a.length+1},(_,i)=>[i]);
 for(let j=0;j<=b.length;j++)m[0][j]=j;
 for(let i=1;i<=a.length;i++)for(let j=1;j<=b.length;j++){
   m[i][j]=Math.min(m[i-1][j]+1,m[i][j-1]+1,m[i-1][j-1]+Number(a[i-1]!==b[j-1]));
   if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])
     m[i][j]=Math.min(m[i][j],m[i-2][j-2]+1);
 }
 return m[a.length][b.length];
}
function forca(a,b){
 if(a===b)return 1;
 if(a.length>3&&b.length>3&&(a===b+'s'||b===a+'s'))return .97;
 if(a.length>=4&&b.length>=4&&Math.abs(a.length-b.length)<=1&&distancia(a,b)===1)return .82;
 if(a.length>=8&&b.length>=8&&Math.abs(a.length-b.length)<=2&&distancia(a,b)<=2)return .70;
 return 0;
}
function nota(a,frase,tokens){
 const item=indice.get(a);
 if(frase===item.disciplina)return 10;
 let melhor=0;
 for(const nome of item.nomes){
   if(nome.normal===frase)return 1000;
   if(nome.tokens.join(' ')===tokens.join(' '))melhor=Math.max(melhor,950+nome.tokens.length);
   if(nome.tokens.join('')===tokens.join(''))melhor=Math.max(melhor,940+nome.tokens.length);
   if((' '+frase+' ').includes(' '+nome.normal+' '))melhor=Math.max(melhor,600+nome.tokens.length*20+nome.normal.length);
   const correspondencias=tokens.map(t=>Math.max(...nome.tokens.map(n=>forca(t,n))));
   // Evita equiparar temas só por um termo genérico.
   if(correspondencias.some(x=>x===0))continue;
   const nomeCoverage=nome.tokens.filter(n=>tokens.some(t=>forca(t,n)>0)).length/nome.tokens.length;
   const media=correspondencias.reduce((s,x)=>s+x,0)/tokens.length;
   if(nomeCoverage<.5)continue;
   melhor=Math.max(melhor,media*100+nomeCoverage*25+tokens.length);
 }
 return melhor;
}
export function buscarCatalogo(termo,disciplina='',ano=0,grade=[]){
 const frase=normalizarCatalogo(termo);
 const tokens=palavras(termo);
 const curriculo=Array.isArray(grade)&&ano?grade.filter(i=>Number(i.ano)===Number(ano)).map(i=>i.disciplina):[];
 const candidatos=catalogoAulas.filter(a=>compativel(a,disciplina)&&(!curriculo.length||curriculo.some(d=>compativel(a,d))));
 if(!frase)return candidatos.filter(a=>!ano||!a.anos||a.anos.includes(Number(ano)));
 if(!tokens.length)return [];
 return candidatos.map(a=>({a,nota:nota(a,frase,tokens)})).filter(i=>i.nota>0)
 .map(i=>({...i,nota:i.nota+Number(Boolean(ano&&i.a.anos?.includes(Number(ano))))*2}))
 .sort((a,b)=>b.nota-a.nota||a.a.titulo.localeCompare(b.a.titulo,'pt-BR'))
 .map(i=>i.a);
}
export function buscarAulaCatalogo(termo,disciplina='',ano=0,grade=[]){
 if(!normalizarCatalogo(termo))return null;
 const encontrados=buscarCatalogo(termo,disciplina,ano,grade);
 if(encontrados.length>1&&encontrados.some(a=>normalizarCatalogo(a.disciplina)===normalizarCatalogo(termo)))return null;
 return encontrados[0]||null;
}

// Portais públicos consultados no desenvolvimento. São índices de navegação,
// não garantias de textos específicos, APIs de busca ou licenças de reprodução.
export const portaisEducacionais = [
 {titulo:'Portal da Matemática da OBMEP',url:'https://portaldaobmep.impa.br/',disciplinas:['Matemática','Física']},
 {titulo:'Khan Academy Brasil',url:'https://pt.khanacademy.org/brasil',disciplinas:['Matemática','Ciências da Natureza','Português']},
 {titulo:'IBGE Educa — Jovens',url:'https://educa.ibge.gov.br/jovens/conheca-o-brasil/territorio/20591-introducao.html',disciplinas:['Geografia']},
 {titulo:'INEP — Provas e gabaritos do ENEM',url:'https://www.gov.br/inep/pt-br/areas-de-atuacao/avaliacao-e-exames-educacionais/enem/provas-e-gabaritos/',disciplinas:[]}
];

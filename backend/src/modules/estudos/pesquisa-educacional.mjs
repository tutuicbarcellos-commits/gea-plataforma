// Busca lexical em português. Não gera conteúdo e não supõe a existência de uma aula.
export const normalizar = (value = "") => String(value)
  .toLowerCase()
  .normalize("NFD")
  .replace(/[\u0300-\u036f]/g, "")
  .replace(/\b([12])\s*[ºª°]\s*(grau|lei)\b/g, "$1 $2")
  .replace(/[^a-z0-9]+/g, " ")
  .trim();

const aliases = [
  ["equacao do segundo grau", ["equacao quadratica", "equacao de segundo grau", "equacao 2 grau", "equacao do 2 grau", "equacao 2o grau", "formula de bhaskara", "bhaskara"]],
  ["funcao quadratica", ["funcao do segundo grau", "funcao de segundo grau", "funcao do 2 grau"]],
  ["equacao do primeiro grau", ["equacao linear", "equacao 1 grau", "equacao do 1 grau"]],
  ["primeira lei de mendel", ["primeira lei mendel", "1 lei de mendel", "1 lei mendel", "lei da segregacao dos fatores", "lei da segregacao"]],
  ["segunda lei de mendel", ["segunda lei mendel", "2 lei de mendel", "2 lei mendel", "lei da segregacao independente"]],
  ["movimento retilineo uniforme", ["movimento uniforme", "mru"]],
  ["calor sensivel", ["calorimetria calor sensivel", "quantidade de calor sensivel"]],
  ["replicacao do dna", ["duplicacao do dna", "replicacao dna", "duplicacao dna"]],
  ["revolucao de outubro", ["revolucao bolchevique"]],
  ["guerra fria", ["conflito bipolar"]],
  ["ligacoes quimicas", ["ligacao quimica"]],
  ["analise combinatoria", ["combinatoria"]],
  ["porcentagem", ["percentagem", "percentual"]],
  ["sistema solar", ["planetas do sistema solar"]],
  ["concordancia verbal", ["concordar verbo"]],
  ["sujeito e predicado", ["sujeito predicado"]],
  ["simple past", ["past simple", "passado simples"]],
  ["sintese de proteinas", ["sintese proteica"]],
  ["teorema de pitagoras", ["pitagoras"]],
  ["tabela periodica", ["classificacao periodica dos elementos"]],
];

const paradas = new Set(("a o as os um uma uns umas de da do das dos em no na nos nas e ou por para com sem ao aos como sobre que qual quais quanto quantos fazer calcular estudar aprender entendi quero preciso saber me explica explicar exercicio exercicios questao questoes simulado simulados resumo resumos video videos videoaula videoaulas aula aulas ensino escolar").split(" "));
const vocabulario = [...new Set((aliases.flatMap(([canon, alts]) => [canon, ...alts]).join(" ") + " fotossintese termodinamica trigonometria probabilidade equilibrio quimico velocidade gentrificacao existencialismo filosofico geometria molecular calor fracao fracoes matematica portugues ciencias historia geografia fisica biologia sociologia literatura filosofia verbos clima relevo cartografia ecossistema ecologia hidrografia metabolismo mitose meiose acidos bases ondas optica magnetismo eletricidade estatistica funcoes logaritmo exponencial polinomio gravitacao preposicao adverbio substantivo predicado conjugacao atmosfera citologia celula hidrocarbonetos").split(" "))].filter(t => t.length >= 6);

function distancia1(a, b) {
  if (a === b) return true;
  if (Math.min(a.length,b.length) < 5 || Math.abs(a.length-b.length) > 1) return false;
  let i = 0, j = 0, erros = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++erros > 1) return false;
    if (a.length >= b.length) i++;
    if (b.length >= a.length) j++;
  }
  return erros + (a.length-i) + (b.length-j) <= 1;
}

function corrigir(token) {
  if (token.length < 6 || vocabulario.includes(token)) return token;
  const possiveis = vocabulario.filter(t => distancia1(token,t));
  return possiveis.length === 1 ? possiveis[0] : token;
}

function semIntro(t) {
  return t.replace(/^(?:(?:eu )?quero (?:estudar|aprender|entender|saber)(?: sobre)?|preciso estudar|como (?:calcular|resolver|estudar|funciona|fazer)|o que e|qual e|me explique|videoaula sobre|videoaula de|exercicios sobre|aula sobre|resumo sobre)\s+/, "");
}
export function prepararConsulta(q) {
  let base = semIntro(normalizar(q));
  if (!base) base = normalizar(q);
  const correcoes = base.split(" ").map(corrigir).join(" ");
  const canon = aliases.find(([name, lista]) => name === correcoes || lista.includes(correcoes));
  const principal = canon?.[0] || correcoes;
  return { principal, variantes: [...new Set([principal, ...(canon?.[1] || []), base, correcoes])] };
}

export function tokens(value) {
  return normalizar(value).split(" ").filter(t => t && !paradas.has(t));
}

function tokenIgual(a, b) {
  if (a === b) return true;
  if (Math.min(a.length,b.length) >= 4 && (a+"s" === b || b+"s" === a || a.replace(/oes$/, "ao") === b || b.replace(/oes$/, "ao") === a)) return true;
  return distancia1(a,b);
}

function cobertura(consulta, alvo) {
  if (!consulta.length) return 0;
  return consulta.filter(t => alvo.some(p => tokenIgual(t,p))).length / consulta.length;
}

// Assunto curto exige correspondência completa no título. Para assuntos mais
// longos, aceita título muito próximo ou confirmação adicional na descrição.
export function relevancia(consulta, titulo, descricao="") {
  const t = tokens(titulo);
  const d = tokens(String(descricao || "").slice(0,1200));
  // A grafia numérica de grau/lei também expressa uma distinção de assunto.
  // Não confundir com a série escolar ("1º ano", por exemplo).
  const ordinaisPorExtenso = texto => normalizar(texto)
    .replace(/\b([12])(?:o|a)?\s+(grau|lei)\b/g, (_, n, termo) =>
      (termo === "lei" ? (n === "1" ? "primeira" : "segunda") : (n === "1" ? "primeiro" : "segundo")) + " " + termo);
  const foco = tokens(ordinaisPorExtenso(consulta.principal));
  const tituloConflitos = tokens(ordinaisPorExtenso(titulo));
  // Não confunde subtemas que diferem por uma palavra essencial.
  for (const grupo of [["primeiro","segundo"],["primeira","segunda"],["sensivel","latente"],["senos","cossenos"],["mitose","meiose"],["anabolismo","catabolismo"]]) {
    const escolhido = grupo.find(p=>foco.includes(p));
    if (escolhido && !tituloConflitos.includes(escolhido) && grupo.some(p=>p!==escolhido && tituloConflitos.includes(p))) return 0;
  }
  let melhor = 0;
  for (const variante of consulta.variantes) {
    const termos = tokens(variante);
    if (!termos.length) continue;
    const tituloRel = cobertura(termos,t);
    const descRel = cobertura(termos,d);
    if (termos.length <= 2 ? tituloRel === 1 : tituloRel >= .75 || (tituloRel >= .6 && descRel >= .9)) {
      melhor = Math.max(melhor, .9*tituloRel + .1*descRel);
    }
  }
  return melhor;
}

const disciplinas = [
  "Matemática", "Português", "Língua Portuguesa", "Ciências", "Ciências da Natureza", "Ciências Naturais",
  "Física", "Química", "Biologia", "Filosofia", "Ensino Religioso", "Artes", "História", "Geografia",
  "Inglês", "Educação Física", "Literatura", "Produção Textual", "Sociologia",
];
export const resolverDisciplina = (value) => value === undefined || value === "" ? "" : disciplinas.find(d => normalizar(d) === normalizar(value));
export function consultaSegura(value) {
  if (typeof value !== "string" || value.trim().length < 2 || value.length > 100 || /[\x00-\x1F\x7F]/.test(value)) return false;
  if (/@|https?:|www\.|\b\d(?:[. ()+-]*\d){6,}\b/i.test(value)) return false;
  return tokens(value).length > 0;
}

const didatico = /\b(?:aula|aulas|videoaula|videoaulas|educacao|educacional|professor|professora|explicado|explicada|explicacao|aprenda|aprendendo|exercicio|exercicios|questoes|estude|resumo|ensino|vestibular|enem|khan academy|obmep|passo a passo|licao|definicao|conceitos?)\b/;
const inapropriado = /\b(?:shorts|patrocinado|sorteio|aposta|cassino|pornografia|pornografico|pornografica|nudes|sexualmente explicito|conteudo adulto|gore|compilacao de memes)\b/;
export function adequadoEducacional(snippet, confirmado) {
  const t = normalizar(snippet.title);
  const d = normalizar((snippet.description || "").slice(0,1000));
  const c = normalizar(snippet.channelTitle || "");
  if (inapropriado.test(t) || inapropriado.test(d)) return false;
  return confirmado || snippet.categoryId === "27" || didatico.test(t) || didatico.test(c);
}

export function nivelCompativel(titulo, ano, disciplina="") {
  if (!ano) return true;
  const t = normalizar(titulo);
  const ensino = ano <= 9 ? "fundamental" : "medio";
  if (ensino === "fundamental" && /\b(?:ensino medio|universitario|nivel universitario|ensino superior)\b/.test(t)) return false;
  if (ensino === "medio" && /\bensino fundamental\b/.test(t)) return false;
  const serie = t.match(/\b([1-9])\s*(?:ano|serie)\b/);
  if (serie && Number(serie[1]) !== (ano > 9 ? ano - 9 : ano)) return false;
  return true;
}

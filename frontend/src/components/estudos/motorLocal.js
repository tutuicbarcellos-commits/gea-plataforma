import { aulas } from './aulas.js';

export function normalizar(texto) {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
}

function parecido(a,b) {
  if (b.length < 6 || Math.abs(a.length-b.length)>1) return false;
  let linha = Array.from({length:b.length+1}, (_,i)=>i);
  for (const x of a) {
    const anterior = linha;
    linha = [anterior[0]+1];
    for (let i=0; i<b.length; i++) {
      linha.push(Math.min(linha[i]+1, anterior[i+1]+1, anterior[i]+Number(x!==b[i])));
    }
  }
  return linha[b.length]<=1;
}

export function buscarAula(termo,disciplina='') {
  const texto = normalizar(termo);
  const palavras = texto.split(' ');
  let melhor = null;
  let pontos = 0;
  for (const aula of aulas) {
    if (disciplina && !compativel(aula,disciplina)) continue;
    for (const chave of [aula.titulo,...aula.termos]) {
      const nome = normalizar(chave);
      if (nome===normalizar(aula.disciplina) && nome!==texto) continue;
      if (nome==='equacao' && texto.includes('grau') && !/primeiro|1/.test(texto)) continue;
      let nota = 0;
      if ((' '+texto+' ').includes(' '+nome+' ')) nota = 10+nome.length;
      else if (!nome.includes(' ') && palavras.some(p=>parecido(p,nome))) nota=1;
      if (nota>pontos) {
        pontos=nota;
        melhor=aula;
      }
    }
  }
  return melhor;
}

export function gerar(aula, indice, nivel, base) {
  if (aula.gerar) return aula.gerar(base+indice,nivel+1);
  if (aula.questoes) return aula.questoes[indice];
  const n = base + indice;
  const a = n+2;
  const b = n+4;
  if (aula.titulo==='Probabilidade') {
    if (nivel===2) return ['Uma caixa tem '+a+' fichas azuis e '+b+' verdes. Após retirar uma azul sem reposição, qual a chance de sair outra azul?', (a-1)+'/'+(a+b-1), a+'/'+(a+b), 'Retire uma azul tanto do numerador quanto do total.'];
    if (nivel===1) return ['Uma moeda justa e um dado justo de '+(2*n)+' faces numeradas de 1 a '+(2*n)+' são independentes. Chance de cara e número 1?', '1/'+(4*n), '1/'+(2*n), 'Multiplique 1/2 por 1/'+(2*n)+'.'];
    return ['Sorteie uma das '+(a+b)+' fichas equiprováveis. Se '+a+' são azuis, qual a chance de azul?', a+'/'+(a+b), b+'/'+(a+b), 'Divida as '+a+' favoráveis pelo total de '+(a+b)+'.'];
  }
  if (aula.titulo==='Trigonometria') {
    const razao = ['seno','cosseno','tangente'][nivel];
    const lados = ['oposto / hipotenusa','adjacente / hipotenusa','oposto / adjacente'][nivel];
    return ['Para um ângulo agudo, os catetos oposto e adjacente medem '+3*n+' e '+4*n+' cm. Quanto vale o '+razao+'?', [3*n+'/'+(5*n),4*n+'/'+(5*n),3*n+'/'+(4*n)][nivel], 4*n+'/'+(3*n), 'Por Pitágoras, a hipotenusa mede '+5*n+' cm. Use '+lados+'.'];
  }
  if (nivel===2) return ['Um corpo de '+n+' kg recebe forças opostas de '+(a+b)+' N e '+b+' N. Qual o módulo da aceleração em m/s²?', a+'/'+n, (a+b)+'/'+n, 'Subtraia as forças e divida o resultado pela massa.'];
  if (nivel===1) return ['Uma força resultante de '+a*n+' N atua em '+n+' kg. Qual a aceleração em m/s²?', String(a),String(a*n),'Divida a força resultante pela massa.'];
  return ['Qual a força resultante em N para acelerar '+n+' kg a '+a+' m/s²?',String(a*n),String(a+n),'Multiplique massa por aceleração.'];
}

export function compativel(aula,disciplina) {
  if (disciplina===aula.disciplina) return true;
  if (disciplina==='Ciências da Natureza') return ['Física','Biologia','Química'].includes(aula.disciplina);
  return disciplina==='Português' && aula.disciplina==='Produção Textual';
}

export function intencao(termo) {
  const frase=normalizar(termo);
  if (/\b(simulado|simulados|teste|testar)\b/.test(frase)) return 'Testar';
  if (/\b(exercicios?|questoes|praticar)\b/.test(frase)) return 'Praticar';
  if (/\b(videoaulas?|videos?|assistir)\b/.test(frase)) return 'Assistir';
  if (/\b(resumo|revisar|flashcards?)\b/.test(frase)) return 'Revisar';
  return '';
}

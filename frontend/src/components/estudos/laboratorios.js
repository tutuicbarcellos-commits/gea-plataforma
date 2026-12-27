const modelos = [
 ['Equação do segundo grau','equação quadrática|equação de segundo grau|equação do 2 grau|bhaskara|equações do segundo grau','KarCkEGZqXA',
 'Na forma ax² + bx + c = 0, a é diferente de zero. Calcule Δ = b² − 4ac. Se Δ é positivo, as duas raízes são (−b ± √Δ)/(2a). Quando Δ é zero há uma raiz dupla. Se for negativo, não há raízes reais.',
 (n,k)=>['Quais são as raízes de x² − '+(2*n+k)+'x + '+n*(n+k)+' = 0?',n+' e '+(n+k), '−'+n+' e −'+(n+k),'O produto é '+n*(n+k)+' e a soma deve ser positiva, '+(2*n+k)+'. Fatorando, temos (x − '+n+')(x − '+(n+k)+') = 0. Igualando cada fator a zero, obtemos as duas raízes positivas.']],

  ['Frações','fração|soma de frações','jUXxH0UWXFs',
    'Com denominadores iguais, some os numeradores e mantenha o tamanho de cada parte. Para denominadores diferentes, primeiro encontre frações equivalentes com a mesma base.',
    (n,k)=>['Quanto é '+n+'/12 + '+k+'/12?',(n+k)+'/12',(n+k)+'/24','As partes continuam sendo doze avos. Some '+n+' e '+k+'.']],
  ['Porcentagem','percentual|desconto|por cento','ZIIIllmqYkc',
    'Uma porcentagem indica quantas partes de cem são consideradas. Para encontrar p% de um valor, multiplique o valor por p e divida por 100.',
    (n,k)=>['Qual o valor de '+10*k+'% de '+10*n+'?',n*k,n*k*10,'Cada 10% vale '+n+'. Multiplique por '+k+'.']],
  ['Equação do primeiro grau','equação|equações|1 grau','11Wck_ccQ64',
    'Para isolar x, realize a mesma operação nos dois lados da igualdade. Desfaça a soma antes de desfazer a multiplicação.',
    (n,k)=>['Resolva '+(k+1)+'x + '+n+' = '+n*(k+2)+'.',n,n+1,'Subtraia '+n+' dos dois lados e divida por '+(k+1)+'.']],
  ['Sistemas lineares','sistemas de equações|sistema linear','0LCSL6Bxv7w',
    'Uma solução precisa satisfazer as duas equações. Some equações com coeficientes opostos para eliminar uma incógnita.',
    (n,k)=>['Se x + y = '+(n+k)+' e x − y = '+(n-k)+', quanto vale x?', n,n+k,'Somando as equações, 2x = '+2*n+'. Divida por 2.']],
  ['Função afim','funções|função linear|função do primeiro grau','LRv2MyYY5Dc',
    'Em f(x) = ax + b, cada aumento de uma unidade em x altera f(x) em a. O valor de f(0) é b.',
    (n,k)=>['Se f(x) = '+(k+1)+'x + 3, quanto vale f('+n+')?',(k+1)*n+3,(k+1)*(n+3),'Calcule '+(k+1)+' × '+n+' antes de somar 3.']],
  ['Análise combinatória','arranjo|combinatória|princípio multiplicativo','wNf3mBZQIi4',
    'Se uma escolha tem várias etapas, multiplique o número de opções de cada etapa. Em cargos distintos, a ordem das escolhas importa.',
    (n,k)=>['Entre '+(n+k)+' pessoas, quantos pares de presidente e vice podemos formar sem repetir pessoa?',(n+k)*(n+k-1),(n+k)**2,'Há '+(n+k)+' opções de presidente e '+(n+k-1)+' para vice.']],
  ['Geometria espacial','prisma|volume|paralelepípedo','Bu4lE1nO4fg',
    'Volume mede o espaço ocupado. Num prisma, multiplique a área da base pela altura perpendicular. Use unidades cúbicas.',
    (n,k)=>['Uma caixa retangular mede '+n+' × '+(k+1)+' × 3 cm. Qual é o volume em cm³?',n*(k+1)*3,n*(k+1),'A base tem '+n*(k+1)+' cm². Multiplique pela altura de 3 cm.']],
  ['Estatística','média aritmética|média','Hnu2l6Xr5eI',
    'A média aritmética simples divide a soma dos valores pelo número de observações. Cada valor entra uma vez, mesmo que se repita.',
    (n,k)=>['Qual a média de '+n+', '+(n+k)+' e '+(n+2*k)+'?',n+k,3*(n+k),'A soma é '+3*(n+k)+'. Divida pelas três observações.']],
  ['Conversão de unidades','comprimento|centímetros|quilômetros','HobKaKHvCtY',
    'Cada metro contém 100 centímetros. Ao passar para uma unidade menor, o número aumenta, mas o comprimento continua igual.',
    (n,k)=>['Quantos centímetros há em '+n+' m e '+k+' cm?',100*n+k,10*n+k,'Multiplique os metros por 100 e some os centímetros restantes.']],
  ['Cinemática','movimento uniforme|velocidade','RlB5Kgshtok',
    'No movimento retilíneo uniforme, a posição varia de forma constante. Some à posição inicial o produto da velocidade pelo tempo.',
    (n,k)=>['Um móvel parte de '+k+' m a +'+n+' m/s. Qual sua posição em metros após 4 s?',k+4*n,4*n,'O deslocamento é '+4*n+' m. Some a posição inicial.'],'Física'],
  ['Estequiometria','mol|estequiométrico','SDyHraOMZsI',
    'Os coeficientes de uma equação balanceada indicam proporções em mol. Identifique o reagente disponível e use a razão entre os coeficientes.',
    (n,k)=>['Em 2 H₂ + O₂ → 2 H₂O, quantos mol de água resultam de '+(n+k)+' mol de O₂ com H₂ em excesso e reação completa?',2*(n+k),n+k,'Para cada mol de oxigênio, formam-se dois mol de água.'],'Química'],
  ['Operações básicas','multiplicação|adição|subtração|divisão|expressões numéricas','0tu_1le0DE8',
    'Resolva primeiro os parênteses, depois multiplicações e divisões, por fim somas e subtrações. Em cada grupo, siga da esquerda para a direita.',
    (n,k)=>['Quanto é '+n+' + '+k+' × 4?',n+4*k,(n+k)*4,'Primeiro calcule '+k+' × 4. Depois some '+n+'.']]
];

export const laboratorios=modelos.map(([titulo,aliases,video,conceito,modelo,disciplina='Matemática'])=>{
  function gerar(n,k) {
    const [pergunta,correta,outra,motivo]=modelo(n,k);
    return [pergunta,String(correta),String(outra),motivo];
  }
  const cartoes=[2,4,7].map((n,i)=>{
    const [pergunta,resposta,,motivo]=gerar(n,i+1);
    return [pergunta,resposta+'. '+motivo];
  });
  return {titulo,disciplina,termos:aliases.split('|'),video,nome:'Videoaula de '+titulo,
    conceito,gerar,cartoes,exemplo:cartoes[0].join(' ')};
});

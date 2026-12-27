import { laboratorios } from './laboratorios.js';
// Cada cartão combina pergunta, solução comentada e uma pista.
export const aulas = [
  ...laboratorios,
  {
    titulo: 'Probabilidade', disciplina: 'Matemática', termos: ['chance','probabilidades','espaço amostral','eventos independentes','probabilidade condicional'],
    video: '9emc1fuNePk', nome: 'Professor Ferretto • Probabilidade na matemática e na biologia',
    conceito: 'O espaço amostral reúne todos os resultados possíveis. Um evento é o conjunto dos resultados que nos interessam. Quando todos têm a mesma chance, divida o número de casos favoráveis pelo total de casos.',
    exemplo: 'Num dado justo, o espaço é {1, 2, 3, 4, 5, 6}. Para tirar um par, servem 2, 4 e 6. Logo, P(par) = 3/6 = 50%.',
    aprofundar: 'Se A e B são independentes, P(A e B) = P(A) × P(B). Em dois lançamentos de moeda justa, duas caras têm chance ½ × ½ = ¼. Se já sabemos que B ocorreu, restringimos o espaço a B. Para P(B) > 0, P(A | B) = P(A e B)/P(B). Sabendo que o dado saiu par, a chance de ser maior que 3 é 2/3, pois restam 2, 4 e 6.',
    cartoes: [
      ['O que entra no denominador para casos equiprováveis?', 'O total de resultados possíveis, incluindo os desfavoráveis.'],
      ['Quando dois eventos são independentes?', 'Quando saber que um ocorreu não altera a probabilidade do outro.'],
      ['Como uma condição muda a contagem?', 'Considere somente os resultados compatíveis com a condição.']
    ]
  },
  {
    titulo: 'Trigonometria', disciplina: 'Matemática', termos: ['seno','cosseno','tangente','triângulo retângulo','sen cos tg'],
    video: 'owfBirNE8bc', nome: 'Professor Ferretto • Razões no triângulo retângulo',
    conceito: 'Escolha um ângulo agudo. A hipotenusa fica em frente ao ângulo reto. O cateto oposto fica de frente para o ângulo escolhido, e o adjacente toca esse ângulo.',
    exemplo: 'Uma escada de 5 m alcança 4 m na parede e sua base fica a 3 m dela. Para o ângulo com o chão, seno = 4/5, cosseno = 3/5 e tangente = 4/3.',
    aprofundar: 'Para 30°, 45° e 60°, os senos são 1/2, √2/2 e √3/2. Inverta essa ordem para obter os cossenos. Divida seno por cosseno para achar a tangente. Trocar o ângulo de referência troca os catetos.',
    cartoes: [['Como calcular o seno?', 'Cateto oposto dividido pela hipotenusa.'],['Como calcular o cosseno?', 'Cateto adjacente dividido pela hipotenusa.'],['Como calcular a tangente?', 'Cateto oposto dividido pelo adjacente.']]
  },
  {
    titulo:'Leis de Newton', disciplina:'Física', termos:['inércia','força resultante','newton','física'],
    video:'wJwDTUL6fz0', nome:'Descomplica • Leis de Newton',
    conceito:'Com força resultante zero, a velocidade permanece constante em um referencial inercial. Se houver força resultante, o corpo acelera na direção e no sentido dela.',
    exemplo:'Ao empurrar um carrinho de 2 kg com força resultante de 6 N, a aceleração é 6 ÷ 2 = 3 m/s².',
    aprofundar:'Ação e reação atuam em corpos diferentes. O pé empurra o chão para trás e o chão empurra o pé para a frente.',
    cartoes:[['O que significa inércia?', 'Tendência a manter a velocidade.'],['Qual a expressão da segunda lei para massa constante?', 'F resultante = massa × aceleração.'],['Por que ação e reação não se anulam num corpo?', 'Elas atuam em corpos diferentes.']]
  }
];

const temas = [
  ['Biologia','Genética',['mendel','dna','hereditariedade'],'4c3bEWWvA9c','Paulo Jubilut • Primeira lei de Mendel',
   'Um gene pode apresentar versões chamadas alelos. Na formação dos gametas, os dois alelos de um indivíduo diploide se separam.',
   'No cruzamento Aa × Aa, cada genitor pode fornecer A ou a. As combinações são AA, Aa, aA e aa.',
   ['Qual a chance de aa em Aa × Aa?', '25%', '50%', 'Uma das quatro combinações é aa.'],
   ['Que gametas um indivíduo Aa pode formar quanto a esse gene?', 'A ou a', 'Apenas Aa', 'Cada gameta recebe um alelo.'],
   ['Com dominância completa de A, quantos dos quatro casos exibem o traço dominante?', '3', '2', 'AA e as duas combinações heterozigotas exibem o traço.']],
  ['História','Revolução Francesa',['história','queda da bastilha','revolução francesa'],'ppInSLfkRWo','Débora Aladim • Revolução Francesa',
   'A crise fiscal, os privilégios de nascimento e a alta no preço do pão alimentaram conflitos na França em 1789.',
   'Ao formar a Assembleia Nacional, representantes do Terceiro Estado reivindicaram o direito de falar pela nação.',
   ['O que ocorreu em 14 de julho de 1789?', 'Queda da Bastilha','Proclamação da República','A tomada da prisão simbolizou a contestação do poder real.'],
   ['Qual grupo reunia burgueses e camponeses?', 'Terceiro Estado','Clero','O Terceiro Estado reunia grupos diversos fora da nobreza e do clero.'],
   ['A França virou república logo após a queda da Bastilha?', 'Não','Sim','A monarquia foi abolida em 1792, três anos depois.']],
  ['Química','Ligações químicas',['ligação iônica','covalente','química'],'dwarrY3HVWc','Ligação iônica com exemplos',
   'A ligação iônica resulta da atração entre íons de cargas opostas. Na covalente, átomos compartilham pares de elétrons.',
   'O sal de cozinha forma uma rede de íons Na⁺ e Cl⁻. A proporção 1 para 1 equilibra as cargas.',
   ['Qual par forma uma ligação predominantemente iônica?', 'Na e Cl','H e H','O sódio forma um cátion e o cloro forma um ânion.'],
   ['Qual a fórmula neutra com Mg²⁺ e Cl⁻?', 'MgCl₂','MgCl','Dois cloretos equilibram a carga +2.'],
   ['Como os átomos se unem em H₂?', 'Compartilham elétrons','Formam uma rede de íons','Cada H contribui com um elétron para o par compartilhado.']],
  ['Português','Interpretação de texto',['português','inferência','interpretação'],'GXyFAA5GZuU','Interpretação de texto • Aula 1',
   'Separe o que o texto afirma do que as pistas permitem concluir. Uma inferência precisa de apoio no trecho.',
   '“Embora chovesse, Lia saiu com o guarda-chuva.” A chuva é explícita. O destino de Lia permanece desconhecido.',
   ['O que “embora” indica em “Embora chovesse, Lia saiu”?','Concessão','Causa','Lia saiu apesar de uma circunstância que poderia impedi-la.'],
   ['“Lia voltou a estudar.” O que se pode inferir?', 'Ela já estudava antes','Ela passou na prova','Voltar a fazer algo pressupõe uma experiência anterior.'],
   ['“O ônibus atrasou, por isso cheguei tarde.” O que vem depois de “por isso”?','Consequência','Oposição','A chegada tardia é apresentada como resultado do atraso.']],
  ['Inglês','Simple past',['inglês','verbos em inglês','passado simples'],'IF9e0hn463Q','Simple past • Passado simples',
   'Use o simple past para ações concluídas no passado. Verbos regulares costumam receber -ed. Os irregulares têm formas próprias.',
   'She visited us yesterday. Na pergunta, o auxiliar did já marca o passado. Did she visit us yesterday?',
   ['Complete “Yesterday I ___ to school” com o passado de go.','went','goed','Go é irregular e seu passado é went.'],
   ['Qual pergunta está correta?', 'Did you play?', 'Did you played?', 'Depois de did, use o verbo na forma básica.'],
   ['Qual é a negativa de “She saw him”?','She did not see him','She did not saw him','Did marca o passado e saw volta para see.']],
  ['Geografia','Globalização',['geografia','fluxos globais'],'3ZjFrUnM1kY','Globalização • Conceitos e tipos',
   'Globalização é a intensificação das conexões entre lugares por fluxos de mercadorias, capitais, pessoas e informações.',
   'Um celular pode ser projetado em um país, montado em outro e vendido em vários continentes.',
   ['Uma cadeia produtiva global distribui o quê?', 'Etapas de produção entre países','Somente as vendas locais','O projeto, as peças e a montagem podem vir de locais diferentes.'],
   ['Qual inovação acelerou fluxos de informação?', 'Fibra óptica','Tarifa de importação','Redes de fibra transmitem dados a longas distâncias.'],
   ['A integração garante acesso igual à tecnologia?', 'Não','Sim','Renda e infraestrutura condicionam o acesso.']],
  ['Produção Textual','Redação do ENEM',['redação','introdução','tese','enem'],'kp32nZH6VXU','Redação ENEM • Como fazer uma introdução',
   'Leia o recorte temático, defina uma posição e selecione razões que você consegue defender. A tese orienta os parágrafos seguintes.',
   'Tema: acesso à leitura. Tese possível: a falta de bibliotecas próximas e o preço dos livros dificultam o acesso à leitura no Brasil.',
   ['Qual frase apresenta uma tese?', 'O custo dos livros limita o acesso à leitura.','A leitura no Brasil.','A primeira apresenta uma posição que pode ser defendida.'],
   ['Como integrar uma referência ao argumento?', 'Explicar a relação com a tese','Apenas citar um autor','A referência deve ajudar a demonstrar o ponto defendido.'],
   ['Qual ação tem agente e meio definidos?', 'A prefeitura pode levar livros aos bairros por bibliotecas móveis.','É preciso melhorar.','A proposta identifica quem age e como age.']]
];

for (const [disciplina,titulo,termos,video,nome,conceito,exemplo,...questoes] of temas) {
  aulas.push({disciplina,titulo,termos,video,nome,conceito,exemplo,questoes,
    cartoes: questoes.map(([pergunta,resposta,,motivo]) => [pergunta,resposta + '. ' + motivo])});
}


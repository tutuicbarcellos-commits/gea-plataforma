# Agente 24 — Pesquisa de usabilidade

## Escopo e evidências
Inspecionei a busca, filtros, trilhas, estados de falha e ação de limpar em `MotorEstudos.jsx` (campos de busca e botões acessíveis), bem como `scripts/testar_previa.py` e `scripts/testar_browser.py`. A prévia tem exemplos sintéticos; o script autenticado simula Supabase e videoaulas localmente. Não recrutei estudantes, não consultei dados reais, não fiz envio remoto nem alterei design.

Testes locais de componentes: `npm test -w frontend -- --run src/test/motor-estudos.test.jsx src/test/biblioteca-acessivel.test.jsx src/test/trilhas.test.jsx` — **32/32 aprovados** (3 arquivos). Tentativa dos dois scripts Chromium interrompida antes de navegar: `/usr/bin/chromium` existe como wrapper, mas o executável `/usr/lib/chromium/chromium` está ausente (código 127). Portanto não reivindico nova validação E2E, responsividade ou experiência com pessoas reais.

## Roteiro de cinco tarefas observáveis para futura avaliação voluntária
Realizar primeiro com adultos simulando perfis de aluno (6º ano ao 3º médio), em prévia local com dados sintéticos e rede externa bloqueada. Instruções neutras, sem indicar onde clicar; aceitar desistência. Nenhum participante real nesta etapa.

| Tarefa entregue ao participante | Critério verificável |
|---|---|
| 1. Encontrar uma explicação de probabilidade, abrir um exemplo, revelar o comentário de uma questão. | Tema pertinente, exemplo e resposta visíveis; não confunde busca com lista inteira. |
| 2. Procurar um assunto inexistente e depois corrigir para um assunto conhecido, escolhendo disciplina/ano e limpando a busca. | Estado vazio honesto, fonte alternativa e recuperação; nenhum item da Wikipédia; tecla Escape/limpar não deixa interface presa. |
| 3. Localizar videoaula pertinente em consulta confirmada e identificar canal, duração e visualizações; simular indisponibilidade da API. | Resultado sintético exibe metadados e ordenação; falha não apaga conteúdo local; sem chamada enquanto digita. |
| 4. Produzir resumo fictício, conferir prévia e enviar à fila de moderação simulada. | Estado “aguardando moderação”; confirmação inequívoca; nenhum compartilhamento público antes de aprovação. |
| 5. Fazer questão de prática, errar de propósito, encontrar revisão do erro, explicar alternativa correta e refazer. | Tentativa e explicação coerentes; atividade de revisão recuperável; histórico não aparece a outro perfil simulado. |

Registrar somente contagem agregada de sucesso independente, ajuda, falha, desistência e tempo mediano por tarefa em ensaio autorizado; nunca nomes, gravações, pesquisas digitadas por menores, notas ou conteúdo pessoal. Suprimir resultados de grupos pequenos; não alegar taxa real sem coleta autorizada. Repetir roteiro por teclado e em 390/768/1440px quando Chromium estiver disponível. Bloqueadores prioritários: entendimento do vazio, recuperação de erro, confirmação de moderação e foco no diálogo. Redesign posterior deve preservar essas cinco tarefas, sem alterar o visual nesta etapa.

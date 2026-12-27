# Agente 20 — Product Data & Analytics

## Escopo e regras
Sem pixel, IA, eventos comportamentais, rastreamento intersite, campanhas, consulta ou coleta de dados reais. Métricas institucionais abaixo são especificações para avaliação futura autorizada, não telemetria em execução. Nenhum resultado inventado.

## Métricas de aceitação
| Indicador | Cálculo e denominador | Controle |
|---|---|---|
| Cobertura da busca | consultas válidas com pelo menos 1 resultado educacional relevante / total de consultas válidas avaliadas × 100 | Amostra fixa de 100 tópicos sintéticos, distribuídos por ano e matéria; erro de serviço e resultado vazio contam separadamente como falha. Meta de cobertura ≥95%, não alcançada por declaração. |
| Precisão dos resultados | resultados considerados relevantes por avaliação pedagógica / total de resultados retornados e avaliados (até 5 por consulta) × 100 | Avaliar pertinência, língua, nível e segurança; visualização não comprova qualidade. Meta ≥90%. Mostrar também número de consultas e resultados; consulta sem retorno não entra em precisão, mas entra em cobertura. |
| Conclusão de práticas | práticas encerradas com registro válido / práticas iniciadas em teste controlado × 100 | Sem registrar novos eventos de estudantes; medir fluxo apenas em roteiro sintético. |
| Revisão persistente | erros de questão preservados e recuperáveis em nova sessão / erros programados no roteiro de teste × 100 | Em teste com dados fictícios, não em turma real. |
| Moderação | ações autorizadas concluídas (aprovação, retirada, denúncia) / ações sintéticas planejadas × 100 | Testar também negações de acessos entre anos. Falha de autorização = bloqueador. |
| Satisfação | respostas voluntárias favoráveis / respostas voluntárias válidas × 100 | Só depois de autorização da escola; sem nome, contato ou histórico; sem extrapolar para quem não respondeu. |

Para eventual divulgação institucional: períodos mensais, amostras pequenas ocultas (<10 participantes), sem cortes cruzados que permitam inferência pessoal, sem dados individuais públicos, sem ranking de alunos e sem comparações por turma. Denominador zero = indisponível, não 0% ou 100%. Definir finalidade, retenção, responsáveis e revisão institucional antes de criar coleta. Não registrar consultas, tokens, nome do estudante, IP ou identificador de terceiros. Não publicar analytics que identifiquem menores.

## Evolução individual já existente
`frontend/src/components/estudos/Trilha.jsx` consulta até 100 últimas atividades da própria conta (filtro aluno; política RLS em `0012_trilhas.sql`), agrupa por semana a partir de segunda em America/Sao_Paulo e exibe taxa ponderada: soma de acertos / soma de questões, não média simples das porcentagens. O gráfico só representa o recorte das 100 atividades com registro, não todas as semanas/currículo, não estima aprendizagem causal e não demonstra nota oficial. Histórico de erro e desempenho é pessoal. O limite de 100 pode excluir parte de uma semana: manter indicação do recorte e evitar que período incompleto seja interpretado como semana inteira. O agrupamento por assunto atualmente pode juntar títulos iguais de disciplinas diferentes e o botão retomar não informa disciplina; recomendação futura agrupar por disciplina + assunto e preservar filtro de origem, sem modificar interface nesta etapa.

## Evidências sintéticas e testes propostos
O teste existente `src/test/evolucao.test.jsx` insere três registros fictícios próximos à meia-noite de segunda-feira; confirma a separação semanal e 4 acertos/6 questões. Casos adicionais a testar: três atividades 1/1, 0/1, 2/8 => 3/10 (30%, não média 41,7%); histórico vazio => sem taxa; data-limite de domingo/segunda em Brasília; semanas parcialmente truncadas; títulos iguais em matérias distintas. Para métricas institucionais, fixture com 100 buscas: 95 acertos/100, 3 vazias e 2 erros técnicos => 95% cobertura e 2% falhas técnicas. Se 180 de 200 resultados avaliados forem relevantes => 90% precisão e denominador 200; reportar ambos, sem inferir desempenho de produção. RLS com contas sintéticas antes de qualquer homologação remota.

Nenhuma coleta, campanha, serviço, custo, operação remota ou mudança visual.

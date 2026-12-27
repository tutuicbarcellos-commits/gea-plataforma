# Agente 13 — Acessibilidade cognitiva

## Evidências
- Trilha.jsx: modo simplificado oferece uma questão por vez, fonte ajustável até 200%, progresso anunciado por aria-live, opção de tempo livre (simulados), dicas e explicação associada às respostas. A prática exibe correção imediata; o simulado adia até o fim.
- Erros.jsx: detalha escolha incorreta, resposta correta, motivo e repetição da questão; confirma se a persistência funcionou e permite tentar salvar novamente.
- Ferramentas.jsx: temporizador com pausa, retomada local e aviso textual, sem depender de som. **Defeito corrigido:** desativar o alerta sonoro era uma preferência perdida ao fechar e reabrir o painel. Ela agora persiste junto ao relógio na sessão da aba (sem servidor ou perfilamento; valores legados assumem o padrão).
- Testes locais: `npm test -w frontend -- --run src/test/foco.test.jsx src/test/foco-preferencia.test.jsx`, 2/2 casos aprovados. Regressão verifica a preferência sem som ao remontar o painel.

## Limites e próximos passos
A leitura dos enunciados e a densidade das trilhas foram inspecionadas; não foi realizada pesquisa cognitiva com estudantes. Validar clareza dos exercícios com voluntários e professores, inclusive pessoas com TDAH, sem coletar diagnósticos. O redesign visual permanece adiado por decisão do usuário. Nenhuma modificação remota, cobrança ou IA incorporada.

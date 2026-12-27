# Agente 15 — Estratégia de produto

## Diagnóstico e norte
O estudante entra por uma dúvida livre, aprende, pratica, recebe explicação do erro e revisa. O acervo de estudo e a biblioteca colaborativa complementam a Iônica; não duplicar entrega de tarefas, notas ou comunicados oficiais. O redesign está expressamente adiado. Priorizar valor educacional, segurança de menores, ausência de custo novo e correção dos fluxos antes da aparência.

## Backlog e critérios de aceitação
| Prioridade | Entrega | Critério de aceitação verificável |
|---|---|---|
| P0 | Busca livre no acervo (MotorEstudos/Pesquisa) | Entrada curricular conhecida retorna trilha/assunto relevante; consulta inexistente ou ambígua não inventa material; filtros por disciplina/ano permanecem selecionados; fonte ou URL Wikipédia/Wikimedia não é exibida; vídeo só após pesquisa confirmada, apresenta título/canal/duração/visualizações e ordenação verificável. Falha da fonte preserva o catálogo, informa indisponibilidade e oferece portais permitidos. Teste de amostra real de 100 temas, meta de cobertura 95% e precisão 90%, sem confundir teste de fixture com resultado real. |
| P0 | Biblioteca confiável (Biblioteca/EditorResumo) | Autor sintético pode salvar rascunho privado, enviar resumo e visualizar estado de moderação; não aparece no acervo antes da aprovação; depois, somente alunos autorizados do mesmo ano e administração acessam; retirada/denúncia, rejeição e reenvio são testáveis; sem sucesso falso se upload falhar. Matrícula institucional validada pela escola antes de oferecer isolamento real entre turmas; arquivos precisam de quarentena/inspeção, não apenas validação do cliente. |
| P0 | Prática, correção e revisão (Trilha/Erros/Banco) | Aluno sintético responde questão incorretamente, vê a própria tentativa, alternativa correta, explicação e material de revisão; pode refazer e tem estado atualizado apenas após confirmação de persistência. Após recarregar, histórico privado permanece; outro aluno não lê. Questão oficial só aparece após fonte/autorização/gabarito comprovados; exercícios autorais identificados. |
| P1 | Foco/acessibilidade e recuperação de falhas | Teclado, 390/768/1440 px, fonte legível e modo foco com preferência de som persistente; voltar, repetir ou corrigir filtro sem perder contexto. Nenhuma mudança visual nesta etapa. |
| P2 | Evolução de UX | Após validação das funcionalidades e escuta voluntária, propor redesign menos poluído do acervo, sem tocar identidade ou demais páginas, e submeter ao usuário. |

## Pendências objetivas para produção
O hotfix 3b621f3 removeu Wikipédia em produção; homologação c79cedc e revisões locais ainda não significam implantação das novas funcionalidades. Conciliar branches e preservar o hotfix; aprovar suíte local e homologação isolada; comparar catálogo do banco (histórico de migrações vazio apesar de estruturas existentes), preparar 0013–0018 com backup/restauração testáveis e autorização explícita; conferir chave/quotas reais do YouTube sem contratar serviço, realizar amostra de pertinência; validar matrícula, política escolar de moderação, tratamento de dados e arquivos. Não importar provas sem direito/gabarito, nem expor dados de estudantes ou mudar produção por este relatório.

## Roadmap e sucesso
Primeira entrega: completar as três P0 e resolver bloqueadores de segurança; segunda: verificação acessível/resiliência; terceira: revisão do layout separada e aprovada. Métricas sugeridas sem instrumentação nova: % consultas com conteúdo pertinente em testes, recuperação de falhas, % tentativas que recebem explicação, e tempo de moderação em ensaio sintético. Qualquer métricas reais, adoção ou pesquisa com menores exigem autorização escolar e agregação adequada. Nenhum resultado de uso real foi inferido.

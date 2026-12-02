# Dashboard Conecta Estudos

Esta atualização requer a Central com as migrações 0007 e 0008 já aplicadas. O ZIP contém os arquivos modificados desde a entrega do Motor de Estudos e as novas ilustrações.

## Instalação
Extraia o pacote na raiz do projeto. Em um ambiente de teste do Supabase, execute uma vez o conteúdo de supabase/migrations/0009_dashboard_estudos.sql no SQL Editor. Utilize as mesmas variáveis VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY do frontend. Nenhum serviço de IA, dependência de produção ou chave adicional é necessário.

Na raiz do projeto, execute npm ci, npm run test --workspace frontend e npm run build --workspace frontend. Em seguida, rode npm run dev --workspace frontend e entre em Central de Estudos. Selecione seu ano caso ainda não esteja cadastrado. Valide os fluxos com duas contas de teste antes de publicar.

## Dados e funcionamento
As tarefas, metas e perguntas de flashcards ficam em estudos_agenda e pertencem ao usuário autenticado. O resumo lê sessões existentes. No card de continuidade, o percentual corresponde à fração de sessões daquele assunto que foram concluídas. A barra de metas conta as metas concluídas no ano selecionado. Checklist e revisões persistem no Supabase. Cartões novos usam intervalos de 1, 3 e 7 dias conforme a dificuldade. Os intervalos médio e fácil crescem após revisões anteriores. Datas de lembrete usam Brasília.

A biblioteca aceita links HTTPS com confirmação de autorização. Os envios aguardam moderação. Um administrador do GEA abre Biblioteca colaborativa e Moderação para aprovar ou reprovar. Aprovar torna o material pesquisável no acervo sem expor a conta que enviou. O limite é de cinco contribuições semanais por estudante. Upload de arquivo, denúncias e auditoria institucional completa continuam pendentes.

O modo foco funciona durante a abertura da janela, com duração configurável para estudo e pausa. O painel de desempenho usa as sessões efetivamente concluídas e as revisões dos cartões existentes. Os exercícios e simulados abrem as atividades cadastradas em Praticar ou Testar. A correção e as notas de atividades realizadas em sites externos ficam na fonte. O gerador de cronograma adaptativo e o banco interno de provas ainda são etapas futuras.

## Validação
As imagens de prévia foram capturadas em Chromium usando dados de demonstração isolados. Esses dados e a página de captura não fazem parte do ZIP. Foram testadas larguras de 1300, 800 e 390 pixels, a contagem de 15 disciplinas no cenário de Ensino Médio e a abertura da janela de planejamento. A comparação orientou ajustes na altura do banner, nos títulos dos atalhos e no campo de pesquisa móvel. O teste SQL adicional usa o mesmo PGlite opcional documentado na etapa anterior. Execute node supabase/tests/dashboard-estudos.mjs em uma cópia de teste com essa dependência instalada.

Não foram medidas pontuações Lighthouse nem validados dispositivos físicos ou o deploy de produção.

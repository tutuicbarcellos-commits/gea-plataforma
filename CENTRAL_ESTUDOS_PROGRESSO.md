# Conecta Estudos | Relatório de integração

Base recebida em GEA-Pronto.zip. A cópia original informa 17/12/2026 como data de referência. Compare com o repositório atual antes de mesclar. A referência antiga de instalação está em docs/LEIA-ME-original.txt e não cobre esta versão.

## Diagnóstico

O painel tinha um acervo finito, uma consulta à Wikipédia sem uso no motor e links externos de vídeo. A busca geral só retornava notícias e eventos. A biblioteca exigia URL. O histórico guardava somente a pontuação. O cronômetro perdia o prazo ao recarregar. O início usava uma lista fixa de dez disciplinas. O motor rejeitava explicitamente equação do segundo grau.

## Pacote atualizado

O banco ativo chapagea foi apenas consultado. Não havia uma branch de homologação. O ZIP não foi implantado. O arquivo GEA-Homologacao-0013-0017.sql reúne as cinco migrações em uma transação única para uma cópia de teste na versão 0012. Use esse arquivo OU os cinco scripts individuais. Não execute ambos. Para quem já aplicou 0013 a 0016, use apenas 0017. O código do ZIP e as migrações precisam entrar juntos.

## Instalação em homologação

1. Em uma cópia do Supabase, confira a aplicação das migrações até 0012. Não repita scripts antigos. Aplique uma vez, em ordem, 0013_estudos.sql, 0014_denuncias.sql, 0015_questoes.sql, 0016_retirada.sql e 0017_canais.sql em supabase/migrations. A 0016 altera o procedimento de aprovação. Atualize a interface em conjunto. A 0013 cria o bucket privado gea-resumos. Se o nome já existir, confira o conflito antes de executar.
2. No frontend mantenha VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY e a configuração Turnstile atual. No servidor configure SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY e YOUTUBE_API_KEY com acesso à YouTube Data API v3. CANAIS_CURADOS aceita IDs oficiais de canais separados por vírgula. Administradores também podem cadastrar IDs na Biblioteca. O cache pode durar até uma hora. Nunca prefixe a chave do YouTube com VITE_. Nunca use service_role no navegador.
3. Use Node 22.12+ ou 24 e npm ci na raiz. Para desenvolvimento local, exporte as variáveis de servidor no ambiente do processo e rode npm run dev -w backend e npm run dev -w frontend em terminais separados. Na Vercel a raiz é a pasta do vercel.json. O endpoint /api/videoaulas usa a função em api/videoaulas.mjs. Confira rota, CSP e quota em homologação.
4. Para importar questões autorizadas, use Python 3 e rode python scripts/importar_questoes.py lote.json > lote.sql. Aceita também CSV UTF-8 separado por vírgulas. Revise o SQL antes de aplicar. Campos obrigatórios em cada registro: instituicao, ano_prova, numero, ano (6 a 12), disciplina, assunto, pergunta, opcoes (lista JSON com 2 a 6 textos), correta (texto exato), motivo, fonte (HTTPS), licenca, nivel, validacao (revisada). Apenas importe questões com autorização e gabarito conferido. Ano e número devem identificar a versão da prova, inclusive o caderno. Nenhum lote oficial acompanha o pacote.
5. Teste com dois estudantes e um administrador de homologação. Use um resumo sem link e um PDF de teste. Confira a fila, autorização, acesso à biblioteca, denúncia, correção e retirada. Confirme que o aluno B não vê materiais pendentes, erros ou notas de A. Valide também cota, tipos de arquivo, vídeos reais, tempo de expiração de URLs e login após atualizar.

## Cobertura das dez frentes

| Frente | Implementação e evidência | O que falta |
|---|---|---|
| 1. Vídeos | Endpoint autenticado, estatísticas, ordenação, filtros e tratamento de falha. Testes locais. | Chave, IDs curados, validação real de idioma, adequação e cotas. Cache e limite por instância. |
| 2. Biblioteca | Texto, link, PDF e imagens, favoritos, denúncias. Teste do formulário de texto e SQL. | Upload real e inspeção de conteúdo no servidor antes de liberar arquivos. Editor com prévia de formatação e rascunho privado por ano. |
| 3. Foco | Temporizador e retomada na mesma aba. Teste de componente. | Alerta sonoro requer painel aberto. |
| 4. Acessibilidade | Uma pergunta por vez, ajuste de fonte e resolução nas trilhas. | Validar leitores de tela, mobile e materiais adaptados. |
| 5. Questões | Importador JSON/CSV, tabela por série, busca, resolução e registro da tentativa. Teste de componente. | Carregar questões oficiais autorizadas. A trilha local é prática própria. |
| 6. Anotações | Salvamento automático de sessão e controle de versão. | Testar simultaneidade com duas abas no serviço real. |
| 7. Meus erros | Filtros, justificativa cadastrada, refazer, anotar e acompanhar. Teste de agrupamento. | Últimas 300 atividades. Sem respostas antigas ou tentativas abandonadas antes da conclusão. |
| 8. Moderação | Edição com nova aprovação, retirada lógica e bloqueio de aprovação obsoleta. Teste SQL. | Fluxo específico de correção solicitada com justificativa e auditoria ampliada. |
| 9. Integração de busca | Consulta externa após pesquisa, favoritos e planejamento, falhas e nova tentativa. Testes com respostas simuladas. | Validar serviços externos e conteúdos por disciplina. Não há garantia de cobertura de qualquer termo. |
| 10. Planejamento | Rotina, recuperação, pré-prova, eventos e tempo por assunto. Testes de distribuição. | Redistribuição com confirmação implementada. Falta validar o calendário real. |

## Outras alterações e limites

HomePage e SearchPage integram perfil e atalho para conteúdos. Dashboard, MotorEstudos, laboratorios, Pesquisa, Banco, Biblioteca, Trilha, Erros, Diario, Ferramentas e Apoio concentram os fluxos. A nova trilha de segundo grau contém exemplos próprios e link de videoaula da professora Gis (https://www.youtube.com/watch?v=KarCkEGZqXA). A calculadora em Meu desempenho usa pesos definidos pelo estudante. Monitoria oferece pedido privado e resposta administrativa, sem agenda de vagas. O gráfico semanal usa as últimas 100 atividades. A Biblioteca aceita coleções de até 20 cartões por publicação, no formato pergunta :: resposta. Faltam explicações por alternativa para todo o acervo e gestão de fontes além dos canais. Os limites e a validação de upload no cliente não substituem inspeção de arquivo no servidor. Antes da abertura aos alunos, validar privacidade, retenção e autorização da escola para fontes externas e arquivos.

## Verificação local

- npm test -w frontend (64 testes)
- npm test -w backend (1 teste)
- node --test api-tests/video.mjs (3 testes)
- npm run build -w frontend
- Para a verificação SQL isolada, instale @electric-sql/pglite@0.6.4 somente para testes com npm install --no-save --package-lock=false @electric-sql/pglite@0.6.4 e rode node supabase/tests/central.mjs. O teste usa PostgreSQL local com auth e storage simulados. Confere 85 combinações de série, isolamento, aprovação, edição, denúncias e retirada.

Sem publicação e sem alterações remotas. Chromium local com autenticação e serviços simulados: formulário de resumo sem transbordamento horizontal no painel de 390 e 1440 px, pesquisa de equações do segundo grau, prática e recuperação de três respostas. Para reproduzir, execute o frontend com --host 127.0.0.1 --port 5181 e variáveis de teste indicadas em scripts/testar_browser.py, depois rode o script com Playwright e CHROME_BIN apontando para o Chromium. Não houve Lighthouse, PageSpeed, envio real ao Storage, login real ou validação de credenciais externas.

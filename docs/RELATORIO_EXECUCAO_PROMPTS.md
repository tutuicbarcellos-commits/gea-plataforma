# GEA — execução integrada dos prompts (27/12/2026)

## Escopo e decisão de arquitetura

O arquivo de Arthur reúne protocolos de 29 papéis (com papéis especializados de segurança) e define a primeira missão como diagnosticar e corrigir a pesquisa, acervo, avaliações, acessibilidade e riscos. Tratamos as instruções repetidas como um único plano, sem criar 29 processos fictícios. A execução foi coordenada em quatro frentes reais (integração/frontend e QA, pesquisa/API, conteúdo pedagógico, auditoria/SQL/importador).

A arquitetura continua React/Vite, Vercel serverless e Supabase. A Central mantém o visual aprovado, o menu e a navegação do GEA. Não substitui Iônica, não usa IA para o estudante, não utiliza Wikipédia, não contrata APIs pagas, não cria dados de alunos fictícios em produção. O fluxo curricular pode consultar outros anos; a biblioteca colaborativa respeita o ano escolhido e moderação, sujeito à verificação institucional.

Causa raiz da pesquisa insuficiente: o acervo local dependia de uma lista curta, a busca remota era limitada por fontes e os erros de configuração/quota precisavam ser distintos de falta real de material. A nova estratégia combina catálogo autoral, resultados escolares aprovados, busca sob demanda de videoaulas na API existente e diretório explícito de portais educacionais. A pesquisa aberta não é promessa de resposta para todo tema existente nem de qualidade comprovada de todo resultado do YouTube.

## Cobertura do plano de agentes

| Frente | Resultado e evidência | Limites |
|---|---|---|
| 01 Orquestração / 02 Arquitetura / 15 Produto / 29 Documentação | Plano integrado, implementação direcionada no ramo de homologação, critérios de aceitação e documentação. | Validar com usuário e escola. |
| 03 Frontend / 14 UX / 16 Acessibilidade digital / 13 Acessibilidade cognitiva | Acervo pesquisável, rótulos, filtros, mensagens de erro, explicações, controle de mídia sob interação; mantém cabeçalho, painel, ícones e identidade aprovados. | Auditoria completa com tecnologias assistivas não realizada. |
| 04 Backend / 11 Pesquisa / 23 Inovação | Endpoint autenticado, consulta por assunto, disciplina e ano; normalização, ranking, vídeos elegíveis, contadores, cache e fallback. Ver PESQUISA_VIDEOAULAS.md. | Sem cobertura real medida na conta Google; quotas por instância e no provedor. |
| 05 Banco / 06 Cybersecurity / 25 Privacidade | Migração 0018, regras de acesso na biblioteca e armazenamento, cotas, testes SQL com fixtures; achados e remediações no RELATORIO_AUDITORIA.md. | Não aplicada a banco remoto. Ano declarado não comprova matrícula. Não é pentest de produção nem certificação LGPD/WCAG. |
| 07 Causa raiz / 21 QA / 22 Auditoria independente | Reprodução controlada e testes de seleção, busca, correção, cache, isolamento e fallback; auditoria documental independente. | E2E autenticado real depende de ambiente isolado, sem alunos reais. |
| 08 Performance / 26 Confiabilidade / 27 Automação / 28 FinOps | Lazy loading, sem player até clique, cache e deduplicação, cotas, scripts reproduzíveis; sem ativar faturamento. | Aferir recursos/latência reais e monitoramento autorizado. |
| 09 DevOps | Ramo de homologação separado, revisão e instruções de implantação; não alterar produção sem autorização. | Migração e deploy de produção pendentes. |
| 10 Pedagogia / 12 Avaliações | Trilha com conceito, exemplo, explicação de alternativa, revisão e erros; expansão de conteúdos autorais; banco oficial preparado para ingestão revisada. | Exercícios de prática não equivalem a prova oficial. Sem importar questões sem direitos/gabarito. |
| 17 Marketing / 18 Branding / 19 Comunidade / 20 Analytics / 24 Usabilidade | Plano interno e métricas abaixo, preservação da marca e feedback de estudo. | Nenhuma campanha enviada, coleta comportamental nova, rastreamento de menores ou resultado de adoção inventado. |

## Plano de implantação e acompanhamento (somente proposta, sem execução externa)

1. Validar prévia sem dados reais em celular e desktop. Em homologação isolada, executar migrações em ordem a partir da última já aplicada e testar um aluno sintético de cada ano, pessoa sem ano e administração sintética; testar envio/moderação/retirada, tentativa errada/explicação, favoritos, quota e recuperação de falhas.
2. Confirmar, pelo responsável escolar, separação por matrícula verificada, regras de moderação e privacidade, uso de recursos externos, autorização de material de terceiros e tratamento/retensão de arquivos. Não publicar arquivos não inspecionados; links aprovados não garantem segurança futura.
3. Verificar quota disponível do YouTube e configurações de Vercel/Supabase, sem ativar faturamento ou revelar chaves. Amostrar manualmente os resultados da API em 100 assuntos curriculares (sem dados pessoais), com avaliação humana de pertinência; meta de cobertura 95% e precisão 90% somente após medição real.
4. Após aprovação e plano de backup/restauração, conciliar o ramo com main, aplicar migrações verificadas em ambiente autorizado, publicar e acompanhar erros. Reverter código/deploy se necessário; mudança de banco exige restauração/migração corretiva planejada.
5. Divulgação institucional após aprovação: aviso na escola e nas comunicações do GEA explicando o percurso pesquisar, aprender, praticar e revisar. Propor demonstração voluntária para turmas de anos diferentes, sem expor identidade, nota ou progresso individual. Não enviar mensagens ou lançar campanhas automaticamente.
6. Indicadores agregados sugeridos (não coletados neste trabalho): sucesso da busca, proporção de termos sem material, percentual de práticas concluídas, frequência de revisão, falhas de moderação, acessibilidade e satisfação voluntária. Sem publicidade comportamental, ranking individual público, pixels novos ou cadastro de menores em fornecedores.
7. Manutenção: revisar catálogo e links periodicamente, auditar permissões após mudanças de esquema, acompanhar quota e erros agregados sem conteúdo de consulta ou tokens, verificar backup restaurável e publicar notas de versão.

## Evidências e pendências

Consultar relatórios complementares e comandos de teste do repositório. As amostras controladas não demonstram resultados reais no serviço externo. Não foi assumida autorização de implantação em produção, criação de serviços com custo, upload de dados de estudantes ou importação de provas protegidas. Revisão escolar e validação real são requisitos de aceitação, não etapas concluídas.

### Validação desta entrega

- Catálogo: 90 temas (67 novos), 201 exercícios e 201 flashcards autorais adicionais; 146 testes de catálogo, 142 pesquisas. 
- Frontend: 212/212 testes; API: 131/131 testes com fixtures; importador: 12/12 testes sintéticos; build Vite concluído.
- Banco isolado: quatro scripts de regressão SQL executados com sucesso, incluindo a migração 0018.
- Chromium local: prévia em 390, 768 e 1440 px sem overflow; zero erros JS; teclado, fallback e explicações; envio sintético de resumo para moderação e persistência simulada das três respostas incorretas. Axe no painel da prévia: zero violações nas regras WCAG 2.0/2.1 A/AA selecionadas; isso não certifica todo o site.
- Chave e quota reais do YouTube não testadas; casos de API usaram respostas simuladas. Teste da biblioteca autenticada também empregou backend simulado e não substitui homologação institucional.
- Não houve importação de perguntas oficiais nem ativação de faturamento. Produção e migrações remotas permanecem inalteradas.

# Agente 01 — Orquestração

- Escopo desta etapa: 29 papéis reais, um responsável por subagente nos papéis 02–29 e coordenação no agente 01, respeitando o limite de concorrência. Entregas distintas e rastreáveis em `docs/agentes/`.
- Prioridade do usuário: continuar o prompt mestre e deixar redesign para depois. Evitar IA, Wikipédia, cobranças, alterações em produção sem autorização específica e uso de dados reais para testes.
- Base: produção recebeu hotfix `3b621f35b141126b33800974d6fee74cb3dbef3e`; homologação `c79cedc74f839ad55a19adf73c5a572d166e6959`. A homologação deve manter a proteção introduzida no hotfix, além de todas as melhorias anteriores. 
- Inspeção remota somente leitura: Supabase informa histórico de migrações vazio, apesar de existirem tabelas de estudos incluindo `estudos_resultados`. Não há tabelas `gea_pessoal`, `gea_questoes`, `gea_monitorias`, `gea_denuncias` ou `gea_canais` na listagem. Não reaplicar 0001–0012 sem checar a estrutura. O plano de implantação exige autorização explícita.
- Validação consolidada será registrada ao término, sem alegar validação de serviços reais ou operação escolar que não tenha ocorrido.

## Conclusão

- 29 relatórios concluídos; 28 subagentes, mais o coordenador, em ondas conforme a concorrência disponível.
- Validação final local: 227 frontend, 1 backend, 133 API e 13 importador (374), build e quatro suítes SQL. Nenhuma falha ou etapa pendente.
- Proteções contra fontes Wikipédia/Wikimedia/Wikidata no acervo, biblioteca e migração 0018; histórico agrupa por disciplina e assunto; cabeçalho Retry-After da quota alinhado ao bloqueio de cinco minutos. Integrações reais e migração de produção ainda não executadas.
- Preservar a rota API no Vercel da homologação (rewrite exclui /api/). AcervoLocal legado da main substituído pelo fluxo novo; manter hotfix de fontes nesta versão.

# Agente 26 — Confiabilidade e operação (SRE)

## Inspeção técnica

- Fastify oferece `GET /api/health` com status, nome do serviço e horário (backend/src/modules/health/routes.js). É liveness do processo, não readiness do banco/YouTube. O deploy Vercel declarado em vercel.json publica frontend/dist e função api/videoaulas.mjs; não pressupor que o health Fastify exista no deploy nem usar seu status como garantia de pesquisa.
- api/videoaulas.mjs tem timeout de 3 s nas chamadas Supabase e 4,5 s por etapa YouTube, duas etapas sequenciais no pior fluxo. Curadoria executa em paralelo à segunda etapa e é opcional. O tempo total pode superar 12 s com overhead; não há deadline ponta a ponta explícito. Pesquisa.jsx cancela em desmontagem/mudança de filtros, mas o fetch do browser não tem timeout próprio. Recomendo deadline cliente de 15 s com mensagem própria; manter fallback local.
- Cache 60 min (resultados), 10 min (vazio), até 120 itens; deduplicação em voo; limite 30 pedidos/min e 5 misses/min por usuário, 8 consultas concorrentes e 90 pesquisas/24h por instância; cooldown de 5 min após quota. São guardas locais em memória por instância serverless, não teto global ou persistente. 429 informa Retry-After de 60 s; para QUOTA, isso é menor que cooldown de 5 min, portanto não instruir retry imediato. Frontend atual oferece consulta manual, não retry automático.

## SLOs propostos — ainda não medidos

| Indicador | Objetivo inicial | Critério |
|---|---|---|
| Acervo autoral e tela de pesquisa | 99,5% de sessões sintéticas funcionais | Abre e retorna resultado local pertinente ou estado vazio coerente; em teste de falha do serviço externo, mantém acervo e navegação. |
| Pesquisa externa com fonte saudável e cota disponível | 99% de solicitações válidas concluídas; p95 < 12 s | Resposta 200 com resultados/vazio legítimo; diferenciar indisponibilidade, limite e configuração. Excluir 400/401 esperados e reportar quota separadamente, sem ocultar seu impacto. |
| Recuperação de falha externa | 100% em cenários sintéticos | 429/502/503 exibem estado honesto e opção de voltar ao acervo; nenhuma aula inventada ou loop de retry; não revelar segredos. |
| Integridade e privacidade | 100% dos cenários de regressão | Acesso por conta, sem dados reais em testes; nenhum segredo/termo pessoal no diagnóstico. |

Usar denominadores explícitos; não divulgar SLA, latência ou disponibilidade como medida real. Não instalar telemetria externa, coletar pesquisas, disparar monitoramento ou habilitar faturamento.

## Runbook

1. Verificar se incidente afeta só pesquisa externa ou também acervo local. Em homologação, reproduzir com termo curricular não identificável e conta sintética autorizada. Consultar status do deploy e saúde do banco apenas por ferramentas oficiais autorizadas.
2. 400: revisar filtro; 401: sessão; 429 LIMITE_USUARIO: aguardar 60 s; 429 QUOTA: aguardar ao menos 5 min e verificar cota do dia no painel oficial sem alterar plano/cobrança. Não trocar chaves nem contornar limite. Não fazer retries em massa.
3. 503 CONFIGURACAO: verificar nomes das variáveis/env e habilitação da API sem imprimir segredos. 503 AUTENTICACAO: verificar disponibilidade/auth Supabase, sem desativar autenticação ou RLS. 503 LIMITE/502: aguardar e tentar uma vez; manter catálogo disponível.
4. Se erro persistir, suspender temporariamente somente pesquisa externa, preservar acervo; registrar horário, classe de erro e SHA, sem termo, IP, token ou estudante. Reverter deploy apenas com autorização e compatibilidade SQL verificada; não restaurar banco sobre escritas novas. Confirmar recuperação com teste sintético antes de reativar.

## Evidência local desta rodada

`node --test --test-name-pattern='quota interrompe|fonte falha|configuração faltante' api-tests/video.mjs`: 3/3 testes direcionados de falha aprovados; restante não executado neste filtro. Sem rede externa, escrita remota, custos, edição de código ou coleta de estudantes. Testes simulados não provam disponibilidade real.

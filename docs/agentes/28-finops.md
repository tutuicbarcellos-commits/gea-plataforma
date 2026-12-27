# Agente 28 — FinOps

**Resultado:** revisão estática do endpoint de pesquisa. Nenhuma consulta à API real, alteração em conta, ativação de faturamento, compra ou deploy executado nesta revisão.

## Consumo e controles existentes

| Operação | Consumo externo |
|---|---|
| Consulta nova válida | Uma chamada `search.list`, seguida, se houver IDs, de uma chamada `videos.list` para até 50 resultados. |
| Alterar ordenação para visualizações | Reordena resultados elegíveis já obtidos; não solicita outra página. |
| Consulta idêntica em cache | Nenhuma nova chamada ao YouTube. |
| Consulta idêntica simultânea | Compartilha a pesquisa pendente na mesma instância. |
| Quota esgotada | HTTP 429 e pausa de cinco minutos naquela instância. |

O código impõe 90 pesquisas novas em uma janela móvel de 24 h, por instância; cinco pesquisas novas e 30 solicitações totais por usuário/minuto; no máximo oito pesquisas novas simultâneas; cache de uma hora (dez minutos para resultados vazios), limitado a 120 entradas. Numa instância, isso equivale a até 90 chamadas search e até 90 chamadas videos por 24h. Não equivale a um teto global, pois funções serverless podem reiniciar ou escalar. Sem chaves alternativas, paginação automática ou tentativas automáticas de contornar quota.

O documento `docs/PESQUISA_VIDEOAULAS.md` informa que a documentação oficial consultada em 27/12/2026 descreve o limite padrão de 100 chamadas search.list por dia e quota combinada para os demais endpoints. A capacidade efetiva do projeto não foi verificada nesta tarefa. Os custos de quota não são valores monetários. Consulte https://developers.google.com/youtube/data/determine_quota_cost e os limites exibidos no projeto Google Cloud do GEA. Não aumentar automaticamente a quota, ativar faturamento ou contratar plano pago.

## Verificação sem custos adicionais

1. No projeto Google Cloud já existente, conferir se YouTube Data API v3 está habilitada, limites, uso observado e estado de faturamento. Não criar conta de faturamento, cartão ou pedido de aumento.
2. Conferir restrição da chave à YouTube Data API v3 em Credenciais. Não compartilhar a chave em mensagens, arquivos, capturas ou variáveis identificadas com prefixo VITE_. A restrição por origem/IP precisa ser compatível com a infraestrutura real de saída; não presumir IP fixo da Vercel.
3. Conferir no ambiente de publicação somente a presença das variáveis `YOUTUBE_API_KEY`, `SUPABASE_URL` ou `VITE_SUPABASE_URL`, e `SUPABASE_PUBLISHABLE_KEY` ou `VITE_SUPABASE_PUBLISHABLE_KEY`. Não usar service-role no cliente.
4. Executar primeiro `node --test api-tests/video.mjs` com mocks injetados; não enviar consultas, chaves ou tokens de alunos à API externa. Deixar qualquer teste real posterior condicionado à conferência das condições e autorização do responsável da escola.
5. Para abertura geral, implementar limite e cache atômicos compartilhados usando infraestrutura já autorizada e acompanhar consumo global, inclusive limites do Supabase e da Vercel. Assim que o limite aprovado for alcançado, oferecer materiais locais, sem solicitar chamadas externas adicionais.

**Limitações:** a revisão não certifica faturamento desativado nem garante custo monetário zero em toda a infraestrutura. A quota global configurada, os limites dos planos, eventual uso por outros sistemas e comportamento real de produção permanecem pendentes de confirmação. Orçamento de alerta, quando existir, não é um bloqueio automático de gastos. Para muitos alunos, 90 buscas diferentes em um dia por instância pode ser insuficiente; priorizar conteúdo local e cache compartilhado.

**Evidência local:** `node --test api-tests/video.mjs` — 13/13 testes passaram nesta revisão, sem comunicação externa.

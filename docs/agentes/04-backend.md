# 04 — Senior Backend Engineer

**Escopo:** revisão local de `api/videoaulas.mjs`, helper lexical, testes e migração 0017 de canais.

## Achado e correção

A consulta opcional da curadoria montava a opção `headers` no nível raiz do cliente Supabase, mas a biblioteca espera `global.headers`. Assim, o PostgREST não recebia a sessão do aluno e a política da migração 0017 (SELECT permitido a authenticated) podia impedir o uso de canais curados; o fallback escondia o erro. A correção envia o Bearer já autenticado exclusivamente em `global.headers`, mantendo timeout de 3 s e as opções de sessão não persistente. O Google continua recebendo apenas a chave server-side e não o token Supabase.

## Evidências

- `api/videoaulas.mjs`: ajuste no construtor e na consulta a `gea_canais`.
- `api-tests/video.mjs`: regressão com cliente Supabase real, transporte simulado, verificação do cabeçalho autenticado, da URL PostgREST, ausência de Bearer na chamada YouTube e priorização de um canal curado.
- `node --test api-tests/*.mjs`: **132/132 aprovados**, incluindo o novo caso.

## Limites

Nenhuma chamada real, implantação, alteração remota de permissões ou contratação. A tabela de curadoria permanece opcional; depende de migração e curadoria administrativa autorizadas. Cota real da API e latência precisam de validação no ambiente de homologação; controle local por instância não constitui teto global.

# Agente 03 — Frontend

- **Problema comprovado por inspeção:** na homologação, `MotorEstudos.jsx` renderizava diretamente todos os materiais devolvidos por `estudos_buscar_acervo`. Registros legados com fonte ou URL da Wikipédia podiam voltar a aparecer, apesar de a integração externa ter sido removida.
- **Correção:** filtragem de fontes e URLs Wikipédia/Wikimedia antes da exibição, inclusive na decisão de apresentar o estado vazio. O último resultado usado como sentinela da próxima página segue fora da listagem; os botões de paginação preservam o total original.
- **Validação:** `npm test -w frontend -- --run src/test/motor-estudos.test.jsx` — 6 testes passaram. O teste acrescentado simula duas fontes legadas e um material escolar aprovado, confirmando que só o material escolar aparece.
- **Escopo e limite:** não alterei o design nem o banco remoto. O filtro de interface evita reexibição de registros legados identificáveis; não elimina registros nem substitui moderação de novas contribuições. Nenhum deploy.

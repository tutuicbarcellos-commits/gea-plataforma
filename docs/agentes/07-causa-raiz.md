# Agente 07 — investigação de causa raiz

## Evidências e causa confirmada
- GitHub, consulta de leitura: `99bea5672d487223a649b0644ad3208ecabf2b24` (main anterior) importava e renderizava `ConsultaExterna`; esse era o caminho da Wikipédia observado no site oficial. A correção da homologação não atingia o main porque eram ramos/deploys distintos.
- Main corrigido `3b621f35b141126b33800974d6fee74cb3dbef3e` tem filtro por fonte/URL no MotorEstudos e não importa ConsultaExterna. Homologação publicada `c79cedc74f839ad55a19adf73c5a572d166e6959` também não importa a consulta automática, mas ainda não filtrava materiais legados vindos do banco; a correção local do agente 03 cobre esse desvio.
- Compare GitHub entre o main corrigido e homologação publicada: divergência confirmada, 5 commits adiante, 1 atrás, 65 arquivos no diff. Ambos possuem status Vercel success; isso comprova deploys separados, não equivalência funcional. `/previa-estudos` é selecionado no `main.jsx` somente no hostname de homologação ou em dev.

## Hipótese de cache
`vercel.json` usa cache imutável de um ano apenas nos assets da pasta /assets (gerados com hash no build Vite). Não há service worker registrado identificado na busca local. Uma aba antiga da SPA ainda pode executar JS antigo até recarregar; não há evidência de erro do cache/CDN, nem de que limpar o cache corrigiria uma publicação no ramo errado.

## Prevenção
1. Reconciliar hotfix e homologação preservando o filtro de fonte/URL e CSP sem Wikipédia; conferir diff antes de qualquer merge.
2. Validar o status da Vercel do SHA que realmente será promovido, não somente a prévia.
3. Testar novamente com conta sintética e resposta RPC contendo fonte legada (regressão existente do agente 03), verificando ausência de chamada/links da Wikipédia. Em caso de aba já aberta, recarregar; se persistir, colher SHA/build e rota, sem coletar dados pessoais.
4. Não aplicar alterações remotas nem fazer promoção sem autorização. Não houve teste autenticado real nesta investigação.

# Agente 22 — Auditoria independente

Escopo: inspeção local independente da integração dos agentes 03/04/11/12/13/16, sem alterações em código, banco ou serviços externos.

## Resultados
- MotorEstudos não integra mais a API da Wikipédia e oculta resultados legados cuja fonte/URL contém Wikipédia/Wikimedia. Sentinela de paginação mantida fora da listagem antes de filtrar. Busca textual e acervo continuam disponíveis. Não confundir filtro de exibição com exclusão de registros.
- API de vídeo: valida Bearer e usuário antes de consultar cache/quota e fonte; `global.headers.Authorization` é destinado ao PostgREST autenticado, enquanto fetch para Google envia exclusivamente a chave em `X-Goog-Api-Key`; regressão mockada confirma isolamento. Sem chave nem tokens no corpo retornado. Não verificada implantação/API real.
- Pesquisa: teste de incompatibilidade entre ordinais de graus/leis aprovado; importador rejeita domínios Wikipedia/Wikimedia/Wikidata nos campos de fonte, gabarito e autorização. Preferência de foco e nome acessível dos inputs de reenvio têm regressões próprias aprovadas.

## Achado residual / portão de lançamento
A exclusão de Wikipédia é parcial fora do motor de consulta: `Biblioteca.jsx:125` normaliza URL enviada pelo aluno, e `Biblioteca.jsx:357–360` exibe o link aprovado sem testar domínio da fonte. As migrações permitem publicação de link moderado, com cópia para o acervo; uma referência Wikipédia pode ser ocultada no motor mas aparecer na biblioteca, se aprovada. Não há evidência de links reais existentes; trata-se de lacuna confirmada por leitura. Antes de prometer bloqueio integral, alinhar regra de domínio no envio, moderação/backend e leitura legada (preferir parsing de hostname e mensagem clara em vez de apagar registros); validar também Banco.jsx para importações externas. Sem consulta a usuários reais ou alteração remota. Este ponto não bloqueia homologação local, mas exige resolução ou restrição explícita do escopo antes de promover a funcionalidade.
Permanece o portão de produção do agente 05: backups verificáveis, autorização, sequência coordenada de 0013–0018, teste real controlado de RLS e API. Teste sintético não comprova adequação de todos os vídeos, disponibilidade da API ou matrícula real.

## Evidência independente
- `npm test -w frontend -- --run src/test/motor-estudos.test.jsx src/test/foco-preferencia.test.jsx src/test/biblioteca-acessivel.test.jsx`: 8/8.
- `node --test api-tests/*.mjs`: 133/133.
- `python -m unittest discover -s scripts -p 'test_importar_questoes.py'`: 13/13.
- Nenhum teste ofensivo, cobrança, operação remota, credencial real ou redesign.

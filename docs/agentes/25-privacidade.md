# Agente 25 — Privacidade e governança

## Correção verificável

- `Biblioteca.jsx` centraliza a validação de links em `linkBiblioteca`: URL absoluta HTTPS, sem credenciais embutidas, e bloqueio de domínio/subdomínio de Wikipédia, Wikimedia e Wikidata, inclusive hostname maiúsculo ou pontuado.
- Envio de link bloqueado é rejeitado antes da operação de gravação. Em materiais legados, o link não é clicável; uma mensagem explica a indisponibilidade e não apaga registros, preservando o fluxo de denúncia, arquivamento e revisão. A aprovação pelo botão da fila fica desabilitada; a reprovação permanece disponível.
- Teste local: `npm test -w frontend -- --run src/test/biblioteca-fontes.test.jsx src/test/biblioteca-acessivel.test.jsx` — 12/12 aprovados. Exercita domínios, subdomínios, credenciais, esquema inseguro, normalização, envio rejeitado e ocultação/aprovação bloqueada em registros simulados. Nenhuma consulta real ou transferência de dados.

## Limites e portões de governança

- Filtro do frontend não é controle de segurança do banco, nem detecta redirecionadores, encurtadores, proxies, nomes semelhantes, conteúdo copiado ou menções em texto. Exigir regra equivalente no caminho de inserção e RPC de moderação com testes de cliente direto, inventário de links autorizados e checagem de destino pelo moderador antes de liberar. Não modificar/arquivar registros históricos nem executar migração sem autorização e plano de reversão; a coordenação deve decidir como revisar/revogar links previamente publicados (incluindo cópia no acervo).
- Não adicionar telemetria, rastreadores, nome de aluno no resultado público, contatos pessoais no cadastro de material, exposição de histórico individual ou ranking. A biblioteca precisa de moderação humana e de autorização escolar; enviar apenas título, assunto, disciplina, trimestre, ano, conteúdo escolhido e confirmação de autoria/permissão. Não enviar dados reais em testes.
- A declaração "Removi dados pessoais" é orientação, não garantia: arquivos PDF/imagens podem conter identificação, metadados e conteúdo inadequado. Exigir fluxo institucional de verificação, quarentena/remoção, canal de denúncia e retenção/eliminação documentada. Não prometer anonimato nem segurança com base apenas em extensão/magic bytes.
- Ano autoescolhido não equivale a matrícula verificada: conferir identidade e vínculo institucional antes de divulgar biblioteca como exclusiva de um grupo de menores. Garantir que os controles por ano e administração autorizada sejam testados no banco isolado.
- Revisão local, sem mudança SQL, sem operação remota e sem declaração de conformidade legal integral.

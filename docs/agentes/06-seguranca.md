# Agente 06 — Cybersecurity Defense Engineer

**Escopo:** revisão estática local das migrações 0013–0018, autorização da biblioteca, arquivos, sessão e CSP. Nenhum teste ofensivo, acesso a dados reais ou alteração remota.

## Achado adicional — P2 / privacidade de imagens externas

- `vercel.json:15`: a diretiva CSP `img-src 'self' blob: data: https:` admite imagens de qualquer domínio HTTPS.
- `frontend/src/lib/capas.js:34–36`: capas de notícias legadas que não correspondem ao armazenamento do projeto são entregues como URL externa quando começam com HTTPS. `HomePage.jsx:42`, `JornalPage.jsx` e `NoticiaPage.jsx` renderizam a capa.
- Isso não é execução arbitrária de JavaScript; porém, mesmo um endereço HTTPS pode representar um rastreador de visualização. O servidor externo recebe a conexão do aluno sem clique e a política `strict-origin-when-cross-origin` normalmente envia a origem do site. A exploração depende de uma capa publicada via conteúdo administrativo/legado; não se constatou capacidade de inserir capa por aluno. Nenhum rastreamento real foi observado.

**Mitigação recomendada antes de liberar:** remover o fallback externo em `carregarCapas` (substituição por imagem local ou ausência de capa), migrar apenas capas autorizadas para o bucket interno e restringir `img-src` a `'self' blob: data:`, origem Supabase do projeto, `https://i.ytimg.com`, `https://i1.ytimg.com` a `https://i4.ytimg.com` e `https://img.youtube.com`; validar a necessidade de imagens do Turnstile em ambiente de teste. O endpoint já restringe miniaturas aos mesmos domínios (`api/videoaulas.mjs:43–45`); o componente Pesquisa já define `referrerPolicy="no-referrer"` na miniatura. Usar política de referenciador sem envio também nas capas onde necessário. O desenho da página não precisa mudar. A lista deve ser homologada antes de substituir cabeçalhos no site principal (capas externas antigas podem deixar de aparecer).

**Teste de aceitação local:** fornecer resposta simulada com URL HTTPS de domínio não autorizado e confirmar que `carregarCapas` não a encaminha; verificar arquivo válido do bucket, capa da interface local e miniatura permitida, além do login Turnstile. Não consultar o domínio externo durante o teste.

## Outros pontos conferidos

- 0013/0018: bucket privado, leitura mediada pela contribuição e moderação, autor e administrador preservados; checagem de bytes do arquivo no navegador não confere segurança de conteúdo. Recomenda-se manter aprovação de arquivos suspensa até revisão institucional e inspeção segura de anexos em servidor; PDF pode conter conteúdo ativo.
- 0014/0018: denúncia restrita a material aprovado/visível e cota de dez em 24 horas. Favoritos e itens pessoais submetidos a RLS por conta.
- 0016: revisão de resumo arquiva a cópia anterior; alteração da versão impede decisão administrativa sobre o conteúdo antigo. URLs assinadas emitidas antes do arquivamento podem sobreviver até seu vencimento.
- 0018: o isolamento corresponde ao ano declarado pelo próprio aluno; não equivale à matrícula verificada. Não divulgar a biblioteca como compartimento confidencial por turma.
- 0015/0017: gabaritos acessíveis a usuários autenticados destinam-se a estudo, não a prova somativa; canais são cadastrados pela administração.
- Não remover CAPTCHA, ampliar permissões de armazenamento, nem utilizar credencial administrativa no cliente para contornar falhas.

**Resultado:** achado adicional documentado e plano verificável; recomendações, não correção implantada. Nenhuma certificação de segurança ou conformidade inferida.

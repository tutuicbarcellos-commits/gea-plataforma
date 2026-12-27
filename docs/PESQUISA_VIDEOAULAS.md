# Acervo de Estudos — pesquisa de videoaulas

## Escopo

Integração por YouTube Data API v3 no backend. Não utiliza Wikipédia, IA generativa, scraping nem inventa uma aula quando a fonte devolve resultado vazio. As demais fontes do Acervo são responsabilidade das integrações do frontend e do catálogo.

## Contrato

`POST /api/videoaulas`, JSON, sessão Supabase válida enviada como `Authorization: Bearer <token>`.

- `q`: assunto escolar de 2 a 100 caracteres. Rejeita URLs, e-mails, números longos típicos de identificadores e caracteres de controle.
- `ano`: 0 (todos os anos) ou 6 a 12 (6º fundamental ao 3º médio). Omitido equivale a 0.
- `disciplina`: opcional, entre as disciplinas curriculares conhecidas.
- `ordem`: opcional, `relevancia` (padrão) ou `views` (maiores visualizações dos resultados elegíveis).
- Resposta 200: lista de vídeos provenientes da fonte. Campos: id, titulo, canal, imagem, data, tempo em segundos, views, likes quando disponível, rel, curado, serie, score. Lista vazia significa que não houve resultado elegível.
- Erros: código HTTP e objeto `{codigo,erro}`. Diferencia falta de configuração (503), autenticação (401), entrada inválida (400), quota/limite do usuário (429) e indisponibilidade (502/503). A resposta não contém token nem chave, e não existe log de texto da pesquisa nesta função.

Variáveis: YOUTUBE_API_KEY e configuração Supabase. A chave YouTube deve permanecer no servidor. CANAIS_CURADOS é opcional, lista de IDs de canais separados por vírgula. A tabela gea_canais é consultada apenas quando existe e é acessível, sem tornar a pesquisa dependente da migração.

## Relevância, segurança e recursos

- Normalização de acentos, variações escolares, termos equivalentes e correção lexical conservadora. Não há entendimento semântico irrestrito.
- Um pedido de `search.list` por consulta nova; um pedido adicional de `videos.list` para conferir até 50 resultados.
- Busca com SafeSearch strict, pt, BR e vídeos incorporáveis. Filtra metadados de idioma, condição pública, região, restrições etárias, duração, correspondência de série quando explicitada e indícios de conteúdo educacional. Rejeita duplicados e alguns tópicos inadequados. Esses filtros são heurísticos e não constituem revisão humana nem garantia de adequação a menores.
- A ordenação padrão privilegia relevância lexical, popularidade, curadoria e série indicada. A opção views ordena os resultados já elegíveis por número real de visualizações; não representa todos os vídeos existentes nem certifica qualidade pedagógica.
- Cache normalizado por assunto, série e disciplina durante uma hora para resultados e dez minutos para lista vazia. Requisições concorrentes idênticas compartilham a consulta.
- Limite por usuário de cinco consultas novas por minuto e trinta requisições totais por minuto, no máximo oito pesquisas novas simultâneas, orçamento conservador de 90 chamadas search em 24 horas. O limite e cache são locais à instância e não substituem o limite global do Google, nem um rate limiter compartilhado.
- Se a API sinaliza quota, evita novas chamadas durante cinco minutos naquela instância. Não troca de chave nem tenta contornar o limite.
- O texto escolar é enviado ao Google para a pesquisa. Não enviar nome de aluno, telefone, e-mail ou outros dados pessoais. Os filtros não identificam todas as formas possíveis de dados pessoais digitados em texto livre.

## Fontes técnicas consultadas

- https://developers.google.com/youtube/data/reference/rest/v3/search/list
- https://developers.google.com/youtube/data/determine_quota_cost

A documentação consultada em 27/12/2026 descreve uma cota padrão de 100 chamadas search.list por dia e uma cota combinada para demais endpoints. A cota da conta do GEA não foi inspecionada. Confirmar a capacidade efetivamente disponível no Google Cloud Console antes de ampliar acesso.

## Evidências controladas

`node --test api-tests/*.mjs` — 131 testes passaram, incluindo 117 casos de consultas educacionais com títulos sintéticos, variações de acento e erros, consultas ambíguas e testes de autenticação, entrada, cache, erros da fonte e ranking. Nenhum teste chamou o YouTube real ou consultou dados reais de estudantes. A cobertura sintética não mede a disponibilidade efetiva nem a correção pedagógica dos vídeos reais.

## Pendente para liberação

Verificar no ambiente de homologação com conta sintética e ambiente configurado, buscando assuntos distintos e conferindo a relevância e adequação dos materiais reais. Confirmar o orçamento e a proteção centralizada contra abuso para a quantidade esperada de alunos; planejar revisão humana de canais/materiais antes de abertura geral. Nenhuma alteração de produção ou cobrança foi efetuada nesta atividade.

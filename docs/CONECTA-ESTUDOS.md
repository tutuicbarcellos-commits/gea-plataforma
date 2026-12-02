# Conecta Estudos | Fundação e motor de estudos

## Instalação em homologação

Extraia o ZIP na raiz da cópia do projeto GEA que contém frontend e supabase. O pacote é cumulativo e contém apenas arquivos das etapas 1 e 2. Confira o diff antes de publicar. Ele foi preparado a partir da versão local do GEA com a migração 0006.

1. Use um projeto Supabase de teste com as migrações do GEA até a 0006.
2. No SQL Editor desse projeto, execute o conteúdo de 0007_conecta_estudos.sql caso a fundação ainda não tenha sido aplicada. Depois execute o conteúdo de 0008_motor_estudos.sql uma vez. Cada arquivo usa uma transação. A migração 0008 habilita a extensão PostgreSQL pg_trgm com a conta de migração.
3. Configure o frontend de teste com as variáveis VITE_SUPABASE_URL e VITE_SUPABASE_PUBLISHABLE_KEY desse projeto. Não são necessárias outras chaves, APIs de vídeo ou serviços pagos. O consumo de banco e hospedagem usa as cotas existentes.
4. Na raiz do monorepo execute npm ci, npm run dev --workspace frontend e entre com uma conta de teste. Abra Central de Estudos e escolha seu ano.

## Experimento de ponta a ponta

No 6º ano, procure por “fracoes”, selecione Revisar e abra o laboratório. Altere o número de partes pintadas. Selecione um assunto, inicie uma sessão, registre uma anotação e conclua. Confira o histórico após recarregar. Em outra conta, confira o histórico dessa conta. Experimente também consultar um ano anterior, pesquisar um assunto sem material e salvá-lo para depois. As notas de sessões são privadas.

## Acervo e manutenção

O catálogo inicial cobre frações (6º), números racionais (7º), polinômios (8º), equações do segundo grau (9º), movimento uniforme (1ª série), contagem (2ª série) e geometria analítica (3ª série). A distribuição organiza a consulta e não define o currículo oficial ou o trimestre da escola. As demais disciplinas estão disponíveis para sessões e anotações individuais.

As referências abrem as páginas originais do Portal da OBMEP e da Khan Academy por ação do estudante. O quiz de frações e os exercícios da Khan Academy ficam na página da unidade. Os resultados dessas atividades externas não entram no histórico de notas do GEA. Os laboratórios de frações e movimento uniforme funcionam dentro do site.

Para ampliar o acervo, um responsável com acesso ao banco pode usar o Table Editor em estudos_recursos. Cadastre ano, disciplina, assunto, título, etapa, fonte e termos alternativos em sinonimos. Cadastre uma URL HTTPS ou um texto de leitura acompanhado de permissao_texto com a licença ou autorização. Confira o recurso antes de marcar publicado. Desmarque publicado para retirá-lo das consultas. O acesso de estudantes ao catálogo é somente de leitura. A interface de moderação e o envio por estudantes pertencem à etapa da biblioteca.

A tabela estudos_sessoes registra assuntos guardados, sessões e anotações com acesso individual por RLS. A cota permite 30 novos registros por conta numa janela de uma hora. A exclusão preserva a contagem até o fim da janela. A exclusão da conta remove as sessões, seu perfil de estudos e o contador por chave estrangeira.

## Validação local

O frontend usa as dependências existentes. Execute npm run test --workspace frontend e npm run build --workspace frontend. Para reproduzir a verificação SQL isolada, instale @electric-sql/pglite@0.6.1 em uma cópia de testes com npm install --no-save --package-lock=false @electric-sql/pglite@0.6.1 e execute node supabase/tests/motor-estudos.mjs. Essa ferramenta roda PostgreSQL localmente, somente para o teste. O arquivo de teste não recebe credenciais de produção.

Validados localmente: migrações em banco descartável, resultados por ano e etapa, acentos, termos parciais, erro de digitação, catálogo privado para visitantes, ocultação de itens não publicados, leitura e escrita entre contas, ciclo de sessão e cota após exclusão. O teste de interface cobre os dois laboratórios e a busca sem resultados com salvamento. Também foram executados os testes existentes e o build de produção.

A integração com o Supabase hospedado, a navegação em aparelhos físicos, as métricas Lighthouse e a revisão institucional ainda precisam ser validadas antes da publicação. As etapas de biblioteca, avaliações internas, flashcards e planejamento continuam em desenvolvimento futuro.

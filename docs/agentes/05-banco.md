# 05 — Database & Supabase Engineer

## Diagnóstico e sequência de release
A consulta de catálogo da produção feita pelo orquestrador mostrou `estudos_resultados`, mas não `gea_pessoal` e demais tabelas GEA. Histórico vazio não comprova ausência de migração: não reaplicar 0001–0012 automaticamente. A inspeção local encontrou:
- **0012** instala resultados, RLS privado por aluno, limite por hora, intervalo e revisão espaçada. Verificar tabela, colunas, índice, grants, políticas, trigger e função; se divergirem, preparar correção pontual após comparação. Não reaplicar só porque histórico vazio (revoke pode mudar permissões).
- **0013** acrescenta respostas, resumo/arquivo, bucket privado e políticas, biblioteca, notas/favoritos e monitorias. Requer 0012 completa, bucket inexistente e contribuição anterior consistente. É a base das seguintes, e não é idempotente.
- **0014** denúncia, revisão administrativa e favoritos; **0015** banco de questões oficial, vazio até entrada validada; **0016** arquivamento lógico e revisão versionada da moderação; **0017** canais curados; **0018** segmentação por ano, limites pessoais, monitoria e denúncia. Aplicar 0013→0014→0015→0016→0017→0018 em ambiente autorizado, sem expor 0013–0017 isoladamente: antes de 0018, biblioteca aprovada não restringe série. A 0016 revoga RPC anterior `estudos_moderar_link` para aluno e administração via browser: site ativo deve trocar para `gea_moderar_revisao` no mesmo release, evitando janela de falha de moderação. Todos os scripts contêm BEGIN/COMMIT, mas cada commit é separado. Usar janela de manutenção com publicação coordenada e verificar disponibilização efetiva das funções via PostgREST após atualizar esquema. Não executar em produção neste trabalho.

## Pré-checagens somente leitura
Depois de autorização, comparar resultados com DDL local, sem buscar conteúdo/identificadores: 
```sql
SELECT table_name, column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema='public' AND (table_name IN ('estudos_resultados','estudos_agenda','estudos_contribuicoes','estudos_perfis','estudos_recursos') OR table_name LIKE 'gea_%')
ORDER BY table_name,ordinal_position;
SELECT schemaname,tablename,policyname,roles,cmd,qual,with_check
FROM pg_policies WHERE (schemaname='public' AND (tablename LIKE 'estudos_%' OR tablename LIKE 'gea_%')) OR (schemaname='storage' AND tablename='objects' AND policyname LIKE 'gea_%');
SELECT n.nspname,p.proname,pg_get_function_identity_arguments(p.oid) AS args,p.prosecdef,p.proconfig, p.proacl
FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
WHERE n.nspname='public' AND (p.proname LIKE 'estudos_%' OR p.proname LIKE 'gea_%' OR p.proname IN ('e_administrador','limitar_resultados_estudos'));
SELECT c.relname,c.relrowsecurity,c.relacl FROM pg_class c
JOIN pg_namespace n ON n.oid=c.relnamespace WHERE n.nspname='public' AND (c.relname LIKE 'estudos_%' OR c.relname LIKE 'gea_%');
SELECT conrelid::regclass::text AS tabela,conname,pg_get_constraintdef(oid) AS ddl
FROM pg_constraint WHERE conrelid IN ('public.estudos_contribuicoes'::regclass,'public.estudos_resultados'::regclass);
SELECT event_object_table,trigger_name,action_statement FROM information_schema.triggers WHERE trigger_schema='public' AND event_object_table LIKE 'estudos_%';
SELECT id,public,file_size_limit,allowed_mime_types FROM storage.buckets WHERE id='gea-resumos';
SELECT COUNT(*) AS inconsistentes FROM public.estudos_contribuicoes WHERE url IS NULL;
```
Também verificar grants específicos de coluna, políticas das views, extensões necessárias, índices e versão PostgreSQL (security_invoker exige PG15+), e que o ambiente de teste possui os mesmos privilégios. Para evitar migração parcial, comparar a lista de objetos em vez de inferir só pelo número da versão. Não presumir que um resultado de 0 linhas da listagem significa banco vazio.

## Reversão e risco
Capturar backup restaurável/verificado (estrutura, dados, Storage, grants/políticas, definições de funções), documentar SHA atual da aplicação e versões; sem backup verificável e homologação, parar. Em falha anterior ao deploy, usar ROLLBACK da transação da migração falha; versões anteriores já confirmadas permanecem e exigem plano corretivo específico. Em falha depois do deploy, reverter código e desabilitar funcionalidade de escrita via controles autorizados; não derrubar tabelas/colunas com dados novos, nem devolver leitura entre anos. Se a moderação antiga for necessária, criar compatibilidade aprovada com controle de revisão ou manter suspensa, nunca reabrir permissão insegura. Restaurar snapshot apenas em emergência, após autorização e avaliação de escrita ocorrida desde a cópia. Verificar RLS/Storage e ausência de exposição sem autenticação antes de reabrir. Ano é autodeclarado (não matrícula institucional), risco residual.

## Evidência local
`cd gea && node supabase/tests/security-limits.mjs`: PASS, mensagens de verificação de ano, busca/RLS, arquivos, moderação, favoritos, anon, cotas pessoais, monitoria e denúncias. Fixture isolada PGlite, não valida estado remoto. Nenhuma escrita remota ou mudança SQL efetuada.

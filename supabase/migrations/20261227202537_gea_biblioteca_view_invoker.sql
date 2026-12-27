begin;
create schema gea_private;
revoke all on schema gea_private from public,anon,authenticated;
grant usage on schema gea_private to authenticated;
create function gea_private.biblioteca_publicada()
returns table(id uuid,titulo text,assunto text,disciplina text,ano smallint,trimestre smallint,url text,resumo text,arquivo text,criado_em timestamptz)
language sql stable security definer set search_path='' as $$
 select c.id,c.titulo,c.assunto,c.disciplina,c.ano,c.trimestre,c.url,c.resumo,c.arquivo,c.criado_em
 from public.estudos_contribuicoes c
 where (select auth.uid()) is not null
 and c.estado='Aprovado' and public.gea_fonte_permitida(c.url)
 and (public.gea_mesmo_ano(c.ano) or (select public.e_administrador()));
$$;
revoke all on function gea_private.biblioteca_publicada() from public,anon,authenticated;
grant execute on function gea_private.biblioteca_publicada() to authenticated;
create or replace view public.gea_biblioteca with (security_barrier=true,security_invoker=true) as
select * from gea_private.biblioteca_publicada();
commit;

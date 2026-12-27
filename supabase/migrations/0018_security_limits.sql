begin;

-- A série atual é informada no perfil pelo próprio estudante. Este controle
-- aplica a segmentação selecionada, não substitui matrícula escolar validada.
-- O material curricular oficial continua pesquisável em qualquer série.
create function public.gea_mesmo_ano(p_ano integer) returns boolean
language sql stable security invoker set search_path = pg_catalog as $$
  select exists(select 1 from public.estudos_perfis p
    where p.aluno = (select auth.uid()) and p.ano = p_ano)
$$;
revoke all on function public.gea_mesmo_ano(integer) from public, anon;
grant execute on function public.gea_mesmo_ano(integer) to authenticated;

-- Bloqueio conservador das fontes explicitamente excluídas do acervo.
-- Não exclui legado: o autor e a administração podem revisar/arquivar.
create function public.gea_fonte_permitida(p_url text, p_fonte text default null)
returns boolean language sql immutable security invoker set search_path=pg_catalog as $$
  select coalesce(p_url,'') !~* '^https://([a-z0-9-]+[.])*(wikipedia|wikimedia|wikidata)[.]org([./:]|$)'
     and coalesce(p_fonte,'') !~* 'wikip[eé]dia|wikimedia|wikidata'
$$;
revoke all on function public.gea_fonte_permitida(text,text) from public,anon;
grant execute on function public.gea_fonte_permitida(text,text) to authenticated;

create or replace view public.gea_biblioteca with (security_barrier=true) as
 select id,titulo,assunto,disciplina,ano,trimestre,url,resumo,arquivo,criado_em
 from public.estudos_contribuicoes where estado='Aprovado'
 and public.gea_fonte_permitida(url)
 and (public.gea_mesmo_ano(ano) or (select public.e_administrador()));

create or replace function public.gea_arquivo_liberado(caminho text) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.estudos_contribuicoes c where c.arquivo=caminho and
 (c.autor=auth.uid() or public.e_administrador() or
  (c.estado='Aprovado' and public.gea_mesmo_ano(c.ano))))
$$;

-- As cópias de resumos/links aprovados também aparecem no acervo.
-- O RPC de busca é security invoker e, assim, preserva a mesma restrição.
alter policy recursos_publicados on public.estudos_recursos using (
 publicado and public.gea_fonte_permitida(url,fonte) and (fonte <> 'Biblioteca colaborativa' or
                public.gea_mesmo_ano(ano) or (select public.e_administrador()))
);

-- Autor mantém a consulta dos próprios envios e a moderação mantém sua fila.
alter policy envios_enviar on public.estudos_contribuicoes with check (
 autor=(select auth.uid()) and public.gea_mesmo_ano(ano) and public.gea_fonte_permitida(url)
);

-- Rejeita a aprovação de um link legado bloqueado, preservando retirada/reprovação.
create or replace function public.gea_moderar_revisao(p_id uuid, p_aprovar boolean, p_revisao integer)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or public.e_administrador() is not true then raise exception 'Acesso restrito.'; end if;
 perform 1 from public.estudos_contribuicoes where id=p_id and revisao=p_revisao and estado='Aguardando moderação' for update;
 if not found then raise exception 'O material mudou. Atualize a fila antes de continuar.'; end if;
 if p_aprovar and exists(select 1 from public.estudos_contribuicoes where id=p_id and not public.gea_fonte_permitida(url)) then
   raise exception 'Fonte não permitida no acervo.';
 end if;
 perform public.estudos_moderar_link(p_id,p_aprovar);
end $$;

-- Cotas por conta para limitar o crescimento e o abuso das filas de apoio.
-- Os triggers usam security definer apenas para contagem, com search_path
-- fixado e sem EXECUTE público. O lock serializa escritas na mesma conta.
create function public.gea_limitar_pessoal() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
declare
 n bigint;
 bytes bigint;
begin
 -- Permite editar/reduzir registros legados sem exigir sua exclusão.
 if tg_op = 'UPDATE' then
   if new.aluno=old.aluno and
     octet_length(new.chave)+octet_length(new.valor::text) <=
     octet_length(old.chave)+octet_length(old.valor::text) then
     return new;
   end if;
 end if;
 perform pg_advisory_xact_lock(hashtextextended(new.aluno::text,1811));
 select count(*), coalesce(sum(octet_length(p.chave)::bigint + octet_length(p.valor::text)),0)
 into n, bytes from public.gea_pessoal p where p.aluno=new.aluno;
 if n > 1200 or bytes > 2097152 then
   raise exception 'Limite de itens pessoais atingido. Exclua itens que não utiliza.';
 end if;
 return new;
end $$;
revoke all on function public.gea_limitar_pessoal() from public, anon, authenticated;
-- AFTER evita contar duas vezes um item existente enviado por UPSERT.
create trigger gea_limitar_pessoal after insert or update on public.gea_pessoal
for each row execute function public.gea_limitar_pessoal();

create index gea_monitorias_aluno_periodo on public.gea_monitorias(aluno,criado desc);
create function public.gea_limitar_monitorias() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.aluno::text,1812));
 if (select count(*) from public.gea_monitorias m
       where m.aluno=new.aluno and m.criado>=now()-interval '24 hours') >= 5 then
   raise exception 'Limite de cinco pedidos de monitoria em 24 horas.';
 end if;
 return new;
end $$;
revoke all on function public.gea_limitar_monitorias() from public, anon, authenticated;
create trigger gea_limitar_monitorias before insert on public.gea_monitorias
for each row execute function public.gea_limitar_monitorias();

create index gea_denuncias_aluno_periodo on public.gea_denuncias(aluno,criado_em desc);
create function public.gea_limitar_denuncias() returns trigger
language plpgsql security definer set search_path=pg_catalog as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.aluno::text,1813));
 if (select count(*) from public.gea_denuncias d
       where d.aluno=new.aluno and d.criado_em>=now()-interval '24 hours') >= 10 then
   raise exception 'Limite de dez denúncias em 24 horas.';
 end if;
 return new;
end $$;
revoke all on function public.gea_limitar_denuncias() from public, anon, authenticated;
create trigger gea_limitar_denuncias before insert on public.gea_denuncias
for each row execute function public.gea_limitar_denuncias();

commit;

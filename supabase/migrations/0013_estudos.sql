begin;
alter table public.estudos_resultados add column respostas jsonb not null default '[]'
 check(jsonb_typeof(respostas)='array' and jsonb_array_length(respostas)<=10 and octet_length(respostas::text)<=50000);
grant insert(respostas) on public.estudos_resultados to authenticated;
alter table public.estudos_contribuicoes alter column url drop not null,
 add column resumo text check(length(trim(resumo)) between 2 and 16000),
 add column arquivo text unique check(arquivo ~ '^[a-f0-9-]{36}[.](pdf|png|jpg|webp)$'),
 add constraint formato_unico check(num_nonnulls(url,resumo,arquivo)=1);
grant insert(resumo,arquivo) on public.estudos_contribuicoes to authenticated;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('gea-resumos','gea-resumos',false,10485760,array['application/pdf','image/png','image/jpeg','image/webp']);
create policy gea_criar on storage.objects for insert to authenticated with check(
 bucket_id='gea-resumos'
 and exists(select 1 from public.estudos_contribuicoes c where c.autor=auth.uid() and c.arquivo=name and c.estado='Aguardando moderação'));
create function public.gea_arquivo_liberado(caminho text) returns boolean language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.estudos_contribuicoes c where c.arquivo=caminho and
 (c.autor=auth.uid() or public.e_administrador() or c.estado='Aprovado'))
$$;
revoke all on function public.gea_arquivo_liberado(text) from public,anon;
grant execute on function public.gea_arquivo_liberado(text) to authenticated;
create policy gea_ler on storage.objects for select to authenticated using(
 bucket_id='gea-resumos' and public.gea_arquivo_liberado(name));
-- Projeção sem autor, apenas materiais já aprovados.
create view public.gea_biblioteca with (security_barrier=true) as
 select id,titulo,assunto,disciplina,ano,trimestre,url,resumo,arquivo,criado_em
 from public.estudos_contribuicoes where estado='Aprovado';
revoke all on public.gea_biblioteca from public,anon,authenticated;
grant select on public.gea_biblioteca to authenticated;
create or replace function public.estudos_moderar_link(p_id uuid,p_aprovar boolean) returns void language plpgsql security definer set search_path='' as $$
declare item public.estudos_contribuicoes; novo bigint;
begin
 if auth.uid() is null or public.e_administrador() is not true then raise exception 'Acesso restrito.'; end if;
 select * into strict item from public.estudos_contribuicoes where id=p_id and estado='Aguardando moderação' for update;
 if p_aprovar and item.arquivo is not null then
 if not exists(select 1 from storage.objects where bucket_id='gea-resumos' and name=item.arquivo) then raise exception 'Arquivo ainda não recebido.'; end if;
 elsif p_aprovar then
 insert into public.estudos_recursos(ano,disciplina,assunto,titulo,etapa,fonte,url,texto,permissao_texto,publicado)
 values(item.ano,item.disciplina,item.assunto,item.titulo,'Aprender','Biblioteca colaborativa',item.url,item.resumo,
 case when item.resumo is not null then 'Resumo estudantil autorizado para compartilhamento interno' end,true) returning id into novo;
 end if;
 update public.estudos_contribuicoes set recurso=novo,estado=case when p_aprovar then 'Aprovado' else 'Reprovado' end where id=p_id;
end $$;
create table public.gea_pessoal(
 aluno uuid default auth.uid() references auth.users on delete cascade,
 chave text check(length(chave) between 1 and 600), valor jsonb not null check(octet_length(valor::text)<65000),
 primary key(aluno,chave));
alter table public.gea_pessoal enable row level security;
revoke all on public.gea_pessoal from public,anon,authenticated;
grant select,insert,update,delete on public.gea_pessoal to authenticated;
create policy privado on public.gea_pessoal to authenticated using(aluno=auth.uid()) with check(aluno=auth.uid());
create table public.gea_monitorias(
 id uuid default gen_random_uuid() primary key, aluno uuid not null default auth.uid() references auth.users on delete cascade,
 ano smallint not null, disciplina text not null, assunto text not null check(length(trim(assunto)) between 1 and 300),
 retorno text check(length(retorno)<=250), criado timestamptz default now(),
 foreign key (ano,disciplina) references public.estudos_curriculo);
alter table public.gea_monitorias enable row level security;
revoke all on public.gea_monitorias from public,anon,authenticated;
grant select,insert(ano,disciplina,assunto),update(retorno) on public.gea_monitorias to authenticated;
create policy pedidos on public.gea_monitorias for insert to authenticated with check(aluno=auth.uid());
create policy ler_pedidos on public.gea_monitorias for select to authenticated using(aluno=auth.uid() or public.e_administrador());
create policy orientar on public.gea_monitorias for update to authenticated using(public.e_administrador()) with check(public.e_administrador());
commit;

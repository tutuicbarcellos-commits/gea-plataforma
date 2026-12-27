begin;
create table public.gea_denuncias (
 id uuid primary key default gen_random_uuid(),
 material uuid not null references public.estudos_contribuicoes(id) on delete cascade,
 aluno uuid not null default auth.uid() references auth.users(id) on delete cascade,
 motivo text not null check (length(trim(motivo)) between 5 and 500),
 criado_em timestamptz not null default now(),
 analisada boolean not null default false,
 unique(material,aluno)
);
create index gea_denuncias_fila on public.gea_denuncias(criado_em desc) where not analisada;
alter table public.gea_denuncias enable row level security;
revoke all on public.gea_denuncias from public,anon,authenticated;
grant insert(material,motivo),select(id,material,motivo,criado_em,analisada),update(analisada) on public.gea_denuncias to authenticated;
create policy denuncia_publicada on public.gea_denuncias for insert to authenticated
 with check (aluno=auth.uid() and exists(select 1 from public.gea_biblioteca b where b.id=material));
create policy denuncia_ver on public.gea_denuncias for select to authenticated using (public.e_administrador());
create policy denuncia_resolver on public.gea_denuncias for update to authenticated
 using(public.e_administrador()) with check(public.e_administrador());
create view public.gea_revisar_denuncias with (security_invoker=true) as
 select b.*,d.id as denuncia_id,d.motivo,d.criado_em as denunciado_em
 from public.gea_biblioteca b join public.gea_denuncias d on d.material=b.id where not d.analisada;
create view public.gea_resumos_favoritos with (security_invoker=true) as
 select b.* from public.gea_biblioteca b join public.gea_pessoal p on p.chave='resumo:'||b.id::text and p.aluno=auth.uid();
revoke all on public.gea_revisar_denuncias,public.gea_resumos_favoritos from public,anon,authenticated;
grant select on public.gea_revisar_denuncias,public.gea_resumos_favoritos to authenticated;
commit;

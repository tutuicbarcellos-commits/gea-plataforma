begin;
create table if not exists public.estudos_resultados (
 id uuid primary key default gen_random_uuid(),
 aluno uuid not null default auth.uid() references auth.users on delete cascade,
 criado timestamptz not null default now(),
 ano smallint not null check(ano between 6 and 12),
 assunto text not null check(length(assunto) between 1 and 100),
 disciplina text not null check(length(disciplina) between 1 and 60),
 tipo text not null check(tipo in ('teste','pratica')),
 total smallint not null check(total between 1 and 10),
 acertos smallint not null check(acertos between 0 and total)
);
create index if not exists resultados_recentes on public.estudos_resultados(aluno,criado desc);
alter table public.estudos_resultados enable row level security;
revoke all on public.estudos_resultados from public,anon,authenticated;
grant select,insert(ano,assunto,disciplina,tipo,total,acertos) on public.estudos_resultados to authenticated;
drop policy if exists resultados_privados on public.estudos_resultados;
create policy resultados_privados on public.estudos_resultados to authenticated
 using(aluno=(select auth.uid())) with check(aluno=(select auth.uid()));

create or replace function public.limitar_resultados_estudos() returns trigger
language plpgsql set search_path='' as $limite$
begin
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(new.aluno::text, 941));
 if exists(select 1 from public.estudos_resultados
   where aluno=new.aluno and criado>=now()-interval '1 hour' offset 59) then
   raise exception 'Limite de atividades por hora atingido.';
 end if;
 return new;
end; $limite$;
drop trigger if exists cota_resultados on public.estudos_resultados;
create trigger cota_resultados before insert on public.estudos_resultados
for each row execute function public.limitar_resultados_estudos();

alter table public.estudos_agenda add column if not exists intervalo integer not null default 0;
create or replace function public.estudos_revisar(p_id uuid,p_nivel integer,p_revisoes integer) returns void
language plpgsql security definer set search_path='' as $$
declare
 dias integer;
 hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
 if p_nivel is null or p_nivel not in (0,1,3,7) then raise exception 'Nota inválida'; end if;
 select case p_nivel when 0 then 0 when 1 then 1
   when 3 then least(90,greatest(3,intervalo*2))
   else least(120,greatest(7,intervalo*3)) end into dias
 from public.estudos_agenda where aluno=auth.uid() and id=p_id and tipo='cartao'
   and revisoes=p_revisoes and data<=hoje for update;
 if not found then raise exception 'Cartão indisponível'; end if;
 update public.estudos_agenda set intervalo=dias,data=hoje+dias,revisoes=revisoes+1 where id=p_id;
end; $$;
grant update(titulo,resposta,data) on public.estudos_agenda to authenticated;
commit;

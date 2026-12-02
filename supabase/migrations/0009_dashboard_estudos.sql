begin;
create table public.estudos_agenda (
 id uuid primary key default gen_random_uuid(),
 aluno uuid not null default auth.uid() references auth.users on delete cascade,
 ano smallint not null, disciplina text not null,
 tipo text not null check(tipo in ('tarefa','meta','cartao')),
 titulo text not null check(length(trim(titulo)) between 1 and 160),
 resposta text not null default '' check(length(resposta)<=2000),
 data date not null default ((now() at time zone 'America/Sao_Paulo')::date),
 concluido boolean not null default false,
 revisoes integer not null default 0,
 check((tipo='cartao') = (length(trim(resposta))>0)),
 foreign key(ano,disciplina) references public.estudos_curriculo
);
create index estudos_agenda_aluno on public.estudos_agenda(aluno,ano,tipo,data);
alter table public.estudos_agenda enable row level security;
revoke all on public.estudos_agenda from public,anon,authenticated;
grant select,insert(ano,disciplina,tipo,titulo,resposta,data),update(concluido),delete on public.estudos_agenda to authenticated;
create policy agenda_propria on public.estudos_agenda to authenticated using(aluno=(select auth.uid())) with check(aluno=(select auth.uid()));
create function public.estudos_limitar_agenda() returns trigger language plpgsql set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.aluno::text,831));
 if (select count(*) from public.estudos_agenda where aluno=new.aluno and ano=new.ano)>=240 then
   raise exception 'Limite de 240 itens por ano escolar.';
 end if;
 return new;
end $$;
create trigger limitar_agenda before insert on public.estudos_agenda for each row execute function public.estudos_limitar_agenda();

create function public.estudos_revisar(p_id uuid,p_nivel integer,p_revisoes integer) returns void
language plpgsql security definer set search_path='' as $$
begin
 if p_nivel is null or p_nivel not in (1,3,7) then raise exception 'Intervalo inválido.'; end if;
 update public.estudos_agenda set data=(now() at time zone 'America/Sao_Paulo')::date+
   case when p_nivel=1 then 1 else least(90,p_nivel*(1+revisoes/2)) end,
   revisoes=revisoes+1
 where aluno=auth.uid() and id=p_id and tipo='cartao' and revisoes=p_revisoes and data<=(now() at time zone 'America/Sao_Paulo')::date;
 if not found then raise exception 'Cartão indisponível para revisão.'; end if;
end $$;
revoke all on function public.estudos_revisar(uuid,integer,integer) from public,anon;
grant execute on function public.estudos_revisar(uuid,integer,integer) to authenticated;

create function public.estudos_resumo(p_ano integer) returns jsonb language sql stable security invoker set search_path='' as $$
 with sessoes as (select * from public.estudos_sessoes where aluno=auth.uid()),
 recente as (select assunto,disciplina,ano,estado from sessoes
   order by (estado='em andamento') desc,coalesce(fim,inicio,criado_em) desc limit 1)
 select jsonb_build_object('recente',(select to_jsonb(r) from recente r),
 'assunto_total',(select count(*) from sessoes s join recente r using(ano,disciplina,assunto)),
 'assunto_concluidas',(select count(*) from sessoes s join recente r using(ano,disciplina,assunto) where s.estado='concluído'),
 'concluidas',(select count(*) from sessoes where ano=p_ano and estado='concluído'),
 'minutos',(select coalesce(round(sum(extract(epoch from (fim-inicio)))/60),0) from sessoes where ano=p_ano and estado='concluído'))
$$;
revoke all on function public.estudos_resumo(integer) from public,anon;
grant execute on function public.estudos_resumo(integer) to authenticated;

create table public.estudos_contribuicoes (
 id uuid primary key default gen_random_uuid(), autor uuid not null default auth.uid() references auth.users on delete cascade,
 ano smallint not null, disciplina text not null, trimestre smallint not null check(trimestre between 1 and 3),
 assunto text not null check(length(trim(assunto)) between 2 and 100),
 titulo text not null check(length(trim(titulo)) between 2 and 160),
 url text not null check(length(url)<=1500 and url ~ '^https://[a-zA-Z0-9.-]+/[^[:space:]]*$'),
 autorizado boolean not null check(autorizado), criado_em timestamptz not null default now(),
 estado text not null default 'Aguardando moderação' check(estado in ('Aguardando moderação','Aprovado','Reprovado')),
 recurso bigint references public.estudos_recursos(id), foreign key(ano,disciplina) references public.estudos_curriculo);
create index estudos_contrib_autor on public.estudos_contribuicoes(autor,criado_em desc);
alter table public.estudos_contribuicoes enable row level security;
revoke all on public.estudos_contribuicoes from public,anon,authenticated;
grant select,insert(ano,disciplina,trimestre,assunto,titulo,url,autorizado) on public.estudos_contribuicoes to authenticated;
create policy envios_ler on public.estudos_contribuicoes for select to authenticated using(autor=(select auth.uid()) or (select public.e_administrador()));
create policy envios_enviar on public.estudos_contribuicoes for insert to authenticated with check(autor=(select auth.uid()));
create function public.estudos_limitar_envio() returns trigger language plpgsql set search_path='' as $$
begin
 perform pg_advisory_xact_lock(hashtextextended(new.autor::text,832));
 if (select count(*) from public.estudos_contribuicoes where autor=new.autor and criado_em>=
 (date_trunc('week',now() at time zone 'America/Sao_Paulo') at time zone 'America/Sao_Paulo'))>=5 then
 raise exception 'Limite de cinco contribuições por semana.'; end if;
 return new;
end $$;
create trigger limitar_envio before insert on public.estudos_contribuicoes for each row execute function public.estudos_limitar_envio();
create function public.estudos_moderar_link(p_id uuid,p_aprovar boolean) returns void language plpgsql security definer set search_path='' as $$
declare item public.estudos_contribuicoes; novo bigint;
begin
 if auth.uid() is null or public.e_administrador() is not true then raise exception 'Acesso restrito.'; end if;
 select * into strict item from public.estudos_contribuicoes where id=p_id and estado='Aguardando moderação' for update;
 if p_aprovar then
 insert into public.estudos_recursos(ano,disciplina,assunto,titulo,etapa,fonte,url,publicado)
 values(item.ano,item.disciplina,item.assunto,item.titulo,'Aprender','Biblioteca colaborativa',item.url,true) returning id into novo;
 end if;
 update public.estudos_contribuicoes set recurso=novo,estado=case when p_aprovar then 'Aprovado' else 'Reprovado' end where id=p_id;
end $$;
revoke all on function public.estudos_moderar_link(uuid,boolean) from public,anon;
grant execute on function public.estudos_moderar_link(uuid,boolean) to authenticated;
commit;

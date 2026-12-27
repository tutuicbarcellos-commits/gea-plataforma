begin;
create table public.gea_questoes(
 id uuid primary key default gen_random_uuid(), instituicao text not null,ano_prova int not null,numero text not null,
 ano smallint not null,disciplina text not null,assunto text not null check(length(assunto) between 1 and 100),pergunta text not null,
 opcoes jsonb not null check(jsonb_typeof(opcoes)='array' and jsonb_array_length(opcoes) between 2 and 6),
 correta text not null check(opcoes ? correta),motivo text not null,fonte text not null check(fonte ~ '^https://'),
 licenca text not null,nivel text not null,unique(instituicao,ano_prova,numero,ano),
 foreign key(ano,disciplina) references public.estudos_curriculo);
alter table public.gea_questoes add column indice text generated always as (public.estudos_normalizar(disciplina||' '||assunto||' '||pergunta||' '||instituicao)) stored;
create index questoes_ano_disciplina on public.gea_questoes(ano,disciplina);
alter table public.gea_questoes enable row level security;
revoke all on public.gea_questoes from public,anon,authenticated;
grant select on public.gea_questoes to authenticated;
create policy leitura_questoes on public.gea_questoes for select to authenticated using(true);
commit;

begin;
create table public.estudos_curriculo (
  ano smallint not null check (ano between 6 and 12),
  disciplina text not null,
  primary key (ano, disciplina)
);
insert into public.estudos_curriculo
select ano, disciplina from generate_series(6,12) ano
cross join unnest(array['Matemática','Português','Filosofia','Ensino Religioso','Artes','História','Geografia','Inglês','Educação Física'] ||
 case when ano <= 9 then array['Ciências da Natureza'] else array['Física','Química','Literatura','Produção Textual','Sociologia','Biologia'] end) disciplina;

create table public.estudos_perfis (
  aluno uuid primary key references auth.users(id) on delete cascade,
  ano smallint not null check (ano between 6 and 12)
);
alter table public.estudos_curriculo enable row level security;
alter table public.estudos_perfis enable row level security;
revoke all on public.estudos_curriculo, public.estudos_perfis from public, anon, authenticated;
grant select on public.estudos_curriculo to authenticated;
grant select, insert (aluno, ano), update (ano, aluno) on public.estudos_perfis to authenticated;
create policy curriculo_leitura on public.estudos_curriculo for select to authenticated using (true);
create policy perfil_individual on public.estudos_perfis to authenticated
 using (aluno = (select auth.uid())) with check (aluno = (select auth.uid()));
commit;

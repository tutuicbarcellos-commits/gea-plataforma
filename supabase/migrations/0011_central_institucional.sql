begin;

create table public.institucional_cargos (
  codigo text primary key,
  nome text not null unique
);
insert into public.institucional_cargos values
 ('tecnico','Superadministrador técnico'), ('administracao','Administrador institucional'),
 ('pedagogia','Coordenação Pedagógica'), ('soe','Serviço de Orientação Educacional'),
 ('sct','Serviço de Coordenação de Turno'), ('gremio','Membro do Grêmio'),
 ('representante','Representante de turma'), ('estudante','Estudante');

create table public.institucional_turmas (
  id uuid primary key default gen_random_uuid(), nome text not null check (trim(nome) <> ''),
  ano_letivo integer not null check (ano_letivo between 2000 and 2200),
  etapa text not null, serie text not null, turno text not null, ativa boolean not null default true,
  unique (ano_letivo, etapa, serie, turno, nome)
);
create table public.institucional_matriculas (
  usuario uuid references auth.users on delete cascade,
  turma uuid references public.institucional_turmas, primary key(usuario,turma)
);
create table public.institucional_vinculos (
  usuario uuid references auth.users on delete cascade,
  cargo text references public.institucional_cargos, primary key(usuario,cargo)
);
create table public.institucional_permissoes (
  cargo text references public.institucional_cargos,
  setor text check (setor in ('pedagogia','soe','sct')),
  acao text check (acao in ('publicar','revisar','arquivar','gerenciar')),
  primary key(cargo,setor,acao)
);
insert into public.institucional_permissoes
 select codigo, codigo, 'publicar' from public.institucional_cargos where codigo in ('pedagogia','soe','sct');

create table public.institucional_publicacoes (
  id uuid primary key default gen_random_uuid(),
  setor text not null check (setor in ('pedagogia','soe','sct')),
  titulo text not null check (length(trim(titulo)) between 1 and 140),
  texto text not null check (length(trim(texto)) between 1 and 4000),
  turma uuid references public.institucional_turmas,
  criado_em timestamptz not null default now()
);
create index on public.institucional_publicacoes(setor, criado_em desc);
create table public.institucional_auditoria (
  id bigint generated always as identity primary key, operador uuid,
  tabela text not null, operacao text not null, referencia jsonb not null,
  instante timestamptz not null default now()
);
create function public.institucional_registrar() returns trigger language plpgsql security definer set search_path = '' as $$
declare linha jsonb;
begin
  if tg_op = 'DELETE' then linha := to_jsonb(old); else linha := to_jsonb(new); end if;
  insert into public.institucional_auditoria(operador,tabela,operacao,referencia)
  values(auth.uid(),tg_table_name,tg_op,linha - 'texto' - 'titulo');
  return null;
end $$;
revoke all on function public.institucional_registrar() from public, anon, authenticated;
do $$
declare nome text;
begin
  foreach nome in array array['cargos','turmas','matriculas','vinculos','permissoes','publicacoes','auditoria'] loop
    execute format('alter table public.%I enable row level security','institucional_'||nome);
    execute format('revoke all on public.%I from public, anon, authenticated','institucional_'||nome);
    if nome <> 'auditoria' then
      execute format('create trigger auditar after insert or update or delete on public.%I for each row execute function public.institucional_registrar()', 'institucional_'||nome);
    end if;
  end loop;
end $$;
grant select on public.institucional_vinculos,public.institucional_matriculas,public.institucional_turmas,public.institucional_permissoes,public.institucional_publicacoes to authenticated;
grant insert(setor,titulo,texto,turma) on public.institucional_publicacoes to authenticated;
create policy minha_funcao on public.institucional_vinculos for select to authenticated using(usuario=(select auth.uid()));
create policy minha_matricula on public.institucional_matriculas for select to authenticated using(usuario=(select auth.uid()));
create policy minhas_permissoes on public.institucional_permissoes for select to authenticated using(exists(select 1 from public.institucional_vinculos v where v.cargo=institucional_permissoes.cargo));
create policy minha_turma on public.institucional_turmas for select to authenticated using(exists(select 1 from public.institucional_matriculas m where m.turma=id));
create policy ler_comunicado on public.institucional_publicacoes for select to authenticated using(turma is null or exists(select 1 from public.institucional_turmas t where t.id=institucional_publicacoes.turma and t.ativa));
create policy publicar_no_setor on public.institucional_publicacoes for insert to authenticated with check (
  exists(select 1 from public.institucional_permissoes p where p.setor=institucional_publicacoes.setor and p.acao='publicar')
  and (turma is null or exists(select 1 from public.institucional_turmas t where t.id=institucional_publicacoes.turma and t.ativa))
);
commit;

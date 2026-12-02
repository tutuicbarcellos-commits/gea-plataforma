begin;

-- Supabase oferece pg_trgm; o search_path também aceita instalações anteriores em public.
create schema if not exists extensions;
create extension if not exists pg_trgm with schema extensions;
set local search_path = pg_catalog, extensions, public;

create function public.estudos_normalizar(valor text) returns text
language sql immutable strict parallel safe set search_path = pg_catalog as $$
  select trim(regexp_replace(translate(lower(valor), 'áàâãäéèêëíìîïóòôõöúùûüç',
    'aaaaaeeeeiiiiooooouuuuc'), '[^a-z0-9]+', ' ', 'g'))
$$;

create table public.estudos_recursos (
  id bigint generated always as identity primary key,
  ano smallint not null,
  disciplina text not null,
  assunto text not null check (length(trim(assunto)) between 1 and 100),
  titulo text not null check (length(trim(titulo)) between 1 and 160),
  etapa text not null check (etapa in ('Aprender','Assistir','Praticar','Revisar','Testar')),
  fonte text not null check (length(trim(fonte)) between 1 and 120),
  url text check (url ~ '^https://[a-zA-Z0-9.-]+/[^[:space:]]*$'),
  ferramenta text check (ferramenta in ('fracoes', 'movimento')),
  texto text check (length(trim(texto)) between 1 and 16000),
  permissao_texto text check (length(trim(permissao_texto)) between 1 and 300),
  sinonimos text not null default '' check (length(sinonimos) <= 500),
  publicado boolean not null default false,
  indice text generated always as
    (public.estudos_normalizar(assunto || ' ' || titulo || ' ' || disciplina || ' ' || sinonimos)) stored,
  check (num_nonnulls(url,ferramenta,texto) = 1),
  check ((texto is null) = (permissao_texto is null)),
  foreign key (ano, disciplina) references public.estudos_curriculo
);
create index estudos_recursos_grade on public.estudos_recursos(ano, disciplina, etapa) where publicado;
create index estudos_recursos_busca on public.estudos_recursos using gin(indice gin_trgm_ops) where publicado;
alter table public.estudos_recursos enable row level security;
revoke all on public.estudos_recursos from public, anon, authenticated;
grant select on public.estudos_recursos to authenticated;
create policy recursos_publicados on public.estudos_recursos for select to authenticated using (publicado);

create function public.estudos_buscar(p_ano integer, p_disciplina text default '', p_etapa text default '',
  p_termo text default '', p_pagina integer default 0)
returns table(id bigint, disciplina text, assunto text, titulo text, etapa text, fonte text, url text, ferramenta text, leitura boolean)
language sql stable security invoker set search_path = pg_catalog, extensions, public as $$
  with busca as (select public.estudos_normalizar(left(p_termo,100)) as termo)
  select r.id,r.disciplina,r.assunto,r.titulo,r.etapa,r.fonte,r.url,r.ferramenta,r.texto is not null
  from public.estudos_recursos r cross join busca b
  where r.publicado and r.ano = p_ano
    and (p_disciplina = '' or r.disciplina = p_disciplina)
    and (p_etapa = '' or r.etapa = p_etapa)
    and (b.termo = '' or r.indice like '%' || b.termo || '%'
      or (length(b.termo) >= 4 and b.termo <% r.indice)
      or to_tsvector('simple',r.indice) @@ plainto_tsquery('simple',nullif(b.termo,'')))
  order by (public.estudos_normalizar(r.assunto) = b.termo) desc,
    (r.indice like '%' || b.termo || '%') desc, word_similarity(b.termo,r.indice) desc, r.assunto, r.id
  limit 13 offset (least(greatest(p_pagina,0),10000) * 12)
$$;
revoke all on function public.estudos_buscar(integer,text,text,text,integer) from public, anon;
grant execute on function public.estudos_buscar(integer,text,text,text,integer) to authenticated;
grant usage on schema extensions to authenticated;

-- Somente referências bibliográficas e ferramentas locais. Sem reprodução de obras externas.
insert into public.estudos_recursos (ano, disciplina, assunto, titulo, etapa, fonte, url, sinonimos, publicado) values
(6,'Matemática','Frações','Frações, o primeiro contato','Aprender','Portal da OBMEP','https://portaldaobmep.impa.br/index.php/modulo/ver?modulo=28','fração partes do inteiro numerador denominador',true),
(6,'Matemática','Frações','Introdução às frações','Assistir','Khan Academy','https://pt.khanacademy.org/v/fraction-basics','fração partes iguais numerador denominador',true),
(6,'Matemática','Frações','Compreensão de frações: exercícios da unidade','Praticar','Khan Academy','https://pt.khanacademy.org/math/arithmetic/fraction-arithmetic','fração aritmética',true),
(6,'Matemática','Frações','Quiz da unidade de frações','Testar','Khan Academy','https://pt.khanacademy.org/math/arithmetic/fraction-arithmetic','fração avaliação quiz',true),
(7,'Matemática','Números racionais','Números inteiros e números racionais','Aprender','Portal da OBMEP','https://portaldaobmep.impa.br/index.php/modulo/ver?modulo=22','fração dízima periódica conjunto dos racionais',true),
(10,'Física','Movimento uniforme','Cinemática unidimensional: movimento uniforme','Assistir','Portal da OBMEP','https://portaldaobmep.impa.br/index.php/modulo/ver?modulo=138','cinemática velocidade constante MRU',true),
(8,'Matemática','Polinômios','Expressões algébricas e polinômios','Aprender','Portal da OBMEP','https://portaldaobmep.impa.br/index.php/modulo/ver?modulo=13','expressão algébrica monômio',true),
(9,'Matemática','Equações do segundo grau','Equações do segundo grau','Aprender','Portal da OBMEP','https://portaldaobmep.impa.br/index.php/modulo/ver?modulo=25','equação quadrática discriminante raízes',true),
(12,'Matemática','Geometria analítica','Geometria analítica 1','Aprender','Portal da OBMEP','https://portaldaobmep.impa.br/index.php/modulo/ver?modulo=41','plano cartesiano coordenadas distância entre pontos',true),
(11,'Matemática','Análise combinatória','Princípios básicos de contagem','Aprender','Portal da OBMEP','https://portaldaobmep.impa.br/index.php/modulo/ver?modulo=15','combinação permutação princípio fundamental',true);
insert into public.estudos_recursos (ano,disciplina,assunto,titulo,etapa,fonte,ferramenta,sinonimos,publicado)
values (6,'Matemática','Frações','Laboratório de frações','Revisar','Conecta Estudos','fracoes','fração numerador denominador porcentagem',true),
(10,'Física','Movimento uniforme','Laboratório de movimento uniforme','Praticar','Conecta Estudos','movimento','cinemática velocidade constante MRU',true);

create table public.estudos_sessoes (
  id uuid primary key default gen_random_uuid(),
  aluno uuid not null default auth.uid() references auth.users(id) on delete cascade,
  ano smallint not null,
  disciplina text not null,
  assunto text not null check (length(trim(assunto)) between 2 and 100),
  estado text not null check (estado in ('salvo','em andamento','concluído')),
  nota text not null default '' check (length(nota) <= 3000),
  versao integer not null default 1,
  criado_em timestamptz not null default now(),
  inicio timestamptz,
  fim timestamptz,
  foreign key (ano, disciplina) references public.estudos_curriculo
);
create index estudos_sessoes_aluno on public.estudos_sessoes(aluno, criado_em desc);
create unique index estudos_sessao_ativa on public.estudos_sessoes(aluno) where estado = 'em andamento';
create unique index estudos_assunto_salvo on public.estudos_sessoes(aluno,ano,disciplina,public.estudos_normalizar(assunto)) where estado = 'salvo';
alter table public.estudos_sessoes enable row level security;
revoke all on public.estudos_sessoes from public, anon, authenticated;
grant select, insert (ano, disciplina, assunto, estado), update (estado, nota), delete on public.estudos_sessoes to authenticated;
create policy sessoes_individuais on public.estudos_sessoes to authenticated
 using (aluno = (select auth.uid())) with check (aluno = (select auth.uid()));

-- Contador separado: excluir uma sessão não repõe a cota.
create table public.estudos_cota_sessoes (
  aluno uuid primary key references auth.users on delete cascade,
  janela timestamptz not null,
  usadas integer not null
);
alter table public.estudos_cota_sessoes enable row level security;
revoke all on public.estudos_cota_sessoes from public, anon, authenticated;

create function public.estudos_validar_sessao() returns trigger language plpgsql security definer
set search_path = pg_catalog as $$
begin
  if tg_op = 'INSERT' then
    if new.aluno is distinct from auth.uid() then raise exception 'Conta inválida.'; end if;
    if new.estado = 'concluído' or not exists (
      select from public.estudos_perfis where aluno = new.aluno and ano >= new.ano
    ) then raise exception 'Seleção de sessão inválida.'; end if;
    insert into public.estudos_cota_sessoes as c (aluno,janela,usadas)
      values (new.aluno,now(),1)
      on conflict (aluno) do update set
        usadas = case when c.janela <= now() - interval '1 hour' then 1 else c.usadas + 1 end,
        janela = case when c.janela <= now() - interval '1 hour' then now() else c.janela end
      where c.janela <= now() - interval '1 hour' or c.usadas < 30;
    if not found then
      raise exception 'Limite de sessões por hora atingido.';
    end if;
    new.assunto := trim(new.assunto);
    if new.estado = 'em andamento' then new.inicio := now(); end if;
  elsif new.estado <> old.estado then
    if old.estado = 'salvo' and new.estado = 'em andamento' then new.inicio := now();
    elsif old.estado = 'em andamento' and new.estado = 'concluído' then new.fim := now();
    else raise exception 'Transição de sessão inválida.'; end if;
  end if;
  if tg_op = 'UPDATE' then new.versao := old.versao + 1; end if;
  return new;
end
$$;
revoke all on function public.estudos_validar_sessao() from public, anon, authenticated;
create trigger estudos_validar_sessao before insert or update on public.estudos_sessoes
for each row execute function public.estudos_validar_sessao();
commit;



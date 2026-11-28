begin;

-- Os registros existentes permanecem disponíveis somente à administração.
do $$
begin
  if to_regclass('public.propostas') is not null then
    drop policy if exists "propostas_leitura_publica" on public.propostas;
  end if;
  if to_regclass('public.projetos') is not null then
    drop policy if exists "projetos_leitura_publica" on public.projetos;
  end if;
end;
$$;
drop policy "sugestoes_envio_publico" on public.sugestoes;

alter table public.sugestoes
  alter column nome drop not null,
  alter column email drop not null,
  add column aluno_id uuid,
  add column estado text not null default 'recebida'
    check (estado in ('recebida', 'em_analise', 'aprovada', 'arquivada', 'concluida'));

create index sugestoes_aluno_data on public.sugestoes (aluno_id, criado_em desc);
create policy sugestoes_leitura_propria on public.sugestoes
  for select to authenticated using (aluno_id = (select auth.uid()));
create policy sugestoes_estado_administrador on public.sugestoes
  for update to authenticated using (public.e_administrador())
  with check (public.e_administrador());

revoke all on public.sugestoes from public, anon, authenticated;
grant select (id, aluno_id, mensagem, criado_em, estado) on public.sugestoes to authenticated;
grant update (estado) on public.sugestoes to authenticated;

create table public.sugestoes_config (
  id boolean primary key default true check (id),
  limite integer not null default 3 check (limite >= 0)
);
insert into public.sugestoes_config default values;
alter table public.sugestoes_config enable row level security;
revoke all on public.sugestoes_config from public, anon, authenticated;
grant select (id, limite), update (limite) on public.sugestoes_config to authenticated;
create policy sugestoes_config_admin on public.sugestoes_config
  for all to authenticated using (public.e_administrador())
  with check (public.e_administrador());

-- Recibos independentes preservam a cota mesmo se uma mensagem for apagada.
create table public.sugestoes_recibos (
  aluno_id uuid not null,
  mes date not null,
  resumo bytea not null,
  enviado_em timestamptz not null,
  primary key (aluno_id, mes, resumo)
);
create index sugestoes_recibos_ultimo on public.sugestoes_recibos (aluno_id, enviado_em desc);
alter table public.sugestoes_recibos enable row level security;
revoke all on public.sugestoes_recibos from public, anon, authenticated;

create function public.cota_sugestoes()
returns table (limite integer, usadas integer, disponiveis integer, reinicia_em timestamptz)
language sql stable security definer set search_path = ''
as $$
  select c.limite, u.total, greatest(c.limite - u.total, 0),
    ((m.inicio + interval '1 month') at time zone 'America/Sao_Paulo')
  from public.sugestoes_config c
  cross join lateral (
    select date_trunc('month', statement_timestamp() at time zone 'America/Sao_Paulo') as inicio
  ) m
  cross join lateral (
    select count(*)::integer as total from public.sugestoes_recibos r
    where r.aluno_id = auth.uid() and r.mes = m.inicio::date
  ) u
  where exists (select 1 from public.perfis p where p.id = auth.uid() and p.papel = 'estudante');
$$;

create function public.enviar_sugestao(texto text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  aluno uuid := auth.uid();
  agora timestamptz;
  mes_atual date;
  teto integer;
  mensagem_limpa text := btrim(regexp_replace(texto, '[[:space:]]+', ' ', 'g'));
  resumo_mensagem bytea;
begin
  if not exists (select 1 from public.perfis where id = aluno and papel = 'estudante') then
    raise exception 'SUGESTAO_SEM_ACESSO' using errcode = '42501';
  end if;
  if mensagem_limpa is null or char_length(mensagem_limpa) not between 5 and 2000
    or char_length(texto) > 2000 then
    raise exception 'SUGESTAO_INVALIDA';
  end if;

  perform pg_advisory_xact_lock(hashtextextended(aluno::text, 718253));
  select limite into strict teto from public.sugestoes_config where id for share;
  agora := clock_timestamp();
  mes_atual := date_trunc('month', agora at time zone 'America/Sao_Paulo')::date;
  resumo_mensagem := sha256(convert_to(lower(mensagem_limpa), 'UTF8'));

  if (select count(*) from public.sugestoes_recibos where aluno_id = aluno and mes = mes_atual) >= teto then
    raise exception 'SUGESTAO_LIMITE';
  end if;
  if exists (select 1 from public.sugestoes_recibos
    where aluno_id = aluno and mes = mes_atual and resumo = resumo_mensagem) then
    raise exception 'SUGESTAO_DUPLICADA';
  end if;
  if exists (select 1 from public.sugestoes_recibos
    where aluno_id = aluno and enviado_em > agora - interval '30 seconds') then
    raise exception 'SUGESTAO_INTERVALO';
  end if;

  insert into public.sugestoes_recibos values (aluno, mes_atual, resumo_mensagem, agora);
  insert into public.sugestoes (aluno_id, mensagem, criado_em)
  values (aluno, btrim(texto), agora);
end;
$$;

revoke all on function public.cota_sugestoes(), public.enviar_sugestao(text) from public, anon, authenticated;
grant execute on function public.cota_sugestoes(), public.enviar_sugestao(text) to authenticated;
commit;

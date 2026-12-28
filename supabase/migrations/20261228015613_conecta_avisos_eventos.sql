create extension if not exists pg_net with schema extensions;
create table public.gea_push_config(id boolean primary key default true check(id), segredo text not null default gen_random_uuid()::text, chaves jsonb);
create table public.gea_push_dispositivos(endpoint text primary key check(length(endpoint)<2048), aluno uuid not null references auth.users(id) on delete cascade, dados jsonb not null check(octet_length(dados::text)<4096));
alter table public.gea_push_config enable row level security;
alter table public.gea_push_dispositivos enable row level security;
revoke all on public.gea_push_config,public.gea_push_dispositivos from public,anon,authenticated;
grant select,insert,update,delete on public.gea_push_config,public.gea_push_dispositivos to service_role;
insert into public.gea_push_config(id) values(true);
create index gea_push_aluno on public.gea_push_dispositivos(aluno);
create function gea_private.avisar_evento() returns trigger language plpgsql security definer set search_path='' as $$
begin
if new.inicio>now() and exists(select 1 from public.gea_push_dispositivos) then
perform net.http_post(url:='https://cghrcbibqijmoxmoyaam.supabase.co/functions/v1/conecta-avisos',headers:=jsonb_build_object('Content-Type','application/json','x-gea-evento',(select segredo from public.gea_push_config where id)),body:='{"acao":"evento"}'::jsonb,timeout_milliseconds:=20000);
end if;
return new;
exception when others then raise warning 'Aviso de calendário indisponível'; return new;
end $$;
revoke all on function gea_private.avisar_evento() from public,anon,authenticated;
create trigger gea_novo_evento after insert on public.eventos for each row execute function gea_private.avisar_evento();
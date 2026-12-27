begin;
create table public.gea_canais (
 canal text primary key check(canal ~ '^UC[A-Za-z0-9_-]{22}$'),
 nome text not null check(length(trim(nome)) between 2 and 100)
);
alter table public.gea_canais enable row level security;
revoke all on public.gea_canais from public,anon,authenticated;
grant select,insert,delete on public.gea_canais to authenticated;
create policy consultar_canais on public.gea_canais for select to authenticated using(true);
create policy administrar_canais on public.gea_canais for all to authenticated using(public.e_administrador()) with check(public.e_administrador());
commit;

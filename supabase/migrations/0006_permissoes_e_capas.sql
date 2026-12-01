begin;

-- O frontend já lê pelo endpoint autenticado ou por URL temporária.
update storage.buckets set public = false where id = 'noticias';
drop policy if exists "noticias_imagens_leitura_publica" on storage.objects;

create index if not exists noticias_capa_publicada on public.noticias (imagem_url) where publicado;
create index if not exists noticias_publicadas_data on public.noticias (publicado_em desc) where publicado;
create index if not exists eventos_inicio on public.eventos (inicio);

create policy noticias_capas_publicadas on storage.objects for select to anon, authenticated
using (
  bucket_id = 'noticias' and exists (
    select 1 from public.noticias n where n.publicado and n.imagem_url in (
      storage.objects.name,
      'https://cghrcbibqijmoxmoyaam.supabase.co/storage/v1/object/public/noticias/' || storage.objects.name
    )
  )
);
create policy noticias_capas_admin on storage.objects for select to authenticated
using (bucket_id = 'noticias' and (select public.e_administrador()));

-- A criação do perfil continua a cargo do gatilho de cadastro.
revoke all on public.perfis from public, anon, authenticated;
grant select (id, nome, papel) on public.perfis to authenticated;
alter function public.e_administrador() set search_path = '';
alter function public.criar_perfil_novo_usuario() set search_path = '';
revoke execute on function public.criar_perfil_novo_usuario() from public, anon, authenticated;

-- TRUNCATE não é protegido por RLS. Nenhum cliente precisa desse privilégio.
do $$
declare tabela text;
begin
  foreach tabela in array array['noticias','eventos','comunicados','coordenacao','apresentacao',
    'propostas','projetos','sugestoes','sugestoes_config','sugestoes_recibos'] loop
    if to_regclass(format('public.%I', tabela)) is not null then
      execute format('revoke truncate, references, trigger on public.%I from public, anon, authenticated', tabela);
    end if;
  end loop;
end;
$$;
commit;

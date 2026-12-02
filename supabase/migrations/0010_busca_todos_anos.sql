begin;
create function public.estudos_buscar_acervo(p_ano integer, p_disciplina text default '', p_etapa text default '',
  p_termo text default '', p_pagina integer default 0)
returns table(id bigint, ano smallint, disciplina text, assunto text, titulo text, etapa text, fonte text, url text, ferramenta text, leitura boolean)
language sql stable security invoker set search_path = pg_catalog, extensions, public as $$
  with busca as (select public.estudos_normalizar(left(p_termo,100)) as termo)
  select r.id,r.ano,r.disciplina,r.assunto,r.titulo,r.etapa,r.fonte,r.url,r.ferramenta,r.texto is not null
  from public.estudos_recursos r cross join busca b
  where r.publicado and (p_ano = 0 or r.ano = p_ano)
    and (p_disciplina = '' or r.disciplina = p_disciplina)
    and (p_etapa = '' or r.etapa = p_etapa)
    and (b.termo = '' or r.indice like '%' || b.termo || '%'
      or (length(b.termo) >= 4 and b.termo <% r.indice)
      or to_tsvector('simple',r.indice) @@ plainto_tsquery('simple',nullif(b.termo,'')))
  order by (public.estudos_normalizar(r.assunto) = b.termo) desc,
    (r.indice like '%' || b.termo || '%') desc, word_similarity(b.termo,r.indice) desc, r.assunto, r.id
  limit 13 offset (least(greatest(p_pagina,0),10000) * 12)
$$;
revoke all on function public.estudos_buscar_acervo(integer,text,text,text,integer) from public, anon;
grant execute on function public.estudos_buscar_acervo(integer,text,text,text,integer) to authenticated;
grant usage on schema extensions to authenticated;

create or replace function public.estudos_validar_sessao() returns trigger language plpgsql security definer
set search_path = pg_catalog as $$
begin
  if tg_op = 'INSERT' then
    if new.aluno is distinct from auth.uid() then raise exception 'Conta inválida.'; end if;
    if new.estado = 'concluído' or not exists (
      select from public.estudos_perfis where aluno = new.aluno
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
commit;

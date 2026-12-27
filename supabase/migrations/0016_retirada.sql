begin;
alter table public.estudos_contribuicoes
 drop constraint estudos_contribuicoes_estado_check,
 add constraint estudos_contribuicoes_estado_check check (estado in ('Aguardando moderação','Aprovado','Reprovado','Arquivado')),
 add column revisao integer not null default 0;

-- Retirada lógica preserva a cota semanal e o histórico da moderação.
create function public.gea_revisar_material(p_id uuid, p_resumo text default null)
returns void language plpgsql security definer set search_path='' as $$
declare item public.estudos_contribuicoes;
begin
 select * into item from public.estudos_contribuicoes where id=p_id for update;
 if not found or auth.uid() is null or
    (item.autor<>auth.uid() and public.e_administrador() is not true) then
   raise exception 'Material indisponível.';
 end if;
 if p_resumo is not null and (item.resumo is null or item.autor<>auth.uid() or length(trim(p_resumo)) not between 2 and 16000) then
   raise exception 'Somente o autor pode editar um resumo de texto válido.';
 end if;
 update public.estudos_recursos set publicado=false where id=item.recurso;
 update public.estudos_contribuicoes set recurso=null, resumo=coalesce(trim(p_resumo),resumo),
   revisao=revisao+1,estado=case when p_resumo is null then 'Arquivado' else 'Aguardando moderação' end
 where id=item.id;
end $$;
revoke all on function public.gea_revisar_material(uuid,text) from public,anon;
grant execute on function public.gea_revisar_material(uuid,text) to authenticated;

-- Uma fila aberta antes de uma edição não pode aprovar a nova versão.
revoke execute on function public.estudos_moderar_link(uuid,boolean) from public,anon,authenticated;
create function public.gea_moderar_revisao(p_id uuid, p_aprovar boolean, p_revisao integer)
returns void language plpgsql security definer set search_path='' as $$
begin
 if auth.uid() is null or public.e_administrador() is not true then raise exception 'Acesso restrito.'; end if;
 perform 1 from public.estudos_contribuicoes where id=p_id and revisao=p_revisao and estado='Aguardando moderação' for update;
 if not found then raise exception 'O material mudou. Atualize a fila antes de continuar.'; end if;
 perform public.estudos_moderar_link(p_id,p_aprovar);
end $$;
revoke all on function public.gea_moderar_revisao(uuid,boolean,integer) from public,anon;
grant execute on function public.gea_moderar_revisao(uuid,boolean,integer) to authenticated;
commit;

create function public.delete_account_notification(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.active_user() then raise exception 'Access denied'; end if;
  delete from public.account_notifications where id = p_id and recipient_id = auth.uid();
end;
$$;

revoke all on function public.delete_account_notification(uuid) from public, anon, authenticated;
grant execute on function public.delete_account_notification(uuid) to authenticated;

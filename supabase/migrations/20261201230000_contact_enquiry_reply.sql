alter table public.contact_enquiries add column replied_at timestamptz;

-- Registered senders get the reply in their bell; everyone gets the email.
create function public.reply_to_contact_enquiry(p_enquiry uuid, p_body text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare enquiry public.contact_enquiries; reply text := btrim(coalesce(p_body, ''));
  title text; account uuid;
begin
  if not private.has_role(array['admin']::public.staff_role[]) then raise exception 'Access denied'; end if;
  select * into enquiry from public.contact_enquiries where id = p_enquiry;
  if not found then raise exception 'Enquiry unavailable'; end if;
  if length(reply) < 5 or length(reply) > 2000 then raise exception 'Message length'; end if;

  title := 'Reply to your ' || lower(enquiry.topic) || ' enquiry';

  select p.id into account from public.profiles p join auth.users u on u.id = p.id
    where lower(u.email) = lower(enquiry.email) and p.status = 'active' limit 1;

  if account is not null then
    insert into public.account_notifications(title, body, link, recipient_id, author_id, request_id, email_requested)
      values (title, reply, '/dashboard', account, auth.uid(), gen_random_uuid(), true);
  end if;

  insert into private.notification_outbox(event, recipient, payload, dedupe_key)
    values ('account_notification_published', lower(enquiry.email),
      jsonb_build_object('messageTitle', title, 'messageBody', reply,
        'path', case when account is null then '' else '/dashboard' end),
      'enquiry_reply:' || p_enquiry::text || ':' || extract(epoch from clock_timestamp())::bigint);

  update public.contact_enquiries set replied_at = now() where id = p_enquiry;
  insert into public.audit_logs(actor_id, action, entity_id, metadata)
    values (auth.uid(), 'contact.replied', p_enquiry,
      jsonb_build_object('channel', case when account is null then 'email' else 'account' end));
  return jsonb_build_object('channel', case when account is null then 'email' else 'account' end);
end $$;

revoke all on function public.reply_to_contact_enquiry(uuid,text) from public,anon,authenticated;
grant execute on function public.reply_to_contact_enquiry(uuid,text) to authenticated;

-- Contact enquiries are answered from the notification composer, addressed to whatever
-- email the sender used. Registered senders also get it in their bell.
create function public.publish_email_notification(p_email text, p_title text, p_body text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare address text := lower(btrim(coalesce(p_email, ''))); heading text := btrim(coalesce(p_title, ''));
  message text := btrim(coalesce(p_body, '')); account uuid; channel text := 'email';
begin
  if not private.has_role(array['admin']::public.staff_role[]) then raise exception 'Access denied'; end if;
  if address !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]{2,}$' then raise exception 'Invalid email'; end if;
  if length(heading) < 3 or length(heading) > 120 then raise exception 'Invalid title'; end if;
  if length(message) < 5 or length(message) > 2000 then raise exception 'Invalid message'; end if;

  select p.id into account from public.profiles p join auth.users u on u.id = p.id
    where lower(u.email) = address and p.status = 'active' limit 1;

  if account is not null then
    insert into public.account_notifications(title, body, link, recipient_id, author_id, request_id, email_requested)
      values (heading, message, '/dashboard', account, auth.uid(), gen_random_uuid(), true);
    channel := 'account';
  end if;

  insert into private.notification_outbox(event, recipient, payload, dedupe_key)
    values ('account_notification_published', address,
      jsonb_build_object('messageTitle', heading, 'messageBody', message,
        'path', case when account is null then '' else '/dashboard' end),
      'email_notification:' || extract(epoch from clock_timestamp())::bigint || ':' || md5(address));

  insert into public.audit_logs(actor_id, action, entity_id, metadata)
    values (auth.uid(), 'notification.emailed', null, jsonb_build_object('channel', channel, 'recipient', address));
  return jsonb_build_object('channel', channel);
end $$;

revoke all on function public.publish_email_notification(text,text,text) from public,anon,authenticated;
grant execute on function public.publish_email_notification(text,text,text) to authenticated;

drop function if exists public.reply_to_contact_enquiry(uuid,text);
alter table public.contact_enquiries drop column if exists replied_at;

-- Phones are stored as +E.164 so wa.me links resolve without guessing a country.
update public.profiles set phone = regexp_replace(phone, '[^0-9+]', '', 'g')
  where phone ~ '[^0-9+]';
update public.profiles set phone = '+255' || substr(regexp_replace(phone, '\D', '', 'g'), 2)
  where phone ~ '^0[0-9]{9}$'
    and coalesce(nullif(btrim(residence), ''), nullif(btrim(nationality), ''), '') ~* '^(tanzania|tanzanian)$';

update public.eligibility_assessments set phone = regexp_replace(phone, '[^0-9+]', '', 'g')
  where phone ~ '[^0-9+]';
update public.eligibility_assessments set phone = '+255' || substr(regexp_replace(phone, '\D', '', 'g'), 2)
  where phone ~ '^0[0-9]{9}$'
    and coalesce(nullif(btrim(residence), ''), nullif(btrim(nationality), ''), '') ~* '^(tanzania|tanzanian)$';

update public.contact_enquiries set whatsapp = regexp_replace(whatsapp, '[^0-9+]', '', 'g')
  where whatsapp ~ '[^0-9+]';
update public.contact_enquiries set whatsapp = '+255' || substr(regexp_replace(whatsapp, '\D', '', 'g'), 2)
  where whatsapp ~ '^0[0-9]{9}$';

create function public.admin_update_user_details(
  p_user uuid, p_first text, p_last text, p_phone text, p_nationality text, p_residence text
) returns void
language plpgsql security definer set search_path = '' as $$
declare phone text := regexp_replace(btrim(coalesce(p_phone, '')), '[^0-9+]', '', 'g');
begin
  if not private.has_role(array['admin']::public.staff_role[]) then raise exception 'Access denied'; end if;
  if not exists (select 1 from public.profiles where id = p_user) then raise exception 'Account unavailable'; end if;
  if length(btrim(coalesce(p_first, ''))) not between 1 and 80
    or length(btrim(coalesce(p_last, ''))) not between 1 and 80
  then raise exception 'Enter the first and last name'; end if;
  if phone !~ '^\+[1-9][0-9]{7,14}$' then raise exception 'Start with your country code'; end if;
  if length(btrim(coalesce(p_nationality, ''))) > 80 or length(btrim(coalesce(p_residence, ''))) > 80
  then raise exception 'Check the country details'; end if;

  update public.profiles set first_name = btrim(p_first), last_name = btrim(p_last), phone = phone,
    nationality = btrim(coalesce(p_nationality, '')), residence = btrim(coalesce(p_residence, ''))
    where id = p_user;
  insert into public.audit_logs (actor_id, action, entity_id) values (auth.uid(), 'user.details_changed', p_user);
end;
$$;

revoke all on function public.admin_update_user_details(uuid,text,text,text,text,text) from public, anon, authenticated;
grant execute on function public.admin_update_user_details(uuid,text,text,text,text,text) to authenticated;

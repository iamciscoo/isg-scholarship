-- Staff (admin/advisor) can start, upload and submit passport assistance for an applicant.
drop function public.start_passport_assistance();
drop function public.submit_passport_assistance();

create function public.start_passport_assistance(p_user uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare target uuid := coalesce(p_user, auth.uid()); acting_staff boolean;
begin
  if not private.active_user() then raise exception 'Access denied'; end if;
  acting_staff := private.has_role(array['admin','advisor']::public.staff_role[]);
  if p_user is not null then
    if not acting_staff or not private.can_access_case(target) then raise exception 'Access denied'; end if;
    if not exists (select 1 from public.profiles where id = target and status = 'active') then
      raise exception 'Applicant unavailable';
    end if;
  elsif acting_staff then
    raise exception 'Access denied';
  end if;
  if not exists (select 1 from public.consultation_cases where user_id = target) then
    raise exception 'Consultation required';
  end if;

  insert into public.passport_assistance_requests (user_id) values (target) on conflict do nothing;
  if found then
    insert into public.audit_logs (actor_id, action, entity_id) values (auth.uid(), 'passport.request_started', target);
  end if;
end;
$$;

create function public.submit_passport_assistance(p_user uuid default null) returns void
language plpgsql security definer set search_path = '' as $$
declare target uuid := coalesce(p_user, auth.uid()); request_status text; acting_staff boolean;
begin
  if not private.active_user() then raise exception 'Access denied'; end if;
  acting_staff := private.has_role(array['admin','advisor']::public.staff_role[]);
  if p_user is not null then
    if not acting_staff or not private.can_access_case(target) then raise exception 'Access denied'; end if;
  elsif acting_staff then
    raise exception 'Access denied';
  end if;

  select status into request_status from public.passport_assistance_requests where user_id = target for update;
  if request_status = 'submitted' then return; end if;
  if coalesce(request_status, '') not in ('collecting','needs_update') then raise exception 'Passport request unavailable'; end if;
  if (select count(*) from public.case_files
      where user_id = target and kind = 'support'
      and category in ('passport_applicant_proof','passport_parent_proof','passport_photo','passport_fee_receipt')) <> 4
  then raise exception 'Passport files missing'; end if;

  update public.passport_assistance_requests set status = 'submitted', submitted_at = now(), review_note = ''
    where user_id = target;
  insert into public.audit_logs (actor_id, action, entity_id) values (auth.uid(), 'passport.request_submitted', target);
  insert into public.account_notifications (title, body, link, recipient_id, request_id)
    select 'Passport assistance submitted', 'Passport documents and a payment receipt were submitted for review.',
      '/admin/cases/' || target::text, p.id, gen_random_uuid()
    from public.profiles p join public.user_roles r on r.user_id = p.id
    where p.status = 'active' and r.role = 'admin' and p.id <> auth.uid();
end;
$$;

revoke all on function public.start_passport_assistance(uuid), public.submit_passport_assistance(uuid)
  from public, anon, authenticated;
grant execute on function public.start_passport_assistance(uuid), public.submit_passport_assistance(uuid) to authenticated;

-- Advisors share the case, so they need the fee instructions and the request status.
create or replace function public.passport_payment_instructions() returns text
language sql stable security definer set search_path = '' as $$
  select passport_instructions from private.payment_instructions where id and (
    private.has_role(array['admin','advisor']::public.staff_role[])
    or (private.active_user() and exists (select 1 from public.passport_assistance_requests where user_id = auth.uid()))
  );
$$;

alter policy passport_assistance_read on public.passport_assistance_requests using (
  private.active_user() and (
    user_id = auth.uid()
    or (private.has_role(array['admin','advisor']::public.staff_role[]) and private.can_access_case(user_id))
  )
);

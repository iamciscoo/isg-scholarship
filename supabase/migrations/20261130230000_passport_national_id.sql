alter table public.passport_assistance_requests
  add column national_id_number text not null default ''
  check (national_id_number = '' or national_id_number ~ '^[0-9]{20}$');

drop index if exists public.passport_assistance_file_category;
create unique index passport_assistance_file_category on public.case_files (user_id, category)
  where kind = 'support' and category in ('passport_applicant_proof','passport_parent_proof','passport_photo','passport_fee_receipt','passport_national_id');

alter policy case_file_read on public.case_files using (
  private.active_user() and (
    user_id = auth.uid()
    or (kind = 'receipt' and private.has_role(array['admin']::public.staff_role[]))
    or (kind = 'support' and category in ('passport_applicant_proof','passport_parent_proof','passport_photo','passport_fee_receipt','passport_national_id')
      and private.has_role(array['admin']::public.staff_role[]))
    or ((kind = 'document' or (kind = 'support' and category not in ('passport_applicant_proof','passport_parent_proof','passport_photo','passport_fee_receipt','passport_national_id')))
      and private.can_access_case(user_id))
  )
);

-- Applicants who have no photo of their NIDA card can type the number instead.
create function public.save_passport_nida(p_user uuid default null, p_number text default null)
returns void language plpgsql security definer set search_path = '' as $$
declare target uuid := coalesce(p_user, auth.uid()); digits text := regexp_replace(coalesce(p_number, ''), '[^0-9]', '', 'g');
begin
  if not private.active_user() then raise exception 'Access denied'; end if;
  if p_user is not null then
    if not private.has_role(array['admin','advisor']::public.staff_role[]) or not private.can_access_case(target)
    then raise exception 'Access denied'; end if;
  end if;
  if length(digits) <> 20 then raise exception 'NIDA number needs 20 digits'; end if;

  update public.passport_assistance_requests set national_id_number = digits
    where user_id = target and status in ('collecting','needs_update');
  if not found then raise exception 'Passport request unavailable'; end if;
  insert into public.audit_logs (actor_id, action, entity_id, metadata)
    values (auth.uid(), 'passport.nida_saved', target, jsonb_build_object('has_number', true));
end $$;

revoke all on function public.save_passport_nida(uuid,text) from public,anon,authenticated;
grant execute on function public.save_passport_nida(uuid,text) to authenticated;

create or replace function public.submit_passport_assistance(p_user uuid default null)
returns void language plpgsql security definer set search_path = '' as $$
declare target uuid := coalesce(p_user, auth.uid()); request_status text; acting_staff boolean; nida text;
begin
  if not private.active_user() then raise exception 'Access denied'; end if;
  acting_staff := private.has_role(array['admin','advisor']::public.staff_role[]);
  if p_user is not null then
    if not acting_staff or not private.can_access_case(target) then raise exception 'Access denied'; end if;
  elsif acting_staff then
    raise exception 'Access denied';
  end if;

  select status, national_id_number into request_status, nida
    from public.passport_assistance_requests where user_id = target for update;
  if request_status = 'submitted' then return; end if;
  if coalesce(request_status, '') not in ('collecting','needs_update') then raise exception 'Passport request unavailable'; end if;
  if (select count(*) from public.case_files
      where user_id = target and kind = 'support'
      and category in ('passport_applicant_proof','passport_parent_proof','passport_photo','passport_fee_receipt')) <> 4
  then raise exception 'Passport files missing'; end if;
  if coalesce(nida, '') = '' and not exists (
    select 1 from public.case_files where user_id = target and kind = 'support' and category = 'passport_national_id'
  ) then raise exception 'National ID missing'; end if;

  update public.passport_assistance_requests set status = 'submitted', submitted_at = now(), review_note = ''
    where user_id = target;
  insert into public.audit_logs (actor_id, action, entity_id) values (auth.uid(), 'passport.request_submitted', target);
  insert into public.account_notifications (title, body, link, recipient_id, request_id)
    select 'Passport assistance submitted', 'Passport documents and a payment receipt were submitted for review.',
      '/admin/cases/' || target::text, p.id, gen_random_uuid()
    from public.profiles p join public.user_roles r on r.user_id = p.id
    where p.status = 'active' and r.role = 'admin' and p.id <> auth.uid();
end $$;

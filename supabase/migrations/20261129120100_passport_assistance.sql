create table public.passport_assistance_requests (
  user_id uuid primary key references public.consultation_cases on delete cascade,
  fee_tzs integer not null default 300000 check (fee_tzs = 300000),
  status text not null default 'collecting' check (status in ('collecting','submitted','needs_update','approved')),
  review_note text not null default '' check (length(review_note) <= 1000),
  created_at timestamptz not null default now(),
  submitted_at timestamptz,
  reviewed_at timestamptz
);

alter table public.passport_assistance_requests enable row level security;
revoke all on public.passport_assistance_requests from anon, authenticated;
grant select on public.passport_assistance_requests to authenticated;
create policy passport_assistance_read on public.passport_assistance_requests for select to authenticated
  using (private.active_user() and (user_id = auth.uid() or private.has_role(array['admin']::public.staff_role[])));

create unique index passport_assistance_file_category on public.case_files (user_id, category)
  where kind = 'support' and category in ('passport_applicant_proof','passport_parent_proof','passport_photo','passport_fee_receipt');

alter policy case_file_read on public.case_files using (
  private.active_user() and (
    user_id = auth.uid()
    or (kind = 'receipt' and private.has_role(array['admin']::public.staff_role[]))
    or (kind = 'support' and category in ('passport_applicant_proof','passport_parent_proof','passport_photo','passport_fee_receipt')
      and private.has_role(array['admin']::public.staff_role[]))
    or ((kind = 'document' or (kind = 'support' and category not in ('passport_applicant_proof','passport_parent_proof','passport_photo','passport_fee_receipt')))
      and private.can_access_case(user_id))
  )
);

alter table private.payment_instructions add column passport_instructions text not null default ''
  check (length(passport_instructions) <= 5000);

create function public.passport_payment_instructions() returns text
language sql stable security definer set search_path = '' as $$
  select passport_instructions from private.payment_instructions where id and (
    private.has_role(array['admin']::public.staff_role[])
    or (private.active_user() and exists (select 1 from public.passport_assistance_requests where user_id = auth.uid()))
  );
$$;

create function public.save_passport_payment_instructions(p_instructions text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.has_role(array['admin']::public.staff_role[]) then raise exception 'Access denied'; end if;
  if coalesce(length(btrim(p_instructions)), 0) not between 10 and 5000 then raise exception 'Enter payment instructions'; end if;
  update private.payment_instructions set passport_instructions = btrim(p_instructions), updated_at = now() where id;
  insert into public.audit_logs (actor_id, action) values (auth.uid(), 'passport.instructions_changed');
end;
$$;

create function public.start_passport_assistance() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not private.active_user()
    or exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('admin','advisor'))
    or not exists (select 1 from public.consultation_cases where user_id = auth.uid())
  then raise exception 'Access denied'; end if;

  insert into public.passport_assistance_requests (user_id) values (auth.uid()) on conflict do nothing;
  if found then
    insert into public.audit_logs (actor_id, action, entity_id) values (auth.uid(), 'passport.request_started', auth.uid());
  end if;
end;
$$;

create function public.register_passport_file(
  p_user uuid, p_id uuid, p_category text, p_path text, p_mime text, p_bytes integer, p_hash text, p_name text
) returns text language plpgsql security definer set search_path = '' as $$
declare request_status text; previous_path text;
begin
  select status into request_status from public.passport_assistance_requests where user_id = p_user for update;
  if coalesce(request_status, '') not in ('collecting','needs_update')
    or not exists (select 1 from public.profiles where id = p_user and status = 'active')
  then raise exception 'Passport uploads are closed'; end if;
  if p_category is null or p_category not in ('passport_applicant_proof','passport_parent_proof','passport_photo','passport_fee_receipt')
    or (p_category = 'passport_photo' and p_mime is distinct from 'image/webp')
  then raise exception 'Invalid passport document'; end if;
  if p_path is distinct from (p_user::text || '/' || p_id::text || case when p_mime = 'image/webp' then '.webp' else '.pdf' end)
    or not exists (select 1 from storage.objects where bucket_id = 'case-files' and name = p_path)
  then raise exception 'File unavailable'; end if;

  delete from public.case_files where user_id = p_user and kind = 'support' and category = p_category
    returning storage_path into previous_path;
  insert into public.case_files (id, user_id, kind, category, storage_path, mime, bytes, sha256, original_name)
    values (p_id, p_user, 'support', p_category, p_path, p_mime, p_bytes, p_hash, left(coalesce(btrim(p_name), ''), 180));
  insert into public.audit_logs (actor_id, action, entity_id, metadata)
    values (p_user, 'passport.file_uploaded', p_id, jsonb_build_object('category', p_category));
  return previous_path;
end;
$$;

create function public.submit_passport_assistance() returns void
language plpgsql security definer set search_path = '' as $$
declare request_status text; applicant uuid := auth.uid();
begin
  if not private.active_user() then raise exception 'Access denied'; end if;
  select status into request_status from public.passport_assistance_requests where user_id = applicant for update;
  if request_status = 'submitted' then return; end if;
  if coalesce(request_status, '') not in ('collecting','needs_update') then raise exception 'Passport request unavailable'; end if;
  if (select count(*) from public.case_files where user_id = applicant and kind = 'support'
      and category in ('passport_applicant_proof','passport_parent_proof','passport_photo','passport_fee_receipt')) <> 4
  then raise exception 'Passport files missing'; end if;

  update public.passport_assistance_requests set status = 'submitted', submitted_at = now(), review_note = '' where user_id = applicant;
  insert into public.audit_logs (actor_id, action, entity_id) values (applicant, 'passport.request_submitted', applicant);
  insert into public.account_notifications (title, body, link, recipient_id, request_id)
    select 'Passport assistance submitted', 'An applicant submitted passport documents and a payment receipt for review.',
      '/admin/cases/' || applicant::text, p.id, gen_random_uuid()
    from public.profiles p join public.user_roles r on r.user_id = p.id
    where p.status = 'active' and r.role = 'admin';
end;
$$;

create function public.review_passport_assistance(p_user uuid, p_approve boolean, p_note text) returns void
language plpgsql security definer set search_path = '' as $$
declare note text := btrim(coalesce(p_note, ''));
begin
  if not private.has_role(array['admin']::public.staff_role[]) then raise exception 'Access denied'; end if;
  if p_approve is null or length(note) > 1000 or (not p_approve and note = '') then raise exception 'Review note required'; end if;

  update public.passport_assistance_requests
    set status = case when p_approve then 'approved' else 'needs_update' end, review_note = note, reviewed_at = now()
    where user_id = p_user and status = 'submitted';
  if not found then raise exception 'Passport request unavailable'; end if;
  insert into public.audit_logs (actor_id, action, entity_id, metadata)
    values (auth.uid(), 'passport.request_reviewed', p_user, jsonb_build_object('approved', p_approve));
  insert into public.account_notifications (title, body, link, recipient_id, request_id) values (
    case when p_approve then 'Passport assistance reviewed' else 'Passport assistance update needed' end,
    case when p_approve then 'ISG reviewed your documents and verified your receipt. Open Consultations for the latest update.'
      else 'ISG reviewed your passport assistance request. Open Consultations to see what needs attention.' end,
    '/dashboard/consultations', p_user, gen_random_uuid()
  );
end;
$$;

revoke all on function public.passport_payment_instructions(), public.save_passport_payment_instructions(text),
  public.start_passport_assistance(), public.submit_passport_assistance(), public.review_passport_assistance(uuid,boolean,text),
  public.register_passport_file(uuid,uuid,text,text,text,integer,text,text) from public, anon, authenticated;
grant execute on function public.passport_payment_instructions(), public.save_passport_payment_instructions(text),
  public.start_passport_assistance(), public.submit_passport_assistance(), public.review_passport_assistance(uuid,boolean,text) to authenticated;
grant execute on function public.register_passport_file(uuid,uuid,text,text,text,integer,text,text) to service_role;

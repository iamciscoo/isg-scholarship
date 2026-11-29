begin;

select set_config('test.passport_owner', '00000000-0000-4000-8000-000000000851', true);
insert into auth.users(id,email,email_confirmed_at)
values (current_setting('test.passport_owner')::uuid, 'passport-owner@example.invalid', now());
set local role service_role;
select public.submit_my_consultation(
  (select (data - 'adultConfirmation') || '{"email":"passport-owner@example.invalid"}'::jsonb from public.test_payload),
  gen_random_uuid(), 'passport-fixture', current_setting('test.passport_owner')::uuid, ''
);
reset role;
select public.test_assert(not exists (
  select 1 from public.consent_records c join public.eligibility_assessments a on a.id = c.assessment_id
  where a.applicant_id = current_setting('test.passport_owner')::uuid and c.purpose = 'adult_confirmation'
), 'new consultations do not create an age attestation');

set local role authenticated;
select set_config('request.jwt.claims', jsonb_build_object('sub', current_setting('test.passport_owner'), 'aal', 'aal1')::text, true);
select public.start_passport_assistance();
select public.start_passport_assistance();
select public.test_assert((select count(*) = 1 and max(fee_tzs) = 300000 from public.passport_assistance_requests), 'passport assistance is a single separate request');
do $$begin
  perform public.submit_passport_assistance();
  raise exception 'Passport request accepted without files';
exception when raise_exception then if sqlerrm <> 'Passport files missing' then raise; end if;
end $$;
select public.test_assert(not has_function_privilege('authenticated',
  'public.register_passport_file(uuid,uuid,text,text,text,integer,text,text)','execute'), 'passport registration is service-only');
reset role;

create temporary table passport_fixtures(id uuid, category text, mime text, path text) on commit drop;
insert into passport_fixtures
select id, category, case when category = 'passport_photo' then 'image/webp' else 'application/pdf' end,
  current_setting('test.passport_owner') || '/' || id::text || case when category = 'passport_photo' then '.webp' else '.pdf' end
from (values (gen_random_uuid(), 'passport_applicant_proof'), (gen_random_uuid(), 'passport_parent_proof'),
  (gen_random_uuid(), 'passport_photo'), (gen_random_uuid(), 'passport_fee_receipt')) f(id, category);
grant select on passport_fixtures to service_role, authenticated;
insert into storage.objects(bucket_id,name) select 'case-files', path from passport_fixtures;

set local role service_role;
select public.register_passport_file(current_setting('test.passport_owner')::uuid, id, category, path, mime, 100, repeat('a',64), 'fixture')
from passport_fixtures;
reset role;

set local role authenticated;
select set_config('request.jwt.claims', jsonb_build_object('sub', current_setting('test.passport_owner'), 'aal', 'aal1')::text, true);
select public.submit_passport_assistance();
select public.test_assert((select count(*) = 4 from public.case_files where id in (select id from passport_fixtures)), 'owner can read four passport files');
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000103","aal":"aal2"}', true);
select public.test_assert((select count(*) = 4 from public.case_files where id in (select id from passport_fixtures)), 'admin can review required files');
select public.review_passport_assistance(current_setting('test.passport_owner')::uuid, true, '');
select public.test_assert((select payment_status = 'awaiting_receipt' and fee_tzs = 50000 from public.consultation_cases
  where user_id = current_setting('test.passport_owner')::uuid), 'passport approval leaves the consultation fee awaiting its own receipt');
reset role;

update public.consultation_cases set payment_status = 'verified', verified_at = now(), verified_by = '00000000-0000-4000-8000-000000000103'
where user_id = current_setting('test.passport_owner')::uuid;
update public.user_roles set role = 'advisor' where user_id = '00000000-0000-4000-8000-000000000102';
update public.leads set advisor_id = '00000000-0000-4000-8000-000000000102'
where id = (select lead_id from public.consultation_cases where user_id = current_setting('test.passport_owner')::uuid);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000102","aal":"aal2"}', true);
select public.test_assert(exists (select 1 from public.consultation_cases where user_id = current_setting('test.passport_owner')::uuid), 'assigned advisor can read the consultation');
select public.test_assert((select count(*) = 0 from public.case_files where id in (select id from passport_fixtures)), 'assigned advisor cannot read passport files');
select public.test_assert((select count(*) = 0 from public.passport_assistance_requests), 'assigned advisor cannot read passport request');

select set_config('request.jwt.claims', '{"sub":"00000000-0000-4000-8000-000000000103","aal":"aal2"}', true);
insert into public.notification_message_templates (id, title, topic, body, updated_by)
values ('consultation-completed', 'Consultation completed', 'consultations', 'Locally edited message.', auth.uid());
select set_config('request.jwt.claims', jsonb_build_object('sub', current_setting('test.passport_owner'), 'aal', 'aal1')::text, true);
select public.test_assert((select count(*) = 0 from public.notification_message_templates), 'applicant cannot read saved templates');
do $$begin
  insert into public.notification_message_templates (id, title, topic, body, updated_by)
  values ('unexpected', 'Unexpected message', 'other', 'Unauthorized draft.', auth.uid());
  raise exception 'Applicant created a template';
exception when insufficient_privilege then null;
end $$;

rollback;

create or replace function public.admin_payment_overview(p_status text default 'all',p_page integer default 1)
returns jsonb language plpgsql stable security definer set search_path='' as $$
declare result jsonb;
begin
  if not private.has_role(array['admin']::public.staff_role[]) then
    raise exception 'Access denied' using errcode='42501';
  end if;
  with payments as (
    select c.user_id,c.user_id as id,'consultation' as kind,'Consultation fee' as title,
      c.fee_tzs as amount,c.payment_status as state,c.created_at as updated_at
    from public.consultation_cases c
    union all
    select a.user_id,a.id,'package',a.proposal->>'name',(a.proposal->>'packageFee')::integer,
      case a.package_state when 'paid' then 'verified' when 'receipt_rejected' then 'rejected'
        else a.package_state end,a.updated_at
    from public.study_applications a
    where a.package_state in ('awaiting_receipt','pending_verification','receipt_rejected','paid')
    union all
    select r.user_id,r.user_id,'passport','Passport assistance fee',r.fee_tzs,
      case
        when f.review_status = 'approved' then 'verified'
        when f.review_status = 'rejected' then 'rejected'
        when f.review_status = 'pending' then 'pending_verification'
        when r.status = 'approved' then 'verified'
        else 'awaiting_receipt' end,
      coalesce(f.created_at,r.created_at)
    from public.passport_assistance_requests r
    left join lateral (
      select c.id,c.review_status,c.created_at from public.case_files c
      where c.user_id=r.user_id and c.kind='support' and c.category='passport_fee_receipt'
      order by c.created_at desc,c.id limit 1
    ) f on true
  ), filtered as (
    select p.*,coalesce(nullif(trim(concat_ws(' ',b.first_name,b.last_name)),''),'Applicant') as applicant
    from payments p join public.profiles b on b.id=p.user_id
    where p_status='all' or p.state=p_status
  ), page as (
    select * from filtered order by updated_at desc,id,kind
    limit 20 offset (greatest(1,least(coalesce(p_page,1),100000))-1)*20
  ), results as (
    select p.*,f.id as receipt_id,f.mime as receipt_mime,f.review_status as receipt_status
    from page p left join lateral (
      select r.id,r.mime,r.review_status from public.case_files r
      where r.user_id=p.user_id and (
        (p.kind='passport' and r.kind='support' and r.category='passport_fee_receipt')
        or (p.kind<>'passport' and r.kind='receipt'
          and ((p.kind='consultation' and r.application_id is null) or (r.application_id=p.id and p.kind='package')))
      )
      order by r.created_at desc,r.id limit 1
    ) f on true
  )
  select jsonb_build_object('count',(select count(*) from filtered),'items',
    coalesce(jsonb_agg(to_jsonb(results) order by updated_at desc,id,kind),'[]'::jsonb))
  into result from results;
  return result;
end $$;

create function public.review_passport_receipt(p_file uuid,p_approve boolean,p_feedback text)
returns void language plpgsql security definer set search_path='' as $$
declare f public.case_files; feedback text;
begin
  if not private.has_role(array['admin']::public.staff_role[]) or p_approve is null
  then raise exception 'Access denied'; end if;
  select * into f from public.case_files
    where id=p_file and kind='support' and category='passport_fee_receipt' for update;
  if not found then raise exception 'Receipt unavailable'; end if;
  if f.review_status <> 'pending' then raise exception 'Already reviewed'; end if;
  feedback := coalesce(nullif(trim(p_feedback),''),case when p_approve
    then 'Payment verified.' else 'Please upload a clearer receipt or contact ISG.' end);
  if length(feedback) > 1000 then raise exception 'Feedback is too long'; end if;

  update public.case_files set review_status=case when p_approve then 'approved' else 'rejected' end,
    review_note=feedback,reviewed_by=auth.uid(),reviewed_at=now() where id=p_file;
  insert into public.audit_logs(actor_id,action,entity_id,metadata)
    values(auth.uid(),'payment.reviewed',p_file,jsonb_build_object('approved',p_approve,'kind','passport_receipt'));
  insert into public.account_notifications(title,body,link,recipient_id,request_id) values (
    case when p_approve then 'Passport payment verified' else 'Passport receipt needs attention' end,
    case when p_approve then 'ISG verified your passport assistance payment receipt.'
      else 'ISG could not verify your passport assistance payment receipt. Upload a new receipt in Consultations.' end,
    '/dashboard/consultations',f.user_id,gen_random_uuid());
end $$;

revoke all on function public.review_passport_receipt(uuid,boolean,text) from public,anon,authenticated;
grant execute on function public.review_passport_receipt(uuid,boolean,text) to authenticated;

create table public.notification_template_groups (
  id text primary key check (id in ('consultations','payments','advisors','applications','documents','accounts','other')),
  title text not null check (length(btrim(title)) between 3 and 60)
);

insert into public.notification_template_groups (id, title) values
  ('consultations','Consultations and meetings'),
  ('payments','Payments'),
  ('advisors','Advisor contact'),
  ('applications','Applications'),
  ('documents','Documents'),
  ('accounts','Account updates'),
  ('other','Other messages');

alter table public.notification_template_groups enable row level security;
revoke all on public.notification_template_groups from anon, authenticated;
grant select, update on public.notification_template_groups to authenticated;

create policy notification_groups_read on public.notification_template_groups for select to authenticated
  using (private.has_role(array['admin']::public.staff_role[]));
create policy notification_groups_update on public.notification_template_groups for update to authenticated
  using (private.has_role(array['admin']::public.staff_role[]))
  with check (private.has_role(array['admin']::public.staff_role[]));

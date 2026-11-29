create table public.notification_message_templates (
  id text primary key check (id ~ '^[a-z0-9-]{1,64}$' and id <> 'custom'),
  title text not null check (length(btrim(title)) between 3 and 120),
  topic text not null check (topic in ('payments','consultations','advisors','applications','documents','accounts','other')),
  body text not null check (length(btrim(body)) between 5 and 2000),
  updated_by uuid references public.profiles on delete set null,
  updated_at timestamptz not null default now()
);

create unique index notification_message_templates_title on public.notification_message_templates (lower(title));
alter table public.notification_message_templates enable row level security;
revoke all on public.notification_message_templates from anon, authenticated;
grant select, insert, update on public.notification_message_templates to authenticated;

create policy notification_templates_read on public.notification_message_templates for select to authenticated
  using (private.has_role(array['admin']::public.staff_role[]));
create policy notification_templates_create on public.notification_message_templates for insert to authenticated
  with check (private.has_role(array['admin']::public.staff_role[]) and updated_by = auth.uid());
create policy notification_templates_update on public.notification_message_templates for update to authenticated
  using (private.has_role(array['admin']::public.staff_role[]))
  with check (private.has_role(array['admin']::public.staff_role[]) and updated_by = auth.uid());

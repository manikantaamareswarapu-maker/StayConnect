-- Private in-app notification inbox. No email, push or external messages are sent.
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  recipient_id uuid not null references auth.users(id) on delete cascade,
  audience text not null check (audience in ('student','agent','admin')),
  kind text not null check (kind in (
    'agent_application','agent_verified','agent_rejected','agent_suspended','agent_pending',
    'property_review','property_pending','property_published','property_needs_changes','property_rented','property_withdrawn',
    'saved_unavailable','enquiry_new','student_outcome','agent_outcome','lease_reported',
    'report_new','report_resolved','report_dismissed'
  )),
  subject_id uuid not null,
  created_at timestamptz not null default now(),
  read_at timestamptz,
  unique(recipient_id,audience,kind,subject_id)
);
create index notifications_inbox_idx on public.notifications(recipient_id,created_at desc);
create index notifications_unread_idx on public.notifications(recipient_id) where read_at is null;
alter table public.notifications enable row level security;
revoke all on public.notifications from public, anon, authenticated;
grant select, update(read_at), delete on public.notifications to authenticated;
grant select,insert,update,delete on public.notifications to service_role;
create policy "recipient reads own notifications" on public.notifications for select to authenticated
using (recipient_id=(select auth.uid()) and (audience<>'admin' or exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid()))));
create policy "recipient marks own notifications" on public.notifications for update to authenticated
using (recipient_id=(select auth.uid()) and (audience<>'admin' or exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid()))))
with check (recipient_id=(select auth.uid()) and (audience<>'admin' or exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid()))));
create policy "recipient clears own notifications" on public.notifications for delete to authenticated
using(recipient_id=(select auth.uid()) and (audience<>'admin' or exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid()))));

-- Only trigger functions run with elevated rights, since the originating user must not
-- have direct permission to insert notifications into other users' inboxes.
create schema stayconnect_notification_private;
revoke all on schema stayconnect_notification_private from public, anon, authenticated, service_role;
create function stayconnect_notification_private.emit(p_recipient uuid,p_audience text,p_kind text,p_subject uuid)
returns void language sql security invoker set search_path='' as $$
  insert into public.notifications(recipient_id,audience,kind,subject_id)
  select p_recipient,p_audience,p_kind,p_subject where p_recipient is not null
  on conflict(recipient_id,audience,kind,subject_id)
  do update set created_at=now(),read_at=null;
$$;
revoke all on function stayconnect_notification_private.emit(uuid,text,text,uuid) from public, anon, authenticated, service_role;
create function stayconnect_notification_private.emit_admins(p_kind text,p_subject uuid)
returns void language sql security invoker set search_path='' as $$
  insert into public.notifications(recipient_id,audience,kind,subject_id)
  select a.user_id,'admin',p_kind,p_subject from public.admin_memberships a
  on conflict(recipient_id,audience,kind,subject_id)
  do update set created_at=now(),read_at=null;
$$;
revoke all on function stayconnect_notification_private.emit_admins(text,uuid) from public, anon, authenticated, service_role;

create function stayconnect_notification_private.on_activity()
returns trigger language plpgsql security definer set search_path='' as $$
declare v_person uuid;
begin
  -- Source mutations are authorized by existing RLS; there is no callable public RPC.
  -- Direct maintenance operations without an authenticated actor do not generate alerts.
  if (select auth.uid()) is null then return new; end if;
  if tg_table_name='agents' then
    if tg_op='INSERT' then
      if new.verification_status='pending' then
        perform stayconnect_notification_private.emit_admins('agent_application',new.user_id);
        perform stayconnect_notification_private.emit(new.user_id,'agent','agent_pending',new.user_id);
      end if;
    elsif old.verification_status is distinct from new.verification_status then
      if new.verification_status='pending' then
        perform stayconnect_notification_private.emit_admins('agent_application',new.user_id);
      end if;
      perform stayconnect_notification_private.emit(new.user_id,'agent','agent_'||new.verification_status,new.user_id);
      if old.verification_status='verified' and new.verification_status<>'verified' then
        insert into public.notifications(recipient_id,audience,kind,subject_id)
        select s.user_id,'student','saved_unavailable',s.property_id
        from public.saved_properties s join public.properties p on p.id=s.property_id
        where p.agent_id=new.user_id and p.status='published'
        on conflict(recipient_id,audience,kind,subject_id) do update set created_at=now(),read_at=null;
      end if;
    end if;
  elsif tg_table_name='properties' then
    if tg_op='INSERT' then
      if new.status='pending' then
        perform stayconnect_notification_private.emit_admins('property_review',new.id);
        perform stayconnect_notification_private.emit(new.agent_id,'agent','property_pending',new.id);
      end if;
    elsif old.status is distinct from new.status then
      if new.status='pending' then
        perform stayconnect_notification_private.emit_admins('property_review',new.id);
      end if;
      if new.status in ('pending','published','needs_changes','rented','withdrawn') then
        perform stayconnect_notification_private.emit(new.agent_id,'agent','property_'||new.status,new.id);
      end if;
      if old.status='published' and new.status<>'published' then
        insert into public.notifications(recipient_id,audience,kind,subject_id)
        select s.user_id,'student','saved_unavailable',s.property_id from public.saved_properties s where s.property_id=new.id
        on conflict(recipient_id,audience,kind,subject_id) do update set created_at=now(),read_at=null;
      end if;
    end if;
  elsif tg_table_name='rental_enquiries' then
    select p.agent_id into v_person from public.properties p where p.id=new.property_id;
    if tg_op='INSERT' then
      perform stayconnect_notification_private.emit(v_person,'agent','enquiry_new',new.id);
    else
      if old.student_result is distinct from new.student_result then
        perform stayconnect_notification_private.emit(v_person,'agent','student_outcome',new.id);
      end if;
      if old.agent_result is distinct from new.agent_result then
        perform stayconnect_notification_private.emit(new.student_id,'student','agent_outcome',new.id);
      end if;
      if new.student_result='signed' and new.agent_result='signed'
        and (old.student_result<>'signed' or old.agent_result<>'signed') then
        perform stayconnect_notification_private.emit(new.student_id,'student','lease_reported',new.id);
        perform stayconnect_notification_private.emit(v_person,'agent','lease_reported',new.id);
        perform stayconnect_notification_private.emit_admins('lease_reported',new.id);
      end if;
    end if;
  elsif tg_table_name='listing_reports' then
    if tg_op='INSERT' then
      perform stayconnect_notification_private.emit_admins('report_new',new.id);
    elsif old.status is distinct from new.status and new.status in ('resolved','dismissed') then
      perform stayconnect_notification_private.emit(new.reporter_id,'student','report_'||new.status,new.id);
    end if;
  end if;
  return new;
end;
$$;
revoke all on function stayconnect_notification_private.on_activity() from public, anon, authenticated, service_role;
create trigger stayconnect_notify_agent after insert or update of verification_status on public.agents
for each row execute function stayconnect_notification_private.on_activity();
create trigger stayconnect_notify_property after insert or update of status on public.properties
for each row execute function stayconnect_notification_private.on_activity();
create trigger stayconnect_notify_enquiry after insert or update of student_result,agent_result on public.rental_enquiries
for each row execute function stayconnect_notification_private.on_activity();
create trigger stayconnect_notify_report after insert or update of status on public.listing_reports
for each row execute function stayconnect_notification_private.on_activity();

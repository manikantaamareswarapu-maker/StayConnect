-- New-home alerts are generated only on administrator-approved publication.
alter table public.notifications drop constraint notifications_kind_check,
  add constraint notifications_kind_check check (kind in (
    'agent_application','agent_verified','agent_rejected','agent_suspended','agent_pending',
    'property_review','property_pending','property_published','property_needs_changes','property_rented','property_withdrawn',
    'saved_unavailable','enquiry_new','student_outcome','agent_outcome','lease_reported',
    'report_new','report_resolved','report_dismissed','new_home'
  ));

create table public.student_listing_alert_preferences (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  enabled boolean not null default true
);
alter table public.student_listing_alert_preferences enable row level security;
revoke all on public.student_listing_alert_preferences from public, anon, authenticated;
grant select,insert(user_id,enabled),update(enabled) on public.student_listing_alert_preferences to authenticated;
grant select,insert,update,delete on public.student_listing_alert_preferences to service_role;
create policy "read own listing alert preferences" on public.student_listing_alert_preferences for select to authenticated
using (user_id=(select auth.uid()));
create policy "insert own listing alert preferences" on public.student_listing_alert_preferences for insert to authenticated
with check (user_id=(select auth.uid()));
create policy "update own listing alert preferences" on public.student_listing_alert_preferences for update to authenticated
using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

create function stayconnect_notification_private.on_new_home()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if old.status<>'pending' or new.status<>'published' then return new; end if;
  if not exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid())) then return new; end if;
  -- Signup intent is only a default notification preference, never an authorization role.
  insert into public.notifications(recipient_id,audience,kind,subject_id)
  select u.id,'student','new_home',new.id
  from auth.users u
  left join public.student_listing_alert_preferences p on p.user_id=u.id
  where u.email_confirmed_at is not null and u.id<>new.agent_id
    and coalesce(p.enabled,(u.raw_user_meta_data->>'account_intent')='student',false)
  on conflict(recipient_id,audience,kind,subject_id) do nothing;
  return new;
end;
$$;
revoke all on function stayconnect_notification_private.on_new_home() from public, anon, authenticated, service_role;
create trigger stayconnect_notify_new_home after update of status on public.properties
for each row execute function stayconnect_notification_private.on_new_home();

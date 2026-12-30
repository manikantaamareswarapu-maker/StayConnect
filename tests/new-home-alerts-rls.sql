-- Rollback-only integration test. The publication event is simulated in a
-- temporary table, so no fake property is published and no storage metadata is modified.
begin;
insert into auth.users(id,raw_user_meta_data,email_confirmed_at) values
('d1000000-0000-4000-8000-000000000001','{"account_intent":"student"}',now()),
('d1000000-0000-4000-8000-000000000002','{"account_intent":"student"}',now()),
('d1000000-0000-4000-8000-000000000003','{}',now()),
('d1000000-0000-4000-8000-000000000004','{"account_intent":"agent"}',now()),
('d1000000-0000-4000-8000-000000000005','{}',now()),
('d1000000-0000-4000-8000-000000000006','{"account_intent":"student"}',null);
insert into public.agents(user_id,business_name,business_phone,verification_status) values
('d1000000-0000-4000-8000-000000000004','TRANSACTION TEST ONLY','0600000000','verified');
insert into public.admin_memberships(user_id) values ('d1000000-0000-4000-8000-000000000005');
insert into public.properties(id,agent_id,title,housing_type,city,postal_code,monthly_rent,agency_fee,security_deposit,status)
values ('d2000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000004','TRANSACTION TEST ONLY','studio','Test','92000',400,0,0,'draft');
set local role authenticated;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000002',true);
insert into public.student_listing_alert_preferences(enabled) values (false);
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000003',true);
insert into public.student_listing_alert_preferences(enabled) values (true);
do $$ begin
  if (select count(*) from public.student_listing_alert_preferences)<>1 then raise exception 'preference privacy failed'; end if;
  begin
    insert into public.student_listing_alert_preferences(user_id,enabled) values ('d1000000-0000-4000-8000-000000000001',false);
    raise exception 'could set another user preference';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000004',true);
update public.properties set status='pending' where id='d2000000-0000-4000-8000-000000000001';
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000005',true);
do $$ begin
  if not exists(select 1 from public.notifications where kind='property_review' and subject_id='d2000000-0000-4000-8000-000000000001') then raise exception 'admin review alert missing'; end if;
end $$;
reset role;
do $$ begin
  if exists(select 1 from public.notifications where kind='new_home' and subject_id='d2000000-0000-4000-8000-000000000001') then raise exception 'early student alert'; end if;
end $$;
create temporary table publication_event(id uuid,agent_id uuid,status text);
insert into publication_event select id,agent_id,status from public.properties where id='d2000000-0000-4000-8000-000000000001';
create trigger test_publication_event after update of status on publication_event
for each row execute function stayconnect_notification_private.on_new_home();
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000004',true);
update publication_event set status='published';
do $$ begin
  if exists(select 1 from public.notifications where kind='new_home' and subject_id='d2000000-0000-4000-8000-000000000001') then raise exception 'non-admin publication alert'; end if;
end $$;
update publication_event set status='pending';
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000005',true);
update publication_event set status='published';
update publication_event set status='published';
do $$ begin
  if (select count(*) from public.notifications where kind='new_home' and subject_id='d2000000-0000-4000-8000-000000000001' and recipient_id in ('d1000000-0000-4000-8000-000000000001','d1000000-0000-4000-8000-000000000003'))<>2 then raise exception 'default/opt-in delivery failed'; end if;
  if exists(select 1 from public.notifications where kind='new_home' and subject_id='d2000000-0000-4000-8000-000000000001' and recipient_id in ('d1000000-0000-4000-8000-000000000002','d1000000-0000-4000-8000-000000000004','d1000000-0000-4000-8000-000000000005','d1000000-0000-4000-8000-000000000006')) then raise exception 'unexpected recipient'; end if;
end $$;
set local role authenticated;
select set_config('request.jwt.claim.sub','d1000000-0000-4000-8000-000000000001',true);
do $$ begin
  if (select count(*) from public.notifications where subject_id='d2000000-0000-4000-8000-000000000001')<>1 then raise exception 'student inbox isolation failed'; end if;
end $$;
select 'new home publication event, preference and privacy checks passed' as test_result;
rollback;

-- Rollback-only: no provider is contacted; no actual messages are sent.
begin;
insert into auth.users(id,email,email_confirmed_at) values
('e1000000-0000-4000-8000-000000000001','sc-test-agent@example.invalid',now()),
('e1000000-0000-4000-8000-000000000002','sc-test-admin@example.invalid',now()),
('e1000000-0000-4000-8000-000000000003','sc-test-other@example.invalid',null);
insert into public.admin_memberships(user_id) values ('e1000000-0000-4000-8000-000000000002');
set local role authenticated;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
insert into public.notification_email_preferences(enabled) values (true);
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000001',true);
do $$ begin
  if exists(select 1 from public.notification_email_preferences) then raise exception 'preference privacy failed'; end if;
  begin
    perform id from public.notification_email_outbox;
    raise exception 'user can read outbox';
  exception when insufficient_privilege then null; end;
  begin
    perform * from public.stayconnect_claim_email_jobs(1);
    raise exception 'user can claim jobs';
  exception when insufficient_privilege then null; end;
end $$;
insert into public.agents(user_id,business_name,business_phone) values ('e1000000-0000-4000-8000-000000000001','TRANSACTION TEST ONLY','0600000000');
reset role;
do $$ begin
  if (select count(*) from public.notification_email_outbox q join public.notifications n on n.id=q.notification_id where n.subject_id='e1000000-0000-4000-8000-000000000001')<>1 then raise exception 'expected only opted-in admin queued'; end if;
end $$;
set local role service_role;
do $$ declare j record; begin
  select * into j from public.stayconnect_claim_email_jobs(10) where recipient_id='e1000000-0000-4000-8000-000000000002';
  if j.kind is distinct from 'agent_application' then raise exception 'admin job not claimed'; end if;
  if exists(select 1 from public.stayconnect_claim_email_jobs(10) where recipient_id='e1000000-0000-4000-8000-000000000002') then raise exception 'job claimed twice'; end if;
end $$;
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000001',true);
insert into public.notification_email_preferences(enabled) values (true);
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000002',true);
update public.agents set verification_status='rejected' where user_id='e1000000-0000-4000-8000-000000000001';
select set_config('request.jwt.claim.sub','e1000000-0000-4000-8000-000000000001',true);
update public.notification_email_preferences set enabled=false;
set local role service_role;
do $$ begin
  if exists(select 1 from public.stayconnect_claim_email_jobs(10) where recipient_id='e1000000-0000-4000-8000-000000000001') then raise exception 'opted-out job claimed'; end if;
end $$;
select 'email opt-in, queue privacy, single claim and opt-out passed' as test_result;
rollback;

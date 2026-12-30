begin;
insert into auth.users(id) values ('c1000000-0000-4000-8000-000000000001'),('c1000000-0000-4000-8000-000000000002'),('c1000000-0000-4000-8000-000000000003'),('c1000000-0000-4000-8000-000000000004'),('c1000000-0000-4000-8000-000000000005');
insert into public.agents(user_id,business_name,business_phone,verification_status) values ('c1000000-0000-4000-8000-000000000002','TRANSACTION TEST ONLY','0600000000','verified');
insert into public.admin_memberships(user_id) values ('c1000000-0000-4000-8000-000000000004');
insert into public.properties(id,agent_id,title,housing_type,city,postal_code,monthly_rent,agency_fee,security_deposit,status)
values ('c2000000-0000-4000-8000-000000000001','c1000000-0000-4000-8000-000000000002','TRANSACTION TEST ONLY','studio','Test','92000',400,0,0,'published'),
('c2000000-0000-4000-8000-000000000002','c1000000-0000-4000-8000-000000000002','PRIVATE TEST ONLY','studio','Test','92000',400,0,0,'draft');
set local role authenticated;
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000005',true);
insert into public.agents(user_id,business_name,business_phone) values ('c1000000-0000-4000-8000-000000000005','TEST APPLICATION','0600000000');
do $$ begin
  if not exists(select 1 from public.notifications where kind='agent_pending') then raise exception 'application acknowledgement missing'; end if;
end $$;
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000001',true);
insert into public.saved_properties(property_id) values ('c2000000-0000-4000-8000-000000000001');
insert into public.rental_enquiries(property_id,channel) values ('c2000000-0000-4000-8000-000000000001','whatsapp');
insert into public.listing_reports(property_id,reason) values ('c2000000-0000-4000-8000-000000000001','incorrect_details');
update public.rental_enquiries set student_result='signed' where property_id='c2000000-0000-4000-8000-000000000001';
do $$ begin
  if exists(select 1 from public.notifications where recipient_id<>'c1000000-0000-4000-8000-000000000001') then raise exception 'student can read others'; end if;
  begin
    insert into public.notifications(recipient_id,audience,kind,subject_id) values ('c1000000-0000-4000-8000-000000000002','agent','enquiry_new','c2000000-0000-4000-8000-000000000001');
    raise exception 'client could forge notification';
  exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000002',true);
do $$ begin
  if not exists(select 1 from public.notifications where kind='enquiry_new') then raise exception 'agent enquiry alert missing'; end if;
  if not exists(select 1 from public.notifications where kind='student_outcome') then raise exception 'agent outcome alert missing'; end if;
  if exists(select 1 from public.notifications where kind='report_new') then raise exception 'agent can read report notification'; end if;
end $$;
update public.notifications set read_at=now() where kind='enquiry_new';
update public.rental_enquiries set agent_result='signed' where property_id='c2000000-0000-4000-8000-000000000001';
update public.properties set status='rented' where id='c2000000-0000-4000-8000-000000000001';
update public.properties set status='pending' where id='c2000000-0000-4000-8000-000000000002';
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000004',true);
do $$ begin
  if (select count(distinct kind) from public.notifications where kind in ('agent_application','lease_reported','report_new','property_review'))<>4 then raise exception 'admin notification missing'; end if;
end $$;
update public.listing_reports set status='resolved' where property_id='c2000000-0000-4000-8000-000000000001';
update public.properties set status='needs_changes' where id='c2000000-0000-4000-8000-000000000002';
update public.agents set verification_status='rejected' where user_id='c1000000-0000-4000-8000-000000000005';
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000001',true);
do $$ begin
  if (select count(distinct kind) from public.notifications where kind in ('agent_outcome','lease_reported','saved_unavailable','report_resolved'))<>4 then raise exception 'student notifications missing'; end if;
  begin
    update public.notifications set recipient_id='c1000000-0000-4000-8000-000000000003';
    raise exception 'client could change recipient';
  exception when insufficient_privilege then null; end;
end $$;
update public.notifications set read_at=now() where read_at is null;
do $$ begin
  if exists(select 1 from public.notifications where read_at is null) then raise exception 'mark read failed'; end if;
end $$;
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000003',true);
do $$ begin
  if exists(select 1 from public.notifications) then raise exception 'unrelated student can see notification'; end if;
end $$;
select set_config('request.jwt.claim.sub','c1000000-0000-4000-8000-000000000005',true);
do $$ begin
  if not exists(select 1 from public.notifications where kind='agent_rejected') then raise exception 'rejected agent status notification missing'; end if;
end $$;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$ begin
  begin
    perform id from public.notifications;
    raise exception 'anonymous inbox access permitted';
  exception when insufficient_privilege then null; end;
end $$;
select 'private notification delivery and read permissions passed' as test_result;
rollback;

begin;
-- Isolated synthetic fixtures; this entire test is rolled back.
insert into auth.users(id) values ('b1000000-0000-4000-8000-000000000001'),('b1000000-0000-4000-8000-000000000002'),('b1000000-0000-4000-8000-000000000003'),('b1000000-0000-4000-8000-000000000004');
insert into public.agents(user_id,business_name,business_phone,verification_status) values ('b1000000-0000-4000-8000-000000000002','TRANSACTION TEST ONLY','0600000000','verified');
insert into public.agent_verification_details(agent_id,authorization_reference) values ('b1000000-0000-4000-8000-000000000002','TRANSACTION TEST ONLY');
insert into public.admin_memberships(user_id) values ('b1000000-0000-4000-8000-000000000004');
insert into public.properties(id,agent_id,title,housing_type,city,postal_code,monthly_rent,agency_fee,security_deposit,status)
values ('b2000000-0000-4000-8000-000000000001','b1000000-0000-4000-8000-000000000002','TRANSACTION TEST ONLY','studio','Test','92000',400,0,0,'published'),
('b2000000-0000-4000-8000-000000000002','b1000000-0000-4000-8000-000000000002','PRIVATE TEST ONLY','studio','Test','92000',400,0,0,'draft');
set local role authenticated;
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000001',true);
insert into public.rental_enquiries(property_id,channel) values ('b2000000-0000-4000-8000-000000000001','whatsapp');
insert into public.saved_properties(property_id) values ('b2000000-0000-4000-8000-000000000001');
insert into public.listing_reports(property_id,reason) values ('b2000000-0000-4000-8000-000000000001','incorrect_details');
do $$ begin
  if not exists(select 1 from public.saved_properties where property_id='b2000000-0000-4000-8000-000000000001') then raise exception 'student cannot read own favorite'; end if;
  if (select count(*) from public.rental_enquiries where property_id='b2000000-0000-4000-8000-000000000001')<>1 then raise exception 'student cannot read own enquiry'; end if;
  begin
    update public.rental_enquiries set agent_result='signed' where property_id='b2000000-0000-4000-8000-000000000001';
    raise exception 'student could forge agent decision';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.rental_enquiries(property_id,channel) values ('b2000000-0000-4000-8000-000000000002','phone');
    raise exception 'private draft enquiry permitted';
  exception when insufficient_privilege then null; end;
end $$;
update public.rental_enquiries set student_result='signed' where property_id='b2000000-0000-4000-8000-000000000001';
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000003',true);
do $$ begin
  if exists(select 1 from public.saved_properties where property_id='b2000000-0000-4000-8000-000000000001') then raise exception 'unrelated student read favorite'; end if;
  if exists(select 1 from public.rental_enquiries where property_id='b2000000-0000-4000-8000-000000000001') then raise exception 'unrelated student read enquiry'; end if;
  if exists(select 1 from public.listing_reports where property_id='b2000000-0000-4000-8000-000000000001') then raise exception 'unrelated student read report'; end if;
end $$;
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000002',true);
do $$ begin
  if (select count(*) from public.rental_enquiries where property_id='b2000000-0000-4000-8000-000000000001')<>1 then raise exception 'agent cannot read own enquiry'; end if;
  if exists(select 1 from public.listing_reports where property_id='b2000000-0000-4000-8000-000000000001') then raise exception 'agent can read private report'; end if;
  begin
    update public.rental_enquiries set student_result='not_signed' where property_id='b2000000-0000-4000-8000-000000000001';
    raise exception 'agent could forge student decision';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.rental_enquiries(property_id,channel) values ('b2000000-0000-4000-8000-000000000001','phone');
    raise exception 'agent could create own enquiry';
  exception when insufficient_privilege then null; end;
end $$;
update public.rental_enquiries set agent_result='signed' where property_id='b2000000-0000-4000-8000-000000000001';
select set_config('request.jwt.claim.sub','b1000000-0000-4000-8000-000000000004',true);
do $$ begin
  if not exists(select 1 from public.rental_enquiries where property_id='b2000000-0000-4000-8000-000000000001' and student_result='signed' and agent_result='signed') then raise exception 'dual confirmation failed'; end if;
  if not exists(select 1 from public.listing_reports where property_id='b2000000-0000-4000-8000-000000000001' and status='open') then raise exception 'admin report not visible'; end if;
end $$;
update public.listing_reports set status='resolved' where property_id='b2000000-0000-4000-8000-000000000001';
do $$ begin
  begin
    update public.properties set status='published' where id='b2000000-0000-4000-8000-000000000002';
    raise exception 'direct draft publication permitted';
  exception when check_violation then null; end;
end $$;
update public.properties set status='pending' where id='b2000000-0000-4000-8000-000000000002';
do $$ begin
  begin
    update public.properties set status='published' where id='b2000000-0000-4000-8000-000000000002';
    raise exception 'publication without a stored photo permitted';
  exception when check_violation then null; end;
end $$;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$ begin
  if exists(select 1 from public.properties where id='b2000000-0000-4000-8000-000000000002') then raise exception 'anonymous can see private listing'; end if;
  begin
    perform id from public.rental_enquiries;
    raise exception 'anonymous enquiry access permitted';
  exception when insufficient_privilege then null; end;
end $$;
select 'saved home, enquiry, report, publication, and anonymous RLS assertions passed' as test_result;
rollback;

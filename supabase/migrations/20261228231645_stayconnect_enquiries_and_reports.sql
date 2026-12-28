-- Private, opt-in enquiry records. A shared reference identifies an enquiry, not a payment.
create table public.rental_enquiries (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  channel text not null check (channel in ('phone','whatsapp','other')),
  student_result text not null default 'pending' check (student_result in ('pending','signed','not_signed')),
  agent_result text not null default 'pending' check (agent_result in ('pending','signed','not_signed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(student_id, property_id)
);
create index rental_enquiries_property_id_idx on public.rental_enquiries(property_id);
alter table public.rental_enquiries enable row level security;
revoke all on public.rental_enquiries from public, anon, authenticated;
grant select, delete on public.rental_enquiries to authenticated;
grant insert (student_id,property_id,channel), update (student_result,agent_result) on public.rental_enquiries to authenticated;
grant select,insert,update,delete on public.rental_enquiries to service_role;
create policy "enquiry participants and admin read" on public.rental_enquiries for select to authenticated
using (student_id=(select auth.uid())
 or exists(select 1 from public.properties p join public.agents a on a.user_id=p.agent_id where p.id=property_id and p.agent_id=(select auth.uid()) and a.verification_status='verified')
 or exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid())));
create policy "student records own published enquiry" on public.rental_enquiries for insert to authenticated
with check (student_id=(select auth.uid()) and student_result='pending' and agent_result='pending'
 and exists(select 1 from public.properties p join public.agents a on a.user_id=p.agent_id
 where p.id=property_id and p.status='published' and not p.occupancy_review_required and p.agent_id<>student_id and a.verification_status='verified'));
create policy "student updates own outcome" on public.rental_enquiries for update to authenticated
using(student_id=(select auth.uid())) with check(student_id=(select auth.uid()));
create policy "agent updates own listing outcome" on public.rental_enquiries for update to authenticated
using(exists(select 1 from public.properties p join public.agents a on a.user_id=p.agent_id where p.id=property_id and p.agent_id=(select auth.uid()) and a.verification_status='verified'))
with check(exists(select 1 from public.properties p join public.agents a on a.user_id=p.agent_id where p.id=property_id and p.agent_id=(select auth.uid()) and a.verification_status='verified'));
create policy "student may delete own enquiry" on public.rental_enquiries for delete to authenticated
using(student_id=(select auth.uid()));
-- Column grants are shared by all authenticated users, so independently protect each party's result.
create function public.stayconnect_guard_enquiry_result() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if (select auth.uid()) = old.student_id then
    if new.agent_result is distinct from old.agent_result then
      raise exception 'Only the listing agent may change the agent outcome' using errcode='42501';
    end if;
  else
    if new.student_result is distinct from old.student_result then
      raise exception 'Only the student may change the student outcome' using errcode='42501';
    end if;
  end if;
  new.updated_at := now();
  return new;
end;
$$;
revoke all on function public.stayconnect_guard_enquiry_result() from public, anon, authenticated;
create trigger stayconnect_guard_enquiry_result before update on public.rental_enquiries
for each row execute function public.stayconnect_guard_enquiry_result();

-- Structured reports, no personal documents or free-text evidence stored.
create table public.listing_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  property_id uuid not null references public.properties(id) on delete cascade,
  reason text not null check (reason in ('incorrect_details','suspicious_payment','discrimination','unavailable','other')),
  status text not null default 'open' check (status in ('open','resolved','dismissed')),
  created_at timestamptz not null default now(),
  unique(reporter_id,property_id)
);
create index listing_reports_property_id_idx on public.listing_reports(property_id);
create index listing_reports_open_idx on public.listing_reports(created_at) where status='open';
alter table public.listing_reports enable row level security;
revoke all on public.listing_reports from public, anon, authenticated;
grant select,delete on public.listing_reports to authenticated;
grant insert(reporter_id,property_id,reason),update(status) on public.listing_reports to authenticated;
grant select,insert,update,delete on public.listing_reports to service_role;
create policy "reporter or admin reads report" on public.listing_reports for select to authenticated using
(reporter_id=(select auth.uid()) or exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid())));
create policy "own report on published listing" on public.listing_reports for insert to authenticated with check
(reporter_id=(select auth.uid()) and status='open' and exists(select 1 from public.properties p join public.agents a on a.user_id=p.agent_id where p.id=property_id and p.status='published' and a.verification_status='verified'));
create policy "admin reviews report" on public.listing_reports for update to authenticated
using(exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid())))
with check(exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid())));
create policy "reporter deletes own report" on public.listing_reports for delete to authenticated using(reporter_id=(select auth.uid()));

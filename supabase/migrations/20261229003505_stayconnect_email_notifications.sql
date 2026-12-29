-- External email delivery is strictly opt-in, with a service-only durable outbox.
create table public.notification_email_preferences (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  enabled boolean not null default false
);
alter table public.notification_email_preferences enable row level security;
revoke all on public.notification_email_preferences from public,anon,authenticated;
grant select,insert(user_id,enabled),update(enabled) on public.notification_email_preferences to authenticated;
grant select,insert,update,delete on public.notification_email_preferences to service_role;
create policy "read own email preference" on public.notification_email_preferences for select to authenticated
using (user_id=(select auth.uid()));
create policy "insert own email preference" on public.notification_email_preferences for insert to authenticated
with check (user_id=(select auth.uid()));
create policy "update own email preference" on public.notification_email_preferences for update to authenticated
using (user_id=(select auth.uid())) with check (user_id=(select auth.uid()));

create table public.notification_email_outbox (
  id uuid primary key default gen_random_uuid(),
  notification_id uuid not null references public.notifications(id) on delete cascade,
  event_at timestamptz not null,
  created_at timestamptz not null default now(),
  state text not null default 'queued' check (state in ('queued','processing','accepted','failed','skipped','unknown')),
  attempted_at timestamptz,
  provider_id text,
  unique(notification_id,event_at)
);
create index notification_email_outbox_queue_idx on public.notification_email_outbox(created_at) where state='queued';
alter table public.notification_email_outbox enable row level security;
revoke all on public.notification_email_outbox from public,anon,authenticated;
grant select,update,delete on public.notification_email_outbox to service_role;

create function stayconnect_notification_private.queue_email()
returns trigger language plpgsql security definer set search_path='' as $$
begin
  if (select auth.uid()) is null then return new; end if;
  if tg_op='UPDATE' then
    if old.created_at is not distinct from new.created_at then return new; end if;
  end if;
  if not exists(
    select 1 from public.notification_email_preferences p
    join auth.users u on u.id=p.user_id
    where p.user_id=new.recipient_id and p.enabled
      and u.email_confirmed_at is not null and nullif(u.email,'') is not null
  ) then return new; end if;
  insert into public.notification_email_outbox(notification_id,event_at)
  values(new.id,new.created_at) on conflict do nothing;
  return new;
end;
$$;
revoke all on function stayconnect_notification_private.queue_email() from public,anon,authenticated,service_role;
create trigger stayconnect_queue_email after insert or update of created_at on public.notifications
for each row execute function stayconnect_notification_private.queue_email();

-- Only the trusted worker can claim jobs. No client can create or claim a job.
-- SKIP LOCKED avoids duplicate claims. A crashed worker's uncertain jobs are never
-- automatically replayed, since the provider might already have accepted the send.
create function public.stayconnect_claim_email_jobs(p_limit integer default 5)
returns table(job_id uuid,recipient_id uuid,kind text,audience text)
language sql security invoker set search_path='' as $$
  with picked as (
    select q.id,n.recipient_id,n.kind,n.audience
    from public.notification_email_outbox q
    join public.notifications n on n.id=q.notification_id and n.created_at=q.event_at
    join public.notification_email_preferences p on p.user_id=n.recipient_id and p.enabled
    where q.state='queued' and q.created_at>now()-interval '24 hours'
      and (n.audience<>'admin' or exists(select 1 from public.admin_memberships a where a.user_id=n.recipient_id))
      and (n.kind<>'new_home' or (
        coalesce((select s.enabled from public.student_listing_alert_preferences s where s.user_id=n.recipient_id),true)
        and exists(select 1 from public.properties h join public.agents a on a.user_id=h.agent_id
          where h.id=n.subject_id and h.status='published' and a.verification_status='verified')
      ))
    order by q.created_at,q.id limit greatest(0,least(coalesce(p_limit,5),10))
    for update of q skip locked
  ), claimed as (
    update public.notification_email_outbox q set state='processing',attempted_at=now()
    from picked p where q.id=p.id returning q.id
  )
  select p.id,p.recipient_id,p.kind,p.audience from picked p join claimed c on c.id=p.id;
$$;
revoke all on function public.stayconnect_claim_email_jobs(integer) from public,anon,authenticated;
grant execute on function public.stayconnect_claim_email_jobs(integer) to service_role;

-- Clear expired unsent jobs and record uncertain attempts without retrying.
create function public.stayconnect_expire_email_jobs()
returns void language sql security invoker set search_path='' as $$
  update public.notification_email_outbox set state='skipped' where state='queued' and created_at<=now()-interval '24 hours';
  update public.notification_email_outbox set state='unknown' where state='processing' and attempted_at<=now()-interval '15 minutes';
  delete from public.notification_email_outbox where created_at<now()-interval '30 days';
$$;
revoke all on function public.stayconnect_expire_email_jobs() from public,anon,authenticated;
grant execute on function public.stayconnect_expire_email_jobs() to service_role;

-- Enforce review prerequisites in the database, not just in the frontend.
create function public.stayconnect_guard_publish() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.status='published' and old.status is distinct from 'published' then
    if old.status <> 'pending' then
      raise exception 'Only a submitted listing can be published' using errcode='23514';
    end if;
    if not exists (
      select 1 from public.agents a join public.agent_verification_details v on v.agent_id=a.user_id
      where a.user_id=new.agent_id and a.verification_status='verified'
        and length(trim(coalesce(v.authorization_reference,'')))>0
    ) then
      raise exception 'Professional authorization reference and verified agent required' using errcode='23514';
    end if;
    if not exists (
      select 1 from public.property_photos f join storage.objects o on o.bucket_id='property-photos' and o.name=f.storage_path
      where f.property_id=new.id
    ) then
      raise exception 'At least one uploaded accommodation photo is required' using errcode='23514';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.stayconnect_guard_publish() from public, anon, authenticated;
create trigger stayconnect_guard_publish before update of status on public.properties
for each row execute function public.stayconnect_guard_publish();

create function public.stayconnect_guard_agent_verification() returns trigger
language plpgsql security invoker set search_path = '' as $$
begin
  if new.verification_status='verified' and old.verification_status is distinct from 'verified' then
    if not exists(select 1 from public.agent_verification_details v where v.agent_id=new.user_id and length(trim(coalesce(v.authorization_reference,'')))>0) then
      raise exception 'A professional authorization reference is required' using errcode='23514';
    end if;
  end if;
  return new;
end;
$$;
revoke all on function public.stayconnect_guard_agent_verification() from public, anon, authenticated;
create trigger stayconnect_guard_agent_verification before update of verification_status on public.agents
for each row execute function public.stayconnect_guard_agent_verification();

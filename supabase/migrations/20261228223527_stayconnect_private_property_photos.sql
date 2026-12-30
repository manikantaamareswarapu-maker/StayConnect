-- Store private accommodation photos. Only signed URLs to approved photos may be issued to visitors.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('property-photos','property-photos',false,5242880,array['image/jpeg']);

create policy "sc photos public approved read" on storage.objects for select to anon, authenticated
using (bucket_id='property-photos' and exists (
  select 1 from public.property_photos f
  join public.properties p on p.id=f.property_id
  join public.agents a on a.user_id=p.agent_id
  where f.storage_path=storage.objects.name and p.status='published' and a.verification_status='verified'
));

create policy "sc photos owner or admin read" on storage.objects for select to authenticated
using (bucket_id='property-photos' and (
  exists (select 1 from public.admin_memberships a where a.user_id=(select auth.uid()))
  or exists (select 1 from public.properties p
    where p.agent_id=(select auth.uid())
      and split_part(storage.objects.name,'/',1)=p.agent_id::text
      and split_part(storage.objects.name,'/',2)=p.id::text)
));

create policy "sc photos verified draft upload" on storage.objects for insert to authenticated
with check (bucket_id='property-photos'
  and array_length(storage.foldername(name),1)=2
  and storage.extension(name)='jpg'
  and exists (select 1 from public.properties p join public.agents a on a.user_id=p.agent_id
    where p.agent_id=(select auth.uid()) and a.verification_status='verified'
      and p.status in ('draft','needs_changes')
      and split_part(storage.objects.name,'/',1)=p.agent_id::text
      and split_part(storage.objects.name,'/',2)=p.id::text));

create policy "sc photos verified draft delete" on storage.objects for delete to authenticated
using (bucket_id='property-photos'
  and exists (select 1 from public.properties p join public.agents a on a.user_id=p.agent_id
    where p.agent_id=(select auth.uid()) and a.verification_status='verified'
      and p.status in ('draft','needs_changes')
      and split_part(storage.objects.name,'/',1)=p.agent_id::text
      and split_part(storage.objects.name,'/',2)=p.id::text));

-- Freeze content during moderation. Withdrawals remain possible, but cannot publish.
drop policy "agent edits unapproved property" on public.properties;
create policy "agent edits unapproved property" on public.properties for update to authenticated
using (agent_id=(select auth.uid()) and status in ('draft','needs_changes') and exists (select 1 from public.agents a where a.user_id=agent_id and a.verification_status='verified'))
with check (agent_id=(select auth.uid()) and status in ('draft','pending','withdrawn') and exists (select 1 from public.agents a where a.user_id=agent_id and a.verification_status='verified'));
create policy "agent withdraws submitted property" on public.properties for update to authenticated
using (agent_id=(select auth.uid()) and status='pending')
with check (agent_id=(select auth.uid()) and status='withdrawn');

drop policy "photos owner draft insert" on public.property_photos;
drop policy "photos owner draft update" on public.property_photos;
drop policy "photos owner draft delete" on public.property_photos;
create policy "photos owner draft insert" on public.property_photos for insert to authenticated
with check (storage_path like ((select auth.uid())::text || '/' || property_id::text || '/%.jpg')
and exists (select 1 from public.properties p join public.agents a on a.user_id=p.agent_id
where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','needs_changes') and a.verification_status='verified'));
create policy "photos owner draft update" on public.property_photos for update to authenticated
using (exists (select 1 from public.properties p join public.agents a on a.user_id=p.agent_id
where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','needs_changes') and a.verification_status='verified'))
with check (exists (select 1 from public.properties p join public.agents a on a.user_id=p.agent_id
where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','needs_changes') and a.verification_status='verified'));
create policy "photos owner draft delete" on public.property_photos for delete to authenticated
using (exists (select 1 from public.properties p join public.agents a on a.user_id=p.agent_id
where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','needs_changes') and a.verification_status='verified'));

drop policy "address owner draft insert" on public.property_private_details;
drop policy "address owner draft update" on public.property_private_details;
create policy "address owner draft insert" on public.property_private_details for insert to authenticated
with check (exists (select 1 from public.properties p join public.agents a on a.user_id=p.agent_id
where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','needs_changes') and a.verification_status='verified'));
create policy "address owner draft update" on public.property_private_details for update to authenticated
using (exists (select 1 from public.properties p join public.agents a on a.user_id=p.agent_id
where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','needs_changes') and a.verification_status='verified'))
with check (exists (select 1 from public.properties p join public.agents a on a.user_id=p.agent_id
where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','needs_changes') and a.verification_status='verified'));

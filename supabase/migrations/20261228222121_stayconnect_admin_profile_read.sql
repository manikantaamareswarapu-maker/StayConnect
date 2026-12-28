create policy "profiles admin select" on public.profiles
for select to authenticated
using (exists (select 1 from public.admin_memberships a where a.user_id = (select auth.uid())));

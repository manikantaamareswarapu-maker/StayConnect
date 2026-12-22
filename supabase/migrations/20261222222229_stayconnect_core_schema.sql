
create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 1 and 120),
  created_at timestamptz not null default now()
);
create table public.admin_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create table public.agents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  business_name text not null check (char_length(business_name) between 1 and 180),
  business_phone text not null check (char_length(business_phone) between 6 and 32),
  verification_status text not null default 'pending' check (verification_status in ('pending','verified','rejected','suspended')),
  created_at timestamptz not null default now()
);
create table public.agent_verification_details (
  agent_id uuid primary key references public.agents(user_id) on delete cascade,
  siret text check (siret is null or siret ~ '^[0-9]{14}$'),
  authorization_reference text check (char_length(authorization_reference) <= 250),
  authorization_type text check (char_length(authorization_type) <= 120),
  created_at timestamptz not null default now()
);
create table public.properties (
  id uuid primary key default gen_random_uuid(),
  agent_id uuid not null references public.agents(user_id) on delete cascade default auth.uid(),
  title text not null check (char_length(title) between 1 and 180),
  description text not null default '' check (char_length(description) <= 6000),
  housing_type text not null check (housing_type in ('shared-room','studio','student-residence','apartment')),
  city text not null check (char_length(city) between 1 and 120),
  postal_code text not null check (postal_code ~ '^[0-9]{5}$'),
  monthly_rent numeric(10,2) not null check (monthly_rent > 0),
  security_deposit numeric(10,2) check (security_deposit >= 0),
  agency_fee numeric(10,2) check (agency_fee >= 0),
  bills_included boolean,
  furnished boolean,
  kitchen boolean,
  proof_of_address boolean,
  surface_m2 numeric(7,2) check (surface_m2 > 0),
  availability_date date,
  availability_note text check (char_length(availability_note) <= 250),
  occupancy_review_required boolean not null default false,
  status text not null default 'draft' check (status in ('draft','pending','published','needs_changes','rented','withdrawn')),
  created_at timestamptz not null default now(),
  constraint publish_complete check (status <> 'published' or (agency_fee is not null and security_deposit is not null and occupancy_review_required = false))
);
create table public.property_private_details (
  property_id uuid primary key references public.properties(id) on delete cascade,
  exact_address text check (char_length(exact_address) <= 500)
);
create table public.property_photos (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  storage_path text not null unique check (char_length(storage_path) between 1 and 500),
  display_order integer not null default 0 check (display_order >= 0),
  created_at timestamptz not null default now()
);
create table public.saved_properties (
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  property_id uuid not null references public.properties(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, property_id)
);
create index properties_agent_id_idx on public.properties(agent_id);
create index properties_browse_idx on public.properties(city, housing_type, monthly_rent) where status = 'published';
create index property_photos_property_id_idx on public.property_photos(property_id);
create index saved_properties_property_id_idx on public.saved_properties(property_id);

alter table public.profiles enable row level security;
alter table public.admin_memberships enable row level security;
alter table public.agents enable row level security;
alter table public.agent_verification_details enable row level security;
alter table public.properties enable row level security;
alter table public.property_private_details enable row level security;
alter table public.property_photos enable row level security;
alter table public.saved_properties enable row level security;

revoke all on public.profiles, public.admin_memberships, public.agents, public.agent_verification_details, public.properties, public.property_private_details, public.property_photos, public.saved_properties from anon, authenticated;
grant select on public.agents, public.properties, public.property_photos to anon;
grant select on public.profiles, public.admin_memberships, public.agents, public.agent_verification_details, public.properties, public.property_private_details, public.property_photos, public.saved_properties to authenticated;
grant insert (id,display_name), update (display_name) on public.profiles to authenticated;
grant insert (user_id,business_name,business_phone), update (business_name,business_phone,verification_status) on public.agents to authenticated;
grant insert (agent_id,siret,authorization_reference,authorization_type), update (siret,authorization_reference,authorization_type) on public.agent_verification_details to authenticated;
grant insert (agent_id,title,description,housing_type,city,postal_code,monthly_rent,security_deposit,agency_fee,bills_included,furnished,kitchen,proof_of_address,surface_m2,availability_date,availability_note,occupancy_review_required,status),
 update (title,description,housing_type,city,postal_code,monthly_rent,security_deposit,agency_fee,bills_included,furnished,kitchen,proof_of_address,surface_m2,availability_date,availability_note,occupancy_review_required,status)
 on public.properties to authenticated;
grant insert (property_id,exact_address), update (exact_address) on public.property_private_details to authenticated;
grant insert (property_id,storage_path,display_order), update (display_order), delete on public.property_photos to authenticated;
grant insert (user_id,property_id), delete on public.saved_properties to authenticated;
grant select,insert,update,delete on public.profiles, public.admin_memberships, public.agents, public.agent_verification_details, public.properties, public.property_private_details, public.property_photos, public.saved_properties to service_role;

create policy "profiles owner select" on public.profiles for select to authenticated using (id=(select auth.uid()));
create policy "profiles owner insert" on public.profiles for insert to authenticated with check (id=(select auth.uid()));
create policy "profiles owner update" on public.profiles for update to authenticated using (id=(select auth.uid())) with check(id=(select auth.uid()));

create policy "admin membership own select" on public.admin_memberships for select to authenticated using(user_id=(select auth.uid()));

create policy "agents verified public select" on public.agents for select to anon,authenticated using(verification_status='verified');
create policy "agents own or admin select" on public.agents for select to authenticated using(user_id=(select auth.uid()) or exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid())));
create policy "agents own pending insert" on public.agents for insert to authenticated with check(user_id=(select auth.uid()) and verification_status='pending');
create policy "agents edit unsigned application" on public.agents for update to authenticated using(user_id=(select auth.uid()) and verification_status in ('pending','rejected')) with check(user_id=(select auth.uid()) and verification_status='pending');
create policy "agents admin review" on public.agents for update to authenticated using(exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid())));

create policy "verification owner or admin select" on public.agent_verification_details for select to authenticated using(agent_id=(select auth.uid()) or exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid())));
create policy "verification owner insert" on public.agent_verification_details for insert to authenticated with check(agent_id=(select auth.uid()) and exists(select 1 from public.agents a where a.user_id=agent_id and a.verification_status in ('pending','rejected')));
create policy "verification owner update while pending" on public.agent_verification_details for update to authenticated using(agent_id=(select auth.uid()) and exists(select 1 from public.agents a where a.user_id=agent_id and a.verification_status in ('pending','rejected'))) with check(agent_id=(select auth.uid()) and exists(select 1 from public.agents a where a.user_id=agent_id and a.verification_status in ('pending','rejected')));

create policy "published verified properties public select" on public.properties for select to anon,authenticated using(status='published' and exists(select 1 from public.agents a where a.user_id=agent_id and a.verification_status='verified'));
create policy "properties owner or admin select" on public.properties for select to authenticated using(agent_id=(select auth.uid()) or exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid())));
create policy "verified agents submit property" on public.properties for insert to authenticated with check(agent_id=(select auth.uid()) and status in ('draft','pending') and exists(select 1 from public.agents a where a.user_id=agent_id and a.verification_status='verified'));
create policy "agent edits unapproved property" on public.properties for update to authenticated using(agent_id=(select auth.uid()) and status in ('draft','needs_changes','pending') and exists(select 1 from public.agents a where a.user_id=agent_id and a.verification_status='verified')) with check(agent_id=(select auth.uid()) and status in ('draft','pending','withdrawn') and exists(select 1 from public.agents a where a.user_id=agent_id and a.verification_status='verified'));
create policy "agent retires published property" on public.properties for update to authenticated using(agent_id=(select auth.uid()) and status='published') with check(agent_id=(select auth.uid()) and status in ('rented','withdrawn'));
create policy "admin property moderation" on public.properties for update to authenticated using(exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid()))) with check(exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid())) and (status <> 'published' or exists(select 1 from public.agents a where a.user_id=agent_id and a.verification_status='verified')));

create policy "address owner or admin select" on public.property_private_details for select to authenticated using(exists(select 1 from public.properties p where p.id=property_id and p.agent_id=(select auth.uid())) or exists(select 1 from public.admin_memberships a where a.user_id=(select auth.uid())));
create policy "address owner draft insert" on public.property_private_details for insert to authenticated with check(exists(select 1 from public.properties p where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','pending','needs_changes')));
create policy "address owner draft update" on public.property_private_details for update to authenticated using(exists(select 1 from public.properties p where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','pending','needs_changes'))) with check(exists(select 1 from public.properties p where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','pending','needs_changes')));

create policy "photos visible when property visible" on public.property_photos for select to anon,authenticated using(exists(select 1 from public.properties p where p.id=property_id));
create policy "photos owner draft insert" on public.property_photos for insert to authenticated with check(exists(select 1 from public.properties p where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','pending','needs_changes')) and storage_path like ((select auth.uid())::text || '/' || property_id::text || '/%'));
create policy "photos owner draft update" on public.property_photos for update to authenticated using(exists(select 1 from public.properties p where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','pending','needs_changes'))) with check(exists(select 1 from public.properties p where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','pending','needs_changes')));
create policy "photos owner draft delete" on public.property_photos for delete to authenticated using(exists(select 1 from public.properties p where p.id=property_id and p.agent_id=(select auth.uid()) and p.status in ('draft','pending','needs_changes')));

create policy "favorites own select" on public.saved_properties for select to authenticated using(user_id=(select auth.uid()));
create policy "favorites own insert" on public.saved_properties for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.properties p where p.id=property_id and p.status='published'));
create policy "favorites own delete" on public.saved_properties for delete to authenticated using(user_id=(select auth.uid()));

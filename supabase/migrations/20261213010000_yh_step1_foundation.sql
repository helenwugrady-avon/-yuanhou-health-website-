-- 第1步 底座 Step 1 foundation: shared IDs, consent, audit, backend permissions.
-- Additive: new tables/functions; existing rows are never deleted or rewritten.
-- Existing policies on public.entries are replaced by person/consent-based ones.
create schema if not exists yh_private;
revoke all on schema yh_private from public, anon;
grant usage on schema yh_private to authenticated;

create table if not exists public.yh_institutions (
  id text primary key, name text not null,
  kind text not null check (kind in ('platform','nursing_home','xiaoyuan','clinic','hospital')),
  is_sample boolean not null default true, created_at timestamptz not null default now());

create table if not exists public.yh_persons (
  id text primary key, display_name text not null,
  is_sample boolean not null default true, created_at timestamptz not null default now());

-- one person, many identities (main-site patient id, nursing-home resident id, ...)
create table if not exists public.yh_person_identities (
  id bigint generated always as identity primary key,
  person_id text not null references public.yh_persons(id),
  system text not null, external_id text not null,
  created_at timestamptz not null default now(),
  unique (person_id, system, external_id));
create index if not exists yh_pi_lookup on public.yh_person_identities (system, external_id);

-- login account (auth.users) is separate from the person
create table if not exists public.yh_accounts (
  user_id uuid primary key references auth.users(id),
  login text unique not null,
  role text not null check (role in ('lead','director','supervisor','auditor','manager','nurse','physician','care_aide','family','patient','staff_other')),
  display_name text not null,
  person_id text references public.yh_persons(id),
  created_at timestamptz not null default now());
create index if not exists yh_acc_person on public.yh_accounts (person_id);

create table if not exists public.yh_staff_memberships (
  id bigint generated always as identity primary key,
  user_id uuid not null references public.yh_accounts(user_id),
  institution_id text not null references public.yh_institutions(id),
  starts_on date not null default current_date, ends_on date,
  unique (user_id, institution_id));
create index if not exists yh_sm_inst on public.yh_staff_memberships (institution_id);

create table if not exists public.yh_service_relationships (
  id bigint generated always as identity primary key,
  person_id text not null references public.yh_persons(id),
  institution_id text not null references public.yh_institutions(id),
  relation text not null default 'client' check (relation in ('client','resident','member')),
  starts_on date not null default current_date, ends_on date,
  created_by uuid default auth.uid(), created_at timestamptz not null default now());
create index if not exists yh_sr_person on public.yh_service_relationships (person_id);
create index if not exists yh_sr_inst on public.yh_service_relationships (institution_id);

-- consent: who may open which room of whose record, until when; revocable, never deleted
create table if not exists public.yh_consents (
  id bigint generated always as identity primary key,
  person_id text not null references public.yh_persons(id),
  grantee_user_id uuid not null references public.yh_accounts(user_id),
  room text not null default 'all' check (room in ('all','summary','records','medications')),
  purpose text not null default '家属照护',
  granted_by uuid default auth.uid(), granted_at timestamptz not null default now(),
  expires_at timestamptz, revoked_at timestamptz, revoked_by uuid);
create index if not exists yh_c_grantee on public.yh_consents (grantee_user_id, person_id);
create index if not exists yh_c_person on public.yh_consents (person_id);

-- audit log: insert-only, written by the database itself
create table if not exists public.yh_audit_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  actor_user_id uuid, actor_role text, action text not null,
  table_name text, record_id text, person_id text, details jsonb);
create index if not exists yh_al_person on public.yh_audit_log (person_id, at desc);
create index if not exists yh_al_actor on public.yh_audit_log (actor_user_id, at desc);

-- ---------- helpers (security definer, in a non-exposed schema, always keyed on auth.uid()) ----------
create or replace function yh_private.my_role() returns text language sql stable security definer set search_path = '' as $$
  select role from public.yh_accounts where user_id = auth.uid() $$;

create or replace function yh_private.can_see_person(p_person text, p_room text default 'all') returns boolean
language sql stable security definer set search_path = '' as $$
  select auth.uid() is not null and (
    exists (select 1 from public.yh_accounts a where a.user_id = auth.uid() and a.person_id = p_person)
    or exists (select 1 from public.yh_accounts a
      join public.yh_staff_memberships m on m.user_id = a.user_id and (m.ends_on is null or m.ends_on >= current_date)
      join public.yh_service_relationships r on r.institution_id = m.institution_id and r.person_id = p_person
        and r.starts_on <= current_date and (r.ends_on is null or r.ends_on >= current_date)
      where a.user_id = auth.uid() and a.role not in ('family','patient'))
    or exists (select 1 from public.yh_consents c where c.grantee_user_id = auth.uid() and c.person_id = p_person
      and c.revoked_at is null and (c.expires_at is null or c.expires_at > now())
      and (c.room = 'all' or c.room = p_room)))
$$;

create or replace function yh_private.person_for_main(p_patient text) returns text
language sql stable security definer set search_path = '' as $$
  select person_id from public.yh_person_identities where system = 'main_site_patient' and external_id = p_patient limit 1 $$;

create or replace function yh_private.can_manage_person(p_person text) returns boolean
language sql stable security definer set search_path = '' as $$
  select yh_private.my_role() in ('lead','director','supervisor','manager') and yh_private.can_see_person(p_person) $$;

create or replace function yh_private.audit(p_action text, p_table text, p_record text, p_person text, p_details jsonb)
returns void language sql security definer set search_path = '' as $$
  insert into public.yh_audit_log (actor_user_id, actor_role, action, table_name, record_id, person_id, details)
  values (auth.uid(), yh_private.my_role(), p_action, p_table, p_record, p_person, p_details) $$;
revoke all on all functions in schema yh_private from public, anon;
grant execute on all functions in schema yh_private to authenticated;

-- ---------- RLS ----------
alter table public.yh_institutions enable row level security;
alter table public.yh_persons enable row level security;
alter table public.yh_person_identities enable row level security;
alter table public.yh_accounts enable row level security;
alter table public.yh_staff_memberships enable row level security;
alter table public.yh_service_relationships enable row level security;
alter table public.yh_consents enable row level security;
alter table public.yh_audit_log enable row level security;
revoke all on public.yh_institutions, public.yh_persons, public.yh_person_identities, public.yh_accounts,
  public.yh_staff_memberships, public.yh_service_relationships, public.yh_consents, public.yh_audit_log from anon;
grant select on public.yh_institutions, public.yh_persons, public.yh_person_identities, public.yh_accounts,
  public.yh_staff_memberships, public.yh_service_relationships, public.yh_consents, public.yh_audit_log to authenticated;
grant insert, update on public.yh_consents, public.yh_service_relationships to authenticated;

create policy yh_inst_read on public.yh_institutions for select to authenticated using (true);
create policy yh_person_read on public.yh_persons for select to authenticated using (yh_private.can_see_person(id, 'summary'));
create policy yh_pi_read on public.yh_person_identities for select to authenticated
  using (yh_private.my_role() not in ('family','patient') and yh_private.can_see_person(person_id));
create policy yh_acc_read on public.yh_accounts for select to authenticated
  using (user_id = (select auth.uid()) or yh_private.my_role() in ('lead','director','supervisor','auditor'));
create policy yh_sm_read on public.yh_staff_memberships for select to authenticated
  using (user_id = (select auth.uid()) or yh_private.my_role() in ('lead','director','supervisor','auditor'));
create policy yh_sr_read on public.yh_service_relationships for select to authenticated using (yh_private.can_see_person(person_id, 'summary'));
create policy yh_sr_ins on public.yh_service_relationships for insert to authenticated with check (yh_private.can_manage_person(person_id) and created_by = (select auth.uid()));
create policy yh_sr_upd on public.yh_service_relationships for update to authenticated using (yh_private.can_manage_person(person_id)) with check (yh_private.can_manage_person(person_id));
create policy yh_c_read on public.yh_consents for select to authenticated
  using (grantee_user_id = (select auth.uid()) or yh_private.can_manage_person(person_id)
         or exists (select 1 from public.yh_accounts a where a.user_id = (select auth.uid()) and a.person_id = yh_consents.person_id)
         or (yh_private.my_role() = 'auditor' and yh_private.can_see_person(person_id)));
create policy yh_c_ins on public.yh_consents for insert to authenticated
  with check (granted_by = (select auth.uid()) and (yh_private.can_manage_person(person_id)
    or exists (select 1 from public.yh_accounts a where a.user_id = (select auth.uid()) and a.person_id = yh_consents.person_id)));
create policy yh_c_upd on public.yh_consents for update to authenticated
  using (granted_by = (select auth.uid()) or yh_private.can_manage_person(person_id)
    or exists (select 1 from public.yh_accounts a where a.user_id = (select auth.uid()) and a.person_id = yh_consents.person_id))
  with check (true);
create policy yh_al_read on public.yh_audit_log for select to authenticated
  using (actor_user_id = (select auth.uid())
    or (yh_private.my_role() in ('auditor','director','lead','supervisor') and (person_id is null or yh_private.can_see_person(person_id)))
    or exists (select 1 from public.yh_accounts a where a.user_id = (select auth.uid()) and a.person_id = yh_audit_log.person_id));

-- consents: only revocation may change a row; history stays
create or replace function yh_private.consent_guard() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if old.revoked_at is not null then raise exception '授权已撤回，不能再改 (consent already revoked)'; end if;
  if new.person_id <> old.person_id or new.grantee_user_id <> old.grantee_user_id or new.room <> old.room
     or new.granted_at <> old.granted_at or new.granted_by is distinct from old.granted_by
     or new.expires_at is distinct from old.expires_at then
    raise exception '授权只能撤回，不能修改 (consent can only be revoked)'; end if;
  if new.revoked_at is not null then new.revoked_at := now(); new.revoked_by := auth.uid(); end if;
  return new; end $$;
create trigger yh_consent_guard before update on public.yh_consents for each row execute function yh_private.consent_guard();

create or replace function yh_private.audit_row() returns trigger language plpgsql security definer set search_path = '' as $$
declare r jsonb; p text;
begin
  r := to_jsonb(case when tg_op = 'DELETE' then old else new end);
  p := coalesce(r->>'person_id', case when r ? 'patient_id' then (select person_id from public.yh_person_identities where system='main_site_patient' and external_id = r->>'patient_id' limit 1) end);
  perform yh_private.audit(lower(tg_op), tg_table_name, r->>'id', p,
    case when tg_op = 'UPDATE' then jsonb_build_object('old', to_jsonb(old), 'new', to_jsonb(new)) else jsonb_build_object('row', r) end);
  return null; end $$;
create trigger yh_audit after insert or update or delete on public.yh_consents for each row execute function yh_private.audit_row();
create trigger yh_audit after insert or update or delete on public.yh_service_relationships for each row execute function yh_private.audit_row();

-- ---------- entries (main site): backend rules ----------
create or replace function yh_private.entries_guard() returns trigger language plpgsql security definer set search_path = '' as $$
declare rl text := yh_private.my_role(); nm text;
begin
  if new.kind in ('med','medication') and coalesce(rl,'') not in ('nurse','supervisor','physician') then
    raise exception '只有护士、护理主管、医生可以改药单 (only nurse, supervisor or physician may change medications)' using errcode = '42501'; end if;
  if tg_op = 'INSERT' then
    new.entered_by := auth.uid();                       -- 录入人 = the signed-in account, always
    select display_name || ' · ' || role into nm from public.yh_accounts where user_id = auth.uid();
    if nm is not null then new.entered_by_name := nm; end if;
  else
    new.entered_by := old.entered_by; new.entered_by_name := old.entered_by_name; new.created_at := old.created_at;
  end if;
  return new; end $$;
create trigger yh_entries_guard before insert or update on public.entries for each row execute function yh_private.entries_guard();
create trigger yh_audit after insert or update or delete on public.entries for each row execute function yh_private.audit_row();

drop policy if exists "entries: testers can read" on public.entries;
drop policy if exists "entries: testers can write" on public.entries;
drop policy if exists "entries: testers can update" on public.entries;
drop policy if exists "entries: testers can delete" on public.entries;
create policy yh_entries_read on public.entries for select to authenticated using (
  case when patient_id is null then coalesce(yh_private.my_role(),'') not in ('family','patient','')
       else yh_private.can_see_person(yh_private.person_for_main(patient_id), 'records') end
  or entered_by = (select auth.uid()));
create policy yh_entries_ins on public.entries for insert to authenticated with check (
  yh_private.my_role() is not null and
  (patient_id is null or yh_private.can_see_person(yh_private.person_for_main(patient_id), 'records')));
create policy yh_entries_upd on public.entries for update to authenticated
  using (entered_by = (select auth.uid())) with check (entered_by = (select auth.uid()));
create policy yh_entries_del on public.entries for delete to authenticated using (entered_by = (select auth.uid()));
revoke all on public.entries from anon;

-- ---------- RPCs for pages ----------
create or replace function public.yh_my_account() returns table (login text, role text, display_name text, person_id text, person_name text)
language sql stable security invoker set search_path = '' as $$
  select a.login, a.role, a.display_name, a.person_id, p.display_name from public.yh_accounts a
  left join public.yh_persons p on p.id = a.person_id where a.user_id = auth.uid() $$;

-- the person(s) this account may open as family (via active consent)
create or replace function public.yh_my_people() returns table (person_id text, display_name text, room text, expires_at timestamptz, main_site_patient text, lry_resident text)
language sql stable security invoker set search_path = '' as $$
  select c.person_id, p.display_name, c.room, c.expires_at,
    (select external_id from public.yh_person_identities i where i.person_id = c.person_id and i.system='main_site_patient' limit 1),
    (select external_id from public.yh_person_identities i where i.person_id = c.person_id and i.system='lry_resident' limit 1)
  from public.yh_consents c join public.yh_persons p on p.id = c.person_id
  where c.grantee_user_id = auth.uid() and c.revoked_at is null and (c.expires_at is null or c.expires_at > now()) $$;

-- open a room: checks access and writes the view into the audit log (allowed or refused)
create or replace function public.yh_open_room(p_person text, p_room text default 'summary') returns boolean
language plpgsql security definer set search_path = '' as $$
declare ok boolean;
begin
  if auth.uid() is null then return false; end if;
  ok := yh_private.can_see_person(p_person, p_room);
  perform yh_private.audit(case when ok then 'view' else 'view_refused' end, 'room', p_room, p_person, null);
  return ok; end $$;
revoke all on function public.yh_open_room(text, text) from public, anon;
grant execute on function public.yh_open_room(text, text), public.yh_my_account(), public.yh_my_people() to authenticated;

-- identity conflicts: the same outside identity attached to more than one person
create or replace view public.yh_identity_conflicts with (security_invoker = true) as
  select system, external_id, array_agg(distinct person_id order by person_id) as person_ids, count(distinct person_id) as n
  from public.yh_person_identities group by system, external_id having count(distinct person_id) > 1;
revoke all on public.yh_identity_conflicts from anon;
grant select on public.yh_identity_conflicts to authenticated;

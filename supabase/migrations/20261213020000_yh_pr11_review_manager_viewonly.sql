-- PR #11 复审修正 · 健康管理师只看不改
-- Fix after Duet's review of PR #11: the health manager (健康管理师, role 'manager') is VIEW-ONLY (Helen's rule).
-- Before: yh_private.can_manage_person() included 'manager', so the health manager could grant/revoke
-- consents (yh_consents) and add/change service relationships (yh_service_relationships) in the database.
-- After:  only 'lead', 'director', 'supervisor' may manage consents and service relationships.
-- The health manager keeps reading the consents of people they can already see (new read-only helper).
-- No rows are inserted, changed or deleted. Login layout and the 6 kept test rows are untouched.

-- 1) write permission: manager removed
create or replace function yh_private.can_manage_person(p_person text) returns boolean
language sql stable security definer set search_path = '' as $$
  select yh_private.my_role() in ('lead','director','supervisor') and yh_private.can_see_person(p_person) $$;

-- 2) read-only helper for the consent list: the managers above, plus the health manager (view only)
create or replace function yh_private.can_view_consents(p_person text) returns boolean
language sql stable security definer set search_path = '' as $$
  select (yh_private.my_role() in ('lead','director','supervisor','manager') and yh_private.can_see_person(p_person)) $$;
revoke all on function yh_private.can_manage_person(text), yh_private.can_view_consents(text) from public, anon;
grant execute on function yh_private.can_manage_person(text), yh_private.can_view_consents(text) to authenticated;

-- 3) consent read policy uses the read-only helper; insert/update policies keep can_manage_person (now without manager)
drop policy if exists yh_c_read on public.yh_consents;
create policy yh_c_read on public.yh_consents for select to authenticated
  using (grantee_user_id = (select auth.uid()) or yh_private.can_view_consents(person_id)
         or exists (select 1 from public.yh_accounts a where a.user_id = (select auth.uid()) and a.person_id = yh_consents.person_id)
         or (yh_private.my_role() = 'auditor' and yh_private.can_see_person(person_id)));

-- 4) extra guard: a consent the health manager granted earlier (granted_by = manager) could still be
--    revoked through the "granted_by = me" branch. Block every consent/service-relationship write by 'manager'.
drop policy if exists yh_manager_readonly_ins on public.yh_consents;
create policy yh_manager_readonly_ins on public.yh_consents as restrictive for insert to authenticated
  with check (coalesce(yh_private.my_role(),'') <> 'manager');
drop policy if exists yh_manager_readonly_upd on public.yh_consents;
create policy yh_manager_readonly_upd on public.yh_consents as restrictive for update to authenticated
  using (coalesce(yh_private.my_role(),'') <> 'manager') with check (coalesce(yh_private.my_role(),'') <> 'manager');
drop policy if exists yh_manager_readonly_ins on public.yh_service_relationships;
create policy yh_manager_readonly_ins on public.yh_service_relationships as restrictive for insert to authenticated
  with check (coalesce(yh_private.my_role(),'') <> 'manager');
drop policy if exists yh_manager_readonly_upd on public.yh_service_relationships;
create policy yh_manager_readonly_upd on public.yh_service_relationships as restrictive for update to authenticated
  using (coalesce(yh_private.my_role(),'') <> 'manager') with check (coalesce(yh_private.my_role(),'') <> 'manager');

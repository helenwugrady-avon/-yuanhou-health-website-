-- 第1步 补丁 Step 1 fix-ups found by the negative tests.
-- yh_my_people: a family account may see its own linked person's page ids (main site / nursing home), nothing else.
create or replace function public.yh_my_people() returns table (person_id text, display_name text, room text, expires_at timestamptz, main_site_patient text, lry_resident text)
language sql stable security definer set search_path = '' as $$
  select c.person_id, p.display_name, c.room, c.expires_at,
    (select external_id from public.yh_person_identities i where i.person_id = c.person_id and i.system='main_site_patient' limit 1),
    (select external_id from public.yh_person_identities i where i.person_id = c.person_id and i.system='lry_resident' limit 1)
  from public.yh_consents c join public.yh_persons p on p.id = c.person_id
  where auth.uid() is not null and c.grantee_user_id = auth.uid() and c.revoked_at is null and (c.expires_at is null or c.expires_at > now())
  union
  select a.person_id, p.display_name, 'all', null,
    (select external_id from public.yh_person_identities i where i.person_id = a.person_id and i.system='main_site_patient' limit 1),
    (select external_id from public.yh_person_identities i where i.person_id = a.person_id and i.system='lry_resident' limit 1)
  from public.yh_accounts a join public.yh_persons p on p.id = a.person_id where a.user_id = auth.uid() $$;
revoke all on function public.yh_my_people() from public, anon;
grant execute on function public.yh_my_people() to authenticated;

-- identity conflicts across all institutions, for platform lead and auditors only (the check itself is logged)
create or replace function public.yh_find_identity_conflicts() returns table (system text, external_id text, person_ids text[], n bigint)
language plpgsql stable security definer set search_path = '' as $$
begin
  if coalesce(yh_private.my_role(),'') not in ('lead','auditor') then return; end if;
  return query select i.system, i.external_id, array_agg(distinct i.person_id order by i.person_id), count(distinct i.person_id)
    from public.yh_person_identities i group by i.system, i.external_id having count(distinct i.person_id) > 1;
end $$;
revoke all on function public.yh_find_identity_conflicts() from public, anon;
grant execute on function public.yh_find_identity_conflicts() to authenticated;

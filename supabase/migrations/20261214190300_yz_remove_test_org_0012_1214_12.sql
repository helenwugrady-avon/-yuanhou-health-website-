-- yz_remove_test_org_0012_1214_12
-- Helen said "remove" (Dec 14, 2026, 1:55 PM ET): take the tester organisation ORG-0012 out of the TEST project.
-- It was made by a test run of new-organisation sign-up (yz_register_org). Nothing else points at it.
-- Checked before removal: no people, services, entries, consents, media, meds, matches, health records or assessments at site INS-0018.
-- Removed, and only these (5 rows):
--   yz_staff_roles   343bed22-fef2-4212-b5f7-d5cf9d0e3605  (neworg 站长 at INS-0018)
--   yz_org_admins    e9ad0107-299b-40cb-8bdc-b64f25caf2c0  (neworg admin of ORG-0012)
--   yz_sites         INS-0018  示例·测机构9058店
--   yh_institutions  INS-0018
--   yz_orgs          ORG-0012  示例·测机构9058
-- The test login neworg@test.yuanhou.local and its account are kept. Audit-log rows are kept.

do $$
begin
  if exists (select 1 from public.yz_people where institution_id = 'INS-0018')
     or exists (select 1 from public.yz_services where site_id = 'INS-0018')
     or exists (select 1 from public.yz_entries where institution_id = 'INS-0018')
     or exists (select 1 from public.yz_consents where site_id = 'INS-0018')
     or exists (select 1 from public.yz_media where institution_id = 'INS-0018') then
    raise exception 'ORG-0012 site INS-0018 is in use; nothing removed';
  end if;
  delete from public.yz_staff_roles where id = '343bed22-fef2-4212-b5f7-d5cf9d0e3605' and site_id = 'INS-0018';
  delete from public.yz_org_admins where id = 'e9ad0107-299b-40cb-8bdc-b64f25caf2c0' and org_id = 'ORG-0012';
  delete from public.yz_sites where site_id = 'INS-0018' and org_id = 'ORG-0012';
  delete from public.yh_institutions where id = 'INS-0018' and is_sample;
  delete from public.yz_orgs where org_id = 'ORG-0012' and not is_seed;
end $$;

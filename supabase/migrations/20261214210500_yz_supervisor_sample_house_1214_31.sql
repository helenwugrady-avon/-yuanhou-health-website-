-- yz_supervisor_sample_house_1214_31
-- Round 4 (2026-12-14): 护理主管 supervisor had no house on test/pc. Add a sample assignment as 护理主管
-- at 德善居（德阳店）INS-0002. Nothing is removed. TEST project only.
insert into public.yz_staff_roles(user_id, site_id, house_role, work_type, starts_on, data, is_seed)
select u.id, 'INS-0002', 'supervisor', 'full_time', current_date, '{"note":"round4 sample house for 护理主管"}'::jsonb, false
  from auth.users u where u.email='supervisor@test.yuanhou.local'
  and not exists (select 1 from public.yz_staff_roles r where r.user_id=u.id and r.deleted_at is null);

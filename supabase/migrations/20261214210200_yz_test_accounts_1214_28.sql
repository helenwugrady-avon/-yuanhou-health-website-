-- yz_test_accounts_1214_28
-- Round 4 (2026-12-14), found while writing the user manuals.
-- 1) family3 (示例家属丙) becomes a proper family test account: 示例·老伴 (YH-000134), 方示范's 配偶 (other family, not 子女).
--    family3 gets its own page (self on 示例·老伴) and family access to 方示范 YH-000001. Nothing is removed.
-- 2) 前台 clerk: its earlier house assignments were closed (deleted_at set) on Dec 14. A new 前台 (admin) assignment
--    at 示例驿站 INS-0004 is added. The closed rows stay as they are.
-- No records are deleted. TEST project only.

insert into public.yz_access(person_id, user_id, kind)
select '4a000005-0000-4000-8000-000000000013', u.id, 'self' from auth.users u where u.email='family3@test.yuanhou.local'
  and not exists (select 1 from public.yz_access a where a.user_id=u.id and a.person_id='4a000005-0000-4000-8000-000000000013');

insert into public.yz_access(person_id, user_id, kind)
select '4a000004-0000-4000-8000-000000000001', u.id, 'family' from auth.users u where u.email='family3@test.yuanhou.local'
  and not exists (select 1 from public.yz_access a where a.user_id=u.id and a.person_id='4a000004-0000-4000-8000-000000000001');


insert into public.yz_staff_roles(user_id, site_id, house_role, work_type, starts_on, data, is_seed)
select u.id, 'INS-0004', 'admin', 'full_time', current_date, '{"note":"round4 sample house for 前台"}'::jsonb, false
  from auth.users u where u.email='clerk@test.yuanhou.local'
  and not exists (select 1 from public.yz_staff_roles r where r.user_id=u.id and r.deleted_at is null);

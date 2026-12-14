-- yz_laorenyuan_shared_people_1214_10
-- 养老院版 (test/laorenyuan) residents become the SAME person records the rest of the test site uses.
-- TEST project only. Additive: no deletes, no merges (方示范 duplicate YH-000001 is left alone).
-- Rule: one person record. lry_residents.patient_ref now holds yz_people.id (uuid as text).

do $$
declare
  rec record;
  pid uuid;
  no_ bigint;
begin
  -- Three residents had no person record anywhere else. Give each ONE new person record (fictional).
  for rec in select * from (values
      ('4a000002-0000-4000-8000-000000000002'::uuid, '示例·张爷爷', 'm', 1940),
      ('4a000002-0000-4000-8000-000000000003'::uuid, '示例·王奶奶', 'f', 1947),
      ('4a000002-0000-4000-8000-000000000004'::uuid, '示例·钱爷爷', 'm', 1942)
    ) as v(id, nm, sx, byear)
  loop
    if not exists (select 1 from public.yz_people where id = rec.id) then
      no_ := nextval('yz_person_seq');
      insert into public.yz_people (id, person_no, institution_id, display_name, sex, birth_year,
                                    reg_mode, owner_kind, is_seed, extra)
      values (rec.id, no_, 'INS-0002', rec.nm, rec.sx, rec.byear,
              'staff', 'house', true, '{"note":"示例，养老院版老人，同一个人记录"}'::jsonb);
    end if;
  end loop;
end $$;

-- Every resident is served by 德善居（德阳店） (INS-0002). Add a current 养老院 service where the person has none there yet.
insert into public.yz_services (person_id, site_id, service_type, starts_on, status, is_seed, data)
select p.id, 'INS-0002', '养老院', date '2026-12-11', 'current', true,
       '{"via":"sample","note":"示例：养老院版老人，和其他房子是同一个人"}'::jsonb
from public.yz_people p
where p.id in (
  '4a000002-0000-4000-8000-000000000002', '4a000002-0000-4000-8000-000000000003', '4a000002-0000-4000-8000-000000000004',
  '4a000003-0000-4000-8000-000000000001', '4a000006-0000-4000-8000-000000000001', '4a000007-0000-4000-8000-000000000001')
  and p.deleted_at is null
  and not exists (select 1 from public.yz_services s
                  where s.person_id = p.id and s.site_id = 'INS-0002' and s.status = 'current' and s.deleted_at is null);

-- 方示范 (YH-000131) is already served by INS-0002 (service 5e000000-...02). Add her as the 8th resident.
insert into public.lry_residents (id, patient_ref, name, bed, age, level, patrol, risk_level, card, diet, med_note,
                                  baseline, baseline_at, admitted_on, caregiver_id, nurse_id, family_staff_id)
values ('r8', '4a000005-0000-4000-8000-000000000010', '方示范', '218', 80, '未评估', '待评估后确定', '黄', '未评', '普通饮食', '',
        false, '', '2026-01-05（示例）', 'cg1', 'n1', null)
on conflict (id) do nothing;

-- Link all residents to the shared person (name and age follow the person record).
update public.lry_residents l
set patient_ref = m.pid,
    name = p.display_name,
    age = case when p.birth_year is null then l.age else 2026 - p.birth_year end,
    updated_at = now()
from (values
  ('r1', '4a000002-0000-4000-8000-000000000002'),
  ('r2', '4a000002-0000-4000-8000-000000000001'),
  ('r3', '4a000002-0000-4000-8000-000000000003'),
  ('r4', '4a000006-0000-4000-8000-000000000001'),
  ('r5', '4a000003-0000-4000-8000-000000000001'),
  ('r6', '4a000002-0000-4000-8000-000000000004'),
  ('r7', '4a000007-0000-4000-8000-000000000001'),
  ('r8', '4a000005-0000-4000-8000-000000000010')
) as m(rid, pid)
join public.yz_people p on p.id = m.pid::uuid
where l.id = m.rid and (l.patient_ref is distinct from m.pid);

-- The 养老院 page has no login, so it reads only this narrow view: resident -> person id, 编号, name (fictional sample people only).
create or replace view public.lry_resident_person with (security_invoker = off) as
select l.id as resident_id, p.id as person_id, p.yh_no, p.display_name
from public.lry_residents l
join public.yz_people p on p.id::text = l.patient_ref
where p.is_seed and p.deleted_at is null;
grant select on public.lry_resident_person to anon, authenticated;

-- yz_sun_nainai_three_houses_1214_14
-- 示例·孙奶奶 (YH-000375) can be tested in all three service houses: 健康驿站 (INS-0004), 社区养老小院 (INS-0003), 养老院 (INS-0002).
-- TEST project only. Additive: one new service (驿站), one consent per house. Her 小院 service and 养老院 service (migration 1214_10) are kept.
-- Sample data: the consent is given by 本人 (示例). Staff still cannot read her family contacts, album or stories (not in the consented items).

insert into public.yz_services (person_id, site_id, service_type, starts_on, status, is_seed, data)
select '4a000003-0000-4000-8000-000000000001', 'INS-0004', '健康驿站', date '2026-12-01', 'current', true,
       '{"via":"sample","note":"示例：孙奶奶同时是驿站、小院、养老院的客户"}'::jsonb
where not exists (select 1 from public.yz_services s
                  where s.person_id = '4a000003-0000-4000-8000-000000000001' and s.site_id = 'INS-0004'
                    and s.status = 'current' and s.deleted_at is null);

insert into public.yz_consents (person_id, site_id, consenter_person_id, consenter_relation, items, expiry_kind, granted_at, is_seed, data)
select '4a000003-0000-4000-8000-000000000001', v.site, '4a000003-0000-4000-8000-000000000001', '本人',
       array['profile','prior_records'], 'service_end_plus_3m', now(), true,
       '{"note":"示例·本人同意，三座房子共用同一份记录","sample":true}'::jsonb
from (values ('INS-0004'), ('INS-0003'), ('INS-0002')) as v(site)
where not exists (select 1 from public.yz_consents c
                  where c.person_id = '4a000003-0000-4000-8000-000000000001' and c.site_id = v.site and c.revoked_at is null);

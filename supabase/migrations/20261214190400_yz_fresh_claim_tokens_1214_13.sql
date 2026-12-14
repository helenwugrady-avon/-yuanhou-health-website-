-- yz_fresh_claim_tokens_1214_13
-- Five fresh one-time claim codes for the "claim my record" test (old code YZ-DEMO-XY01 is used up).
-- TEST project only. Additive: five new rows in yz_claims, same mechanism as YZ-DEMO-CLAIM / YZ-DEMO-DY01. Nothing is reset or overwritten.
-- A claim needs the code AND the person's birth year; only a 家人 or 本人 login (family1, family2, patient) can claim.
--   YZ-DEMO-ZY01  示例·赵爷爷  YH-000136  born 1938  (德善居·绵阳店, also a 养老院 resident)
--   YZ-DEMO-ZN01  示例·周奶奶  YH-000489  born 1942  (示例安康驿站·旌阳店, also a 养老院 resident)
--   YZ-DEMO-WY01  示例·吴爷爷  YH-000490  born 1945  (示例安康驿站·旌阳店)
--   YZ-DEMO-P001  示例客户 P001 YH-000002 born 1984  (示例驿站)
--   YZ-DEMO-ZY02  示例·周爷爷  YH-000376  born 1941  (示例小院; family1 cannot claim here because family1 already owns 孙奶奶 at 小院)

insert into public.yz_claims (person_id, token, is_seed)
select p.id, v.tok, true
from (values
  ('4a000006-0000-4000-8000-000000000001'::uuid, 'YZ-DEMO-ZY01'),
  ('4a000007-0000-4000-8000-000000000001'::uuid, 'YZ-DEMO-ZN01'),
  ('4a000007-0000-4000-8000-000000000002'::uuid, 'YZ-DEMO-WY01'),
  ('4a000004-0000-4000-8000-000000000002'::uuid, 'YZ-DEMO-P001'),
  ('4a000003-0000-4000-8000-000000000002'::uuid, 'YZ-DEMO-ZY02')
) as v(pid, tok)
join public.yz_people p on p.id = v.pid and p.deleted_at is null and p.claimed_by is null
where not exists (select 1 from public.yz_claims c where c.person_id = p.id);

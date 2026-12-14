-- yz_reset_sun_nainai_claim_1214_21
-- Helen 2026-12-14 15:03 ET: reset family1's claim of 示例·孙奶奶 (YH-000375) so family1 is linked as family, not 本人,
-- and issue a fresh one-time claim code YZ-DEMO-XY02 (birth year 1945, as before).
-- Changes (no row deleted):
--   yz_access: family1's link to 孙奶奶 goes from kind 'self' to kind 'family'.
--   yz_people: 孙奶奶 goes back to unclaimed (claimed_by null, owner_kind 'house', owner_id null), as staff-registered people are before a claim.
--   yz_claims: 孙奶奶 has one claim row (primary key person_id); its used code YZ-DEMO-XY01 is replaced by YZ-DEMO-XY02 and marked unused.
-- TEST project only.
do $$
declare sun uuid := '4a000003-0000-4000-8000-000000000001'; f1 uuid := '56e5c49d-600d-4942-9312-342609132b44';
begin
  update public.yz_access set kind='family' where person_id=sun and user_id=f1 and kind='self';
  update public.yz_people set claimed_by=null, owner_kind='house', owner_id=null,
    extra = jsonb_set(coalesce(extra,'{}'::jsonb), '{note}', to_jsonb('示例，认领口令 YZ-DEMO-XY02，出生年 1945'::text))
  where id=sun and claimed_by=f1;
  update public.yz_claims set token='YZ-DEMO-XY02', claimed_by=null, claimed_at=null where person_id=sun;
  insert into public.yz_claims(person_id, token, is_seed) select sun, 'YZ-DEMO-XY02', true
  where not exists (select 1 from public.yz_claims where person_id=sun);
end $$;

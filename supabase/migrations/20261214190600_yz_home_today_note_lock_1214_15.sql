-- yz_home_today_note_lock_1214_15
-- Helen, 2026-12-14 2:23 PM ET: "Yes lock it".
-- 我的家 / 家脉 "quick" today notes (yz_entries at INS-0005, kind 'quick', written by the 我的家 今日记录 box)
-- can be read only by the patient and the family members linked to that person (owner or yz_access).
-- House staff (nurse, director, care_aide, ...) could read them through the existing "serving house read" policy.
-- The web team keeps the audit read it already has ("yz_entries: webteam read all").
-- TEST project only. No rows are changed or deleted: this only adds restrictive policies on yz_entries.
-- Restrictive policies are ANDed with the existing permissive ones, so every other entry keeps its current rules.

drop policy if exists "yz_entries: home today notes home only (read)" on public.yz_entries;
create policy "yz_entries: home today notes home only (read)"
  on public.yz_entries as restrictive for select to authenticated
  using (
    not (institution_id = 'INS-0005' and kind = 'quick')
    or (person_id is not null and yz_private.has_home_access(person_id))
    or yz_private.is_webteam()
  );

drop policy if exists "yz_entries: home today notes home only (change)" on public.yz_entries;
create policy "yz_entries: home today notes home only (change)"
  on public.yz_entries as restrictive for update to authenticated
  using (
    not (institution_id = 'INS-0005' and kind = 'quick')
    or (person_id is not null and yz_private.has_home_access(person_id))
  )
  with check (
    not (institution_id = 'INS-0005' and kind = 'quick')
    or (person_id is not null and yz_private.has_home_access(person_id))
  );

drop policy if exists "yz_entries: home today notes home only (delete)" on public.yz_entries;
create policy "yz_entries: home today notes home only (delete)"
  on public.yz_entries as restrictive for delete to authenticated
  using (
    not (institution_id = 'INS-0005' and kind = 'quick')
    or (person_id is not null and yz_private.has_home_access(person_id))
  );

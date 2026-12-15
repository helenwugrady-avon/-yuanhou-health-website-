-- Round 7 / 39: 总负责人只看总数，不看姓名、记录和剂量（Helen 12月14日 18:48 第 4 条）
-- 只限制「只是总负责人、不是任何房子员工、也不是本人或家人」的账号。总数仍由 yz_all_houses 和 yz_org_summary 算出。
create or replace function yz_private.totals_only_lead() returns boolean
language sql stable security definer set search_path to '' as $$
  select (select auth.uid()) is not null
    and exists (select 1 from public.yz_org_admins a where a.user_id=(select auth.uid()) and a.deleted_at is null)
    and not exists (select 1 from public.yz_staff_roles r where r.user_id=(select auth.uid()) and r.deleted_at is null
        and r.starts_on<=current_date and (r.ends_on is null or r.ends_on>=current_date))
    and not exists (select 1 from public.yz_access a where a.user_id=(select auth.uid()))
$$;

drop policy if exists "yz_people: lead sees totals only" on public.yz_people;
create policy "yz_people: lead sees totals only" on public.yz_people as restrictive for select to authenticated
  using (not yz_private.totals_only_lead());
drop policy if exists "yz_meds: lead sees totals only" on public.yz_meds;
create policy "yz_meds: lead sees totals only" on public.yz_meds as restrictive for select to authenticated
  using (not yz_private.totals_only_lead());
drop policy if exists "yz_health_records: lead sees totals only" on public.yz_health_records;
create policy "yz_health_records: lead sees totals only" on public.yz_health_records as restrictive for select to authenticated
  using (not yz_private.totals_only_lead());
drop policy if exists "yz_entries: lead sees totals only" on public.yz_entries;
create policy "yz_entries: lead sees totals only" on public.yz_entries as restrictive for select to authenticated
  using (person_id is null or not yz_private.totals_only_lead());
drop policy if exists "yz_media: lead sees totals only" on public.yz_media;
create policy "yz_media: lead sees totals only" on public.yz_media as restrictive for select to authenticated
  using (person_id is null or not yz_private.totals_only_lead());
drop policy if exists "yz_assessment_results: lead sees totals only" on public.yz_assessment_results;
create policy "yz_assessment_results: lead sees totals only" on public.yz_assessment_results as restrictive for select to authenticated
  using (not yz_private.totals_only_lead());
drop policy if exists "yz_care_items: lead sees totals only" on public.yz_care_items;
create policy "yz_care_items: lead sees totals only" on public.yz_care_items as restrictive for select to authenticated
  using (not yz_private.totals_only_lead());
drop policy if exists "yz_services: lead sees totals only" on public.yz_services;
create policy "yz_services: lead sees totals only" on public.yz_services as restrictive for select to authenticated
  using (not yz_private.totals_only_lead());

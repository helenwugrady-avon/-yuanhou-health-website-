-- yz_merge_fang_shifan_1214_18
-- Helen 2026-12-14 15:03 ET: merge the two 方示范 records YH-000001 and YH-000131 into one, non-destructively.
-- Primary = YH-000001 (id 4a000004-0000-4000-8000-000000000001, 驿站 INS-0004): it has more links
--   (about 98 rows across entries, media, health records, legacy map, access ... vs about 47 for YH-000131).
-- Every link of YH-000131 (4a000005-0000-4000-8000-000000000010) is repointed to the primary.
-- The YH-000131 row is kept and marked merged_into = primary; it is hidden from every list (restrictive read policy + list functions).
-- No row is deleted. Where a link cannot be repointed because the primary already has the same link
-- (same login's access, same family link), the old link row stays on the kept merged row and is copied to the primary if missing.
-- TEST project only. Fictional sample data.

alter table public.yz_people add column if not exists merged_into uuid references public.yz_people(id);
alter table public.yz_people add column if not exists merged_at timestamptz;
create index if not exists yz_people_merged_into_idx on public.yz_people(merged_into) where merged_into is not null;

-- log of every repointed link, so the merge can be traced (and undone by hand if ever needed)
create table if not exists public.yz_merge_log (
  id bigserial primary key,
  merged_id uuid not null,
  primary_id uuid not null,
  table_name text not null,
  column_name text not null,
  row_key text,
  note text,
  at timestamptz not null default now()
);
alter table public.yz_merge_log enable row level security;
revoke all on public.yz_merge_log from anon, authenticated;
grant select on public.yz_merge_log to authenticated;
drop policy if exists "yz_merge_log: webteam read" on public.yz_merge_log;
create policy "yz_merge_log: webteam read" on public.yz_merge_log for select to authenticated using (yz_private.is_webteam());

do $$
declare
  prim uuid := '4a000004-0000-4000-8000-000000000001';
  sec  uuid := '4a000005-0000-4000-8000-000000000010';
  n int;
begin
  if not exists (select 1 from public.yz_people where id=prim and deleted_at is null)
     or not exists (select 1 from public.yz_people where id=sec and deleted_at is null) then
    raise notice 'fang records not found, skip'; return;
  end if;
  if exists (select 1 from public.yz_people where id=sec and merged_into is not null) then
    raise notice 'already merged, skip'; return;
  end if;

  -- access: copy links the primary lacks; keep the secondary's rows (cannot move a duplicate key)
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note)
  select sec, prim, 'yz_access', 'person_id', a.user_id::text || ':' || a.kind,
         case when exists (select 1 from public.yz_access b where b.person_id=prim and b.user_id=a.user_id) then 'kept on merged row (primary already linked)' else 'copied to primary' end
  from public.yz_access a where a.person_id=sec;
  insert into public.yz_access(person_id, user_id, kind, is_seed)
  select prim, a.user_id, a.kind, a.is_seed from public.yz_access a
  where a.person_id=sec and not exists (select 1 from public.yz_access b where b.person_id=prim and b.user_id=a.user_id);

  -- family links (person side)
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note)
  select sec, prim, 'yz_family_links', 'person_id', l.id::text, 'repointed' from public.yz_family_links l
  where l.person_id=sec and not (l.deleted_at is null and exists (select 1 from public.yz_family_links m where m.person_id=prim and m.relative_id=l.relative_id and m.deleted_at is null));
  update public.yz_family_links l set person_id=prim
  where l.person_id=sec and not (l.deleted_at is null and exists (select 1 from public.yz_family_links m where m.person_id=prim and m.relative_id=l.relative_id and m.deleted_at is null));
  -- family links (relative side); skip links that would point a person at itself
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note)
  select sec, prim, 'yz_family_links', 'relative_id', l.id::text, 'repointed' from public.yz_family_links l
  where l.relative_id=sec and l.person_id<>prim and not (l.deleted_at is null and exists (select 1 from public.yz_family_links m where m.relative_id=prim and m.person_id=l.person_id and m.deleted_at is null));
  update public.yz_family_links l set relative_id=prim
  where l.relative_id=sec and l.person_id<>prim and not (l.deleted_at is null and exists (select 1 from public.yz_family_links m where m.relative_id=prim and m.person_id=l.person_id and m.deleted_at is null));

  -- services: a current service at a house where the primary already has a current one cannot move (unique); keep it on the merged row
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note)
  select sec, prim, 'yz_services', 'person_id', s.id::text,
    case when s.status='current' and s.deleted_at is null and exists (select 1 from public.yz_services t where t.person_id=prim and t.site_id=s.site_id and t.status='current' and t.deleted_at is null)
         then 'kept on merged row (primary already served there)' else 'repointed' end
  from public.yz_services s where s.person_id=sec;
  update public.yz_services s set person_id=prim
  where s.person_id=sec and not (s.status='current' and s.deleted_at is null and exists (select 1 from public.yz_services t where t.person_id=prim and t.site_id=s.site_id and t.status='current' and t.deleted_at is null));

  -- plain repoints
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_entries', 'person_id', id::text, 'repointed' from public.yz_entries where person_id=sec;
  update public.yz_entries set person_id=prim where person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_media', 'person_id', id::text, 'repointed' from public.yz_media where person_id=sec;
  -- yz_media_check ties storage_path to institution_id/person_id: move the path to the primary's house and id.
  -- (the only such row, 体检报告 a5100000-…04, has no stored file yet; migration 22 adds the sample file at the new path)
  update public.yz_media m set person_id=prim,
    storage_path=(select institution_id from public.yz_people where id=prim) || '/person/' || prim::text || '/' || regexp_replace(m.storage_path, '^.*/', ''),
    institution_id=(select institution_id from public.yz_people where id=prim)
  where m.person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_meds', 'person_id', id::text, 'repointed' from public.yz_meds where person_id=sec;
  update public.yz_meds set person_id=prim where person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_care_items', 'person_id', id::text, 'repointed' from public.yz_care_items where person_id=sec;
  update public.yz_care_items set person_id=prim where person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_health_records', 'person_id', id::text, 'repointed' from public.yz_health_records where person_id=sec;
  update public.yz_health_records set person_id=prim where person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_assessment_results', 'person_id', id::text, 'repointed' from public.yz_assessment_results where person_id=sec;
  update public.yz_assessment_results set person_id=prim where person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_consents', 'person_id', id::text, 'repointed' from public.yz_consents where person_id=sec;
  update public.yz_consents set person_id=prim where person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_consents', 'consenter_person_id', id::text, 'repointed' from public.yz_consents where consenter_person_id=sec;
  update public.yz_consents set consenter_person_id=prim where consenter_person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_consent_requests', 'person_id', id::text, 'repointed' from public.yz_consent_requests where person_id=sec;
  update public.yz_consent_requests set person_id=prim where person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_consent_contacts', 'contact_person_id', id::text, 'repointed' from public.yz_consent_contacts where contact_person_id=sec;
  update public.yz_consent_contacts set contact_person_id=prim where contact_person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_family_stories', 'person_id', id::text, 'repointed' from public.yz_family_stories where person_id=sec;
  update public.yz_family_stories set person_id=prim where person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_family_media', 'person_id', id::text, 'repointed' from public.yz_family_media where person_id=sec;
  update public.yz_family_media set person_id=prim where person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_resource_sends', 'person_id', id::text, 'repointed' from public.yz_resource_sends where person_id=sec;
  update public.yz_resource_sends set person_id=prim where person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_claims', 'person_id', person_id::text, 'repointed' from public.yz_claims where person_id=sec and not exists (select 1 from public.yz_claims c2 where c2.person_id=prim);
  update public.yz_claims set person_id=prim where person_id=sec and not exists (select 1 from public.yz_claims c2 where c2.person_id=prim);
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_health_legacy_map', 'yz_person_id', id::text, 'repointed' from public.yz_health_legacy_map where yz_person_id=sec;
  update public.yz_health_legacy_map set yz_person_id=prim where yz_person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_patient_matches', 'person_id', person_id::text, 'repointed' from public.yz_patient_matches where person_id=sec;
  update public.yz_patient_matches set person_id=prim where person_id=sec;
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_share_settings', 'owner_person_id', id::text, 'repointed' from public.yz_share_settings s where owner_person_id=sec
    and not (s.deleted_at is null and exists (select 1 from public.yz_share_settings t where t.owner_person_id=prim and t.viewer_person_id=s.viewer_person_id and t.deleted_at is null));
  update public.yz_share_settings s set owner_person_id=prim where owner_person_id=sec
    and not (s.deleted_at is null and exists (select 1 from public.yz_share_settings t where t.owner_person_id=prim and t.viewer_person_id=s.viewer_person_id and t.deleted_at is null));
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'yz_share_settings', 'viewer_person_id', id::text, 'repointed' from public.yz_share_settings s where viewer_person_id=sec
    and not (s.deleted_at is null and exists (select 1 from public.yz_share_settings t where t.viewer_person_id=prim and t.owner_person_id=s.owner_person_id and t.deleted_at is null));
  update public.yz_share_settings s set viewer_person_id=prim where viewer_person_id=sec
    and not (s.deleted_at is null and exists (select 1 from public.yz_share_settings t where t.viewer_person_id=prim and t.owner_person_id=s.owner_person_id and t.deleted_at is null));
  -- 养老院版 resident map (view lry_resident_person): point the resident at the primary record
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'lry_resident_person', 'person_id', resident_id::text, 'repointed' from public.lry_resident_person where person_id=sec;
  -- lry_resident_person is a view over lry_residents.patient_ref; repoint the resident row itself
  insert into public.yz_merge_log(merged_id, primary_id, table_name, column_name, row_key, note) select sec, prim, 'lry_residents', 'patient_ref', id::text, 'repointed' from public.lry_residents where patient_ref=sec::text;
  update public.lry_residents set patient_ref=prim::text where patient_ref=sec::text;

  -- fill blanks on the primary from the merged record (birth year, sex); nothing on the primary is overwritten
  update public.yz_people p set
    birth_year = coalesce(p.birth_year, s.birth_year),
    sex = case when coalesce(p.sex,'')='' then s.sex else p.sex end
  from public.yz_people s where p.id=prim and s.id=sec;

  -- keep the secondary row, marked as merged
  update public.yz_people set merged_into=prim, merged_at=now() where id=sec;
end $$;

-- hide merged rows from every direct read
drop policy if exists "yz_people: hide merged" on public.yz_people;
create policy "yz_people: hide merged" on public.yz_people as restrictive for select to authenticated, anon using (merged_into is null);

-- list functions that bypass RLS: skip merged rows
create or replace function yz_private.my_self_persons()
 returns setof uuid language sql stable security definer set search_path to ''
as $function$
 select a.person_id from public.yz_access a join public.yz_people x on x.id=a.person_id
 where a.user_id=(select auth.uid()) and a.kind='self' and x.deleted_at is null and x.merged_into is null $function$;

create or replace function public.yz_family_circle(person uuid)
 returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
begin
 if (select auth.uid()) is null then raise exception 'not_signed_in'; end if;
 if not yz_private.has_home_access(person) then raise exception 'no_access'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object(
   'relative_id',x.id,'relation_label',l.relation_label,'side',l.side,'is_parent_child',l.is_parent_child,
   'display_name',x.display_name,'contact_phone',x.contact_phone,'yh_no',x.yh_no,
   'can_open',yz_private.has_home_access(x.id),
   'shared',coalesce((select to_jsonb(array_agg(distinct sec)) from public.yz_share_settings s, unnest(s.sections) sec
      where s.owner_person_id=x.id and s.deleted_at is null and s.viewer_person_id in (select yz_private.my_self_persons())),'[]'::jsonb))
   order by l.relation_label)
  from public.yz_family_links l join public.yz_people x on x.id=l.relative_id and x.deleted_at is null and x.merged_into is null
  where l.person_id=person and l.deleted_at is null), '[]'::jsonb);
end $function$;

-- old links to the merged id resolve to the primary
create or replace function public.yz_resolve_person(person uuid)
 returns uuid language sql stable security definer set search_path to ''
as $function$
 select coalesce((select merged_into from public.yz_people where id=person), person) $function$;
revoke all on function public.yz_resolve_person(uuid) from public, anon;
grant execute on function public.yz_resolve_person(uuid) to authenticated;

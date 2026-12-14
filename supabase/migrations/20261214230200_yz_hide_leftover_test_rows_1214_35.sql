-- Round 6 / 35: 隐藏（不删除）遗留测试记录（Helen 12/14 6:24 PM 第 3 条）
-- 文字里有 KIWI、Duet测试、ChatGPT UAT 或英文 Retest 的行，普通页面不再显示；技术团队仍能看到。
alter table public.yz_entries add column if not exists hidden_test boolean not null default false;
alter table public.yz_media add column if not exists hidden_test boolean not null default false;
alter table public.yz_correction_requests add column if not exists hidden_test boolean not null default false;

update public.yz_entries set hidden_test = true
 where not hidden_test and (coalesce(body,'') || ' ' || coalesce(data::text,'')) ~ '(KIWI|Duet测试|ChatGPT UAT|Retest)';
update public.yz_media set hidden_test = true
 where not hidden_test and (coalesce(caption,'') || ' ' || coalesce(storage_path,'')) ~ '(KIWI|Duet测试|ChatGPT UAT|Retest)';
update public.yz_correction_requests set hidden_test = true
 where not hidden_test and (coalesce(reason,'') || ' ' || coalesce(review_note,'')) ~ '(KIWI|Duet测试|ChatGPT UAT|Retest)';

drop policy if exists "yz_entries: hide leftover test rows" on public.yz_entries;
create policy "yz_entries: hide leftover test rows" on public.yz_entries as restrictive for select to authenticated
  using (not hidden_test or yz_private.is_webteam());
drop policy if exists "yz_media: hide leftover test rows" on public.yz_media;
create policy "yz_media: hide leftover test rows" on public.yz_media as restrictive for select to authenticated
  using (not hidden_test or yz_private.is_webteam());
drop policy if exists "yz_correction_requests: hide leftover test rows" on public.yz_correction_requests;
create policy "yz_correction_requests: hide leftover test rows" on public.yz_correction_requests as restrictive for select to authenticated
  using (not hidden_test or yz_private.is_webteam());

-- 更正记录是通过这个函数读的，函数不受行级规则限制，所以这里也排除隐藏的测试记录
CREATE OR REPLACE FUNCTION public.yz_corrections_for(person uuid DEFAULT NULL::uuid, site text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare uid uuid := (select auth.uid());
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object(
    'id',c.id,'person_id',c.person_id,'person_name',p.display_name,'yh_no',p.yh_no,
    'old_name',c.old_name,'old_birth_year',c.old_birth_year,'new_name',c.new_name,'new_birth_year',c.new_birth_year,
    'reason',c.reason,'status',c.status,'created_at',c.created_at,'reviewed_at',c.reviewed_at,
    'by_name',(select a.display_name from public.yh_accounts a where a.user_id=c.requested_by),
    'can_review', yz_private.can_review_correction(c.person_id)) order by c.created_at desc)
  from public.yz_correction_requests c join public.yz_people p on p.id=c.person_id
  where (person is null or c.person_id=person)
    and (site is null or p.institution_id=site or yz_private.serves(site, c.person_id))
    and (c.requested_by=uid or yz_private.has_home_access(c.person_id) or yz_private.can_review_correction(c.person_id) or yz_private.is_webteam())
    and (not c.hidden_test or yz_private.is_webteam())
    and (site is null or yz_private.can_review_correction(c.person_id))
 ), '[]'::jsonb);
end $function$
;

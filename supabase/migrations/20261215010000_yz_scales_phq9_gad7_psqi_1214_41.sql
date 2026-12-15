-- Round 8 / 41: PHQ-9、GAD-7、PSQI 评估录入；PHQ-9 第 9 题；提醒规则；护工不能做评估；示例心理咨询师作为康护评估师（Helen 测试修复 第 1、3 条）
insert into public.yz_assessment_tools(code, name_zh, pillar, measures, citation, licence_tag, licence_kind, visibility, show_items, sort)
select 'phq9', 'PHQ-9 抑郁筛查', 'stress', '总分 0–27，另记第 9 题', 'Kroenke K, Spitzer RL, Williams JB. J Gen Intern Med 2001;16(9):606-613', '免费·需注明出处', 'free_cite', 'public', true, 90
where not exists (select 1 from public.yz_assessment_tools where code='phq9');
insert into public.yz_assessment_tools(code, name_zh, pillar, measures, citation, licence_tag, licence_kind, visibility, show_items, sort)
select 'gad7', 'GAD-7 焦虑筛查', 'stress', '总分 0–21', 'Spitzer RL, Kroenke K, Williams JB, Löwe B. Arch Intern Med 2006;166(10):1092-1097', '免费·需注明出处', 'free_cite', 'public', true, 91
where not exists (select 1 from public.yz_assessment_tools where code='gad7');
insert into public.yz_assessment_tools(code, name_zh, pillar, measures, citation, licence_tag, licence_kind, visibility, show_items, sort)
select 'psqi', 'PSQI 睡眠质量', 'sleep', '总分 0–21', 'Buysse DJ et al. Psychiatry Res 1989;28(2):193-213', '需授权（作者许可）', 'needs_licence', 'internal', false, 92
where not exists (select 1 from public.yz_assessment_tools where code='psqi');

-- 只有康护评估师和护士能录 PHQ-9、GAD-7
create or replace function yz_private.scale_entry_guard() returns trigger
language plpgsql security definer set search_path to '' as $$
declare r text;
begin
  if coalesce(new.is_seed, false) then return new; end if;
  if new.tool_code in ('phq9','gad7') then
    r := yz_private.my_role_at(new.site_id);
    if coalesce(r,'') not in ('nurse','assessor') then raise exception 'scale_nurse_or_assessor_only'; end if;
    if new.score is null or new.score < 0 or new.score > (case when new.tool_code='phq9' then 27 else 21 end) then raise exception 'bad_score'; end if;
    if new.tool_code='phq9' and (nullif(new.answers->>'item9','') is null or (new.answers->>'item9') !~ '^[0-3]$') then raise exception 'phq9_item9_required'; end if;
  end if;
  return new;
end $$;
drop trigger if exists yz_assessment_results_scale_entry on public.yz_assessment_results;
create trigger yz_assessment_results_scale_entry before insert on public.yz_assessment_results
  for each row execute function yz_private.scale_entry_guard();

-- 护工不能做评估（锁死）
create or replace function yz_private.red_line_ok(r text, p text)
 returns boolean language sql immutable set search_path to ''
as $function$
 select case
  when p='edit_meds' then coalesce(r in ('nurse','supervisor','physician'), false)
  when p='see_dose' and coalesce(r='care_aide', false) then false
  when p='assess' and coalesce(r='care_aide', false) then false
  when coalesce(r in ('admin','other'), false) and p in ('see_records','see_dose','edit_meds','assess') then false
  else true end $function$;

-- 示例心理咨询师作为康护评估师，放在示例驿站，方便一键测试
insert into public.yz_staff_roles(user_id, site_id, house_role, is_seed)
select u.id, 'INS-0004', 'assessor', true from auth.users u where u.email='counselor@test.yuanhou.local'
  and not exists (select 1 from public.yz_staff_roles r where r.user_id=u.id and r.site_id='INS-0004' and r.deleted_at is null);

-- 提醒：加上评估里录的分数和 PHQ-9 第 9 题；每座房子只看最近一次
create or replace function public.yz_risk_alerts(site text) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := (select auth.uid()); r text;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 r := yz_private.my_role_at(site);
 if r is null or r not in ('physician','yuanzhang','nurse','supervisor') then return '[]'::jsonb; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('person_id', y.person_id, 'name', p.display_name, 'yh_no', p.yh_no,
     'item', y.item_code, 'score', y.v, 'item9', y.i9, 'recorded_on', y.recorded_on, 'level', y.lvl) order by y.lvl, y.recorded_on desc)
  from (
   select distinct on (x.person_id, x.item_code) x.*,
     case when (x.item_code='phq9' and (x.v >= 20 or coalesce(x.i9,0) > 0)) or (x.item_code='gad7' and x.v >= 15) then 'urgent'
          when (x.item_code='phq9' and x.v >= 10) or (x.item_code='gad7' and x.v >= 10) then 'nurse' end lvl
   from (
     select h.person_id, h.item_code, h.value::numeric v, null::int i9, h.recorded_on, h.created_at
       from public.yz_health_records h
      where h.deleted_at is null and h.site_id = site and h.item_code in ('phq9','gad7') and h.value ~ '^[0-9]+(\.[0-9]+)?$'
     union all
     select a.person_id, a.tool_code, a.score, case when a.tool_code='phq9' and (a.answers->>'item9') ~ '^[0-3]$' then (a.answers->>'item9')::int end,
            a.assessed_on, a.created_at
       from public.yz_assessment_results a
      where a.deleted_at is null and a.site_id = site and a.tool_code in ('phq9','gad7') and a.score is not null
   ) x
   where x.recorded_on >= (now() at time zone 'Asia/Shanghai')::date - 30
   order by x.person_id, x.item_code, x.recorded_on desc, x.created_at desc
  ) y join public.yz_people p on p.id = y.person_id and p.deleted_at is null and p.merged_into is null
  where y.lvl is not null and (y.lvl = 'nurse' or r in ('physician','yuanzhang'))
    and yz_private.house_sees(site, y.person_id, 'see_records')), '[]'::jsonb);
end $$;

-- PSQI：录入的是在别处做的 PSQI 总分（同 GB/T 42195 的做法），界面标「需授权」；题目不显示
create or replace function yz_private.licence_guard() returns trigger
 language plpgsql security definer set search_path to ''
as $function$
declare tcode text; kind text;
begin
  if coalesce(new.is_seed, false) then return new; end if;
  if tg_table_name = 'yz_assessment_results' then
    tcode := new.tool_code;
  else
    select i.tool_code into tcode from public.yz_health_items i where i.code = new.item_code;
  end if;
  if tcode is null or tcode in ('gbt42195','psqi') then return new; end if;
  select t.licence_kind into kind from public.yz_assessment_tools t where t.code = tcode;
  if kind in ('needs_licence', 'confirm') then
    raise exception 'licence_required';
  end if;
  return new;
end $function$;

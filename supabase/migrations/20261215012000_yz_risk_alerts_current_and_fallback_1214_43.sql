-- Round 8 / 43: 风险提醒只列这座房子今天还在服务的老人（不列示例客户、已结束服务的人）；没有医师也没有院长在岗的房子，马上提醒交给护理主管，驿站和小院交给站长／小院负责人（第 1、6 条）
create or replace function public.yz_risk_alerts(site text) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := (select auth.uid()); r text; senior boolean;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 r := yz_private.my_role_at(site);
 if r is null or r not in ('physician','yuanzhang','nurse','supervisor','zhanzhang','xiaoyuan_lead') then return '[]'::jsonb; end if;
 senior := exists (select 1 from public.yz_staff_roles s where s.site_id = site and s.house_role in ('physician','yuanzhang')
   and s.deleted_at is null and s.starts_on <= current_date and (s.ends_on is null or s.ends_on >= current_date));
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
  where y.lvl is not null
    and exists (select 1 from public.yz_services sv where sv.person_id = y.person_id and sv.site_id = site and sv.deleted_at is null
      and sv.status = 'current' and sv.starts_on <= (now() at time zone 'Asia/Shanghai')::date and (sv.ends_on is null or sv.ends_on >= (now() at time zone 'Asia/Shanghai')::date))
    and (case when y.lvl = 'nurse' then r in ('nurse','supervisor','physician','yuanzhang')
              else r in ('physician','yuanzhang') or (not senior and r in ('supervisor','zhanzhang','xiaoyuan_lead')) end)
    and yz_private.house_sees(site, y.person_id, 'see_records')), '[]'::jsonb);
end $$;

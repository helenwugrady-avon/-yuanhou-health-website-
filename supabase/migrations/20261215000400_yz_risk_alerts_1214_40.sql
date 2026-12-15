-- Round 7 / 40: 最高风险筛查提醒（Helen 12月14日 18:48 第 9 条）
-- PHQ-9 >= 20 或 GAD-7 >= 15：马上提醒医师和院长。其他偏高的分数（PHQ-9 10–19、GAD-7 10–14）：当天交给护士。PSQI 单独不算紧急。
-- 分数来自已有的 yz_health_records（item_code phq9 / gad7）。PHQ-9 第 9 题没有单独记录，所以这一条现在判断不了。
create or replace function public.yz_risk_alerts(site text) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := (select auth.uid()); r text; lv text;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 r := yz_private.my_role_at(site);
 if r is null or r not in ('physician','yuanzhang','nurse','supervisor') then return '[]'::jsonb; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('person_id', x.person_id, 'name', p.display_name, 'yh_no', p.yh_no,
     'item', x.item_code, 'score', x.v, 'recorded_on', x.recorded_on, 'level', x.lvl) order by x.lvl, x.recorded_on desc)
  from (
   select h.person_id, h.item_code, h.value::numeric v, h.recorded_on,
     case when (h.item_code='phq9' and h.value::numeric >= 20) or (h.item_code='gad7' and h.value::numeric >= 15) then 'urgent'
          when (h.item_code='phq9' and h.value::numeric >= 10) or (h.item_code='gad7' and h.value::numeric >= 10) then 'nurse' end lvl
   from public.yz_health_records h
   where h.deleted_at is null and h.site_id = site and h.item_code in ('phq9','gad7') and h.value ~ '^[0-9]+(\.[0-9]+)?$'
     and h.recorded_on >= (now() at time zone 'Asia/Shanghai')::date - 30
  ) x join public.yz_people p on p.id = x.person_id and p.deleted_at is null and p.merged_into is null
  where x.lvl is not null and (x.lvl = 'nurse' or r in ('physician','yuanzhang'))
    and yz_private.house_sees(site, x.person_id, 'see_records')), '[]'::jsonb);
end $$;
revoke all on function public.yz_risk_alerts(text) from public, anon;
grant execute on function public.yz_risk_alerts(text) to authenticated;

-- 回滚文件 / ROLLBACK. 放在 supabase/rollback/，不放在 supabase/migrations/，不要当作普通迁移自动运行。
-- 只有 Helen 同意撤回时才运行。用来撤回 20261219070000_yz_b13_hologram_real_risk_levels.sql。
-- 做的事：把 yz_private.yz_health_hologram_y1_raw 恢复成修改前的定义（读 public.yz_health_records 并重新计算等级）。
-- 注意：撤回之后，yz_health_hologram 里 PSQI 等需授权量表的等级会再次掉成「info / 仅记录」。
-- 不改、不删任何一行数据。

CREATE OR REPLACE FUNCTION yz_private.yz_health_hologram_y1_raw(person uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare uid uuid := (select auth.uid()); viewer text; hid boolean; res jsonb;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 viewer := yz_private.hr_viewer(person);
 if viewer is null then raise exception 'no_access'; end if;
 perform public.yz_log_view(person, 'yz_health_hologram', '{}'::jsonb);
 hid := yz_private.hr_hidden_exists(person);
 with recs as (
   select r.id, r.name, r.value, r.unit, r.system, r.source, r.site_id, r.record_type, r.recorded_on, r.created_at, r.checked,
     coalesce(r.tier_set, t.a[1]) tier, case when r.tier_set is not null then '核对人调整' else t.a[2] end why
   from public.yz_health_records r
   cross join lateral (select yz_private.jm_auto_tier(r.name, r.value, r.unit, r.ref, r.flag, r.dim) a) t
   where r.person_id=person and r.deleted_at is null and r.system is not null
     and r.record_type<>'med_link' and coalesce(r.item_code,'')<>'prescription'),
 cur as (select distinct on (system, name) * from recs order by system, name, recorded_on desc, created_at desc),
 agg as (
   select c.system, max(l.ord) mx, max(c.recorded_on) latest, array_agg(distinct c.source) srcs,
     jsonb_agg(jsonb_build_object('id',c.id,'name',c.name,'value',c.value,'unit',c.unit,'tier',c.tier,'why',c.why,
       'label', case when viewer='home' then l.plain else l.short end,
       'date',c.recorded_on,'source',c.source,'site_id',c.site_id,'type',c.record_type,'checked',c.checked) order by l.ord desc, c.name) items
   from cur c join public.yz_health_levels l on l.code=c.tier group by c.system),
 sys as (
   select s.name, s.sort, s.show_name, s.on_body, s.body_x, s.body_y, a.latest, a.items, a.srcs,
     case when a.system is null then 'none' when a.mx=0 then 'ok' else (select x.code from public.yz_health_levels x where x.ord=a.mx) end lvl
   from public.yz_health_systems s left join agg a on a.system=s.name)
 select jsonb_build_object(
   'person_id', person, 'viewer', viewer,
   'label', '筛查提示，不是诊断；只做就医协助',
   'logic', '家脉 v3.14.10 autoTier / tierOf / sysLevel（原样移植）',
   'has_hidden', hid, 'hidden_note', case when hid then '部分记录未授权' end,
   'systems', jsonb_agg(jsonb_build_object('system',y.name,'show',y.show_name,'on_body',y.on_body,'x',y.body_x,'y',y.body_y,
      'level',y.lvl,'level_pro',l.short,'level_word',l.word,'level_plain',l.plain,
      'label', case when viewer='home' then l.plain else l.short end,
      'sym',l.sym,'color',l.color,'latest',y.latest,
      'sources',coalesce(to_jsonb(y.srcs),'[]'::jsonb),'items',coalesce(y.items,'[]'::jsonb)) order by y.sort))
 into res from sys y join public.yz_health_levels l on l.code=y.lvl;
 return res;
end $function$;

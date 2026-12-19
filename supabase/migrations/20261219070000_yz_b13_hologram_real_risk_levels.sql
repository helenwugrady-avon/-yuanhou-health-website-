-- Helen 2026-12-19 同意（"Yes. I like to get it fixed"）：修好 public.yz_health_hologram 里需授权量表的风险等级。
-- 问题：yz_private.yz_health_hologram_y1_raw 读 public.yz_health_records，并用读到的数值重新计算等级。
--       需授权量表（Morse、PSQI、MMSE、MNA-SF、Lawton、AD8）的 value 在 yz_health_records 里已被藏成 null，
--       所以 PSQI 的等级掉成「info / 仅记录」，而不是按原始分数算出的真实等级。
-- 改法：改为读 public.yz_health_records_v。这个视图用原始分数先算好 tier 和 tier_why，然后才把 value 藏成 null。
--       直接用它的 tier 和 tier_why。value 在这个视图里同样已藏，所以原始分数仍然不显示。
--       yz_health_records_v 已经排除 deleted_at 不为空的记录，两个视图的行（按 id）和 value 完全一致。
-- 不变：函数签名、返回结构、JSON 键、权限、security invoker。开放量表和生命体征的数值和等级不变。
--       public.yz_health_hologram 本身不改，仍经过 yz_private.mask_locked_display。
-- 不改、不删任何一行数据。
-- 回滚文件：supabase/rollback/20261219070000_yz_b13_hologram_real_risk_levels_rollback.sql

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
     r.tier, r.tier_why why
   from public.yz_health_records_v r
   where r.person_id=person and r.system is not null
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

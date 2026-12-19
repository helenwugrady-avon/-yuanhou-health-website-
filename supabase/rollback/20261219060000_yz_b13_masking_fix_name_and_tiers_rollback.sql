-- 回滚文件 / ROLLBACK. 放在 supabase/rollback/，不放在 supabase/migrations/，不要当作普通迁移自动运行。
-- 只有 Helen 同意撤回时才运行。用来撤回 20261219060000_yz_b13_masking_fix_name_and_tiers.sql。
-- 不改、不删任何一行数据。
-- 做的事：把 yz_private.mask_locked_display 恢复成 PR #37 之后的定义；public.yz_health_records_v 恢复成 PR #37 之后的定义。
-- 注意：撤回之后，PR #37 带来的错误 42702 会重新出现，yz_health_by_pillar、yz_health_hologram、yz_relative_view 会再次打不开。
-- 视图在 PR #37 之后和本次修复之后都是「只藏 value，等级照常显示」，所以视图这一步不会改变显示结果。

-- 1) 视图恢复成 PR #37 之后的样子（只藏 value，保留 security_invoker + security_barrier）。
create or replace view public.yz_health_records_v
with (security_invoker = true, security_barrier = true)
as
 SELECT r.id,
    r.person_id,
    r.site_id,
    r.item_code,
    r.name,
        CASE
            WHEN r.record_type = 'med_link'::text THEN NULL::text
            WHEN yz_private.item_display_locked(r.item_code) THEN NULL::text
            ELSE r.value
        END AS value,
    r.unit,
    r.ref,
    r.flag,
    r.dim,
    r.system,
    sy.show_name AS system_show,
    r.pillar,
    pl.name_zh AS pillar_name,
    r.record_type,
    r.source,
        CASE r.source
            WHEN 'self'::text THEN '本人上传'::text
            WHEN 'house'::text THEN '机构'::text
            ELSE '医院（虚线·未来）'::text
        END AS source_label,
    r.med_id,
    r.assessment_id,
    r.media_id,
    r.recorded_on,
    r.stage,
    COALESCE(r.tier_set, t.a[1]) AS tier,
        CASE
            WHEN r.tier_set IS NOT NULL THEN '核对人调整'::text
            ELSE t.a[2]
        END AS tier_why,
    lv.short AS tier_pro,
    lv.plain AS tier_plain,
    lv.sym AS tier_sym,
    lv.color AS tier_color,
    r.checked,
    r.entered_role,
    r.entered_by_name,
    r.is_seed,
    r.created_at
   FROM yz_private.yz_health_records r
     CROSS JOIN LATERAL ( SELECT yz_private.jm_auto_tier(r.name, r.value, r.unit, r.ref, r.flag, r.dim) AS a) t
     LEFT JOIN yz_health_systems sy ON sy.name = r.system
     LEFT JOIN yz_health_pillars pl ON pl.code = r.pillar
     LEFT JOIN yz_health_levels lv ON lv.code = COALESCE(r.tier_set, t.a[1])
  WHERE r.deleted_at IS NULL;

-- 2) 遮挡函数恢复成 PR #37 之后的定义（含 42702 错误的那一版）。
CREATE OR REPLACE FUNCTION yz_private.mask_locked_display(j jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  k text;
  v jsonb;
  elem jsonb;
  arr jsonb := '[]'::jsonb;
  out jsonb := '{}'::jsonb;
  code text;
  name text;
  locked boolean := false;
begin
  if j is null or jsonb_typeof(j) = 'null' then
    return j;
  end if;
  if jsonb_typeof(j) = 'array' then
    for elem in select value from jsonb_array_elements(j) loop
      arr := arr || jsonb_build_array(yz_private.mask_locked_display(elem));
    end loop;
    return arr;
  end if;
  if jsonb_typeof(j) <> 'object' then
    return j;
  end if;

  code := coalesce(j->>'tool_code', j->>'item_code', nullif(j->>'code', ''));
  name := coalesce(nullif(j->>'name_zh', ''), nullif(j->>'tool', ''), nullif(j->>'name', ''));
  if code is not null and yz_private.item_display_locked(code) then
    locked := true;
  elsif name is not null and exists (
    select 1
      from public.yz_assessment_tools t
     where translate(t.name_zh, '（）', '()') = translate(name, '（）', '()')
       and yz_private.licence_display_locked(t.code)
  ) then
    locked := true;
  elsif name is not null and exists (
    select 1
      from public.yz_health_items i
     where translate(i.name, '（）', '()') = translate(name, '（）', '()')
       and yz_private.item_display_locked(i.code)
  ) then
    locked := true;
  end if;

  for k, v in select key, value from jsonb_each(j) loop
    if locked and k in ('level', 'score', 'value', 'answers') then
      out := out || jsonb_build_object(k, 'null'::jsonb);
    elsif jsonb_typeof(v) in ('object', 'array') then
      out := out || jsonb_build_object(k, yz_private.mask_locked_display(v));
    else
      out := out || jsonb_build_object(k, v);
    end if;
  end loop;
  return out;
end
$function$;

-- Y1 B13 补漏 2（PR #37 之后）。Helen 已同意（2026-12-19）。不改、不删任何一行数据。不删除已有函数。只改读出来的样子。
-- 修 1：PR #37 的 yz_private.mask_locked_display 每次调用都报错 42702（column reference "name" is ambiguous），
--       因为函数里的变量 name 和 yz_health_items.name 重名。结果 public.yz_health_by_pillar、public.yz_health_hologram 打不开。
--       这里把变量改名为 v_name。其余逻辑和 PR #37 一样：按代码判断，也按名字判断（量表目录 name_zh 和健康项目目录 name），
--       全角括号（）和半角 () 视为相同。
-- 修 2（Duet 提出）：public.yz_health_records_v 里需授权量表（Morse、PSQI 等）的数值已经藏了，但等级信息还在：
--       PSQI 的 tier_why「超出参考范围」、Morse 的 flag「中风险（示例）」等。
--       这里在 item_display_locked(item_code) 为真时，把 value、flag、tier、tier_why、tier_pro、tier_plain、tier_sym、tier_color 都变成 null。
--       视图仍是 security_invoker + security_barrier，33 列的名字、顺序、类型都不变，med_link 的数值仍为空。
-- 不藏的仍然不藏：Barthel、Mini-Cog、PHQ-9、GAD-7、GB/T 42195 和所有普通项目，它们的数值、flag 和等级都不变。
-- 回滚文件放在 supabase/rollback/20261219060000_yz_b13_masking_fix_name_and_tiers_rollback.sql（不放在 supabase/migrations/）。

-- 修 2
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
        CASE
            WHEN yz_private.item_display_locked(r.item_code) THEN NULL::text
            ELSE r.flag
        END AS flag,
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
        CASE
            WHEN yz_private.item_display_locked(r.item_code) THEN NULL::text
            ELSE COALESCE(r.tier_set, t.a[1])
        END AS tier,
        CASE
            WHEN yz_private.item_display_locked(r.item_code) THEN NULL::text
            WHEN r.tier_set IS NOT NULL THEN '核对人调整'::text
            ELSE t.a[2]
        END AS tier_why,
        CASE WHEN yz_private.item_display_locked(r.item_code) THEN NULL::text ELSE lv.short END AS tier_pro,
        CASE WHEN yz_private.item_display_locked(r.item_code) THEN NULL::text ELSE lv.plain END AS tier_plain,
        CASE WHEN yz_private.item_display_locked(r.item_code) THEN NULL::text ELSE lv.sym END AS tier_sym,
        CASE WHEN yz_private.item_display_locked(r.item_code) THEN NULL::text ELSE lv.color END AS tier_color,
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

-- 视图授权保持原样（authenticated、service_role）。

-- 修 1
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
  v_name text;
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
  v_name := coalesce(nullif(j->>'name_zh', ''), nullif(j->>'tool', ''), nullif(j->>'name', ''));
  if code is not null and yz_private.item_display_locked(code) then
    locked := true;
  elsif v_name is not null and exists (
    select 1
      from public.yz_assessment_tools t
     where translate(t.name_zh, '（）', '()') = translate(v_name, '（）', '()')
       and yz_private.licence_display_locked(t.code)
  ) then
    locked := true;
  elsif v_name is not null and exists (
    select 1
      from public.yz_health_items i
     where translate(i.name, '（）', '()') = translate(v_name, '（）', '()')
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

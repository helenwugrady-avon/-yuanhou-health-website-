-- 未应用 / NOT APPLIED. 只在 PR 中，合并和应用需 Helen 同意。
-- Y1 B13 补漏（PR #36 之后）。不改、不删任何一行数据。不删除已有函数。只改读出来的样子。
-- 补漏 1：public.yz_health_records_v 直接读 yz_private.yz_health_records，需授权量表（Morse、PSQI 等）的数值没有藏。
--         这里让它和 public.yz_health_records 一样：item_display_locked(item_code) 为真时 value 变成 null。
--         同时加上 security_barrier = true（原来只有 security_invoker = true）。列、顺序、类型都不变。
-- 补漏 2：public.yz_health_by_pillar 读 yz_health_records_v，返回的记录只有 name，没有 item_code。
--         遮挡函数只按量表目录的名字（yz_assessment_tools.name_zh）认名字，
--         「睡眠评估（PSQI）」和目录里的「PSQI 睡眠质量」对不上，所以 PSQI 的 "6" 漏了出来。
--         这里让遮挡函数也认健康项目目录的名字（yz_health_items.name），并且两种括号（）和 () 视为相同。
--         另外对上的名字：「认知评估（MMSE）」（目录：MMSE 简易精神状态检查）、
--         「Lawton 工具性日常生活能力」（目录：Lawton 工具性日常生活能力 IADL）。
--         补漏 1 之后，by_pillar 读到的 value 已经是 null；补漏 2 是第二道保险，也管以后别的按名字判断的地方。
-- 不藏的仍然不藏：Barthel、Mini-Cog、PHQ-9、GAD-7、GB/T 42195 和所有普通项目。

-- 补漏 1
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

-- 视图授权保持原样（authenticated、service_role）。create or replace view 不会改授权，这里不再授权。

-- 补漏 2。其余逻辑和 20261219000000 里的一样。
create or replace function yz_private.mask_locked_display(j jsonb)
 returns jsonb
 language plpgsql
 stable
 security definer
 set search_path to ''
as $function$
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

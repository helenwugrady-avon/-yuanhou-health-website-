-- Helen 2026-12-19 同意：页面和评估结果也显示 6 个需授权量表（Morse、PSQI、MMSE、MNA-SF、Lawton、AD8）的风险等级，只藏原始分数。
-- 1) public.yz_assessment_results：需授权量表的 score 和 answers 仍然为 null；level（风险等级）改为照常显示。
--    列、顺序、类型、security_invoker + security_barrier、授权都不变。
-- 2) yz_private.mask_locked_display：需授权量表只把 score、value、answers 变成 null，不再把 level 变成 null。
--    保留 v_name 修复，42702 不会再出现。
-- 开放量表（Barthel、Mini-Cog、PHQ-9、GAD-7、GB/T 42195）和生命体征不变。
-- 不改、不删任何一行数据。
-- 回滚文件：supabase/rollback/20261219080000_yz_b13_show_licensed_levels_in_assessments_rollback.sql

-- 1)
create or replace view public.yz_assessment_results
with (security_invoker = true, security_barrier = true)
as
 SELECT id,
    person_id,
    site_id,
    tool_code,
    track,
        CASE
            WHEN yz_private.licence_display_locked(tool_code) THEN NULL::numeric
            ELSE score
        END AS score,
    level,
        CASE
            WHEN yz_private.licence_display_locked(tool_code) THEN NULL::jsonb
            ELSE answers
        END AS answers,
    data,
    assessed_on,
    assessed_by,
    assessor_role,
    assessor_name,
    is_seed,
    created_at,
    updated_at,
    deleted_at
   FROM yz_private.yz_assessment_results;

-- 2)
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
    if locked and k in ('score', 'value', 'answers') then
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

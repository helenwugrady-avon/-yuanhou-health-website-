-- 回滚文件 / ROLLBACK. 放在 supabase/rollback/，不放在 supabase/migrations/，不要当作普通迁移自动运行。
-- 只有 Helen 同意撤回时才运行。用来撤回 20261219080000_yz_b13_show_licensed_levels_in_assessments.sql。
-- 做的事：把 public.yz_assessment_results 和 yz_private.mask_locked_display 恢复成修改前的定义（需授权量表的 level 再次藏起）。
-- 不改、不删任何一行数据。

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
        CASE
            WHEN yz_private.licence_display_locked(tool_code) THEN NULL::text
            ELSE level
        END AS level,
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

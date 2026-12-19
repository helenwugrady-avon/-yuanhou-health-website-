-- 未应用 / NOT APPLIED. 只在 PR 中，合并和应用需 Helen 同意。
-- Y1 B12 / B13。不改、不删任何一行数据。不删除已有函数。
-- B12：评估只由康护评估师（assessor）和护士（nurse）录入。决定 12。
-- B13：「需授权」量表在授权前，读接口不返回等级和分数。GB/T 42195 仍返回（别处做好的官方结果）。
-- PSQI：录入规则不动（licence_guard 仍允许记下总分）。这里只在读的时候藏起分数。
-- Mini-Cog：库里是 free，这里不藏。决定 15 标了「需授权」，等 Helen 定。

-- 一个量表现在要不要藏起结果。gbt42195 除外。PSQI 是 needs_licence，所以会藏。
create or replace function yz_private.licence_display_locked(tcode text)
 returns boolean
 language sql
 stable
 security definer
 set search_path to ''
as $function$
  select tcode is not null
    and tcode <> 'gbt42195'
    and exists (
      select 1
        from public.yz_assessment_tools t
       where t.code = tcode
         and t.licence_kind in ('needs_licence', 'confirm')
    )
$function$;

-- 健康记录的项目编号，或它指向的量表，要不要藏。
create or replace function yz_private.item_display_locked(icode text)
 returns boolean
 language sql
 stable
 security definer
 set search_path to ''
as $function$
  select icode is not null
    and icode <> 'gbt42195'
    and (
      yz_private.licence_display_locked(icode)
      or icode in ('morse', 'mmse', 'mna_sf', 'ad8', 'lawton_iadl', 'psqi')
      or exists (
        select 1
          from public.yz_health_items i
         where i.code = icode
           and i.tool_code is distinct from 'gbt42195'
           and yz_private.licence_display_locked(i.tool_code)
      )
    )
$function$;

-- 读出来的 jsonb 里，需授权的那一条把 level / score / value / answers 换成 null。名称还在。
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
     where t.name_zh = name
       and yz_private.licence_display_locked(t.code)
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

-- B12。谁能看什么：做评估 对护士和康护评估师以外的岗位都是锁。设置盖不过红线。
-- 其余红线和 20261215010000 里的那一版一样。
create or replace function yz_private.red_line_ok(r text, p text)
 returns boolean
 language sql
 immutable
 set search_path to ''
as $function$
 select case
  when p = 'edit_meds' then coalesce(r in ('nurse', 'supervisor', 'physician'), false)
  when p = 'see_dose' and coalesce(r = 'care_aide', false) then false
  when p = 'assess' then coalesce(r in ('nurse', 'assessor'), false)
  when coalesce(r in ('admin', 'other'), false) and p in ('see_records', 'see_dose', 'edit_meds', 'assess') then false
  else true end
$function$;

-- B12。插入或修改评估结果时，岗位必须是护士或康护评估师。示例行（is_seed）跳过。
-- PHQ-9 / GAD-7 的分数和第 9 题检查还在。
create or replace function yz_private.scale_entry_guard()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare r text;
begin
  if coalesce(new.is_seed, false) then
    return new;
  end if;
  r := yz_private.my_role_at(new.site_id);
  if coalesce(r, '') not in ('nurse', 'assessor') then
    raise exception 'assess_nurse_or_assessor_only';
  end if;
  if new.tool_code in ('phq9', 'gad7') then
    if new.score is null or new.score < 0 or new.score > (case when new.tool_code = 'phq9' then 27 else 21 end) then
      raise exception 'bad_score';
    end if;
    if new.tool_code = 'phq9' and (nullif(new.answers->>'item9', '') is null or (new.answers->>'item9') !~ '^[0-3]$') then
      raise exception 'phq9_item9_required';
    end if;
  end if;
  return new;
end
$function$;

drop trigger if exists yz_assessment_results_scale_entry on public.yz_assessment_results;
create trigger yz_assessment_results_scale_entry
  before insert or update on public.yz_assessment_results
  for each row execute function yz_private.scale_entry_guard();

-- 可选加固：直接插入或修改时，岗位也必须是护士或康护评估师。
-- restrictive 只收紧，不新开权限。不改已有的许可策略。
drop policy if exists "yz_assessment_results: nurse or assessor writes" on public.yz_assessment_results;
create policy "yz_assessment_results: nurse or assessor writes"
  on public.yz_assessment_results
  as restrictive
  for insert
  to authenticated
  with check (yz_private.my_role_at(site_id) in ('nurse', 'assessor'));

drop policy if exists "yz_assessment_results: nurse or assessor updates" on public.yz_assessment_results;
create policy "yz_assessment_results: nurse or assessor updates"
  on public.yz_assessment_results
  as restrictive
  for update
  to authenticated
  using (yz_private.my_role_at(site_id) in ('nurse', 'assessor'))
  with check (yz_private.my_role_at(site_id) in ('nurse', 'assessor'));

-- B13。三个读函数的正文不在这个仓库里（只在测试库）。
-- 不猜正文、不删函数：把现在的函数原样抄到 yz_private.*_y1_raw，原来的名字改成先遮结果再返回。
-- 接口上看不到 _y1_raw。应用时若返回类型不是 json/jsonb，整份迁移回滚。
do $y1$
declare
  r record;
  def text;
  n_found int := 0;
  callargs text;
  wrapped text;
begin
  for r in
    select p.oid,
           p.proname,
           pg_get_function_identity_arguments(p.oid) as ident,
           pg_get_function_arguments(p.oid) as args,
           pg_get_function_result(p.oid) as result,
           p.proargnames,
           p.proargmodes
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'public'
       and p.proname in ('yz_health_hologram', 'yz_health_by_pillar', 'yz_relative_view')
  loop
    n_found := n_found + 1;
    if r.result not in ('jsonb', 'json') then
      raise exception 'y1_display_mask_needs_json: % returns %', r.proname, r.result;
    end if;
    if exists (
      select 1
        from pg_proc p2
        join pg_namespace n2 on n2.oid = p2.pronamespace
       where n2.nspname = 'yz_private'
         and p2.proname = r.proname || '_y1_raw'
    ) then
      continue;
    end if;

    def := pg_get_functiondef(r.oid);
    def := regexp_replace(
      def,
      'CREATE OR REPLACE FUNCTION public\.' || r.proname || '\(',
      'CREATE OR REPLACE FUNCTION yz_private.' || r.proname || '_y1_raw('
    );
    if strpos(def, r.proname || '_y1_raw(') = 0 then
      def := regexp_replace(
        def,
        'CREATE OR REPLACE FUNCTION ' || r.proname || '\(',
        'CREATE OR REPLACE FUNCTION yz_private.' || r.proname || '_y1_raw('
      );
    end if;
    if strpos(def, r.proname || '_y1_raw(') = 0 then
      raise exception 'y1_could_not_copy %', r.proname;
    end if;
    execute def;
    execute format(
      'grant execute on function yz_private.%I(%s) to anon, authenticated, service_role',
      r.proname || '_y1_raw',
      r.ident
    );

    if r.proargmodes is null then
      select string_agg(quote_ident(u.n), ', ' order by u.ord)
        into callargs
        from unnest(r.proargnames) with ordinality as u(n, ord)
       where u.n is not null and u.n <> '';
    else
      select string_agg(quote_ident(u.n), ', ' order by u.ord)
        into callargs
        from unnest(r.proargnames, r.proargmodes) with ordinality as u(n, m, ord)
       where u.n is not null and u.n <> '' and u.m::text in ('i', 'b');
    end if;

    -- security invoker：里面的原函数仍用登录的人做权限检查，不会改成数据库主人的身份。
    wrapped := format(
      'create or replace function public.%I(%s) returns %s language sql stable security invoker set search_path to '''' as $w$ select yz_private.mask_locked_display(yz_private.%I(%s)::jsonb)%s $w$',
      r.proname,
      r.args,
      r.result,
      r.proname || '_y1_raw',
      coalesce(callargs, ''),
      case when r.result = 'json' then '::json' else '' end
    );
    execute wrapped;
    execute format(
      'grant execute on function public.%I(%s) to anon, authenticated, service_role',
      r.proname,
      r.ident
    );
  end loop;

  if n_found < 3 then
    raise exception 'y1_display_functions_missing: found % of yz_health_hologram, yz_health_by_pillar, yz_relative_view', n_found;
  end if;
end
$y1$;

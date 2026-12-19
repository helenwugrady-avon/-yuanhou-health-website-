-- 未应用 / NOT APPLIED. 只在 PR 中，合并和应用需 Helen 同意。
-- Y1 B12 / B13。不改、不删任何一行数据。不删除已有函数。
-- B12：评估只由康护评估师（assessor）和护士（nurse）录入。决定 12。
--     只拦新插入，以及改 score / level / tool_code / answers。改 person_id、deleted_at 和其他非结果字段不拦。
-- B13：「需授权」量表在授权前，读接口不返回等级和分数。直接 select 公共表名也拿不到这些列的原值。
--     GB/T 42195、Barthel、Mini-Cog、PHQ-9、GAD-7 仍返回原值。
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

-- B12。新录入，以及改分数 / 等级 / 量表 / 答案，必须是护士或康护评估师。
-- 只改 person_id（合并档案）、deleted_at（收起）、或其他不改结果的字段，走原来就能改的人，这里不拦。
-- 示例行的初次插入仍跳过。数据库主人改示例行的结果（没有登录用户）也跳过，方便迁移。
-- PHQ-9 / GAD-7 的分数和第 9 题检查只在录入或改结果时做。
create or replace function yz_private.scale_entry_guard()
 returns trigger
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  r text;
  result_changed boolean := true;
begin
  if tg_op = 'UPDATE' then
    result_changed := new.score is distinct from old.score
      or new.level is distinct from old.level
      or new.tool_code is distinct from old.tool_code
      or new.answers is distinct from old.answers;
    if not result_changed then
      return new;
    end if;
  end if;

  if coalesce(new.is_seed, false) and (tg_op = 'INSERT' or (select auth.uid()) is null) then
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

-- 新插入仍必须是护士或康护评估师。restrictive 只收紧，不新开权限。
-- 不给 UPDATE 加同样的策略：合并、收起、护理主管的非结果更正仍按原有策略。
drop policy if exists "yz_assessment_results: nurse or assessor writes" on public.yz_assessment_results;
create policy "yz_assessment_results: nurse or assessor writes"
  on public.yz_assessment_results
  as restrictive
  for insert
  to authenticated
  with check (yz_private.my_role_at(site_id) in ('nurse', 'assessor'));

drop policy if exists "yz_assessment_results: nurse or assessor updates" on public.yz_assessment_results;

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

-- B13。直接 select 这两张表时，需授权的分数、等级、答案（评估）和数值（健康记录）变成 null。
-- 做法：表挪到 yz_private（数据接口不暴露这个 schema），public 里同名的是 security_barrier + security_invoker 视图。
-- 视图套用原表的行权限，所以谁原来能看哪一行，还是谁。Barthel、Mini-Cog、PHQ-9、GAD-7、GB/T 42195 的值不藏。
-- 写入走 INSTEAD OF：只把视图上真正改过的列写回原表，避免「视图里 Morse 分数是 null」把库里的 45 清掉。
-- 限度：service_role、表的主人、以及能进 yz_private 的 SQL 连接仍能读到原值。数据接口上的 anon / authenticated 读到的是藏过的。
-- 插入的返回行会带回刚写入的值（写入的人本来就知道）。之后再 select，需授权的是 null。

create or replace function yz_private.masked_view_write()
 returns trigger
 language plpgsql
 security invoker
 set search_path to ''
as $function$
declare
  base text := tg_argv[0];
  col text;
  has_default boolean;
  same boolean;
  cols text := '';
  vals text := '';
  sets text := '';
  n int := 0;
  rec record;
begin
  if tg_op = 'DELETE' then
    execute format('delete from yz_private.%I where id = $1', base) using old.id;
    return old;
  end if;

  if tg_op = 'INSERT' then
    for col, has_default in
      select c.column_name, c.column_default is not null
        from information_schema.columns c
       where c.table_schema = 'yz_private' and c.table_name = base
         and c.is_generated = 'NEVER'
       order by c.ordinal_position
    loop
      execute format('select ($1).%I is null', col) into same using new;
      if same and has_default then
        continue;
      end if;
      cols := cols || case when cols = '' then '' else ', ' end || quote_ident(col);
      vals := vals || case when vals = '' then '' else ', ' end || format('($1).%I', col);
    end loop;
    execute format('insert into yz_private.%I (%s) values (%s) returning id', base, cols, vals)
      into rec using new;
    new.id := rec.id;
    return new;
  end if;

  for col in
    select c.column_name
      from information_schema.columns c
     where c.table_schema = 'yz_private' and c.table_name = base
       and c.column_name <> 'id' and c.is_generated = 'NEVER'
     order by c.ordinal_position
  loop
    execute format('select ($1).%I is not distinct from ($2).%I', col, col) into same using old, new;
    if same then
      continue;
    end if;
    sets := sets || case when sets = '' then '' else ', ' end || format('%I = ($1).%I', col, col);
  end loop;
  if sets = '' then
    return new;
  end if;
  execute format('update yz_private.%I set %s where id = ($2).id', base, sets) using new, old;
  get diagnostics n = row_count;
  if n = 0 then
    return null;
  end if;
  return new;
end
$function$;

create or replace function yz_private.install_masked_read_view(base text, masked_cols text[])
 returns void
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare
  expr text;
  kind text;
  pub text;
begin
  select c.table_type into kind
    from information_schema.tables c
   where c.table_schema = 'public' and c.table_name = base;
  if kind is distinct from 'BASE TABLE' then
    raise exception 'y1_mask_view_skip_or_missing: public.% is %', base, coalesce(kind, 'missing');
  end if;

  for pub in
    select p.pubname
      from pg_catalog.pg_publication_tables p
     where p.schemaname = 'public' and p.tablename = base
  loop
    execute format('alter publication %I drop table public.%I', pub, base);
  end loop;

  execute format('alter table public.%I set schema yz_private', base);

  select string_agg(
    case
      when c.column_name = any (masked_cols) and base = 'yz_assessment_results' then
        format('case when yz_private.licence_display_locked(tool_code) then null else %I end as %I', c.column_name, c.column_name)
      when c.column_name = any (masked_cols) and base = 'yz_health_records' then
        format('case when yz_private.item_display_locked(item_code) then null else %I end as %I', c.column_name, c.column_name)
      else format('%I', c.column_name)
    end,
    ', ' order by c.ordinal_position)
    into expr
    from information_schema.columns c
   where c.table_schema = 'yz_private' and c.table_name = base;

  execute format(
    'create view public.%I with (security_barrier = true, security_invoker = true) as select %s from yz_private.%I',
    base, expr, base
  );
  -- security_invoker 视图和 INSTEAD OF 触发器都以登录用户的身份访问原表，所以 authenticated 需要这四项权限。
  -- 这不把表放进数据接口：yz_private 不在默认暴露的 schema（public、graphql_public）里。
  -- 应用前仍要在 Supabase 面板核对 Exposed schemas。收回这四项权限的更严方案见回滚文件旁边的说明，本文件不改这个授权。
  execute format('revoke all on yz_private.%I from public, anon', base);
  execute format('grant select, insert, update, delete on yz_private.%I to authenticated, service_role', base);
  execute format('revoke all on public.%I from public, anon', base);
  execute format('grant select, insert, update, delete on public.%I to authenticated, service_role', base);
  execute format(
    'create trigger %I instead of insert or update or delete on public.%I for each row execute function yz_private.masked_view_write(%L)',
    base || '_mask_write', base, base
  );
end
$function$;

grant usage on schema yz_private to authenticated, service_role;

select yz_private.install_masked_read_view('yz_assessment_results', array['score', 'level', 'answers']);
select yz_private.install_masked_read_view('yz_health_records', array['value']);

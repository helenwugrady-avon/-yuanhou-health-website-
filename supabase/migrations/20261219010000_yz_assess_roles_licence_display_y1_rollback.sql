-- 未应用 / NOT APPLIED. 只在 PR 中。用来撤回 20261219000000_yz_assess_roles_licence_display_y1.sql。
-- 不改、不删任何一行数据。先有那一份迁移，才能跑这一份。
-- 做的事：去掉 public 上的遮挡视图和 INSTEAD OF 触发器，把两张表搬回 public，
-- 用 yz_private.*_y1_raw 恢复三个读函数，并把 red_line_ok、scale_entry_guard 和它的触发器恢复成 20261215010000 的样子。

-- 1) 视图和触发器去掉，表回到 public。
do $rb_tables$
declare t text;
begin
  foreach t in array array['yz_assessment_results', 'yz_health_records']
  loop
    if exists (
      select 1 from information_schema.views v
       where v.table_schema = 'public' and v.table_name = t
    ) then
      execute format('drop trigger if exists %I on public.%I', t || '_mask_write', t);
      execute format('drop view if exists public.%I', t);
    end if;
    if exists (
      select 1 from information_schema.tables c
       where c.table_schema = 'yz_private' and c.table_name = t and c.table_type = 'BASE TABLE'
    ) then
      execute format('alter table yz_private.%I set schema public', t);
    end if;
    if not exists (
      select 1 from information_schema.tables c
       where c.table_schema = 'public' and c.table_name = t and c.table_type = 'BASE TABLE'
    ) then
      raise exception 'y1_rollback_table_not_back_in_public: %', t;
    end if;
  end loop;
end
$rb_tables$;

-- 搬回之后，表上的授权仍是前一份迁移留下的（authenticated、service_role 可读写；anon 被收回）。
-- 本仓库没有应用前的完整授权清单，所以这里不另加授权，也不把 anon 加回去。

-- 2) 三个读函数从 _y1_raw 抄回 public，然后去掉副本。不删数据。
do $rb_fns$
declare
  r record;
  def text;
  orig text;
  n_found int := 0;
begin
  for r in
    select p.oid,
           p.proname,
           pg_get_function_identity_arguments(p.oid) as ident
      from pg_proc p
      join pg_namespace n on n.oid = p.pronamespace
     where n.nspname = 'yz_private'
       and p.proname in (
         'yz_health_hologram_y1_raw',
         'yz_health_by_pillar_y1_raw',
         'yz_relative_view_y1_raw'
       )
  loop
    n_found := n_found + 1;
    orig := replace(r.proname, '_y1_raw', '');
    def := pg_get_functiondef(r.oid);
    def := regexp_replace(
      def,
      'CREATE OR REPLACE FUNCTION yz_private\.' || r.proname || '\(',
      'CREATE OR REPLACE FUNCTION public.' || orig || '('
    );
    if strpos(def, 'public.' || orig || '(') = 0 then
      raise exception 'y1_rollback_could_not_restore %', r.proname;
    end if;
    execute def;
    execute format('drop function yz_private.%I(%s)', r.proname, r.ident);
  end loop;
  if n_found < 3 then
    raise exception 'y1_rollback_raw_functions_missing: found % of the three _y1_raw copies', n_found;
  end if;
end
$rb_fns$;

-- 3) red_line_ok 与 scale_entry_guard 恢复成 20261215010000 的定义。
--    触发器只在 insert 时跑，和那一版一样。
create or replace function yz_private.red_line_ok(r text, p text)
 returns boolean language sql immutable set search_path to ''
as $function$
 select case
  when p='edit_meds' then coalesce(r in ('nurse','supervisor','physician'), false)
  when p='see_dose' and coalesce(r='care_aide', false) then false
  when p='assess' and coalesce(r='care_aide', false) then false
  when coalesce(r in ('admin','other'), false) and p in ('see_records','see_dose','edit_meds','assess') then false
  else true end $function$;

create or replace function yz_private.scale_entry_guard() returns trigger
language plpgsql security definer set search_path to '' as $$
declare r text;
begin
  if coalesce(new.is_seed, false) then return new; end if;
  if new.tool_code in ('phq9','gad7') then
    r := yz_private.my_role_at(new.site_id);
    if coalesce(r,'') not in ('nurse','assessor') then raise exception 'scale_nurse_or_assessor_only'; end if;
    if new.score is null or new.score < 0 or new.score > (case when new.tool_code='phq9' then 27 else 21 end) then raise exception 'bad_score'; end if;
    if new.tool_code='phq9' and (nullif(new.answers->>'item9','') is null or (new.answers->>'item9') !~ '^[0-3]$') then raise exception 'phq9_item9_required'; end if;
  end if;
  return new;
end $$;

drop trigger if exists yz_assessment_results_scale_entry on public.yz_assessment_results;
create trigger yz_assessment_results_scale_entry before insert on public.yz_assessment_results
  for each row execute function yz_private.scale_entry_guard();

-- 前一份迁移加上的插入限制一并去掉，恢复到没有这条策略的状态。
drop policy if exists "yz_assessment_results: nurse or assessor writes" on public.yz_assessment_results;
drop policy if exists "yz_assessment_results: nurse or assessor updates" on public.yz_assessment_results;

-- 前一份迁移新增的辅助函数。视图已经删掉，不再被引用。不碰任何表里的行。
drop function if exists yz_private.install_masked_read_view(text, text[]);
drop function if exists yz_private.masked_view_write();
drop function if exists yz_private.mask_locked_display(jsonb);
drop function if exists yz_private.item_display_locked(text);
drop function if exists yz_private.licence_display_locked(text);

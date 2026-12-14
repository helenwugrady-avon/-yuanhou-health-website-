-- WZ-1214-16 · 测试轮修复（2026-12-14）
-- 只加新函数、一条红线、两条示例任务、一个测试账号的显示名。不删记录，不动旧迁移。
-- English: testing-round fixes. (1) red line: 护工 can never be given 看剂量 (the switch is locked);
-- (2) dose slots without medicine names for 护工, and a dose preview so 发这一剂 can ask for confirmation before
-- anything is recorded; (3) author names for records (rule 19); (4) 护工's own today's-task clients for the upload list;
-- (5) two fictional seed daily tasks owned by 护工 so the list is testable; (6) test account 'manager' shows one name.

-- 1) 红线：护工不能打开「看剂量」。发这一剂那一刻仍按规则 9 只看那一剂（yz_give_dose / yz_dose_preview）。
create or replace function yz_private.red_line_ok(r text, p text)
 returns boolean language sql immutable set search_path to '' as $$
 select case
  when p='edit_meds' then coalesce(r in ('nurse','supervisor','physician'), false)
  when p='see_dose' and coalesce(r='care_aide', false) then false
  when coalesce(r in ('admin','other'), false) and p in ('see_records','see_dose','edit_meds','assess') then false
  else true end $$;

-- 2a) 吃药提醒：只给时间，不给药名和剂量。打开页面不再自动写记录。
create or replace function public.yz_dose_slots(site text, person uuid)
 returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := (select auth.uid());
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 if not (yz_private.has_perm(site,'write_care') and yz_private.house_sees(site, person, 'see_patients')) then raise exception 'role_not_allowed'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object(
    'id', m.id, 'schedule', m.schedule,
    'given_today', (select count(*) from public.yz_entries e where e.kind='med_remind' and e.deleted_at is null
        and e.data->>'med_id' = m.id::text and coalesce((e.data->>'given')::boolean,false)
        and (e.created_at at time zone 'Asia/Shanghai')::date = (now() at time zone 'Asia/Shanghai')::date))
    order by m.created_at)
  from public.yz_meds m where m.site_id=site and m.person_id=person and m.deleted_at is null), '[]'::jsonb);
end $$;

-- 2b) 发这一剂之前先看这一剂（不记录发药，只记查看）；确认后才调用 yz_give_dose。
create or replace function public.yz_dose_preview(med_id uuid)
 returns jsonb language plpgsql security definer set search_path to '' as $$
declare uid uuid := (select auth.uid()); m public.yz_meds;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 select * into m from public.yz_meds where id=med_id and deleted_at is null;
 if not found then raise exception 'not_found'; end if;
 if not (yz_private.has_perm(m.site_id,'write_care') and yz_private.house_sees(m.site_id, m.person_id, 'see_patients')) then raise exception 'role_not_allowed'; end if;
 perform yz_private.audit('yz_dose_preview','yz_meds',m.id::text,'{}'::jsonb);
 return jsonb_build_object('id',m.id,'drug_name',m.drug_name,'dose',m.dose,'schedule',m.schedule);
end $$;

-- 3) 记录是谁写的（规则 19）：只返回工作人员的显示名，不返回家人和本人的账号资料。
create or replace function public.yz_author_names(ids uuid[])
 returns jsonb language plpgsql stable security definer set search_path to '' as $$
begin
 if (select auth.uid()) is null then raise exception 'not_signed_in'; end if;
 if coalesce(array_length(ids,1),0) > 300 then raise exception 'bad_item'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('user_id',a.user_id,'name',a.display_name))
   from public.yh_accounts a where a.user_id = any(ids) and a.role not in ('family','patient')), '[]'::jsonb);
end $$;

-- 4) 护工今天要服务的人：这座房子正在服务、且有「护工」负责的每日任务或今天（含已过期未完成）的任务。
create or replace function public.yz_aide_today(site text)
 returns jsonb language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := (select auth.uid());
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 if yz_private.my_role_at(site) is null then raise exception 'not_staff_here'; end if;
 return coalesce((select jsonb_agg(distinct ci.person_id)
   from public.yz_care_items ci
   where ci.deleted_at is null and ci.kind in ('followup','assist','plan')
     and ci.data->>'owner' = '护工'
     and coalesce(ci.data->>'status','') not in ('已完成','done','completed','已取消','cancelled')
     and (ci.kind='plan' or ci.data->>'mode'='maintain' or nullif(ci.data->>'due_on','') is null
          or (ci.data->>'due_on')::date <= (now() at time zone 'Asia/Shanghai')::date)
     and (yz_private.serves(site, ci.person_id) or yz_private.person_inst(ci.person_id)=site)), '[]'::jsonb);
end $$;

revoke all on function public.yz_dose_slots(text, uuid) from public, anon;
revoke all on function public.yz_dose_preview(uuid) from public, anon;
revoke all on function public.yz_author_names(uuid[]) from public, anon;
revoke all on function public.yz_aide_today(text) from public, anon;
grant execute on function public.yz_dose_slots(text, uuid) to authenticated;
grant execute on function public.yz_dose_preview(uuid) to authenticated;
grant execute on function public.yz_author_names(uuid[]) to authenticated;
grant execute on function public.yz_aide_today(text) to authenticated;

-- 5) 两条示例每日任务（虚构），护工负责，让「护工只看今天的人」能测。
insert into public.yz_care_items (id, person_id, kind, body, data, author_id, is_seed) values
 ('a7000000-0000-4000-8000-000000000001','4a000003-0000-4000-8000-000000000001','followup','示例：陪孙奶奶散步十分钟',
  jsonb_build_object('mode','maintain','owner','护工','due_on',null,'progress',''), null, true),
 ('a7000000-0000-4000-8000-000000000002','4a000004-0000-4000-8000-000000000001','followup','示例：提醒方示范喝水',
  jsonb_build_object('mode','maintain','owner','护工','due_on',null,'progress',''), null, true)
on conflict (id) do nothing;

-- 6) 同一个测试账号只用一个名字（页面再按房子显示「站长」或「小院负责人」）。
update public.yh_accounts set display_name = '示例负责人' where login = 'manager' and display_name = '示例健康管理师';

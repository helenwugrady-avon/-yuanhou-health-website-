-- yz_test_care_mgmt_1214_09
-- WZ-1214-09 care management on the TEST project only.
-- The test database also has yz_test_care_mgmt_1214_09b, which re-applied this script after the save function stopped using a variable named id.
-- Additive: new site type, one sample hospital, one test account, one table, two RPCs.
-- No row deletes. The house-type check is widened so 合作医院 can be stored.

alter table public.yz_sites drop constraint if exists yz_sites_house_type_check;
alter table public.yz_sites add constraint yz_sites_house_type_check
  check (house_type = any (array['home'::text, 'yizhan'::text, 'xiaoyuan'::text, 'yanglaoyuan'::text, 'hezuo'::text]));

alter table public.yz_health_records add column if not exists intake_source text;
alter table public.yz_health_records drop constraint if exists yz_health_records_intake_source_check;
alter table public.yz_health_records add constraint yz_health_records_intake_source_check
  check (intake_source is null or intake_source = '上传');

create or replace function yz_private.house_label(s text)
returns text language sql stable security definer set search_path to ''
as $$
  select case house_type
    when 'yanglaoyuan' then '养老院'
    when 'yizhan' then '健康驿站'
    when 'xiaoyuan' then '社区养老小院'
    when 'hezuo' then '合作医院'
    else '我的家' end
  from public.yz_sites where site_id = s
$$;

insert into public.yz_orgs (org_id, name, city_code, status, data, is_seed)
values ('ORG-0013', '示例·合作医院', 'deyang', 'verified', '{"sample":true,"kind":"hezuo"}'::jsonb, true)
on conflict (org_id) do nothing;

insert into public.yh_institutions (id, name, kind)
values ('INS-0019', '示例·合作医院老年科', 'hospital')
on conflict (id) do nothing;

insert into public.yz_sites (site_id, org_id, house_type, display_name, city_code, data, is_seed)
values ('INS-0019', 'ORG-0013', 'hezuo', '示例·合作医院老年科', 'deyang', '{"sample":true}'::jsonb, true)
on conflict (site_id) do nothing;

do $$
declare uid uuid;
begin
  select id into uid from auth.users where email = 'hospital@test.yuanhou.local';
  if uid is null then
    uid := extensions.gen_random_uuid();
    insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
      created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change, email_change_token_current, phone_change, phone_change_token, reauthentication_token)
    values ('00000000-0000-0000-0000-000000000000', uid, 'authenticated', 'authenticated', 'hospital@test.yuanhou.local',
      extensions.crypt('Demo1234', extensions.gen_salt('bf')), now(),
      jsonb_build_object('provider','email','providers', array['email'], 'yh_test', true),
      jsonb_build_object('display_name', '示例·老年科医师'), now(), now(), '', '', '', '', '', '', '', '');
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (uid::text, uid, jsonb_build_object('sub', uid::text, 'email', 'hospital@test.yuanhou.local', 'email_verified', true), 'email', now(), now(), now());
  end if;
  insert into public.yz_staff_roles (user_id, site_id, house_role, work_type, starts_on, is_seed, data)
  select uid, 'INS-0019', 'physician', 'full_time', current_date, true, '{"sample":true}'::jsonb
  where not exists (
    select 1 from public.yz_staff_roles r
    where r.user_id = uid and r.site_id = 'INS-0019' and r.house_role = 'physician' and r.deleted_at is null
  );
end $$;

-- Sample person 示例·孙奶奶 is shared to the hospital after consent, and the house then serves her.
insert into public.yz_consents (person_id, site_id, consenter_person_id, consenter_relation, items, expiry_kind, data, is_seed)
select '4a000003-0000-4000-8000-000000000001', 'INS-0019', '4a000003-0000-4000-8000-000000000001', '本人',
  array['prior_records']::text[], 'service_end_plus_3m', '{"sample":true,"note":"示例·家人同意后分享"}'::jsonb, true
where not exists (
  select 1 from public.yz_consents c
  where c.person_id = '4a000003-0000-4000-8000-000000000001' and c.site_id = 'INS-0019' and c.revoked_at is null
);

insert into public.yz_services (person_id, site_id, service_type, starts_on, status, data, is_seed)
select '4a000003-0000-4000-8000-000000000001', 'INS-0019', '就医协助', current_date, 'current',
  '{"sample":true,"via":"consent"}'::jsonb, true
where not exists (
  select 1 from public.yz_services v
  where v.person_id = '4a000003-0000-4000-8000-000000000001' and v.site_id = 'INS-0019' and v.deleted_at is null and v.status = 'current'
);

create table if not exists public.yz_care_items (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.yz_people(id),
  kind text not null,
  body text,
  data jsonb not null default '{}'::jsonb,
  author_id uuid,
  is_seed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  deleted_at timestamptz,
  constraint yz_care_items_kind_check check (kind = any (array['condition','meeting','plan','followup','suggestion','confirm','nurse_ok','opt'])),
  constraint yz_care_items_body_check check (body is null or length(body) <= 400),
  constraint yz_care_items_data_check check (jsonb_typeof(data) = 'object' and pg_column_size(data) < 20000)
);

create index if not exists yz_care_items_person_idx on public.yz_care_items (person_id) where deleted_at is null;

alter table public.yz_care_items enable row level security;

create or replace function yz_private.care_can_open(p uuid)
returns boolean language plpgsql stable security definer set search_path to ''
as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null or p is null then return false; end if;
  if yz_private.is_webteam() then return true; end if;
  if yz_private.has_home_access(p) then return true; end if;
  if exists (
    select 1 from public.yz_staff_roles r
    where r.user_id = uid and r.deleted_at is null
      and r.starts_on <= current_date and (r.ends_on is null or r.ends_on >= current_date)
      and yz_private.has_perm(r.site_id, 'see_records')
      and (
        yz_private.house_sees(r.site_id, p, 'see_patients')
        or yz_private.person_inst(p) = r.site_id
        or yz_private.consent_ok(p, r.site_id, 'prior_records')
      )
  ) then return true; end if;
  if exists (select 1 from public.yz_org_admins a where a.user_id = uid and a.deleted_at is null)
     and yz_private.house_sees_person(p) then return true; end if;
  return false;
end $$;

create or replace function yz_private.care_actor(p uuid)
returns text language plpgsql stable security definer set search_path to ''
as $$
declare uid uuid := (select auth.uid()); r text;
begin
  if uid is null then return 'none'; end if;
  if yz_private.is_webteam() then return 'web'; end if;
  if exists (select 1 from public.yz_org_admins a where a.user_id = uid and a.deleted_at is null)
     and not exists (
       select 1 from public.yz_staff_roles s
       where s.user_id = uid and s.deleted_at is null
         and s.starts_on <= current_date and (s.ends_on is null or s.ends_on >= current_date)
         and s.house_role <> 'admin'
     ) then return 'orglead'; end if;
  if yz_private.has_home_access(p) and not exists (
    select 1 from public.yz_staff_roles s
    where s.user_id = uid and s.deleted_at is null
      and s.starts_on <= current_date and (s.ends_on is null or s.ends_on >= current_date)
      and s.house_role <> 'admin'
  ) then return 'family'; end if;
  select s.house_role into r
  from public.yz_staff_roles s
  where s.user_id = uid and s.deleted_at is null
    and s.starts_on <= current_date and (s.ends_on is null or s.ends_on >= current_date)
    and (
      yz_private.house_sees(s.site_id, p, 'see_patients')
      or yz_private.person_inst(p) = s.site_id
      or yz_private.consent_ok(p, s.site_id, 'prior_records')
    )
  order by case s.house_role
    when 'physician' then 1 when 'nurse' then 2 when 'supervisor' then 2
    when 'yuanzhang' then 3 when 'zhanzhang' then 3 when 'xiaoyuan_lead' then 3
    when 'care_aide' then 4 when 'admin' then 9 else 5 end
  limit 1;
  if r in ('yuanzhang','zhanzhang','xiaoyuan_lead') then return 'lead'; end if;
  if r in ('nurse','supervisor') then return 'nurse'; end if;
  if r = 'physician' then return 'physician'; end if;
  if r = 'care_aide' then return 'aide'; end if;
  if r = 'admin' then return 'desk'; end if;
  if r is not null then return 'other'; end if;
  if exists (select 1 from public.yz_org_admins a where a.user_id = uid and a.deleted_at is null) then return 'orglead'; end if;
  return 'none';
end $$;

drop policy if exists "yz_care_items: read" on public.yz_care_items;
create policy "yz_care_items: read" on public.yz_care_items
  for select to authenticated
  using (deleted_at is null and (yz_private.is_webteam() or yz_private.care_can_open(person_id)));

revoke all on public.yz_care_items from public, anon;
grant select on public.yz_care_items to authenticated;

create or replace function public.yz_care_bundle(person uuid)
returns jsonb language plpgsql stable security definer set search_path to ''
as $$
declare
  uid uuid := (select auth.uid());
  actor text := yz_private.care_actor(person);
  aide boolean := actor = 'aide';
  houses jsonb;
  tasks jsonb;
  items jsonb;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if actor = 'desk' then raise exception 'front_desk'; end if;
  if actor = 'none' or not yz_private.care_can_open(person) then raise exception 'no_access'; end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'site_id', v.site_id,
    'name', coalesce(st.display_name, v.site_id),
    'type', st.house_type,
    'service', v.service_type
  ) order by v.site_id), '[]'::jsonb) into houses
  from public.yz_services v
  join public.yz_sites st on st.site_id = v.site_id
  where v.person_id = person and v.deleted_at is null and v.status = 'current'
    and v.starts_on <= current_date and (v.ends_on is null or v.ends_on >= current_date);
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', e.id,
    'body', case when aide and (coalesce(e.body,'') ~ '药' or coalesce(e.data->>'doc_kind','') = '处方')
      then '已有一条记录（药名不在这里显示）' else e.body end,
    'site_id', e.institution_id,
    'assist', e.data->>'assist',
    'owner', e.data->>'owner',
    'due_on', e.data->>'due_on',
    'status', e.data->>'status',
    'visit', coalesce(e.data->>'visit','') = '1',
    'media_id', e.data->>'media_id',
    'doc_kind', case when aide and e.data->>'doc_kind' = '处方' then '' else e.data->>'doc_kind' end,
    'intake_source', e.data->>'intake_source',
    'created_at', e.created_at
  ) order by e.created_at desc), '[]'::jsonb) into tasks
  from public.yz_entries e
  where e.person_id = person and e.deleted_at is null and e.kind = 'task' and e.data->>'care' = '1';
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', c.id,
    'kind', c.kind,
    'body', case when aide and c.kind = 'suggestion' then '' else c.body end,
    'data', case when aide and c.kind = 'suggestion' then (c.data - 'text') else c.data end,
    'created_at', c.created_at
  ) order by c.created_at), '[]'::jsonb) into items
  from public.yz_care_items c
  where c.person_id = person and c.deleted_at is null;
  return jsonb_build_object(
    'actor', actor,
    'write', actor in ('family','lead','nurse','physician','aide'),
    'houses', houses,
    'tasks', tasks,
    'items', items,
    'nurse_on_team', exists (
      select 1 from public.yz_staff_roles r
      join public.yz_services v on v.site_id = r.site_id and v.person_id = person and v.status = 'current' and v.deleted_at is null
      where r.deleted_at is null and r.house_role in ('nurse','supervisor')
        and r.starts_on <= current_date and (r.ends_on is null or r.ends_on >= current_date)
    )
  );
end $$;

create or replace function public.yz_care_inbox(site text)
returns jsonb language plpgsql stable security definer set search_path to ''
as $$
declare uid uuid := (select auth.uid());
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if yz_private.my_role_at(site) is null or not yz_private.has_perm(site, 'see_records') then
    raise exception 'no_access';
  end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'person_id', c.person_id,
      'name', pe.display_name,
      'yh_no', pe.yh_no,
      'serving', yz_private.serves(site, c.person_id)
    ) order by pe.display_name)
    from public.yz_consents c
    join public.yz_people pe on pe.id = c.person_id and pe.deleted_at is null
    where c.site_id = site and c.revoked_at is null
      and (c.expires_at is null or c.expires_at > now())
  ), '[]'::jsonb);
end $$;

create or replace function public.yz_care_save(payload jsonb)
returns jsonb language plpgsql security definer set search_path to ''
as $$
declare
  uid uuid := (select auth.uid());
  p uuid := nullif(payload->>'person_id','')::uuid;
  act text := payload->>'action';
  actor text;
  aide boolean;
  rid uuid;
  site text;
  assist text;
  visit boolean;
  st text;
  owner text;
  due text;
  body text;
  entry uuid;
  media uuid;
  doc text;
  cond uuid;
  mode text;
  rec record;
  team boolean;
  proposed boolean;
begin
  if uid is null then raise exception 'not_signed_in'; end if;
  if p is null then raise exception 'not_found'; end if;
  actor := yz_private.care_actor(p);
  aide := actor = 'aide';
  if actor = 'desk' then raise exception 'front_desk'; end if;
  if actor = 'none' or not yz_private.care_can_open(p) then raise exception 'no_access'; end if;
  if act = 'clear_mine' then
    if actor in ('web','orglead') then raise exception 'no_access'; end if;
    update public.yz_care_items set deleted_at = now(), updated_at = now()
    where person_id = p and author_id = uid and is_seed = false and deleted_at is null;
    return jsonb_build_object('ok', true);
  end if;
  if actor not in ('family','lead','nurse','physician','aide') then raise exception 'role_not_allowed'; end if;

  if act = 'opt' then
    if actor <> 'family' then raise exception 'consenter_must_be_you'; end if;
    insert into public.yz_care_items (person_id, kind, body, data, author_id)
    values (p, 'opt', case when coalesce(payload->>'on','') = '1' then '已选择医疗团队照护会议' else '未选择医疗团队照护会议' end,
      jsonb_build_object('on', coalesce(payload->>'on','') = '1'), uid)
    returning id into rid;
    return jsonb_build_object('id', rid);
  end if;

  if act = 'condition' then
    if actor not in ('nurse','lead','family') then raise exception 'role_not_allowed'; end if;
    if nullif(payload->>'name','') is null then raise exception 'name_required'; end if;
    if length(payload->>'name') > 40 then raise exception 'bad_item'; end if;
    if coalesce(payload->>'control','good') not in ('good','unstable','uncontrolled') then raise exception 'bad_item'; end if;
    team := coalesce(payload->>'medical_team','') = '1' and actor in ('nurse','lead');
    proposed := actor = 'family' and coalesce(payload->>'medical_team','') = '1';
    cond := nullif(payload->>'id','')::uuid;
    if cond is not null then
      update public.yz_care_items set
        body = payload->>'name',
        data = jsonb_build_object(
          'medical_team', team,
          'treating', coalesce(nullif(payload->>'treating',''), '无固定医生'),
          'control', coalesce(payload->>'control','good'),
          'system', coalesce(payload->>'system',''),
          'proposed', proposed
        ),
        updated_at = now()
      where id = cond and person_id = p and kind = 'condition' and deleted_at is null
      returning id into rid;
      if rid is null then raise exception 'not_found'; end if;
    else
      insert into public.yz_care_items (person_id, kind, body, data, author_id)
      values (p, 'condition', payload->>'name', jsonb_build_object(
        'medical_team', team,
        'treating', coalesce(nullif(payload->>'treating',''), '无固定医生'),
        'control', coalesce(payload->>'control','good'),
        'system', coalesce(payload->>'system',''),
        'proposed', proposed
      ), uid) returning id into rid;
    end if;
    return jsonb_build_object('id', rid);
  end if;

  if act = 'control' then
    if actor not in ('nurse','lead') then raise exception 'role_not_allowed'; end if;
    if coalesce(payload->>'control','') not in ('good','unstable','uncontrolled') then raise exception 'bad_item'; end if;
    update public.yz_care_items set data = data || jsonb_build_object('control', payload->>'control'), updated_at = now()
    where id = nullif(payload->>'id','')::uuid and person_id = p and kind = 'condition' and deleted_at is null
    returning id into rid;
    if rid is null then raise exception 'not_found'; end if;
    return jsonb_build_object('id', rid);
  end if;

  if act = 'meeting' then
    if actor not in ('lead','nurse') then raise exception 'role_not_allowed'; end if;
    if coalesce(payload->>'kind','lifestyle') <> 'lifestyle' then raise exception 'bad_item'; end if;
    insert into public.yz_care_items (person_id, kind, body, data, author_id)
    values (p, 'meeting', '生活方式团队照护会议', jsonb_build_object(
      'kind', 'lifestyle',
      'pillars', coalesce(payload->'pillars', '[]'::jsonb),
      'also', coalesce(payload->'also', '[]'::jsonb)
    ), uid) returning id into rid;
    return jsonb_build_object('id', rid);
  end if;

  if act = 'plan' then
    if actor not in ('lead','nurse') then raise exception 'role_not_allowed'; end if;
    if nullif(payload->>'pillar','') is null then raise exception 'bad_item'; end if;
    if coalesce(payload->>'approach','') ~ '改药|调药|停药|加药' then raise exception 'red_line'; end if;
    update public.yz_care_items set deleted_at = now(), updated_at = now()
    where person_id = p and kind = 'plan' and deleted_at is null and data->>'pillar' = payload->>'pillar' and author_id = uid and is_seed = false;
    insert into public.yz_care_items (person_id, kind, body, data, author_id)
    values (p, 'plan', coalesce(payload->>'approach',''), jsonb_build_object(
      'pillar', payload->>'pillar',
      'owner', coalesce(nullif(payload->>'owner',''), '护工'),
      'approach', coalesce(payload->>'approach','')
    ), uid) returning id into rid;
    return jsonb_build_object('id', rid);
  end if;

  if act = 'confirm' then
    if actor <> 'lead' then raise exception 'house_lead_only'; end if;
    insert into public.yz_care_items (person_id, kind, body, data, author_id)
    values (p, 'confirm', '团队已确认', jsonb_build_object('at', now()), uid) returning id into rid;
    return jsonb_build_object('id', rid);
  end if;

  if act = 'nurse_ok' then
    if actor <> 'nurse' then raise exception 'role_not_allowed'; end if;
    insert into public.yz_care_items (person_id, kind, body, data, author_id)
    values (p, 'nurse_ok', '护士已确认和医生有关的部分', jsonb_build_object('at', now()), uid) returning id into rid;
    return jsonb_build_object('id', rid);
  end if;

  if act = 'followup' then
    if actor not in ('nurse','lead','family') then raise exception 'role_not_allowed'; end if;
    mode := coalesce(payload->>'mode','remind');
    if mode not in ('maintain','remind','cooperate','recommend','link') then raise exception 'bad_item'; end if;
    owner := coalesce(nullif(payload->>'owner',''), case when actor = 'family' then '家人' when actor = 'nurse' then '护士' else '房子负责人' end);
    due := nullif(payload->>'due_on','');
    if mode <> 'maintain' and due is null then raise exception 'expiry_required'; end if;
    insert into public.yz_care_items (person_id, kind, body, data, author_id)
    values (p, 'followup', coalesce(payload->>'label', mode), jsonb_build_object(
      'condition_id', payload->>'condition_id',
      'mode', mode,
      'owner', owner,
      'due_on', due,
      'progress', coalesce(payload->>'progress','')
    ), uid) returning id into rid;
    select r.site_id into site from public.yz_staff_roles r
    where r.user_id = uid and r.deleted_at is null
      and r.starts_on <= current_date and (r.ends_on is null or r.ends_on >= current_date)
      and yz_private.has_perm(r.site_id, 'write_care')
      and (yz_private.house_sees(r.site_id, p, 'see_patients') or yz_private.person_inst(p) = r.site_id)
    order by case when yz_private.serves(r.site_id, p) then 0 else 1 end
    limit 1;
    if site is null then site := yz_private.person_inst(p); end if;
    insert into public.yz_entries (institution_id, person_id, kind, body, data, author_id, author_role)
    values (site, p, 'task', coalesce(payload->>'label','跟进'), jsonb_build_object(
      'care','1','followup', rid::text, 'mode', mode, 'owner', owner, 'due_on', coalesce(due,''),
      'status', case when mode = 'maintain' then '待去' else '待去' end, 'visit','0'
    ), uid, actor) returning id into entry;
    return jsonb_build_object('id', rid, 'entry_id', entry);
  end if;

  if act = 'suggest' then
    if actor <> 'physician' then raise exception 'role_not_allowed'; end if;
    if coalesce((select c.data->>'on' from public.yz_care_items c where c.person_id = p and c.kind = 'opt' and c.deleted_at is null order by c.created_at desc limit 1), '') <> 'true' then
      raise exception 'not_opted';
    end if;
    body := btrim(coalesce(payload->>'body',''));
    if body = '' then raise exception 'name_required'; end if;
    if length(body) > 200 then raise exception 'bad_item'; end if;
    if body ~ '改药|调药|停药|加药|剂量' then raise exception 'red_line'; end if;
    insert into public.yz_care_items (person_id, kind, body, data, author_id)
    values (p, 'suggestion', body, jsonb_build_object('decision','pending'), uid) returning id into rid;
    return jsonb_build_object('id', rid);
  end if;

  if act = 'decide' then
    if actor <> 'family' then raise exception 'consenter_must_be_you'; end if;
    select * into rec from public.yz_care_items c
    where c.id = nullif(payload->>'id','')::uuid and c.person_id = p and c.kind = 'suggestion' and c.deleted_at is null;
    if rec.id is null then raise exception 'not_found'; end if;
    if coalesce(payload->>'accept','') = '1' then
      update public.yz_care_items set data = data || jsonb_build_object('decision','accepted'), updated_at = now() where id = rec.id;
      site := yz_private.person_inst(p);
      insert into public.yz_entries (institution_id, person_id, kind, body, data, author_id, author_role)
      values (site, p, 'task', rec.body, jsonb_build_object(
        'care','1','from_suggestion', rec.id::text, 'owner', coalesce(nullif(payload->>'owner',''), '护士'),
        'due_on', coalesce(nullif(payload->>'due_on',''), to_char(current_date + 7, 'YYYY-MM-DD')),
        'status','待办','visit','0','medical','1'
      ), uid, 'family') returning id into entry;
      return jsonb_build_object('id', rec.id, 'entry_id', entry);
    else
      update public.yz_care_items set data = data || jsonb_build_object('decision','declined'), updated_at = now() where id = rec.id;
      return jsonb_build_object('id', rec.id);
    end if;
  end if;

  if act = 'assist' then
    if actor not in ('family','lead','nurse','physician','aide') then raise exception 'role_not_allowed'; end if;
    assist := payload->>'assist';
    if assist not in ('ride','book','escort','tele') then raise exception 'bad_item'; end if;
    visit := assist in ('book','escort','tele');
    owner := coalesce(nullif(payload->>'owner',''), case actor when 'aide' then '护工' when 'nurse' then '护士' when 'family' then '家人' when 'physician' then '医师' else '房子负责人' end);
    due := coalesce(nullif(payload->>'due_on',''), to_char(current_date, 'YYYY-MM-DD'));
    body := case assist when 'ride' then '约车' when 'book' then '预约挂号' when 'escort' then '陪诊' else '远程问诊' end;
    select r.site_id into site from public.yz_staff_roles r
    where r.user_id = uid and r.deleted_at is null
      and r.starts_on <= current_date and (r.ends_on is null or r.ends_on >= current_date)
      and yz_private.has_perm(r.site_id, 'write_care')
      and (yz_private.house_sees(r.site_id, p, 'see_patients') or yz_private.person_inst(p) = r.site_id or yz_private.consent_ok(p, r.site_id, 'prior_records'))
    order by case when yz_private.serves(r.site_id, p) then 0 else 1 end
    limit 1;
    if site is null then site := yz_private.person_inst(p); end if;
    if site is null then raise exception 'unknown_house'; end if;
    insert into public.yz_entries (institution_id, person_id, kind, body, data, author_id, author_role)
    values (site, p, 'task', body || ' · 只做就医协助', jsonb_build_object(
      'care','1','assist', assist, 'owner', owner, 'due_on', due, 'status','已预约',
      'visit', case when visit then '1' else '0' end
    ), uid, actor) returning id into entry;
    return jsonb_build_object('id', entry);
  end if;

  if act = 'assist_status' then
    entry := nullif(payload->>'entry_id','')::uuid;
    st := payload->>'status';
    if st not in ('已预约','已陪同','已完成','待办','待去') then raise exception 'bad_item'; end if;
    select * into rec from public.yz_entries e where e.id = entry and e.person_id = p and e.deleted_at is null and e.kind = 'task';
    if rec.id is null then raise exception 'not_found'; end if;
    if st = '已完成' and coalesce(rec.data->>'visit','') = '1' and nullif(rec.data->>'media_id','') is null and nullif(rec.data->>'family_media_id','') is null then
      raise exception 'upload_required';
    end if;
    update public.yz_entries set data = data || jsonb_build_object('status', st), updated_at = now() where id = entry;
    return jsonb_build_object('id', entry);
  end if;

  if act = 'attach' then
    entry := nullif(payload->>'entry_id','')::uuid;
    media := nullif(payload->>'media_id','')::uuid;
    doc := payload->>'doc_kind';
    if doc not in ('病历','检查报告','处方') then raise exception 'bad_item'; end if;
    if media is null then raise exception 'not_found'; end if;
    select * into rec from public.yz_entries e where e.id = entry and e.person_id = p and e.deleted_at is null and e.kind = 'task';
    if rec.id is null then raise exception 'not_found'; end if;
    if coalesce(rec.data->>'visit','') <> '1' then raise exception 'bad_item'; end if;
    insert into public.yz_health_records (
      person_id, site_id, name, value, record_type, source, intake_source, recorded_on,
      media_id, entered_by, entered_role, data, checked
    ) values (
      p, rec.institution_id, '就诊资料', '已上传', 'hospital_doc',
      case when actor = 'family' then 'self' else 'house' end,
      '上传', current_date,
      case when exists (select 1 from public.yz_media m where m.id = media and m.deleted_at is null) then media else null end,
      uid, actor,
      jsonb_build_object('doc_kind', doc, 'visit_entry_id', entry::text, 'intake_source', '上传',
        'family_media_id', case when exists (select 1 from public.yz_family_media m where m.id = media) then media::text else '' end),
      false
    ) returning id into rid;
    update public.yz_entries set data = data || jsonb_build_object(
      'status','已完成','media_id', media::text,'doc_kind', doc,'intake_source','上传','health_record_id', rid::text
    ), updated_at = now() where id = entry;
    return jsonb_build_object('id', rid, 'entry_id', entry);
  end if;

  if act = 'open_service' then
    site := payload->>'site_id';
    if coalesce(yz_private.site_type(site), '') <> 'hezuo' then raise exception 'unknown_house'; end if;
    if yz_private.my_role_at(site) not in ('physician','yuanzhang','zhanzhang','xiaoyuan_lead') then raise exception 'role_not_allowed'; end if;
    if not exists (
      select 1 from public.yz_consents c where c.person_id = p and c.site_id = site and c.revoked_at is null
        and (c.expires_at is null or c.expires_at > now())
    ) then raise exception 'consent_required'; end if;
    if yz_private.serves(site, p) then raise exception 'already_serving'; end if;
    insert into public.yz_services (person_id, site_id, service_type, starts_on, status, started_by, data)
    values (p, site, '就医协助', current_date, 'current', uid, '{"via":"consent"}'::jsonb)
    returning id into rid;
    return jsonb_build_object('id', rid);
  end if;

  raise exception 'bad_item';
end $$;

revoke all on function public.yz_care_bundle(uuid) from public, anon;
revoke all on function public.yz_care_inbox(text) from public, anon;
revoke all on function public.yz_care_save(jsonb) from public, anon;
grant execute on function public.yz_care_bundle(uuid) to authenticated;
grant execute on function public.yz_care_inbox(text) to authenticated;
grant execute on function public.yz_care_save(jsonb) to authenticated;

-- Example conditions for 示例·孙奶奶. Testers can change the control tag; these rows stay as the sample.
insert into public.yz_care_items (person_id, kind, body, data, is_seed)
select '4a000003-0000-4000-8000-000000000001', 'condition', '高血压',
  '{"medical_team":true,"treating":"示例·社区医院心内科","control":"good","system":"心血管系统","proposed":false}'::jsonb, true
where not exists (select 1 from public.yz_care_items c where c.person_id = '4a000003-0000-4000-8000-000000000001' and c.kind = 'condition' and c.body = '高血压' and c.deleted_at is null);

insert into public.yz_care_items (person_id, kind, body, data, is_seed)
select '4a000003-0000-4000-8000-000000000001', 'condition', '示例·糖尿病',
  '{"medical_team":true,"treating":"示例·市医院内分泌科、示例·社区医院","control":"uncontrolled","system":"内分泌与代谢","proposed":false}'::jsonb, true
where not exists (select 1 from public.yz_care_items c where c.person_id = '4a000003-0000-4000-8000-000000000001' and c.kind = 'condition' and c.body = '示例·糖尿病' and c.deleted_at is null);

insert into public.yz_care_items (person_id, kind, body, data, is_seed)
select '4a000003-0000-4000-8000-000000000001', 'condition', '膝盖不好，走路慢',
  '{"medical_team":false,"treating":"无固定医生","control":"uncontrolled","system":"骨骼肌肉系统","proposed":false}'::jsonb, true
where not exists (select 1 from public.yz_care_items c where c.person_id = '4a000003-0000-4000-8000-000000000001' and c.kind = 'condition' and c.body = '膝盖不好，走路慢' and c.deleted_at is null);

notify pgrst, 'reload schema';

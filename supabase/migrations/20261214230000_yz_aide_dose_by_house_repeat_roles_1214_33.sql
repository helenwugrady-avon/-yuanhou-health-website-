-- Round 6 / 33: 护工发药按房子类型；「今天再发一次」只有护士、护理主管、医师（Helen 12/14 6:24 PM 第 1、4 条）
create or replace function yz_private.aide_remind_only(s text) returns boolean
language sql stable security definer set search_path to '' as $$
  select yz_private.my_role_at(s) = 'care_aide' and coalesce(yz_private.site_type(s),'') in ('yizhan','home')
$$;

create or replace function yz_private.can_repeat_dose(s text) returns boolean
language sql stable security definer set search_path to '' as $$
  select coalesce(yz_private.my_role_at(s),'') in ('nurse','supervisor','physician')
$$;

create or replace function public.yz_dose_preview(med_id uuid)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); m public.yz_meds; g int; tpd int; n int;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 select * into m from public.yz_meds where id=med_id and deleted_at is null;
 if not found then raise exception 'not_found'; end if;
 if not (yz_private.has_perm(m.site_id,'write_care') and yz_private.house_sees(m.site_id, m.person_id, 'see_patients')) then raise exception 'role_not_allowed'; end if;
 if yz_private.aide_remind_only(m.site_id) then raise exception 'aide_remind_only'; end if;
 perform yz_private.audit('yz_dose_preview','yz_meds',m.id::text,'{}'::jsonb);
 g := yz_private.dose_given_today(m.id); tpd := yz_private.dose_times_per_day(m.schedule);
 select count(*) into n from public.yz_meds x where x.site_id=m.site_id and x.person_id=m.person_id and x.deleted_at is null
   and (x.created_at < m.created_at or (x.created_at = m.created_at and x.id <= m.id));
 return jsonb_build_object('id',m.id,'drug_name',m.drug_name,'dose',m.dose,'schedule',m.schedule,'slot_no',n,
   'given_today',g,'times_per_day',tpd,'already_given', g >= tpd,
   'can_repeat', yz_private.can_repeat_dose(m.site_id));
end $function$;

create or replace function public.yz_give_dose(med_id uuid, confirm_repeat boolean)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); m public.yz_meds; eid uuid; g int; tpd int;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 select * into m from public.yz_meds where id=med_id and deleted_at is null;
 if not found then raise exception 'not_found'; end if;
 if not (yz_private.has_perm(m.site_id,'write_care') and yz_private.house_sees(m.site_id, m.person_id, 'see_patients')) then raise exception 'role_not_allowed'; end if;
 if yz_private.aide_remind_only(m.site_id) then raise exception 'aide_remind_only'; end if;
 g := yz_private.dose_given_today(m.id); tpd := yz_private.dose_times_per_day(m.schedule);
 if g >= tpd and not coalesce(confirm_repeat,false) then raise exception 'dose_already_given_today'; end if;
 if g >= tpd and not yz_private.can_repeat_dose(m.site_id) then raise exception 'repeat_nurse_only'; end if;
 insert into public.yz_entries(institution_id,person_id,kind,body,data,author_id,author_role)
  values (m.site_id,m.person_id,'med_remind','已发药（剂量只在发药时显示）',
    jsonb_build_object('med_id',m.id,'given',true,'repeat_confirmed', (g >= tpd)),uid,yz_private.my_role_at(m.site_id))
  returning id into eid;
 perform yz_private.audit('yz_give_dose','yz_meds',m.id::text,jsonb_build_object('entry',eid,'given_today_before',g,'repeat_confirmed',(g >= tpd)));
 return jsonb_build_object('entry_id',eid,'drug_name',m.drug_name,'dose',m.dose,'schedule',m.schedule);
end $function$;

-- 驿站示例用药（虚构），用来测试驿站护工只提醒。已有同名的就不再加。
insert into public.yz_meds(id, person_id, site_id, drug_name, dose, schedule, is_seed)
select 'a4000000-0000-4000-8000-000000000041', '4a000004-0000-4000-8000-000000000001', 'INS-0004', '示例药E', '1 片（示例）', '每日晚饭后', true
where not exists (select 1 from public.yz_meds where site_id='INS-0004' and person_id='4a000004-0000-4000-8000-000000000001' and deleted_at is null);

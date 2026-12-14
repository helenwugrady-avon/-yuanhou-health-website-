-- yz_dose_repeat_warning_1214_24
-- Duet retest 2026-12-14 15:10 ET: a once-a-day medicine could be given (发这一剂) twice on the same day with no warning.
-- yz_dose_preview now also returns given_today, times_per_day (from the schedule text) and already_given.
-- yz_give_dose gains confirm_repeat: when today's doses for this medicine already reach the schedule, it refuses with
-- 'dose_already_given_today' unless the staff member explicitly confirmed again (confirm_repeat = true).
-- The old one-argument yz_give_dose(uuid) is kept and calls the new one with confirm_repeat = false.
-- TEST project only.

create or replace function yz_private.dose_times_per_day(s text)
 returns integer language sql immutable set search_path to ''
as $function$
 select case
   when s is null then 1
   when s ~ '(四次|4次)' then 4
   when s ~ '(三次|3次)' then 3
   when s ~ '(两次|二次|2次)' then 2
   when s ~ '每\s*[0-9]+\s*(小时|h)' then greatest(1, 24 / nullif((regexp_match(s, '每\s*([0-9]+)\s*(小时|h)'))[1]::int, 0))
   else 1 end
$function$;

create or replace function yz_private.dose_given_today(m uuid)
 returns integer language sql stable security definer set search_path to ''
as $function$
 select count(*)::int from public.yz_entries e where e.kind='med_remind' and e.deleted_at is null
   and e.data->>'med_id' = m::text and coalesce((e.data->>'given')::boolean,false)
   and (e.created_at at time zone 'Asia/Shanghai')::date = (now() at time zone 'Asia/Shanghai')::date
$function$;

create or replace function public.yz_dose_preview(med_id uuid)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); m public.yz_meds; g int; tpd int;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 select * into m from public.yz_meds where id=med_id and deleted_at is null;
 if not found then raise exception 'not_found'; end if;
 if not (yz_private.has_perm(m.site_id,'write_care') and yz_private.house_sees(m.site_id, m.person_id, 'see_patients')) then raise exception 'role_not_allowed'; end if;
 perform yz_private.audit('yz_dose_preview','yz_meds',m.id::text,'{}'::jsonb);
 g := yz_private.dose_given_today(m.id); tpd := yz_private.dose_times_per_day(m.schedule);
 return jsonb_build_object('id',m.id,'drug_name',m.drug_name,'dose',m.dose,'schedule',m.schedule,
   'given_today',g,'times_per_day',tpd,'already_given', g >= tpd);
end $function$;

create or replace function public.yz_give_dose(med_id uuid, confirm_repeat boolean default false)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); m public.yz_meds; eid uuid; g int; tpd int;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 select * into m from public.yz_meds where id=med_id and deleted_at is null;
 if not found then raise exception 'not_found'; end if;
 if not (yz_private.has_perm(m.site_id,'write_care') and yz_private.house_sees(m.site_id, m.person_id, 'see_patients')) then raise exception 'role_not_allowed'; end if;
 g := yz_private.dose_given_today(m.id); tpd := yz_private.dose_times_per_day(m.schedule);
 if g >= tpd and not coalesce(confirm_repeat,false) then raise exception 'dose_already_given_today'; end if;
 insert into public.yz_entries(institution_id,person_id,kind,body,data,author_id,author_role)
  values (m.site_id,m.person_id,'med_remind','已发药（剂量只在发药时显示）',
    jsonb_build_object('med_id',m.id,'given',true,'repeat_confirmed', (g >= tpd)),uid,yz_private.my_role_at(m.site_id))
  returning id into eid;
 perform yz_private.audit('yz_give_dose','yz_meds',m.id::text,jsonb_build_object('entry',eid,'given_today_before',g,'repeat_confirmed',(g >= tpd)));
 return jsonb_build_object('entry_id',eid,'drug_name',m.drug_name,'dose',m.dose,'schedule',m.schedule);
end $function$;

revoke all on function public.yz_give_dose(uuid, boolean) from public, anon;
grant execute on function public.yz_give_dose(uuid, boolean) to authenticated;
revoke all on function public.yz_dose_preview(uuid) from public, anon;
grant execute on function public.yz_dose_preview(uuid) to authenticated;

-- yz_dose_old_overload_1214_27
-- Follow-up to migration 26: yz_give_dose(uuid, boolean) had default false, so calling yz_give_dose(uuid) was ambiguous.
-- The function is dropped and recreated (same body), without the default, so the old one-argument call reaches yz_give_dose(uuid), which checks repeats.
-- The site always sends confirm_repeat. TEST project only.
drop function public.yz_give_dose(uuid, boolean);
create function public.yz_give_dose(med_id uuid, confirm_repeat boolean)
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

-- yz_dose_aide_repeat_guard_1214_26
-- Round 4 (2026-12-14), found while writing the user manuals.
-- 1) The one-argument yz_give_dose(uuid) still inserted a dose with no repeat check (migration 24 meant it to call the
--    new version). It now calls yz_give_dose(med_id, false), so a repeat is refused unless confirmed again.
--    Also a BEFORE INSERT guard on yz_entries: nobody can add a "given" dose row directly (only the function records doses),
--    and a repeat on the same day must carry repeat_confirmed = true.
-- 2) Manual finding: the 护工 confirm step showed the medicine name and dose. Rule 9 keeps one exception: 护工 sees the
--    name and dose of that one dose at the moment of giving it. This migration does NOT remove that exception; it only adds
--    slot_no (第几剂, same order as yz_dose_slots) so the screen can show 「第①剂 · 时间」 next to it.
--    Whether to drop the exception is left for Helen to decide.
-- No records are changed or deleted. TEST project only.

create or replace function public.yz_give_dose(med_id uuid)
 returns jsonb language sql security definer set search_path to ''
as $function$
 select public.yz_give_dose(med_id, false)
$function$;

create or replace function yz_private.dose_insert_guard()
 returns trigger language plpgsql security invoker set search_path to ''
as $function$
declare m public.yz_meds; g int; tpd int;
begin
 if new.kind = 'med_remind' and coalesce((new.data->>'given')::boolean, false) then
  if current_user in ('authenticated', 'anon') then raise exception 'dose_only_by_give_dose'; end if;
  select * into m from public.yz_meds where id = nullif(new.data->>'med_id','')::uuid;
  if found then
   g := yz_private.dose_given_today(m.id); tpd := yz_private.dose_times_per_day(m.schedule);
   if g >= tpd and coalesce((new.data->>'repeat_confirmed')::boolean, false) is not true then
    raise exception 'dose_already_given_today';
   end if;
  end if;
 end if;
 return new;
end $function$;

drop trigger if exists yz_entries_dose_guard on public.yz_entries;
create trigger yz_entries_dose_guard before insert on public.yz_entries
 for each row execute function yz_private.dose_insert_guard();

create or replace function public.yz_dose_preview(med_id uuid)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); m public.yz_meds; g int; tpd int; n int;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 select * into m from public.yz_meds where id=med_id and deleted_at is null;
 if not found then raise exception 'not_found'; end if;
 if not (yz_private.has_perm(m.site_id,'write_care') and yz_private.house_sees(m.site_id, m.person_id, 'see_patients')) then raise exception 'role_not_allowed'; end if;
 perform yz_private.audit('yz_dose_preview','yz_meds',m.id::text,'{}'::jsonb);
 g := yz_private.dose_given_today(m.id); tpd := yz_private.dose_times_per_day(m.schedule);
 select count(*) into n from public.yz_meds x where x.site_id=m.site_id and x.person_id=m.person_id and x.deleted_at is null
   and (x.created_at < m.created_at or (x.created_at = m.created_at and x.id <= m.id));
 return jsonb_build_object('id',m.id,'drug_name',m.drug_name,'dose',m.dose,'schedule',m.schedule,'slot_no',n,
   'given_today',g,'times_per_day',tpd,'already_given', g >= tpd);
end $function$;

revoke all on function public.yz_give_dose(uuid) from public, anon;
grant execute on function public.yz_give_dose(uuid) to authenticated;
revoke all on function public.yz_dose_preview(uuid) from public, anon;
grant execute on function public.yz_dose_preview(uuid) to authenticated;

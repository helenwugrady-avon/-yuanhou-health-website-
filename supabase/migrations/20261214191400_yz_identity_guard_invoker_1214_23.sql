-- yz_identity_guard_invoker_1214_23
-- Fix for migration 19: the name / birth-year lock for family did not fire, because the trigger function was SECURITY DEFINER,
-- so current_user was the function owner, not 'authenticated'. It now runs as the caller (security invoker) and decides by auth.uid().
-- Also puts 方示范's name back to 「方示范」: a direct family edit during this round's test got through before this fix (test data only).
create or replace function yz_private.people_identity_guard()
 returns trigger language plpgsql security invoker set search_path to ''
as $function$
declare uid uuid := (select auth.uid());
begin
 if uid is not null
    and (new.display_name is distinct from old.display_name or new.birth_year is distinct from old.birth_year) then
   if not yz_private.is_self_of(old.id)
      and exists(select 1 from public.yz_access a where a.person_id=old.id and a.user_id=uid and a.kind='family')
      and not yz_private.can_review_correction(old.id) then
     raise exception 'family_cannot_edit_identity';
   end if;
 end if;
 return new;
end $function$;

update public.yz_people set display_name='方示范'
 where id='4a000004-0000-4000-8000-000000000001' and display_name='方示范改';

-- Round 7 / 37: 代理人可以像本人一样改姓名出生年；护理主管可以核对家人申请更正；合作医院不能登记新人（Helen 12/14 18:48 第 6、7、8 条）
create or replace function yz_private.people_identity_guard()
 returns trigger language plpgsql set search_path to ''
as $function$
declare uid uuid := (select auth.uid());
begin
 if uid is not null
    and (new.display_name is distinct from old.display_name or new.birth_year is distinct from old.birth_year) then
   if not yz_private.is_self_of(old.id)
      and not yz_private.is_agent_of(old.id)
      and exists(select 1 from public.yz_access a where a.person_id=old.id and a.user_id=uid and a.kind='family')
      and not yz_private.can_review_correction(old.id) then
     raise exception 'family_cannot_edit_identity';
   end if;
 end if;
 return new;
end $function$;

create or replace function yz_private.can_review_correction(p uuid)
 returns boolean language sql stable security definer set search_path to ''
as $function$
 select exists (
   select 1 from public.yz_staff_roles r
   where r.user_id=(select auth.uid()) and r.deleted_at is null and r.starts_on<=current_date and (r.ends_on is null or r.ends_on>=current_date)
     and r.house_role in ('nurse','supervisor','zhanzhang','xiaoyuan_lead','yuanzhang')
     and (r.site_id = yz_private.person_inst(p) or yz_private.serves(r.site_id, p)))
 or exists (select 1 from public.yz_people x where x.id=p and yz_private.is_manager_of(x.institution_id))
$function$;

-- 合作医院不能登记新人
create or replace function yz_private.perm_of(u uuid, s text, p text)
 returns boolean language plpgsql stable security definer set search_path to ''
as $function$
declare r text := yz_private.role_of(u, s); v boolean;
begin
 if u is null or r is null then return false; end if;
 if p = 'register' and yz_private.site_type(s) = 'hezuo' then return false; end if;
 if not yz_private.red_line_ok(r, p) then return false; end if;
 select a.allowed into v from public.yz_access_settings a where a.site_id=s and a.user_id=u and a.perm=p and a.deleted_at is null;
 return coalesce(v, yz_private.default_perm(r, p, yz_private.site_type(s)));
end $function$;

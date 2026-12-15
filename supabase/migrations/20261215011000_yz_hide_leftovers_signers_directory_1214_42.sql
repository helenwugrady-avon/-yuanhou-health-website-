-- Round 8 / 42: 隐藏遗留测试文字和重复预约；签名卡不显示已隐藏的更正；签名人显示本人名字；角色分配隐藏非示例账号（第 5、6、7、8 条）。不删除任何记录。
update public.yz_entries set hidden_test = true where id = '3396b38a-8baf-457a-9d4c-979ce36aee24' and body = '城测驿站备注';
update public.yz_entries set hidden_test = true where id = 'f351bd14-6439-42a4-aa9d-db3563ed2e66' and body = '预约挂号 · 只做就医协助';

create or replace function public.yz_signatures_for(person uuid) returns jsonb
 language plpgsql stable security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); can_override boolean;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 if not (yz_private.has_home_access(person) or yz_private.can_review_correction(person) or yz_private.is_webteam()) then raise exception 'no_access'; end if;
 can_override := yz_private.is_self_of(person) or yz_private.is_agent_of(person);
 return coalesce((select jsonb_agg(jsonb_build_object(
    'id', s.id, 'kind', s.target_kind, 'target_id', s.target_id, 'relation', s.signer_relation, 'signed_at', s.signed_at,
    'signer_name', coalesce(
       (select p.display_name from public.yz_access x join public.yz_people p on p.id = x.person_id
         where x.user_id = s.signed_by and x.kind = 'self' and p.deleted_at is null limit 1),
       (select a.display_name from public.yh_accounts a where a.user_id = s.signed_by)),
    'overridden', s.overridden_at is not null, 'overridden_at', s.overridden_at, 'override_relation', s.override_relation,
    'site', (select c.site_id from public.yz_consents c where c.id = s.target_id and s.target_kind <> 'correction'),
    'consent_revoked', case when s.target_kind <> 'correction' then (select c.revoked_at is not null from public.yz_consents c where c.id = s.target_id) end,
    'detail', case when s.target_kind = 'correction' then (select jsonb_build_object('new_name', r.new_name, 'new_birth_year', r.new_birth_year, 'status', r.status) from public.yz_correction_requests r where r.id = s.target_id) end,
    'can_override', can_override and s.overridden_at is null
       and (s.target_kind <> 'correction' or exists(select 1 from public.yz_correction_requests r where r.id = s.target_id and r.status = 'pending'))
   ) order by s.signed_at desc)
  from public.yz_family_signatures s
  where s.person_id = person
    and not (s.target_kind = 'correction' and exists (select 1 from public.yz_correction_requests r where r.id = s.target_id and r.hidden_test and not yz_private.is_webteam()))
 ), '[]'::jsonb);
end $function$;

create or replace function public.yz_staff_directory() returns jsonb
 language plpgsql stable security definer set search_path to ''
as $function$
begin
 if (select auth.uid()) is null then raise exception 'not_signed_in'; end if;
 if not yz_private.is_any_lead() then raise exception 'lead_only'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('user_id',a.user_id,'name',a.display_name,'login',a.login,'account_role',a.role) order by a.display_name)
   from public.yh_accounts a where a.role not in ('family','patient')
     and coalesce(a.login,'') not in ('muse.panel@test.local','muse.smoke2@test.local')
     and coalesce(a.display_name,'') not in ('Panel Muse','Smoke Muse','吴疆')), '[]'::jsonb);
end $function$;

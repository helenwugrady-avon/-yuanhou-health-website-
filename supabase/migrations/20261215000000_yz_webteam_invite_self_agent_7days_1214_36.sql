-- Round 7 / 36: 我的家邀请技术团队，只有本人或登记的代理人能邀请或取消；邀请 7 天后自动到期（Helen 12/14 18:48 第 2 条）
create or replace function yz_private.webteam_invited(p uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists(select 1 from public.yz_consents c where c.person_id=p and c.site_id='INS-0005'
    and c.data->>'invite'='webteam' and c.revoked_at is null
    and coalesce(c.expires_at, c.granted_at + interval '7 days') > now())
$$;

create or replace function public.yz_webteam_invite_get(person uuid) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := (select auth.uid());
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 if not (yz_private.has_home_access(person) or yz_private.is_webteam()) then raise exception 'no_access'; end if;
 return jsonb_build_object('invited', yz_private.webteam_invited(person),
   'can_change', yz_private.has_home_access(person) and (yz_private.is_self_of(person) or yz_private.is_agent_of(person)),
   'is_agent', yz_private.is_agent_of(person),
   'since', (select max(c.granted_at) from public.yz_consents c where c.person_id=person and c.site_id='INS-0005' and c.data->>'invite'='webteam' and c.revoked_at is null and coalesce(c.expires_at, c.granted_at + interval '7 days') > now()),
   'until', (select max(coalesce(c.expires_at, c.granted_at + interval '7 days')) from public.yz_consents c where c.person_id=person and c.site_id='INS-0005' and c.data->>'invite'='webteam' and c.revoked_at is null and coalesce(c.expires_at, c.granted_at + interval '7 days') > now()));
end $$;

create or replace function public.yz_webteam_invite_set(person uuid, invite boolean) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare uid uuid := (select auth.uid()); me uuid;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 if not yz_private.has_home_access(person) then raise exception 'no_access'; end if;
 if not (yz_private.is_self_of(person) or yz_private.is_agent_of(person)) then raise exception 'invite_self_or_agent_only'; end if;
 select a.person_id into me from public.yz_access a where a.user_id=uid and a.kind='self' limit 1;
 if invite then
   if not yz_private.webteam_invited(person) then
     -- 以前的邀请如果已经过了 7 天，先记为结束，再记一条新的
     update public.yz_consents set revoked_at=now(), revoked_by=uid
      where person_id=person and site_id='INS-0005' and data->>'invite'='webteam' and revoked_at is null;
     insert into public.yz_consents(person_id, site_id, consenter_person_id, consenter_user_id, consenter_relation, items, expiry_kind, expires_at, data)
     values (person, 'INS-0005', coalesce(me, person), uid,
       case when yz_private.is_self_of(person) then '本人' else '代理人' end,
       array['album','stories','profile'], 'custom', now() + interval '7 days', jsonb_build_object('invite','webteam'));
   end if;
 else
   update public.yz_consents set revoked_at=now(), revoked_by=uid
    where person_id=person and site_id='INS-0005' and data->>'invite'='webteam' and revoked_at is null;
 end if;
 perform yz_private.audit(case when invite then 'webteam_invite' else 'webteam_invite_end' end, 'yz_people', person::text, '{}'::jsonb);
 return jsonb_build_object('invited', yz_private.webteam_invited(person));
end $$;

-- yz_consent_agent_revoke_1214_20
-- Helen 2026-12-14 15:03 ET: a consent the older person gave can be withdrawn only by that person or their registered agent (代理人).
-- Family who are not the registered agent cannot withdraw.
-- New: yz_person_agents (one active registered agent per person). The person registers / changes the agent from their linked family.
-- DB: yz_revoke_consent checks the caller; UI reads yz_consent_rights.
-- A consent given by a family member (not 本人) can still be withdrawn by that family member who gave it, or by the person / agent.
-- TEST project only.

create table if not exists public.yz_person_agents (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.yz_people(id),
  agent_user_id uuid not null references auth.users(id),
  agent_person_id uuid references public.yz_people(id),
  set_by uuid references auth.users(id),
  is_seed boolean not null default false,
  created_at timestamptz not null default now(),
  ended_at timestamptz
);
create unique index if not exists yz_person_agents_one on public.yz_person_agents(person_id) where ended_at is null;
alter table public.yz_person_agents enable row level security;
revoke all on public.yz_person_agents from anon, authenticated;
grant select on public.yz_person_agents to authenticated;
drop policy if exists "yz_person_agents: read" on public.yz_person_agents;
create policy "yz_person_agents: read" on public.yz_person_agents for select to authenticated
 using (agent_user_id=(select auth.uid()) or yz_private.has_home_access(person_id) or yz_private.is_webteam());

create or replace function yz_private.is_agent_of(p uuid)
 returns boolean language sql stable security definer set search_path to ''
as $function$
 select exists(select 1 from public.yz_person_agents g where g.person_id=p and g.agent_user_id=(select auth.uid()) and g.ended_at is null)
$function$;

create or replace function public.yz_set_agent(person uuid, agent_person uuid)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); au uuid;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 if not yz_private.is_self_of(person) then raise exception 'self_only'; end if;
 if agent_person is null then
   update public.yz_person_agents set ended_at=now() where person_id=person and ended_at is null;
   perform yz_private.audit('yz_set_agent','yz_person_agents',person::text,jsonb_build_object('agent',null));
   return jsonb_build_object('person',person,'agent',null);
 end if;
 if not exists(select 1 from public.yz_family_links l where l.deleted_at is null and ((l.person_id=person and l.relative_id=agent_person) or (l.relative_id=person and l.person_id=agent_person))) then
   raise exception 'agent_must_be_family'; end if;
 select a.user_id into au from public.yz_access a where a.person_id=agent_person and a.kind='self' limit 1;
 if au is null then raise exception 'agent_has_no_login'; end if;
 if au = uid then raise exception 'agent_must_be_family'; end if;
 update public.yz_person_agents set ended_at=now() where person_id=person and ended_at is null;
 insert into public.yz_person_agents(person_id, agent_user_id, agent_person_id, set_by) values (person, au, agent_person, uid);
 perform yz_private.audit('yz_set_agent','yz_person_agents',person::text,jsonb_build_object('agent',agent_person));
 return jsonb_build_object('person',person,'agent',agent_person);
end $function$;

create or replace function public.yz_consent_rights(person uuid)
 returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid());
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 if not yz_private.has_home_access(person) then raise exception 'no_access'; end if;
 return jsonb_build_object(
  'is_self', yz_private.is_self_of(person),
  'is_agent', yz_private.is_agent_of(person),
  'agent', (select jsonb_build_object('person_id', g.agent_person_id, 'name', p.display_name) from public.yz_person_agents g left join public.yz_people p on p.id=g.agent_person_id
            where g.person_id=person and g.ended_at is null),
  'consents', coalesce((select jsonb_object_agg(c.id::text,
       (yz_private.is_self_of(person) or yz_private.is_agent_of(person)
        or (coalesce(c.consenter_relation,'') <> '本人' and c.consenter_user_id = uid)))
     from public.yz_consents c where c.person_id=person), '{}'::jsonb));
end $function$;

create or replace function public.yz_revoke_consent(consent_id uuid)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); x public.yz_consents;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 select * into x from public.yz_consents where id=consent_id;
 if not found or not yz_private.has_home_access(x.person_id) then raise exception 'not_found'; end if;
 if not (yz_private.is_self_of(x.person_id) or yz_private.is_agent_of(x.person_id)
         or (coalesce(x.consenter_relation,'') <> '本人' and x.consenter_user_id = uid)) then
   raise exception 'revoke_self_or_agent_only';
 end if;
 if x.revoked_at is null then
  update public.yz_consents set revoked_at=now(), revoked_by=uid where id=consent_id;
  perform yz_private.audit('yz_revoke_consent','yz_consents',consent_id::text,jsonb_build_object('site',x.site_id));
 end if;
 return jsonb_build_object('id',consent_id,'revoked',true);
end $function$;

revoke all on function public.yz_set_agent(uuid, uuid) from public, anon;
revoke all on function public.yz_consent_rights(uuid) from public, anon;
revoke all on function public.yz_revoke_consent(uuid) from public, anon;
grant execute on function public.yz_set_agent(uuid, uuid) to authenticated;
grant execute on function public.yz_consent_rights(uuid) to authenticated;
grant execute on function public.yz_revoke_consent(uuid) to authenticated;

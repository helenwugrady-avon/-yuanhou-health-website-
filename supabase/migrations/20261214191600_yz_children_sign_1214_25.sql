-- yz_children_sign_1214_25
-- Helen 2026-12-14 15:20 ET: children (registered family members whose relationship to the older person is 子女: 儿子 / 女儿)
-- can sign BOTH (1) identity corrections and (2) consent and consent withdrawal on behalf of the older person.
-- This replaces the 15:03 rule that only the person or a registered agent could withdraw.
-- - Every signature writes an audit row (yh_audit_log) with who signed, their relationship and the time, and a row in yz_family_signatures.
-- - The older person and their registered agent see each signature and can override it:
--     override a withdrawal  -> the consent is valid again;  override a consent -> that consent is withdrawn;
--     override a correction signature -> the pending request is declined (staff verification still applies before any name/birth-year change).
-- - Name and birth year still change only after staff (house manager / nurse) verify.
-- - Other family (not 子女) stay request-only: they can ask for a correction, not withdraw.
-- TEST project only.

create table if not exists public.yz_family_signatures (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.yz_people(id),
  target_kind text not null check (target_kind in ('consent_give','consent_withdraw','correction')),
  target_id uuid not null,
  signed_by uuid not null references auth.users(id),
  signer_relation text not null,
  signed_at timestamptz not null default now(),
  prev_consent_id uuid,
  overridden_by uuid references auth.users(id),
  overridden_at timestamptz,
  override_relation text,
  is_seed boolean not null default false
);
create index if not exists yz_family_signatures_person_idx on public.yz_family_signatures(person_id, signed_at desc);
alter table public.yz_family_signatures enable row level security;
revoke all on public.yz_family_signatures from anon, authenticated;
grant select on public.yz_family_signatures to authenticated;
drop policy if exists "yz_family_signatures: read" on public.yz_family_signatures;
create policy "yz_family_signatures: read" on public.yz_family_signatures for select to authenticated
 using (signed_by=(select auth.uid()) or yz_private.has_home_access(person_id) or yz_private.can_review_correction(person_id) or yz_private.is_webteam());

-- relationship of the caller to the older person, if the caller is a registered family member (linked as family and has a family link)
create or replace function yz_private.family_relation_of(p uuid)
 returns text language sql stable security definer set search_path to ''
as $function$
 select case when exists(select 1 from public.yz_access a where a.person_id=p and a.user_id=(select auth.uid()) and a.kind='family') then
   coalesce(
    (select l.relation_label from public.yz_family_links l join public.yz_access me on me.person_id=l.relative_id and me.kind='self' and me.user_id=(select auth.uid())
      where l.person_id=p and l.deleted_at is null limit 1),
    (select case when l.relation_label in ('母亲','父亲','妈妈','爸爸','父母') then '子女' else null end
       from public.yz_family_links l join public.yz_access me on me.person_id=l.person_id and me.kind='self' and me.user_id=(select auth.uid())
      where l.relative_id=p and l.deleted_at is null limit 1))
  end
$function$;

create or replace function yz_private.is_child_of(p uuid)
 returns boolean language sql stable security definer set search_path to ''
as $function$
 select coalesce(yz_private.family_relation_of(p) in ('儿子','女儿','子女','孩子','长子','长女'), false)
$function$;

create or replace function yz_private.record_signature(p uuid, k text, t uuid, rel text, prev uuid default null)
 returns uuid language plpgsql security definer set search_path to ''
as $function$
declare sid uuid;
begin
 insert into public.yz_family_signatures(person_id, target_kind, target_id, signed_by, signer_relation, prev_consent_id)
 values (p, k, t, (select auth.uid()), rel, prev) returning id into sid;
 perform yz_private.audit('family_signature_' || k, 'yz_family_signatures', sid::text,
   jsonb_build_object('person', p, 'target', t, 'signed_by', (select auth.uid()),
     'signed_by_name', (select a.display_name from public.yh_accounts a where a.user_id=(select auth.uid())),
     'relation', rel, 'signed_at', now()));
 return sid;
end $function$;

-- corrections: record a child's signature
create or replace function public.yz_request_correction(person uuid, new_name text default null, new_birth_year integer default null, reason text default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); p public.yz_people; nid uuid; nm text := nullif(btrim(new_name),''); child boolean;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 select * into p from public.yz_people where id=person and deleted_at is null and merged_into is null;
 if not found or not yz_private.has_home_access(person) then raise exception 'not_found'; end if;
 if nm is null and new_birth_year is null then raise exception 'nothing_to_correct'; end if;
 if new_birth_year is not null and (new_birth_year < 1900 or new_birth_year > extract(year from now())::int) then raise exception 'bad_birth_year'; end if;
 if (nm is null or nm = p.display_name) and (new_birth_year is null or new_birth_year = p.birth_year) then raise exception 'nothing_to_correct'; end if;
 if exists(select 1 from public.yz_correction_requests c where c.person_id=person and c.requested_by=uid and c.status='pending') then raise exception 'correction_already_pending'; end if;
 insert into public.yz_correction_requests(person_id, requested_by, new_name, new_birth_year, reason, old_name, old_birth_year)
 values (person, uid, case when nm = p.display_name then null else nm end, case when new_birth_year = p.birth_year then null else new_birth_year end, left(reason, 300), p.display_name, p.birth_year)
 returning id into nid;
 child := yz_private.is_child_of(person) and not yz_private.is_self_of(person);
 if child then perform yz_private.record_signature(person, 'correction', nid, yz_private.family_relation_of(person)); end if;
 perform yz_private.audit('yz_request_correction','yz_correction_requests',nid::text,jsonb_build_object('person',person,'signed_by_child',child));
 return jsonb_build_object('id',nid,'status','pending','signed_by_child',child);
end $function$;

-- consent: record a child's signature, and remember the consent it replaced
create or replace function public.yz_give_consent(payload jsonb)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); p uuid := nullif(payload->>'person_id','')::uuid; s text := payload->>'site_id';
 cp uuid := nullif(payload->>'consenter_person_id','')::uuid; its text[]; contacts uuid[]; rel text; cid uuid; prev uuid;
 ek text := coalesce(nullif(payload->>'expiry_kind',''),'service_end_plus_3m'); ex timestamptz := nullif(payload->>'expires_at','')::timestamptz;
 rq uuid := nullif(payload->>'request_id','')::uuid;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 if p is null or not yz_private.has_home_access(p) then raise exception 'no_access'; end if;
 if coalesce(yz_private.site_type(s),'home')='home' then raise exception 'unknown_house'; end if;
 if cp is null or not (cp in (select yz_private.my_self_persons()) or exists(select 1 from public.yz_people x where x.id=cp and x.owner_id=uid and x.id=p)) then
   raise exception 'consenter_must_be_you'; end if;
 if cp=p then rel := '本人';
 else select relation_label into rel from public.yz_family_links where person_id=p and relative_id=cp and deleted_at is null limit 1;
   if rel is null then raise exception 'consenter_not_family'; end if; end if;
 its := array(select distinct jsonb_array_elements_text(coalesce(payload->'items','[]'::jsonb)));
 if cardinality(its)=0 then raise exception 'nothing_selected'; end if;
 if not its <@ array['family_contacts','album','stories','prior_records','profile']::text[] then raise exception 'bad_item'; end if;
 contacts := array(select distinct (jsonb_array_elements_text(coalesce(payload->'contact_person_ids','[]'::jsonb)))::uuid);
 if 'family_contacts'=any(its) and cardinality(contacts)=0 then raise exception 'pick_contacts'; end if;
 if exists(select 1 from unnest(contacts) c where c<>p and not exists(select 1 from public.yz_family_links l where l.person_id=p and l.relative_id=c and l.deleted_at is null)) then
   raise exception 'contact_not_family'; end if;
 if ek not in ('service_end_plus_3m','custom','none') then raise exception 'bad_expiry'; end if;
 if ek='custom' and ex is null then raise exception 'expiry_required'; end if;
 if ek<>'custom' then ex := null; end if;
 if rq is not null and not exists(select 1 from public.yz_consent_requests where id=rq and person_id=p and site_id=s and status='pending' and deleted_at is null) then
   raise exception 'request_not_pending'; end if;
 select id into prev from public.yz_consents where person_id=p and site_id=s and revoked_at is null order by granted_at desc limit 1;
 update public.yz_consents set revoked_at=now(), revoked_by=uid where person_id=p and site_id=s and revoked_at is null;
 insert into public.yz_consents(person_id,site_id,consenter_person_id,consenter_user_id,consenter_relation,items,expiry_kind,expires_at,request_id,data)
  values (p,s,cp,uid,rel,its,ek,ex,rq,coalesce(payload->'data','{}'::jsonb)) returning id into cid;
 if 'family_contacts'=any(its) then
  insert into public.yz_consent_contacts(consent_id,contact_person_id,display_name,relation_label,phone)
  select cid, x.id, x.display_name,
    case when x.id=p then '本人' else (select l.relation_label from public.yz_family_links l where l.person_id=p and l.relative_id=x.id and l.deleted_at is null limit 1) end,
    x.contact_phone
  from public.yz_people x where x.id=any(contacts) and x.deleted_at is null;
 end if;
 if rq is not null then
  update public.yz_consent_requests set status='agreed', responded_by=uid, responded_at=now(), consent_id=cid where id=rq;
 end if;
 if coalesce((payload->>'start_service')::boolean,false) and not yz_private.serves(s,p) then
  insert into public.yz_services(person_id,site_id,service_type,starts_on,status,started_by) values (p,s,yz_private.house_label(s),current_date,'current',uid);
 end if;
 if cp<>p and yz_private.is_child_of(p) then perform yz_private.record_signature(p, 'consent_give', cid, rel, prev); end if;
 perform yz_private.audit('yz_give_consent','yz_consents',cid::text,jsonb_build_object('person',p,'site',s,'items',its,'consenter',cp,'relation',rel));
 return jsonb_build_object('id',cid,'consenter_relation',rel);
end $function$;

-- withdrawal: the person, the registered agent, or a registered child
create or replace function public.yz_revoke_consent(consent_id uuid)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); x public.yz_consents;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 select * into x from public.yz_consents where id=consent_id;
 if not found or not yz_private.has_home_access(x.person_id) then raise exception 'not_found'; end if;
 if not (yz_private.is_self_of(x.person_id) or yz_private.is_agent_of(x.person_id) or yz_private.is_child_of(x.person_id)) then
   raise exception 'revoke_self_agent_or_child_only';
 end if;
 if x.revoked_at is null then
  update public.yz_consents set revoked_at=now(), revoked_by=uid where id=consent_id;
  if not yz_private.is_self_of(x.person_id) and yz_private.is_child_of(x.person_id) then
    perform yz_private.record_signature(x.person_id, 'consent_withdraw', consent_id, yz_private.family_relation_of(x.person_id));
  end if;
  perform yz_private.audit('yz_revoke_consent','yz_consents',consent_id::text,jsonb_build_object('site',x.site_id));
 end if;
 return jsonb_build_object('id',consent_id,'revoked',true);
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
  'is_child', yz_private.is_child_of(person) and not yz_private.is_self_of(person),
  'relation', yz_private.family_relation_of(person),
  'agent', (select jsonb_build_object('person_id', g.agent_person_id, 'name', p.display_name) from public.yz_person_agents g left join public.yz_people p on p.id=g.agent_person_id
            where g.person_id=person and g.ended_at is null),
  'consents', coalesce((select jsonb_object_agg(c.id::text,
       (yz_private.is_self_of(person) or yz_private.is_agent_of(person) or yz_private.is_child_of(person)))
     from public.yz_consents c where c.person_id=person), '{}'::jsonb));
end $function$;

-- signatures the caller may see
create or replace function public.yz_signatures_for(person uuid)
 returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); can_override boolean;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 if not (yz_private.has_home_access(person) or yz_private.can_review_correction(person) or yz_private.is_webteam()) then raise exception 'no_access'; end if;
 can_override := yz_private.is_self_of(person) or yz_private.is_agent_of(person);
 return coalesce((select jsonb_agg(jsonb_build_object(
    'id', s.id, 'kind', s.target_kind, 'target_id', s.target_id, 'relation', s.signer_relation, 'signed_at', s.signed_at,
    'signer_name', (select a.display_name from public.yh_accounts a where a.user_id=s.signed_by),
    'overridden', s.overridden_at is not null, 'overridden_at', s.overridden_at, 'override_relation', s.override_relation,
    'site', (select c.site_id from public.yz_consents c where c.id=s.target_id and s.target_kind <> 'correction'),
    'detail', case when s.target_kind='correction' then (select jsonb_build_object('new_name', r.new_name, 'new_birth_year', r.new_birth_year, 'status', r.status) from public.yz_correction_requests r where r.id=s.target_id) end,
    'can_override', can_override and s.overridden_at is null
       and (s.target_kind <> 'correction' or exists(select 1 from public.yz_correction_requests r where r.id=s.target_id and r.status='pending'))
   ) order by s.signed_at desc)
  from public.yz_family_signatures s where s.person_id=person), '[]'::jsonb);
end $function$;

create or replace function public.yz_override_signature(signature_id uuid)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); s public.yz_family_signatures; rel text;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 select * into s from public.yz_family_signatures where id=signature_id;
 if not found then raise exception 'not_found'; end if;
 if not (yz_private.is_self_of(s.person_id) or yz_private.is_agent_of(s.person_id)) then raise exception 'override_self_or_agent_only'; end if;
 if s.overridden_at is not null then raise exception 'already_overridden'; end if;
 rel := case when yz_private.is_self_of(s.person_id) then '本人' else '代理人' end;
 if s.target_kind = 'consent_withdraw' then
   update public.yz_consents set revoked_at=null, revoked_by=null where id=s.target_id;
 elsif s.target_kind = 'consent_give' then
   update public.yz_consents set revoked_at=now(), revoked_by=uid where id=s.target_id and revoked_at is null;
   if s.prev_consent_id is not null then
     update public.yz_consents set revoked_at=null, revoked_by=null where id=s.prev_consent_id;
   end if;
 elsif s.target_kind = 'correction' then
   update public.yz_correction_requests set status='declined', reviewed_by=uid, reviewed_at=now(), review_note='本人或代理人不同意这次签名' where id=s.target_id and status='pending';
 end if;
 update public.yz_family_signatures set overridden_by=uid, overridden_at=now(), override_relation=rel where id=signature_id;
 perform yz_private.audit('family_signature_override', 'yz_family_signatures', signature_id::text,
   jsonb_build_object('person', s.person_id, 'kind', s.target_kind, 'by', uid, 'relation', rel, 'at', now()));
 return jsonb_build_object('id', signature_id, 'overridden', true);
end $function$;

revoke all on function public.yz_request_correction(uuid, text, integer, text) from public, anon;
revoke all on function public.yz_give_consent(jsonb) from public, anon;
revoke all on function public.yz_revoke_consent(uuid) from public, anon;
revoke all on function public.yz_consent_rights(uuid) from public, anon;
revoke all on function public.yz_signatures_for(uuid) from public, anon;
revoke all on function public.yz_override_signature(uuid) from public, anon;
grant execute on function public.yz_request_correction(uuid, text, integer, text) to authenticated;
grant execute on function public.yz_give_consent(jsonb) to authenticated;
grant execute on function public.yz_revoke_consent(uuid) to authenticated;
grant execute on function public.yz_consent_rights(uuid) to authenticated;
grant execute on function public.yz_signatures_for(uuid) to authenticated;
grant execute on function public.yz_override_signature(uuid) to authenticated;

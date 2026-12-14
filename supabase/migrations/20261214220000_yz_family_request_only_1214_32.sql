-- yz_family_request_only_1214_32
-- Round 5 (2026-12-14). Helen's 15:20 rule: only the person, a registered agent, or a registered child (子女) may sign consent.
-- Other family (e.g. family3 示例·老伴, 配偶) can only send requests.
-- 1) yz_give_consent refuses other family (consent_self_agent_or_child_only). Body otherwise unchanged from migration 25.
-- 2) yz_decline_request (不同意 on 房子的请求) refuses other family the same way.
-- 3) yz_org_register_patient: match candidates also say whether a consent request is already pending for this house;
--    the waiting_consent result now returns the person's 编号 (yh_no). Body otherwise unchanged from migration 30.
-- Writes to yz_consents / yz_consent_requests only happen through these functions (authenticated has SELECT only).
-- No records changed or deleted. TEST project only.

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
 -- round 5: only the person, a registered agent, or a registered child (子女) may sign consent
 if not (yz_private.is_self_of(p) or yz_private.is_agent_of(p) or yz_private.is_child_of(p)) then raise exception 'consent_self_agent_or_child_only'; end if;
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


create or replace function public.yz_decline_request(request_id uuid)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); x public.yz_consent_requests;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 select * into x from public.yz_consent_requests where id=request_id and deleted_at is null;
 if not found or not yz_private.has_home_access(x.person_id) then raise exception 'not_found'; end if;
 if x.status<>'pending' then raise exception 'request_not_pending'; end if;
 -- round 5: only the person, a registered agent, or a registered child may answer a house request
 if not (yz_private.is_self_of(x.person_id) or yz_private.is_agent_of(x.person_id) or yz_private.is_child_of(x.person_id)) then
   raise exception 'consent_self_agent_or_child_only'; end if;
 update public.yz_consent_requests set status='declined', responded_by=uid, responded_at=now() where id=request_id;
 perform yz_private.audit('yz_decline_request','yz_consent_requests',request_id::text,'{}'::jsonb);
 return jsonb_build_object('id',request_id,'status','declined');
end $function$;
revoke all on function public.yz_decline_request(uuid) from public, anon;
grant execute on function public.yz_decline_request(uuid) to authenticated;
revoke all on function public.yz_give_consent(jsonb) from public, anon;
grant execute on function public.yz_give_consent(jsonb) to authenticated;

create or replace function public.yz_org_register_patient(site text, payload jsonb)
 returns jsonb
 language plpgsql
 security definer
 set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); nm text := btrim(coalesce(payload->>'display_name',''));
 byr int; sx text := coalesce(payload->>'sex',''); nn text; exact uuid[]; near uuid[]; pid uuid; confirm uuid; notsame boolean; mid uuid;
 rl text; res jsonb; rsn text; ent jsonb;
 cname text; cphone text; pname text; pphone text; consented boolean; cby text; rid uuid;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 if coalesce(yz_private.site_type(site),'home')='home' then raise exception 'unknown_house'; end if;
 if not yz_private.has_perm(site,'register') then raise exception 'role_not_allowed'; end if;
 if nm='' then raise exception 'name_required'; end if;
 if sx not in ('','m','f') then raise exception 'bad_sex'; end if;
 byr := nullif(payload->>'birth_year','')::int;
 if byr is not null and (byr<1900 or byr>2100) then raise exception 'bad_birth_year'; end if;
 confirm := nullif(payload->>'link_person_id','')::uuid;
 notsame := coalesce(payload->>'not_same','')='true';
 rl := yz_private.my_role_at(site);
 nn := yz_private.name_key(nm);
 select p.id into pid from public.yz_people p join public.yz_services v on v.person_id=p.id and v.site_id=site and v.status='current' and v.deleted_at is null
  where p.deleted_at is null and yz_private.name_key(p.display_name)=nn and p.birth_year is not distinct from byr limit 1;
 if pid is not null then return jsonb_build_object('status','already_here','person_id',pid); end if;
 select coalesce(array_agg(p.id order by p.person_no),'{}') into exact from public.yz_people p
  where p.deleted_at is null and byr is not null and p.birth_year=byr and yz_private.name_key(p.display_name)=nn;
 select coalesce(array_agg(p.id order by p.person_no),'{}') into near from public.yz_people p
  where p.deleted_at is null and yz_private.name_key(p.display_name)=nn and not (p.id=any(exact))
    and (byr is null or p.birth_year is null or abs(p.birth_year-byr)=1);
 ent := (payload - 'link_person_id' - 'not_same' - 'confirm_name' - 'confirm_phone' - 'consent_given' - 'consent_by') || jsonb_build_object('display_name',nm);
 if cardinality(exact)=1 and not notsame then
  if confirm is null then
   return jsonb_build_object('status','match_found','candidates',(select jsonb_agg(jsonb_build_object('person_id',p.id,'yh_no',p.yh_no,'display_name',p.display_name,'birth_year',p.birth_year,'sex',p.sex,
       'has_phone', coalesce(p.contact_phone,'')<>'',
       'consent_on_file', exists(select 1 from public.yz_consents c where c.person_id=p.id and c.site_id=site and c.revoked_at is null),
       'pending_request', exists(select 1 from public.yz_consent_requests q where q.person_id=p.id and q.site_id=site and q.status='pending' and q.deleted_at is null))) from public.yz_people p where p.id=exact[1]));
  end if;
  if confirm<>exact[1] then raise exception 'bad_link_person'; end if;
  -- (a) staff confirm name + phone
  select display_name, contact_phone into pname, pphone from public.yz_people where id=confirm;
  cname := btrim(coalesce(payload->>'confirm_name',''));
  cphone := regexp_replace(coalesce(payload->>'confirm_phone',''), '[^0-9]', '', 'g');
  if cname='' or yz_private.name_key(cname) <> yz_private.name_key(pname) then raise exception 'confirm_name_mismatch'; end if;
  if cphone='' then raise exception 'confirm_phone_required'; end if;
  if coalesce(pphone,'') <> '' and cphone <> regexp_replace(pphone, '[^0-9]', '', 'g') then raise exception 'confirm_phone_mismatch'; end if;
  -- (b) consent
  consented := exists(select 1 from public.yz_consents c where c.person_id=confirm and c.site_id=site and c.revoked_at is null);
  cby := nullif(btrim(coalesce(payload->>'consent_by','')), '');
  if not consented and coalesce(payload->>'consent_given','')='true' then
   if cby is null or cby not in ('本人','代理人','子女') then raise exception 'consent_by_required'; end if;
   consented := true;
  end if;
  if not consented then
   select id into rid from public.yz_consent_requests where person_id=confirm and site_id=site and status='pending' and deleted_at is null limit 1;
   if rid is null then
    insert into public.yz_consent_requests(person_id,site_id,items,note,requested_by)
     values (confirm,site,array['family_contacts','prior_records'],'房子登记时发现已有记录，请本人同意后才连到这家房子',uid) returning id into rid;
   end if;
   perform yz_private.audit('yz_org_register_patient','yz_consent_requests',rid::text,jsonb_build_object('site',site,'outcome','waiting_consent'));
   return jsonb_build_object('status','waiting_consent','request_id',rid,'person_id',confirm,'yh_no',(select yh_no from public.yz_people where id=confirm));
  end if;
  res := yz_private.org_link_patient(site, confirm, uid, rl);
  insert into public.yz_patient_matches(site_id,org_id,entered_name,entered_birth_year,entered_sex,entered,candidate_ids,status,outcome,person_id,created_by,resolved_by,resolved_at)
   values (site,yz_private.site_org(site),nm,byr,sx,ent || jsonb_build_object('staff_confirmed_name_phone',true,'consent_by',coalesce(cby,'已有同意')),exact,'resolved','linked',confirm,uid,uid,now());
  perform yz_private.audit('yz_org_register_patient','yz_services',confirm::text,jsonb_build_object('site',site,'outcome','linked','staff_confirmed_name_phone',true,'consent_by',coalesce(cby,'已有同意')));
  return res || jsonb_build_object('status','linked');
 end if;
 if cardinality(exact)>0 or cardinality(near)>0 then
  rsn := case when cardinality(exact)>1 then 'several_same_name_and_year' when cardinality(exact)=1 then 'staff_says_not_same_person'
              when byr is null then 'no_birth_year' else 'similar_name_or_year' end;
  select id into mid from public.yz_patient_matches where site_id=site and status='open' and yz_private.name_key(entered_name)=nn and entered_birth_year is not distinct from byr limit 1;
  if mid is null then
   insert into public.yz_patient_matches(site_id,org_id,entered_name,entered_birth_year,entered_sex,entered,reason,candidate_ids,status,outcome,created_by)
    values (site,yz_private.site_org(site),nm,byr,sx,ent,rsn,exact||near,'open','needs_check',uid) returning id into mid;
   perform yz_private.audit('yz_org_register_patient','yz_patient_matches',mid::text,jsonb_build_object('site',site,'outcome','needs_check','reason',rsn));
  end if;
  return jsonb_build_object('status','needs_check','match_id',mid,'reason',rsn);
 end if;
 res := yz_private.org_create_patient(site, ent, uid, rl);
 insert into public.yz_patient_matches(site_id,org_id,entered_name,entered_birth_year,entered_sex,entered,status,outcome,person_id,created_by,resolved_by,resolved_at)
  values (site,yz_private.site_org(site),nm,byr,sx,ent,'resolved','created',(res->>'person_id')::uuid,uid,uid,now());
 perform yz_private.audit('yz_org_register_patient','yz_people',res->>'person_id',jsonb_build_object('site',site,'outcome','created'));
 return res || jsonb_build_object('status','created');
end $function$;

revoke all on function public.yz_org_register_patient(text, jsonb) from public, anon;
grant execute on function public.yz_org_register_patient(text, jsonb) to authenticated;

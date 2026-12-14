-- yz_match_phone_required_1214_30
-- Round 4 (2026-12-14), found while writing the user manuals.
-- Signing up a person who already has a record: linking the house now needs
--   (a) staff confirm the name AND the phone (checked on the server against the existing record), and
--   (b) the person's consent: either the person (or family) already agreed to this house, or staff record
--       「本人当面同意」 with who agreed (本人 / 代理人 / 子女).
-- Without consent nothing is linked; a consent request is sent to the person instead, and staff link later.
-- Follow-up to 29: staff must always type a phone, even when the record has no phone on file.
-- Never auto-merges; no records are deleted. TEST project only.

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
       'consent_on_file', exists(select 1 from public.yz_consents c where c.person_id=p.id and c.site_id=site and c.revoked_at is null))) from public.yz_people p where p.id=exact[1]));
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
   return jsonb_build_object('status','waiting_consent','request_id',rid);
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

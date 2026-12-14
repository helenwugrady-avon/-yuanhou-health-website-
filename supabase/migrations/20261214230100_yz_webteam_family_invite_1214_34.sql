-- Round 6 / 34: 技术团队不能打开我的家页面、照片和视频，除非家人邀请（Helen 12/14 6:24 PM 第 2 条）
-- 邀请记在已有的 yz_consents 表里：site_id = INS-0005（我的家），data.invite = 'webteam'。撤回只记 revoked_at，不删。
create or replace function yz_private.webteam_invited(p uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select exists(select 1 from public.yz_consents c where c.person_id=p and c.site_id='INS-0005'
    and c.data->>'invite'='webteam' and c.revoked_at is null and (c.expires_at is null or c.expires_at > now()))
$$;

create or replace function yz_private.webteam_home_ok(p uuid) returns boolean
language sql stable security definer set search_path to '' as $$
  select not yz_private.is_webteam() or (p is not null and yz_private.webteam_invited(p))
$$;

create or replace function public.yz_webteam_invite_get(person uuid) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := (select auth.uid());
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 if not (yz_private.has_home_access(person) or yz_private.is_webteam()) then raise exception 'no_access'; end if;
 return jsonb_build_object('invited', yz_private.webteam_invited(person),
   'can_change', yz_private.has_home_access(person) and (yz_private.is_self_of(person) or yz_private.is_agent_of(person) or yz_private.is_child_of(person)),
   'since', (select max(c.granted_at) from public.yz_consents c where c.person_id=person and c.site_id='INS-0005' and c.data->>'invite'='webteam' and c.revoked_at is null));
end $$;

create or replace function public.yz_webteam_invite_set(person uuid, invite boolean) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare uid uuid := (select auth.uid()); me uuid;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 if not yz_private.has_home_access(person) then raise exception 'no_access'; end if;
 if not (yz_private.is_self_of(person) or yz_private.is_agent_of(person) or yz_private.is_child_of(person)) then raise exception 'invite_self_agent_or_child_only'; end if;
 select a.person_id into me from public.yz_access a where a.user_id=uid and a.kind='self' limit 1;
 if invite then
   if not yz_private.webteam_invited(person) then
     insert into public.yz_consents(person_id, site_id, consenter_person_id, consenter_user_id, consenter_relation, items, expiry_kind, data)
     values (person, 'INS-0005', coalesce(me, person), uid, coalesce(yz_private.family_relation_of(person), '本人'), array['album','stories','profile'], 'none', jsonb_build_object('invite','webteam'));
   end if;
 else
   update public.yz_consents set revoked_at=now(), revoked_by=uid
    where person_id=person and site_id='INS-0005' and data->>'invite'='webteam' and revoked_at is null;
 end if;
 perform yz_private.audit(case when invite then 'webteam_invite' else 'webteam_invite_end' end, 'yz_people', person::text, '{}'::jsonb);
 return jsonb_build_object('invited', yz_private.webteam_invited(person));
end $$;
revoke all on function public.yz_webteam_invite_get(uuid), public.yz_webteam_invite_set(uuid, boolean) from public, anon;
grant execute on function public.yz_webteam_invite_get(uuid), public.yz_webteam_invite_set(uuid, boolean) to authenticated;

-- 限制性规则：技术团队没被邀请时，看不到我的家的内容
drop policy if exists "yz_family_stories: webteam needs family invite" on public.yz_family_stories;
create policy "yz_family_stories: webteam needs family invite" on public.yz_family_stories as restrictive for select to authenticated
  using (yz_private.webteam_home_ok(person_id));
drop policy if exists "yz_family_media: webteam needs family invite" on public.yz_family_media;
create policy "yz_family_media: webteam needs family invite" on public.yz_family_media as restrictive for select to authenticated
  using (yz_private.webteam_home_ok(person_id));
drop policy if exists "yz_family_links: webteam needs family invite" on public.yz_family_links;
create policy "yz_family_links: webteam needs family invite" on public.yz_family_links as restrictive for select to authenticated
  using (yz_private.webteam_home_ok(person_id));
drop policy if exists "yz_care_items: webteam needs family invite" on public.yz_care_items;
create policy "yz_care_items: webteam needs family invite" on public.yz_care_items as restrictive for select to authenticated
  using (yz_private.webteam_home_ok(person_id));
drop policy if exists "yz_people: webteam needs family invite for home people" on public.yz_people;
create policy "yz_people: webteam needs family invite for home people" on public.yz_people as restrictive for select to authenticated
  using (institution_id <> 'INS-0005' or yz_private.webteam_home_ok(id));
drop policy if exists "yz_entries: webteam needs family invite for home" on public.yz_entries;
create policy "yz_entries: webteam needs family invite for home" on public.yz_entries as restrictive for select to authenticated
  using (institution_id <> 'INS-0005' or yz_private.webteam_home_ok(person_id));
drop policy if exists "yz_media: webteam needs family invite for home" on public.yz_media;
create policy "yz_media: webteam needs family invite for home" on public.yz_media as restrictive for select to authenticated
  using (institution_id <> 'INS-0005' or yz_private.webteam_home_ok(person_id));
drop policy if exists "yz_health_records: webteam needs family invite for home" on public.yz_health_records;
create policy "yz_health_records: webteam needs family invite for home" on public.yz_health_records as restrictive for select to authenticated
  using (coalesce(site_id,'INS-0005') <> 'INS-0005' or yz_private.webteam_home_ok(person_id));
drop policy if exists "yz_meds: webteam needs family invite for home" on public.yz_meds;
create policy "yz_meds: webteam needs family invite for home" on public.yz_meds as restrictive for select to authenticated
  using (site_id <> 'INS-0005' or yz_private.webteam_home_ok(person_id));

-- 照片和视频文件本身
drop policy if exists "yz family media: webteam view" on storage.objects;
create policy "yz family media: webteam view" on storage.objects for select to authenticated
  using (bucket_id = 'yz-family-media' and yz_private.is_webteam()
    and split_part(name,'/',1) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
    and yz_private.webteam_invited(split_part(name,'/',1)::uuid));
drop policy if exists "yz test media: webteam view" on storage.objects;
create policy "yz test media: webteam view" on storage.objects for select to authenticated
  using (bucket_id = 'yz-test-media' and yz_private.is_webteam()
    and (split_part(name,'/',1) <> 'INS-0005'
      or (split_part(name,'/',3) ~ '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' and yz_private.webteam_invited(split_part(name,'/',3)::uuid))));

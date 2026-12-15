-- Round 7 / 38: 合作医院发送转介，服务房子看到转介后按同意登记（Helen 12/14 18:48 第 6 条）
-- 转介记在已有的 yz_entries 里：写在合作医院名下，kind = 'referral'，data 里写转到哪座房子。不新建表，不删除。
create or replace function public.yz_send_referral(target_site text, payload jsonb) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare uid uuid := (select auth.uid()); src text; nm text := btrim(coalesce(payload->>'display_name','')); byr int; nid uuid;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 select r.site_id into src from public.yz_staff_roles r join public.yz_sites s on s.site_id=r.site_id
  where r.user_id=uid and r.deleted_at is null and s.house_type='hezuo' limit 1;
 if src is null then raise exception 'hospital_only'; end if;
 if target_site is null or coalesce(yz_private.site_type(target_site),'') not in ('yizhan','xiaoyuan','yanglaoyuan') then raise exception 'bad_target'; end if;
 if nm = '' then raise exception 'name_required'; end if;
 byr := nullif(payload->>'birth_year','')::int;
 if byr is not null and (byr < 1900 or byr > 2100) then raise exception 'bad_birth_year'; end if;
 insert into public.yz_entries(institution_id, person_id, kind, body, data, author_id, author_role)
 values (src, null, 'referral', '转介：' || nm, jsonb_build_object('display_name', nm, 'birth_year', byr,
   'note', left(coalesce(payload->>'note',''), 300), 'target_site', target_site, 'status', '待房子登记'), uid, 'physician')
 returning id into nid;
 perform yz_private.audit('yz_send_referral','yz_entries',nid::text,jsonb_build_object('target',target_site));
 return jsonb_build_object('id', nid, 'target_site', target_site);
end $$;

create or replace function public.yz_referrals_for(site text) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare uid uuid := (select auth.uid()); r text;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 r := yz_private.my_role_at(site);
 if r is null then raise exception 'not_staff_here'; end if;
 if yz_private.site_type(site) = 'hezuo' then
   return coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'display_name', e.data->>'display_name', 'birth_year', e.data->>'birth_year',
      'note', e.data->>'note', 'target_site', e.data->>'target_site',
      'target_name', (select s.display_name from public.yz_sites s where s.site_id = e.data->>'target_site'), 'created_at', e.created_at) order by e.created_at desc)
     from public.yz_entries e where e.institution_id=site and e.kind='referral' and e.deleted_at is null), '[]'::jsonb);
 end if;
 if r not in ('yuanzhang','zhanzhang','xiaoyuan_lead','nurse','supervisor','admin') then return '[]'::jsonb; end if;
 return coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'display_name', e.data->>'display_name', 'birth_year', e.data->>'birth_year',
    'note', e.data->>'note', 'from_name', (select s.display_name from public.yz_sites s where s.site_id = e.institution_id), 'created_at', e.created_at) order by e.created_at desc)
   from public.yz_entries e where e.kind='referral' and e.deleted_at is null and e.data->>'target_site' = site), '[]'::jsonb);
end $$;
revoke all on function public.yz_send_referral(text, jsonb), public.yz_referrals_for(text) from public, anon;
grant execute on function public.yz_send_referral(text, jsonb), public.yz_referrals_for(text) to authenticated;

-- yz_correction_requests_1214_19
-- Helen 2026-12-14 15:03 ET: family cannot edit the older person's name or birth year directly.
-- Instead family submit a 「申请更正」 request; the house manager (站长／小院负责人／院长) or a nurse of a house
-- that serves the person checks it and applies it (or declines it). The person can still edit their own name/birth year.
-- Locked in the DB: a trigger refuses name/birth-year changes made by a login that is linked only as family.
-- Reuses yz_people, yz_access, yz_staff_roles, yz_services. TEST project only.

create table if not exists public.yz_correction_requests (
  id uuid primary key default gen_random_uuid(),
  person_id uuid not null references public.yz_people(id),
  requested_by uuid not null references auth.users(id),
  new_name text,
  new_birth_year integer,
  reason text,
  status text not null default 'pending' check (status in ('pending','applied','declined')),
  old_name text,
  old_birth_year integer,
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  review_note text,
  is_seed boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists yz_correction_requests_person_idx on public.yz_correction_requests(person_id, status);
alter table public.yz_correction_requests enable row level security;
revoke all on public.yz_correction_requests from anon, authenticated;

-- staff who may check a correction: house lead or nurse at the person's own house or at a house serving the person now
create or replace function yz_private.can_review_correction(p uuid)
 returns boolean language sql stable security definer set search_path to ''
as $function$
 select exists (
   select 1 from public.yz_staff_roles r
   where r.user_id=(select auth.uid()) and r.deleted_at is null and r.starts_on<=current_date and (r.ends_on is null or r.ends_on>=current_date)
     and r.house_role in ('nurse','zhanzhang','xiaoyuan_lead','yuanzhang')
     and (r.site_id = yz_private.person_inst(p) or yz_private.serves(r.site_id, p)))
 or exists (select 1 from public.yz_people x where x.id=p and yz_private.is_manager_of(x.institution_id))
$function$;

-- is the login the person themself?
create or replace function yz_private.is_self_of(p uuid)
 returns boolean language sql stable security definer set search_path to ''
as $function$
 select exists(select 1 from public.yz_access a where a.person_id=p and a.user_id=(select auth.uid()) and a.kind='self')
$function$;

drop policy if exists "yz_correction_requests: read" on public.yz_correction_requests;
create policy "yz_correction_requests: read" on public.yz_correction_requests for select to authenticated
 using (requested_by=(select auth.uid()) or yz_private.has_home_access(person_id) or yz_private.can_review_correction(person_id) or yz_private.is_webteam());
grant select on public.yz_correction_requests to authenticated;

-- DB lock on direct edits of name / birth year by family
create or replace function yz_private.people_identity_guard()
 returns trigger language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid());
begin
 if current_user in ('authenticated','anon') and uid is not null
    and (new.display_name is distinct from old.display_name or new.birth_year is distinct from old.birth_year) then
   if not yz_private.is_self_of(old.id)
      and exists(select 1 from public.yz_access a where a.person_id=old.id and a.user_id=uid and a.kind='family')
      and not yz_private.can_review_correction(old.id) then
     raise exception 'family_cannot_edit_identity';
   end if;
 end if;
 return new;
end $function$;
drop trigger if exists yz_people_identity_guard on public.yz_people;
create trigger yz_people_identity_guard before update on public.yz_people for each row execute function yz_private.people_identity_guard();

create or replace function public.yz_request_correction(person uuid, new_name text default null, new_birth_year integer default null, reason text default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); p public.yz_people; nid uuid; nm text := nullif(btrim(new_name),'');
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
 perform yz_private.audit('yz_request_correction','yz_correction_requests',nid::text,jsonb_build_object('person',person));
 return jsonb_build_object('id',nid,'status','pending');
end $function$;

create or replace function public.yz_review_correction(request_id uuid, apply boolean, note text default null)
 returns jsonb language plpgsql security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid()); c public.yz_correction_requests;
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 select * into c from public.yz_correction_requests where id=request_id;
 if not found then raise exception 'not_found'; end if;
 if not yz_private.can_review_correction(c.person_id) then raise exception 'staff_only'; end if;
 if c.status <> 'pending' then raise exception 'request_not_pending'; end if;
 if apply then
   update public.yz_people set display_name = coalesce(c.new_name, display_name), birth_year = coalesce(c.new_birth_year, birth_year) where id=c.person_id;
 end if;
 update public.yz_correction_requests set status = case when apply then 'applied' else 'declined' end,
   reviewed_by=uid, reviewed_at=now(), review_note=left(note,300) where id=request_id;
 perform yz_private.audit('yz_review_correction','yz_correction_requests',request_id::text,jsonb_build_object('apply',apply));
 return jsonb_build_object('id',request_id,'status',case when apply then 'applied' else 'declined' end);
end $function$;

-- pending / recent corrections the caller may see, with names
create or replace function public.yz_corrections_for(person uuid default null, site text default null)
 returns jsonb language plpgsql stable security definer set search_path to ''
as $function$
declare uid uuid := (select auth.uid());
begin
 if uid is null then raise exception 'not_signed_in'; end if;
 return coalesce((select jsonb_agg(jsonb_build_object(
    'id',c.id,'person_id',c.person_id,'person_name',p.display_name,'yh_no',p.yh_no,
    'old_name',c.old_name,'old_birth_year',c.old_birth_year,'new_name',c.new_name,'new_birth_year',c.new_birth_year,
    'reason',c.reason,'status',c.status,'created_at',c.created_at,'reviewed_at',c.reviewed_at,
    'by_name',(select a.display_name from public.yh_accounts a where a.user_id=c.requested_by),
    'can_review', yz_private.can_review_correction(c.person_id)) order by c.created_at desc)
  from public.yz_correction_requests c join public.yz_people p on p.id=c.person_id
  where (person is null or c.person_id=person)
    and (site is null or p.institution_id=site or yz_private.serves(site, c.person_id))
    and (c.requested_by=uid or yz_private.has_home_access(c.person_id) or yz_private.can_review_correction(c.person_id) or yz_private.is_webteam())
    and (site is null or yz_private.can_review_correction(c.person_id))
 ), '[]'::jsonb);
end $function$;

revoke all on function public.yz_request_correction(uuid, text, integer, text) from public, anon;
revoke all on function public.yz_review_correction(uuid, boolean, text) from public, anon;
revoke all on function public.yz_corrections_for(uuid, text) from public, anon;
grant execute on function public.yz_request_correction(uuid, text, integer, text) to authenticated;
grant execute on function public.yz_review_correction(uuid, boolean, text) to authenticated;
grant execute on function public.yz_corrections_for(uuid, text) to authenticated;

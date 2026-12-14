-- yz_licence_guard_1214_11
-- Licensed assessments (MMSE and the other 「需授权」 tools) cannot be saved as if licensed.
-- TEST project only. Additive: one function, two triggers. No rows change.
-- The GB/T 42195 official-track result is left open: it records an official assessment done elsewhere.

create or replace function yz_private.licence_guard()
returns trigger language plpgsql security definer set search_path to ''
as $$
declare tcode text; kind text;
begin
  if coalesce(new.is_seed, false) then return new; end if;
  if tg_table_name = 'yz_assessment_results' then
    tcode := new.tool_code;
  else
    select i.tool_code into tcode from public.yz_health_items i where i.code = new.item_code;
  end if;
  if tcode is null or tcode = 'gbt42195' then return new; end if;
  select t.licence_kind into kind from public.yz_assessment_tools t where t.code = tcode;
  if kind in ('needs_licence', 'confirm') then
    raise exception 'licence_required';
  end if;
  return new;
end $$;

drop trigger if exists yz_assessment_results_licence on public.yz_assessment_results;
create trigger yz_assessment_results_licence before insert on public.yz_assessment_results
  for each row execute function yz_private.licence_guard();

drop trigger if exists yz_health_records_licence on public.yz_health_records;
create trigger yz_health_records_licence before insert on public.yz_health_records
  for each row execute function yz_private.licence_guard();

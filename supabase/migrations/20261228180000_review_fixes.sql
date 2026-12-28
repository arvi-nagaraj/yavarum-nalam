-- Three fixes from the review of December 28: a hidden dose, a full name nobody could correct, and
-- sample families that shared one daily limit with real ones.


-- One prescription can list a medicine twice, such as 500 mg in the morning and 1000 mg at night.
-- The newest paper with that medicine now gives all of its lines. Before, only the first one showed.
create or replace view public.newest_medicines with (security_invoker = true) as
with prescription as (
  select record.id, record.person_id, record.doctor_id, record.document_date, record.confirmed_at,
         -- Two papers that name no doctor may come from different ones, so they stay apart.
         coalesce(record.doctor_id, record.id) as source_id
  from public.records as record
  where record.type = 'prescription'
    and record.status = 'confirmed'
    and record.removed_at is null
),
latest as (
  select distinct on (person_id, source_id) id
  from prescription
  order by person_id, source_id, document_date desc, confirmed_at desc
),
newest_paper as (
  select distinct on (medicine.person_id, prescription.source_id, medicine.name_key)
         medicine.name_key, prescription.id as record_id
  from public.medicines as medicine
  join prescription on prescription.id = medicine.record_id
  order by medicine.person_id, prescription.source_id, medicine.name_key,
           prescription.document_date desc, prescription.confirmed_at desc
)
select medicine.id, medicine.person_id, medicine.record_id, medicine.position,
       medicine.name, medicine.name_key, medicine.strength,
       medicine.times, medicine.times_written, medicine.food,
       medicine.days, medicine.ends_on, medicine.purpose, medicine.used_on,
       prescription.document_date,
       doctor.name as doctor_name,
       prescription.id in (select latest.id from latest) as is_on_latest
from public.medicines as medicine
join newest_paper
  on newest_paper.record_id = medicine.record_id and newest_paper.name_key = medicine.name_key
join prescription on prescription.id = medicine.record_id
left join public.doctors as doctor on doctor.id = prescription.doctor_id;


-- The first paper saved for someone gives their full name. When that paper was someone else's, the
-- family can now correct it.
drop function public.save_person_details(uuid, integer, text, text, text, text);

create function public.save_person_details(
  person_id uuid,
  full_name text,
  birth_year integer,
  sex text,
  blood_group text,
  allergies text,
  conditions text
)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if save_person_details.birth_year > extract(year from private.get_today()) then
    raise exception 'invalid_request';
  end if;

  update public.people as person
  set full_name = nullif(btrim(save_person_details.full_name), ''),
    birth_year = save_person_details.birth_year,
    sex = save_person_details.sex,
    blood_group = save_person_details.blood_group,
    allergies = nullif(btrim(save_person_details.allergies), ''),
    conditions = nullif(btrim(save_person_details.conditions), '')
  where person.id = save_person_details.person_id
    and person.family_id = private.my_family()
    and person.removed_at is null
    and (person.id = private.my_person() or private.is_admin());

  if not found then
    raise exception 'not_allowed';
  end if;
end;
$$;

revoke execute on function
  public.save_person_details(uuid, text, integer, text, text, text, text)
  from public, anon, authenticated, service_role;
grant execute on function
  public.save_person_details(uuid, text, integer, text, text, text, text)
  to authenticated;


-- Visitors trying the app must not use up what real families need. Together the two limits are the
-- same as the one before, so the credits are as safe as they were.

create or replace function public.start_ai_run(pipeline text, model text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  caller public.people;
  day_start timestamptz :=
    date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
  caller_is_sample boolean;
  person_runs integer;
  family_runs integer;
  all_runs integer;
  new_run_id uuid;
  most_for_person integer := 40;
  most_for_all integer := 1000;
begin
  select person.* into caller from public.people as person where person.id = private.my_person();

  if caller.id is null then
    raise exception 'no_family';
  end if;

  caller_is_sample := private.is_sample_family(caller.family_id);

  -- A sample family is one visitor trying the app, so it gets fewer.
  if caller_is_sample then
    most_for_person := 20;
    most_for_all := 500;
  end if;

  -- One at a time, or two calls together could both take the last one allowed.
  perform pg_advisory_xact_lock(hashtext('ai_runs'));

  select count(*) filter (where run.person_id = caller.id),
         count(*) filter (where run.family_id = caller.family_id),
         count(*) filter (where family.is_sample = caller_is_sample)
  into person_runs, family_runs, all_runs
  from public.ai_runs as run
  join public.families as family on family.id = run.family_id
  where run.pipeline = start_ai_run.pipeline and run.created_at >= day_start;

  if person_runs >= most_for_person or family_runs >= 100 or all_runs >= most_for_all then
    raise exception 'limit_reached';
  end if;

  insert into public.ai_runs (family_id, person_id, pipeline, model)
  values (caller.family_id, caller.id, start_ai_run.pipeline, start_ai_run.model)
  returning id into new_run_id;

  return new_run_id;
end;
$$;

create or replace function public.add_paper(person_id uuid, file_type text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  caller public.people;
  day_start timestamptz := private.get_today()::timestamp at time zone 'Asia/Kolkata';
  caller_is_sample boolean;
  person_papers integer;
  family_papers integer;
  all_papers integer;
  new_record_id uuid;
  most_for_person integer := 10;
  most_for_all integer := 100;
begin
  select person.* into caller from public.people as person where person.id = private.my_person();

  if caller.id is null then
    raise exception 'no_family';
  end if;

  if not exists (
    select 1 from public.people as person
    where person.id = add_paper.person_id
      and person.family_id = caller.family_id
      and person.removed_at is null
  ) then
    raise exception 'person_not_found';
  end if;

  caller_is_sample := private.is_sample_family(caller.family_id);

  if caller_is_sample then
    most_for_person := 3;
    most_for_all := 50;
  end if;

  -- Each paper is read by Sarvam once, so counting papers protects the credits.
  -- One at a time, or two uploads together could both take the last one allowed.
  perform pg_advisory_xact_lock(hashtext('add_paper'));

  select count(*) filter (where record.uploaded_by = caller.id),
         count(*) filter (where record.family_id = caller.family_id),
         count(*) filter (where family.is_sample = caller_is_sample)
  into person_papers, family_papers, all_papers
  from public.records as record
  join public.families as family on family.id = record.family_id
  where record.created_at >= day_start;

  if person_papers >= most_for_person or family_papers >= 20 or all_papers >= most_for_all then
    raise exception 'limit_reached';
  end if;

  insert into public.records (family_id, person_id, uploaded_by, file_type)
  values (caller.family_id, add_paper.person_id, caller.id, add_paper.file_type)
  returning id into new_record_id;

  return new_record_id;
end;
$$;

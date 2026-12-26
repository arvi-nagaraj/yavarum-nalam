-- Prescriptions and lab reports: the photo, what was confirmed from it, and who may see each.
-- A draft is only ever copied into medicines or readings by a function, after a person checks it.

-- Tables

create table public.doctors (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  family_id uuid not null references public.families (id) on delete cascade,
  -- As printed. Two doctors may share a name, so the app asks before treating them as one.
  name text not null check (name = btrim(name) and char_length(name) between 1 and 120),
  specialty text check (char_length(specialty) between 1 and 120),
  hospital text check (char_length(hospital) between 1 and 160),
  address text check (char_length(address) between 1 and 300),
  phone text check (char_length(phone) between 1 and 60),
  unique (family_id, id)
);

create table public.records (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  family_id uuid not null references public.families (id) on delete cascade,
  -- Whose page it was added from. The person checking it may choose someone else.
  person_id uuid not null,
  uploaded_by uuid not null,
  file_type text not null check (file_type in ('image/jpeg', 'application/pdf')),
  status text not null default 'uploaded'
    check (status in ('uploaded', 'reading', 'ready', 'confirmed', 'failed')),
  job_id text check (char_length(job_id) between 1 and 100),
  draft jsonb check (pg_column_size(draft) < 100000),
  type text check (type in ('prescription', 'lab_report')),
  -- Empty on a confirmed prescription means the paper doesn't name a doctor.
  doctor_id uuid,
  lab_name text check (char_length(lab_name) between 1 and 160),
  -- The date on the paper, not the day it was added.
  document_date date,
  confirmed_by uuid,
  confirmed_at timestamptz,
  removed_at timestamptz,
  unique (family_id, id),
  check (status <> 'confirmed' or (
    type is not null and document_date is not null
    and confirmed_by is not null and confirmed_at is not null and draft is null
  )),
  foreign key (family_id, person_id) references public.people (family_id, id) on delete cascade,
  foreign key (family_id, uploaded_by) references public.people (family_id, id) on delete cascade,
  foreign key (family_id, confirmed_by) references public.people (family_id, id) on delete cascade,
  foreign key (family_id, doctor_id) references public.doctors (family_id, id)
);

create table public.medicines (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  family_id uuid not null references public.families (id) on delete cascade,
  person_id uuid not null,
  record_id uuid not null,
  -- Its place on the paper, so the list keeps the doctor's order.
  position integer not null,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 120),
  -- Only for comparing prescriptions. It is never shown.
  name_key text not null,
  strength text check (char_length(strength) between 1 and 60),
  times text[] not null default '{}'
    check (times <@ array['morning', 'noon', 'evening', 'night', 'as_needed']),
  times_written text check (char_length(times_written) between 1 and 120),
  food text check (food in ('before', 'after', 'with')),
  days integer check (days between 1 and 1000),
  ends_on date,
  purpose text check (char_length(purpose) between 1 and 120),
  used_on text check (char_length(used_on) between 1 and 120),
  foreign key (family_id, person_id) references public.people (family_id, id) on delete cascade,
  foreign key (family_id, record_id) references public.records (family_id, id) on delete cascade
);

create table public.readings (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  family_id uuid not null references public.families (id) on delete cascade,
  person_id uuid not null,
  record_id uuid not null,
  position integer not null,
  kind text not null
    check (kind in ('sugar_fasting', 'sugar_after_food', 'sugar_random', 'hba1c', 'lab')),
  -- The test's name and its value, as printed. A value can be a word, such as "Negative".
  label text not null check (label = btrim(label) and char_length(label) between 1 and 120),
  value_written text not null
    check (value_written = btrim(value_written) and char_length(value_written) between 1 and 60),
  unit text check (char_length(unit) between 1 and 40),
  measured_on date not null,
  foreign key (family_id, person_id) references public.people (family_id, id) on delete cascade,
  foreign key (family_id, record_id) references public.records (family_id, id) on delete cascade
);

create index doctors_family on public.doctors (family_id);
create index records_person on public.records (person_id, document_date);
create index records_family on public.records (family_id, created_at);
create index records_uploader on public.records (uploaded_by, created_at);
create index records_created on public.records (created_at);
create index medicines_record on public.medicines (record_id);
create index medicines_person on public.medicines (person_id, name_key);
create index readings_record on public.readings (record_id);
create index readings_person on public.readings (person_id, measured_on);


-- Access. Everything is read-only here, and changes go through the functions below.

alter table public.doctors enable row level security;
alter table public.records enable row level security;
alter table public.medicines enable row level security;
alter table public.readings enable row level security;

revoke all on public.doctors, public.records, public.medicines, public.readings
  from public, anon, authenticated, service_role;
grant select on public.doctors, public.records, public.medicines, public.readings to authenticated;

create policy doctors_read_own_family on public.doctors for select to authenticated
  using (family_id = (select private.my_family()));

-- A paper nobody has checked is private to the person who added it.
create policy records_read_own_family on public.records for select to authenticated
  using (
    family_id = (select private.my_family())
    and removed_at is null
    and (status = 'confirmed' or uploaded_by = (select private.my_person()))
  );

-- The inner select follows the rule above, so a removed paper takes its facts with it.
create policy medicines_read_own_family on public.medicines for select to authenticated
  using (
    family_id = (select private.my_family())
    and exists (select 1 from public.records as record where record.id = record_id)
  );
create policy readings_read_own_family on public.readings for select to authenticated
  using (
    family_id = (select private.my_family())
    and exists (select 1 from public.records as record where record.id = record_id)
  );


-- Photos and PDFs, stored as family / record

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('papers', 'papers', false, 4194304, array['image/jpeg', 'application/pdf']);

create policy papers_read on storage.objects for select to authenticated
  using (bucket_id = 'papers' and exists (
    select 1 from public.records as record
    where record.family_id::text || '/' || record.id::text = objects.name
  ));

create policy papers_add on storage.objects for insert to authenticated
  with check (bucket_id = 'papers' and exists (
    select 1 from public.records as record
    where record.family_id::text || '/' || record.id::text = objects.name
      and record.uploaded_by = (select private.my_person())
      and record.status = 'uploaded'
  ));

create policy papers_remove on storage.objects for delete to authenticated
  using (bucket_id = 'papers' and exists (
    select 1 from public.records as record
    where record.family_id::text || '/' || record.id::text = objects.name
      and (
        (select private.is_admin())
        or (record.uploaded_by = (select private.my_person()) and record.status <> 'confirmed')
      )
  ));


-- Helpers

-- "Tab. Amlodipine 5 mg" and "AMLODIPINE" are the same medicine. "Telma" and "Telma-H" are not.
create function private.get_medicine_key(name text)
returns text
language sql immutable set search_path = '' as $$
  select coalesce(
    nullif(btrim(regexp_replace(
      regexp_replace(
        regexp_replace(
          lower(name),
          '^\s*(tablets?|tab|capsules?|cap|syrup|syp|injection|inj|drops?|ointment|oint|cream|gel)(\.\s*|\s+)',
          ''
        ),
        '\m[0-9]+([.,/][0-9]+)*\s*(mg|mcg|g|gm|ml|iu|units?|%)(\M|$|\s)', ' ', 'g'
      ),
      '[^[:alnum:]]+', ' ', 'g'
    )), ''),
    lower(btrim(name))
  );
$$;

create function private.get_today()
returns date
language sql stable set search_path = '' as $$
  select (now() at time zone 'Asia/Kolkata')::date;
$$;

-- Finds a paper the caller added and nobody has saved yet, and holds it until the end.
create function private.require_own_draft(wanted_record_id uuid)
returns public.records
language plpgsql security definer set search_path = '' as $$
declare
  found_record public.records;
begin
  select record.* into found_record
  from public.records as record
  where record.id = wanted_record_id
    and record.uploaded_by = private.my_person()
    and record.removed_at is null
    and record.status <> 'confirmed'
  for update;

  if found_record.id is null then
    raise exception 'paper_not_found';
  end if;

  return found_record;
end;
$$;

-- The checks that a prescription and a report share. Saves the full name if there is none yet.
create function private.check_paper_details(
  draft_record public.records,
  chosen_person_id uuid,
  chosen_date date,
  patient_name text
)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not exists (
    select 1 from public.people as person
    where person.id = chosen_person_id
      and person.family_id = draft_record.family_id
      and person.removed_at is null
  ) then
    raise exception 'person_not_found';
  end if;

  -- A misread year such as 2062 would make this paper the latest one for ever.
  if chosen_date is null or chosen_date > private.get_today() then
    raise exception 'invalid_date';
  end if;

  update public.people as person
  set full_name = nullif(btrim(patient_name), '')
  where person.id = chosen_person_id and person.full_name is null;
end;
$$;


-- Functions the app calls

create function public.add_paper(person_id uuid, file_type text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  caller public.people;
  day_start timestamptz := private.get_today()::timestamp at time zone 'Asia/Kolkata';
  person_papers integer;
  family_papers integer;
  all_papers integer;
  new_record_id uuid;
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

  -- Each paper is read by Sarvam once, so counting papers protects the credits.
  -- One at a time, or two uploads together could both take the last one allowed.
  perform pg_advisory_xact_lock(hashtext('add_paper'));

  select count(*) filter (where record.uploaded_by = caller.id),
         count(*) filter (where record.family_id = caller.family_id),
         count(*)
  into person_papers, family_papers, all_papers
  from public.records as record
  where record.created_at >= day_start;

  if person_papers >= 10 or family_papers >= 20 or all_papers >= 150 then
    raise exception 'limit_reached';
  end if;

  insert into public.records (family_id, person_id, uploaded_by, file_type)
  values (caller.family_id, add_paper.person_id, caller.id, add_paper.file_type)
  returning id into new_record_id;

  return new_record_id;
end;
$$;

create function public.start_reading_paper(record_id uuid, job_id text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_own_draft(start_reading_paper.record_id);

  update public.records as record
  set status = 'reading', job_id = start_reading_paper.job_id
  where record.id = start_reading_paper.record_id and record.status = 'uploaded';
end;
$$;

-- A missing draft means Sarvam couldn't read the paper. A second call changes nothing.
create function public.finish_reading_paper(record_id uuid, draft jsonb default null)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform private.require_own_draft(finish_reading_paper.record_id);

  update public.records as record
  set status = case when finish_reading_paper.draft is null then 'failed' else 'ready' end,
      draft = finish_reading_paper.draft
  where record.id = finish_reading_paper.record_id and record.status = 'reading';
end;
$$;

-- Saves everything on a checked prescription, or nothing.
create function public.confirm_prescription(
  record_id uuid,
  person_id uuid,
  document_date date,
  medicines jsonb,
  patient_name text default null,
  -- One of the family's doctors, or the details of a new one. Neither means "not named".
  doctor_id uuid default null,
  new_doctor jsonb default null,
  allow_repeat boolean default false
)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  draft_record public.records := private.require_own_draft(confirm_prescription.record_id);
  saved_doctor_id uuid := confirm_prescription.doctor_id;
begin
  perform private.check_paper_details(
    draft_record, confirm_prescription.person_id, confirm_prescription.document_date, patient_name
  );

  if jsonb_typeof(confirm_prescription.medicines) is distinct from 'array'
    or jsonb_array_length(confirm_prescription.medicines) not between 1 and 40 then
    raise exception 'invalid_request';
  end if;

  if saved_doctor_id is not null then
    if not exists (
      select 1 from public.doctors as doctor
      where doctor.id = saved_doctor_id and doctor.family_id = draft_record.family_id
    ) then
      raise exception 'invalid_request';
    end if;

    if not allow_repeat and exists (
      select 1 from public.records as record
      where record.person_id = confirm_prescription.person_id
        and record.doctor_id = saved_doctor_id
        and record.document_date = confirm_prescription.document_date
        and record.type = 'prescription'
        and record.status = 'confirmed'
        and record.removed_at is null
    ) then
      raise exception 'already_saved';
    end if;
  elsif nullif(btrim(new_doctor ->> 'name'), '') is not null then
    insert into public.doctors (family_id, name, specialty, hospital, address, phone)
    values (
      draft_record.family_id,
      btrim(new_doctor ->> 'name'),
      nullif(btrim(new_doctor ->> 'specialty'), ''),
      nullif(btrim(new_doctor ->> 'hospital'), ''),
      nullif(btrim(new_doctor ->> 'address'), ''),
      nullif(btrim(new_doctor ->> 'phone'), '')
    )
    returning id into saved_doctor_id;
  end if;

  insert into public.medicines (
    family_id, person_id, record_id, position, name, name_key, strength, times, times_written,
    food, days, ends_on, purpose, used_on
  )
  select
    draft_record.family_id, confirm_prescription.person_id, draft_record.id, item.position,
    btrim(item.value ->> 'name'),
    private.get_medicine_key(item.value ->> 'name'),
    nullif(btrim(item.value ->> 'strength'), ''),
    array(select jsonb_array_elements_text(item.value -> 'times')),
    nullif(btrim(item.value ->> 'times_written'), ''),
    item.value ->> 'food',
    (item.value ->> 'days')::integer,
    confirm_prescription.document_date + (item.value ->> 'days')::integer,
    nullif(btrim(item.value ->> 'purpose'), ''),
    nullif(btrim(item.value ->> 'used_on'), '')
  from jsonb_array_elements(confirm_prescription.medicines) with ordinality as item (value, position);

  update public.records as record
  set status = 'confirmed', type = 'prescription', draft = null,
      person_id = confirm_prescription.person_id,
      doctor_id = saved_doctor_id,
      document_date = confirm_prescription.document_date,
      confirmed_by = draft_record.uploaded_by, confirmed_at = now()
  where record.id = draft_record.id;
end;
$$;

-- Saves everything on a checked lab report, or nothing.
create function public.confirm_report(
  record_id uuid,
  person_id uuid,
  document_date date,
  results jsonb,
  patient_name text default null,
  lab_name text default null,
  allow_repeat boolean default false
)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  draft_record public.records := private.require_own_draft(confirm_report.record_id);
  saved_lab_name text := nullif(btrim(confirm_report.lab_name), '');
begin
  perform private.check_paper_details(
    draft_record, confirm_report.person_id, confirm_report.document_date, patient_name
  );

  if jsonb_typeof(results) is distinct from 'array'
    or jsonb_array_length(results) not between 1 and 100 then
    raise exception 'invalid_request';
  end if;

  if not allow_repeat and exists (
    select 1 from public.records as record
    where record.person_id = confirm_report.person_id
      and record.document_date = confirm_report.document_date
      and lower(record.lab_name) is not distinct from lower(saved_lab_name)
      and record.type = 'lab_report'
      and record.status = 'confirmed'
      and record.removed_at is null
  ) then
    raise exception 'already_saved';
  end if;

  insert into public.readings (
    family_id, person_id, record_id, position, kind, label, value_written, unit, measured_on
  )
  select
    draft_record.family_id, confirm_report.person_id, draft_record.id, item.position,
    item.value ->> 'kind',
    btrim(item.value ->> 'label'),
    btrim(item.value ->> 'value_written'),
    nullif(btrim(item.value ->> 'unit'), ''),
    confirm_report.document_date
  from jsonb_array_elements(results) with ordinality as item (value, position);

  update public.records as record
  set status = 'confirmed', type = 'lab_report', draft = null,
      person_id = confirm_report.person_id,
      lab_name = saved_lab_name,
      document_date = confirm_report.document_date,
      confirmed_by = draft_record.uploaded_by, confirmed_at = now()
  where record.id = draft_record.id;
end;
$$;

-- The admin can remove a saved paper. Anyone can remove one they added but haven't saved.
create function public.remove_paper(record_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  caller_id uuid := private.my_person();
begin
  update public.records as record
  set removed_at = now(), draft = null
  where record.id = remove_paper.record_id
    and record.family_id = private.my_family()
    and record.removed_at is null
    and (
      (record.status = 'confirmed' and private.is_admin())
      or (record.status <> 'confirmed' and record.uploaded_by = caller_id)
    );

  if not found then
    raise exception 'not_allowed';
  end if;
end;
$$;


-- The newest row for each medicine from each doctor. Screens and Ask both read this.
-- "is_on_latest" is false when the doctor's newest prescription leaves the medicine out.
-- One whose days are over stays too. The paper gives a supply, and does not say to stop.
create view public.newest_medicines with (security_invoker = true) as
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
)
select distinct on (medicine.person_id, prescription.source_id, medicine.name_key)
       medicine.id, medicine.person_id, medicine.record_id, medicine.position,
       medicine.name, medicine.name_key, medicine.strength,
       medicine.times, medicine.times_written, medicine.food,
       medicine.days, medicine.ends_on, medicine.purpose, medicine.used_on,
       prescription.document_date,
       doctor.name as doctor_name,
       prescription.id in (select latest.id from latest) as is_on_latest
from public.medicines as medicine
join prescription on prescription.id = medicine.record_id
left join public.doctors as doctor on doctor.id = prescription.doctor_id
order by medicine.person_id, prescription.source_id, medicine.name_key,
         prescription.document_date desc, prescription.confirmed_at desc, medicine.position;

revoke all on public.newest_medicines from public, anon, authenticated, service_role;
grant select on public.newest_medicines to authenticated;

revoke execute on function
  private.get_medicine_key(text),
  private.get_today(),
  private.require_own_draft(uuid),
  private.check_paper_details(public.records, uuid, date, text)
  from public, anon, authenticated, service_role;

revoke execute on function
  public.add_paper(uuid, text),
  public.start_reading_paper(uuid, text),
  public.finish_reading_paper(uuid, jsonb),
  public.confirm_prescription(uuid, uuid, date, jsonb, text, uuid, jsonb, boolean),
  public.confirm_report(uuid, uuid, date, jsonb, text, text, boolean),
  public.remove_paper(uuid)
  from public, anon, authenticated, service_role;

grant execute on function
  public.add_paper(uuid, text),
  public.start_reading_paper(uuid, text),
  public.finish_reading_paper(uuid, jsonb),
  public.confirm_prescription(uuid, uuid, date, jsonb, text, uuid, jsonb, boolean),
  public.confirm_report(uuid, uuid, date, jsonb, text, text, boolean),
  public.remove_paper(uuid)
  to authenticated;


-- Questions to Ask are counted too. "ask" sorts what a question is about.
alter table public.ai_runs drop constraint ai_runs_pipeline_check;
alter table public.ai_runs add constraint ai_runs_pipeline_check
  check (pipeline in ('voice', 'family', 'ask'));

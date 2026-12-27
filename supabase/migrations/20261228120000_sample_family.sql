-- A made-up family for each visitor, so anyone can try the whole app without an account or a paper
-- of their own. Every person, clinic and value is invented. Dates count back from today.

create function private.is_sample_family(family_id uuid)
returns boolean
language sql stable security definer set search_path = '' as $$
  select family.is_sample from public.families as family where family.id = is_sample_family.family_id;
$$;


-- Saves one paper as if someone had checked it. Its date is also when it was added, or the papers
-- of every visitor would count towards today's limit for the whole app. It has no file and no job.
create function private.add_sample_paper(
  owner_id uuid,
  added_by uuid,
  days_ago integer,
  doctor_id uuid,
  lab_name text default null
)
returns uuid
language sql security definer set search_path = '' as $$
  insert into public.records (
    family_id, person_id, uploaded_by, file_type, status, type, doctor_id, lab_name, document_date,
    confirmed_by, created_at, confirmed_at
  )
  select person.family_id, person.id, added_by, 'image/jpeg', 'confirmed',
         case when add_sample_paper.lab_name is null then 'prescription' else 'lab_report' end,
         add_sample_paper.doctor_id, add_sample_paper.lab_name,
         private.get_today() - days_ago, added_by,
         now() - make_interval(days => days_ago), now() - make_interval(days => days_ago)
  from public.people as person
  where person.id = owner_id
  returning id;
$$;


create function public.create_sample_family(person_language text default 'en')
returns void
language plpgsql security definer set search_path = '' as $$
declare
  new_family_id uuid;
  priya uuid;
  arjun uuid;
  appa uuid;
  paati uuid;
  dr_kumar uuid;
  dr_meena uuid;
  today date := private.get_today();
  paper uuid;
begin
  -- Only for a login made for this visit. Someone with an account would be stuck in a family that
  -- isn't theirs.
  if auth.uid() is null or not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'not_allowed';
  end if;

  if private.my_person() is not null then
    raise exception 'already_in_family';
  end if;

  -- One at a time, so the count below is right.
  perform pg_advisory_xact_lock(hashtext('create_sample_family'));

  -- Yesterday's visitors have left. Everything in their copies goes too.
  delete from public.families as family
  where family.is_sample and family.created_at < now() - interval '1 day';

  if (select count(*) from public.families as family where family.is_sample) >= 500 then
    raise exception 'limit_reached';
  end if;

  insert into public.families (name, is_sample) values ('Sample family', true)
  returning id into new_family_id;

  insert into public.people (family_id, name, full_name, role, user_id, language, agreed_at)
  values (new_family_id, 'Priya', 'Priya R', 'admin', auth.uid(), person_language, now())
  returning id into priya;

  insert into public.people (family_id, name, full_name, language, agreed_at)
  values (new_family_id, 'Arjun', 'Arjun R', person_language, now())
  returning id into arjun;

  insert into public.people (family_id, name, full_name, language, agreed_at)
  values (new_family_id, 'Appa', 'Ramesh K', person_language, now())
  returning id into appa;

  insert into public.people (family_id, name, full_name, language, state, agreed_at)
  values (new_family_id, 'Paati', 'Akhila R', person_language, 'TN', now())
  returning id into paati;

  -- Priya's last call to Appa was 4 days ago, so a reminder is waiting.
  insert into public.nudges (family_id, owner_id, about_id, relation, every_days)
  values
    (new_family_id, priya, appa, 'father', 2),
    (new_family_id, priya, paati, 'grandmother', 5),
    (new_family_id, priya, arjun, 'brother', null),
    (new_family_id, arjun, priya, 'sister', null),
    (new_family_id, arjun, appa, 'father', null),
    (new_family_id, arjun, paati, 'grandmother', null),
    (new_family_id, appa, priya, 'daughter', null),
    (new_family_id, appa, arjun, 'son', null),
    (new_family_id, appa, paati, 'mother', null),
    (new_family_id, paati, priya, 'granddaughter', null),
    (new_family_id, paati, arjun, 'grandson', null),
    (new_family_id, paati, appa, 'son', null);

  insert into public.calls (family_id, caller_id, about_id, called_on, note)
  values
    (new_family_id, priya, paati, today - 1, 'Knee is better. She walked to the temple in the evening.'),
    (new_family_id, arjun, paati, today - 5, 'Knee hurts on the stairs, but she slept well.'),
    (new_family_id, priya, appa, today - 4, 'He is walking every morning. He wants to plant tomatoes.'),
    (new_family_id, priya, arjun, today - 6, 'Exams are over. He is coming home next week.');

  -- No phone number or address, because a made-up one could be somebody's.
  insert into public.doctors (family_id, name, specialty, hospital)
  values (new_family_id, 'Dr. Kumar', 'General physician', 'Sample Clinic')
  returning id into dr_kumar;

  insert into public.doctors (family_id, name, specialty, hospital)
  values (new_family_id, 'Dr. Meena', 'Eye doctor', 'Sample Eye Care')
  returning id into dr_meena;

  -- Atorvastatin is only on the older one, so the app says to ask Dr. Kumar about it.
  paper := private.add_sample_paper(paati, priya, 80, dr_kumar);
  insert into public.medicines (
    family_id, person_id, record_id, position, name, name_key, strength, times, times_written,
    food, days, ends_on, purpose
  )
  values
    (new_family_id, paati, paper, 1, 'Amlodipine', private.get_medicine_key('Amlodipine'), '5 mg',
     '{morning}', '1-0-0', 'after', 90, today + 10, 'BP'),
    (new_family_id, paati, paper, 2, 'Atorvastatin', private.get_medicine_key('Atorvastatin'),
     '10 mg', '{night}', '0-0-1', 'after', 90, today + 10, null);

  paper := private.add_sample_paper(paati, priya, 12, dr_kumar);
  insert into public.medicines (
    family_id, person_id, record_id, position, name, name_key, strength, times, times_written,
    food, days, ends_on, purpose
  )
  values
    (new_family_id, paati, paper, 1, 'Amlodipine', private.get_medicine_key('Amlodipine'), '5 mg',
     '{morning}', '1-0-0', 'after', 30, today + 18, 'BP'),
    (new_family_id, paati, paper, 2, 'Paracetamol', private.get_medicine_key('Paracetamol'),
     '650 mg', '{morning,night}', '1-0-1', 'after', 30, today + 18, 'knee pain');

  paper := private.add_sample_paper(paati, arjun, 8, dr_meena);
  insert into public.medicines (
    family_id, person_id, record_id, position, name, name_key, strength, times, times_written,
    days, ends_on, purpose, used_on
  )
  values
    (new_family_id, paati, paper, 1, 'Carboxymethylcellulose',
     private.get_medicine_key('Carboxymethylcellulose'), '0.5%', '{}', '4 times a day', 30,
     today + 22, 'dry eyes', 'both eyes');

  paper := private.add_sample_paper(appa, priya, 20, dr_kumar);
  insert into public.medicines (
    family_id, person_id, record_id, position, name, name_key, strength, times, times_written,
    food, days, ends_on, purpose
  )
  values
    (new_family_id, appa, paper, 1, 'Metformin', private.get_medicine_key('Metformin'), '500 mg',
     '{morning,night}', '1-0-1', 'after', 60, today + 40, 'sugar');

  paper := private.add_sample_paper(paati, priya, 100, null, 'Sample Lab');
  insert into public.readings (
    family_id, person_id, record_id, position, kind, label, value_written, unit, measured_on
  )
  values
    (new_family_id, paati, paper, 1, 'sugar_fasting', 'Fasting blood sugar', '141', 'mg/dL',
     today - 100);

  paper := private.add_sample_paper(paati, arjun, 10, null, 'Sample Lab');
  insert into public.readings (
    family_id, person_id, record_id, position, kind, label, value_written, unit, measured_on
  )
  values
    (new_family_id, paati, paper, 1, 'sugar_fasting', 'Fasting blood sugar', '132', 'mg/dL',
     today - 10),
    (new_family_id, paati, paper, 2, 'sugar_after_food', 'Blood sugar after food', '186', 'mg/dL',
     today - 10);
exception
  -- Two taps at once: the second finds the login already taken.
  when unique_violation then
    raise exception 'already_in_family';
end;
$$;


-- The same as before, with fewer uses for a sample family.

create or replace function public.start_ai_run(pipeline text, model text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  caller public.people;
  day_start timestamptz :=
    date_trunc('day', now() at time zone 'Asia/Kolkata') at time zone 'Asia/Kolkata';
  person_runs integer;
  family_runs integer;
  all_runs integer;
  new_run_id uuid;
  -- A sample family is one visitor trying the app, so it gets fewer.
  most_for_person integer := 40;
begin
  select person.* into caller from public.people as person where person.id = private.my_person();

  if caller.id is null then
    raise exception 'no_family';
  end if;

  if private.is_sample_family(caller.family_id) then
    most_for_person := 20;
  end if;

  -- One at a time, or two calls together could both take the last one allowed.
  perform pg_advisory_xact_lock(hashtext('ai_runs'));

  select count(*) filter (where run.person_id = caller.id),
         count(*) filter (where run.family_id = caller.family_id),
         count(*)
  into person_runs, family_runs, all_runs
  from public.ai_runs as run
  where run.pipeline = start_ai_run.pipeline and run.created_at >= day_start;

  if person_runs >= most_for_person or family_runs >= 100 or all_runs >= 1500 then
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
  person_papers integer;
  family_papers integer;
  all_papers integer;
  new_record_id uuid;
  most_for_person integer := 10;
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

  if private.is_sample_family(caller.family_id) then
    most_for_person := 3;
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

  if person_papers >= most_for_person or family_papers >= 20 or all_papers >= 150 then
    raise exception 'limit_reached';
  end if;

  insert into public.records (family_id, person_id, uploaded_by, file_type)
  values (caller.family_id, add_paper.person_id, caller.id, add_paper.file_type)
  returning id into new_record_id;

  return new_record_id;
end;
$$;


revoke execute on function
  private.is_sample_family(uuid),
  private.add_sample_paper(uuid, uuid, integer, uuid, text),
  public.create_sample_family(text)
  from public, anon, authenticated, service_role;

grant execute on function public.create_sample_family(text) to authenticated;

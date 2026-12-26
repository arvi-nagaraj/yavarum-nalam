-- Counts every use of Sarvam, so nobody can use up the credits, and adds several people at once.

create table public.ai_runs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  family_id uuid not null references public.families (id) on delete cascade,
  person_id uuid not null,
  -- "voice" turns speech into text. "family" finds the people in it.
  pipeline text not null check (pipeline in ('voice', 'family')),
  model text not null check (char_length(model) between 1 and 60),
  milliseconds integer check (milliseconds >= 0),
  result text not null default 'started' check (result in ('started', 'ok', 'failed')),
  error_code text check (char_length(error_code) between 1 and 60),
  foreign key (family_id, person_id) references public.people (family_id, id) on delete cascade
);

create index ai_runs_family on public.ai_runs (family_id, created_at);
create index ai_runs_person on public.ai_runs (person_id, created_at);
create index ai_runs_created on public.ai_runs (created_at);

-- Nobody reads or changes this table directly, not even the server's secret key.
alter table public.ai_runs enable row level security;
revoke all on public.ai_runs from public, anon, authenticated, service_role;


-- Call before using Sarvam. It saves the start first, so a failed try counts too.
create function public.start_ai_run(pipeline text, model text)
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
begin
  select person.* into caller from public.people as person where person.id = private.my_person();

  if caller.id is null then
    raise exception 'no_family';
  end if;

  -- One at a time, or two calls together could both take the last one allowed.
  perform pg_advisory_xact_lock(hashtext('ai_runs'));

  select count(*) filter (where run.person_id = caller.id),
         count(*) filter (where run.family_id = caller.family_id),
         count(*)
  into person_runs, family_runs, all_runs
  from public.ai_runs as run
  where run.pipeline = start_ai_run.pipeline and run.created_at >= day_start;

  if person_runs >= 40 or family_runs >= 100 or all_runs >= 1500 then
    raise exception 'limit_reached';
  end if;

  insert into public.ai_runs (family_id, person_id, pipeline, model)
  values (caller.family_id, caller.id, start_ai_run.pipeline, start_ai_run.model)
  returning id into new_run_id;

  return new_run_id;
end;
$$;

create function public.finish_ai_run(
  run_id uuid,
  milliseconds integer,
  error_code text default null
)
returns void
language sql security definer set search_path = '' as $$
  update public.ai_runs as run
  set milliseconds = finish_ai_run.milliseconds,
      error_code = finish_ai_run.error_code,
      result = case when finish_ai_run.error_code is null then 'ok' else 'failed' end
  where run.id = finish_ai_run.run_id
    and run.person_id = private.my_person()
    and run.result = 'started';
$$;

-- Adds everyone or nobody, so one wrong phone number can't leave half a family saved.
-- Each item has: name, relation, full_name, phone. Only the name is needed.
create function public.add_people(new_people jsonb, has_agreed boolean)
returns integer
language plpgsql security definer set search_path = '' as $$
declare
  new_person jsonb;
begin
  perform private.require_admin();

  if jsonb_typeof(new_people) is distinct from 'array'
    or jsonb_array_length(new_people) not between 1 and 20 then
    raise exception 'invalid_request';
  end if;

  for new_person in select item.value from jsonb_array_elements(new_people) as item
  loop
    perform public.add_person(
      person_name => new_person ->> 'name',
      has_agreed => add_people.has_agreed,
      relation => new_person ->> 'relation',
      full_name => new_person ->> 'full_name',
      phone => new_person ->> 'phone'
    );
  end loop;

  return jsonb_array_length(new_people);
end;
$$;

revoke execute on function
  public.start_ai_run(text, text),
  public.finish_ai_run(uuid, integer, text),
  public.add_people(jsonb, boolean)
  from public, anon, authenticated, service_role;

grant execute on function
  public.start_ai_run(text, text),
  public.finish_ai_run(uuid, integer, text),
  public.add_people(jsonb, boolean)
  to authenticated;

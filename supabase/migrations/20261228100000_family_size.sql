-- A family has at most 30 people. Without a limit, one visitor could fill the database, because
-- each new person adds two rows for everyone already there.

create or replace function public.add_person(
  person_name text,
  has_agreed boolean,
  relation text default null,
  full_name text default null,
  phone text default null
)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  admin public.people := private.require_admin();
  new_person_id uuid;
begin
  if has_agreed is not true then
    raise exception 'agreement_needed';
  end if;

  -- One at a time, or two calls together could both take the last place.
  perform 1 from public.families as family where family.id = admin.family_id for update;

  if (
    select count(*) from public.people as person
    where person.family_id = admin.family_id and person.removed_at is null
  ) >= 30 then
    raise exception 'family_full';
  end if;

  insert into public.people (family_id, name, full_name, phone, language, agreed_at)
  values (
    admin.family_id,
    btrim(add_person.person_name),
    nullif(btrim(add_person.full_name), ''),
    nullif(btrim(add_person.phone), ''),
    admin.language,
    now()
  )
  returning id into new_person_id;

  -- Both directions with everyone, so each person can later set their own word and reminder.
  insert into public.nudges (family_id, owner_id, about_id, relation)
  select admin.family_id, person.id, new_person_id,
         case when person.id = admin.id then add_person.relation end
  from public.people as person
  where person.family_id = admin.family_id
    and person.id <> new_person_id
    and person.removed_at is null
  union all
  select admin.family_id, new_person_id, person.id,
         case when person.id = admin.id then private.get_other_side(add_person.relation) end
  from public.people as person
  where person.family_id = admin.family_id
    and person.id <> new_person_id
    and person.removed_at is null;

  return new_person_id;
end;
$$;

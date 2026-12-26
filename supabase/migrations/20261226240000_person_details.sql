-- Details a family writes down about each person, such as a blood group. All of them are optional.
-- They are typed by the family, never read from a paper or written by a model.

alter table public.people
  -- A year, because an age would be wrong after the next birthday.
  add column birth_year smallint check (birth_year between 1900 and 2100),
  add column sex text check (sex in ('female', 'male', 'other')),
  add column blood_group text
    check (blood_group in ('A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-')),
  add column allergies text
    check (allergies = btrim(allergies) and char_length(allergies) between 1 and 300),
  add column conditions text
    check (conditions = btrim(conditions) and char_length(conditions) between 1 and 300);

-- The family can already read people, so only saving needs a rule: the admin, or the person.
create function public.save_person_details(
  person_id uuid,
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
  set birth_year = save_person_details.birth_year,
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

revoke execute on function public.save_person_details(uuid, integer, text, text, text, text)
  from public, anon, authenticated, service_role;
grant execute on function public.save_person_details(uuid, integer, text, text, text, text)
  to authenticated;

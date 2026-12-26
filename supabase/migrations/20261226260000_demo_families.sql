-- Lets someone without an account start a family, for the demo. The app still asks for Google unless
-- SIGN_IN_MODE is "demo". When the demo is over, a new migration should bring the check back:
-- a login without an account can't be recovered, and a family must not lose its admin.
-- Everything else is the same as before, and so are the permissions.

create or replace function public.create_family(
  family_name text,
  person_name text,
  person_language text default 'en'
)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  new_family_id uuid;
  new_person_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in';
  end if;

  if private.my_person() is not null then
    raise exception 'already_in_family';
  end if;

  insert into public.families (name) values (btrim(family_name)) returning id into new_family_id;

  insert into public.people (family_id, name, role, user_id, language, agreed_at)
  values (new_family_id, btrim(person_name), 'admin', auth.uid(), person_language, now())
  returning id into new_person_id;

  return new_person_id;
exception
  -- Two taps at once: the second finds the login already taken.
  when unique_violation then
    raise exception 'already_in_family';
end;
$$;

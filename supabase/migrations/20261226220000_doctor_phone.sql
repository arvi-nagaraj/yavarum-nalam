-- Adds a doctor's number when the prescription had none. Only the admin may change a saved one,
-- as the family was promised when they joined.

create function public.save_doctor_phone(doctor_id uuid, phone text)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if save_doctor_phone.phone is null
    or save_doctor_phone.phone !~ '[0-9]'
    or char_length(btrim(save_doctor_phone.phone)) > 60 then
    raise exception 'invalid_request';
  end if;

  update public.doctors as doctor
  set phone = btrim(save_doctor_phone.phone)
  where doctor.id = save_doctor_phone.doctor_id
    and doctor.family_id = private.my_family()
    and (doctor.phone is null or private.is_admin());

  if not found then
    raise exception 'not_allowed';
  end if;
end;
$$;

revoke execute on function public.save_doctor_phone(uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function public.save_doctor_phone(uuid, text) to authenticated;

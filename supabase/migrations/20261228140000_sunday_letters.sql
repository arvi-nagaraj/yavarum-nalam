-- The Sunday letter: what the family's call notes said this week, written by Sarvam for one person.
-- Only the newest letter is kept, and only its reader can open it.

create table public.sunday_letters (
  person_id uuid primary key,
  family_id uuid not null references public.families (id) on delete cascade,
  -- A hash of the week, the notes and the language. When a note is changed or removed, the letter
  -- no longer fits and is never shown again.
  made_from text not null check (made_from ~ '^[0-9a-f]{64}$'),
  -- Null when Sarvam's words broke our rules twice, so the app doesn't pay to ask again.
  body text check (char_length(body) between 1 and 3000),
  -- Who to call next.
  about_id uuid,
  check ((body is null) = (about_id is null)),
  foreign key (family_id, person_id) references public.people (family_id, id) on delete cascade,
  foreign key (family_id, about_id) references public.people (family_id, id) on delete cascade
);

create index sunday_letters_about on public.sunday_letters (family_id, about_id);

alter table public.sunday_letters enable row level security;
revoke all on public.sunday_letters from public, anon, authenticated, service_role;
grant select on public.sunday_letters to authenticated;

create policy sunday_letters_read_own on public.sunday_letters for select to authenticated
  using (person_id = (select private.my_person()));

create function public.save_sunday_letter(made_from text, body text, about_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.my_family() is null then
    raise exception 'no_family';
  end if;

  insert into public.sunday_letters (person_id, family_id, made_from, body, about_id)
  values (
    private.my_person(),
    private.my_family(),
    save_sunday_letter.made_from,
    save_sunday_letter.body,
    save_sunday_letter.about_id
  )
  on conflict (person_id) do update
  set made_from = excluded.made_from, body = excluded.body, about_id = excluded.about_id;
end;
$$;

revoke execute on function public.save_sunday_letter(text, text, uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.save_sunday_letter(text, text, uuid) to authenticated;

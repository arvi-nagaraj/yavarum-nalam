-- Calls home, with what the caller wrote down afterwards, and the reminder to make the next one.

create table public.calls (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  family_id uuid not null references public.families (id) on delete cascade,
  caller_id uuid not null,
  about_id uuid not null,
  -- The day in India. One call a day for each pair, so a double tap can't save two.
  called_on date not null default private.get_today(),
  -- The caller's own words. The recording is never kept.
  note text check (note = btrim(note) and char_length(note) between 1 and 1000),
  constraint calls_one_a_day unique (caller_id, about_id, called_on),
  check (caller_id <> about_id),
  foreign key (family_id, caller_id) references public.people (family_id, id) on delete cascade,
  foreign key (family_id, about_id) references public.people (family_id, id) on delete cascade
);

create index calls_family on public.calls (family_id);
create index calls_about on public.calls (about_id, called_on);

alter table public.calls enable row level security;
revoke all on public.calls from public, anon, authenticated, service_role;
grant select on public.calls to authenticated;

create policy calls_read_own_family on public.calls for select to authenticated
  using (family_id = (select private.my_family()));


-- Gives back today's call if there is one, so its note is never lost.
create function public.record_call(about_id uuid)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  call_id uuid;
begin
  if not exists (
    select 1 from public.people as person
    where person.id = record_call.about_id
      and person.family_id = private.my_family()
      and person.id <> private.my_person()
      and person.removed_at is null
  ) then
    raise exception 'person_not_found';
  end if;

  insert into public.calls as saved (family_id, caller_id, about_id)
  values (private.my_family(), private.my_person(), record_call.about_id)
  on conflict on constraint calls_one_a_day do update set caller_id = excluded.caller_id
  returning saved.id into call_id;

  return call_id;
end;
$$;

-- For a tap by mistake. A call with a note was no mistake.
create function public.undo_call(call_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.calls as saved
  where saved.id = undo_call.call_id
    and saved.caller_id = private.my_person()
    and saved.called_on = private.get_today()
    and saved.note is null;

  if not found then
    raise exception 'not_allowed';
  end if;
end;
$$;

-- An empty note removes it. The admin may remove anyone's, but never change their words.
create function public.save_call_note(call_id uuid, note text)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  new_note text := nullif(btrim(save_call_note.note), '');
begin
  update public.calls as saved
  set note = new_note
  where saved.id = save_call_note.call_id
    and saved.family_id = private.my_family()
    and (saved.caller_id = private.my_person() or (new_note is null and private.is_admin()));

  if not found then
    raise exception 'not_allowed';
  end if;
end;
$$;

revoke execute on function
  public.record_call(uuid), public.undo_call(uuid), public.save_call_note(uuid, text)
  from public, anon, authenticated, service_role;
grant execute on function
  public.record_call(uuid), public.undo_call(uuid), public.save_call_note(uuid, text)
  to authenticated;


-- The reminder's words, written by Sarvam and kept until the facts behind them change. Only the
-- person who is reminded can read them.
alter table public.nudges
  add column reminder text check (char_length(reminder) between 1 and 1000),
  add column reminder_made_from text check (reminder_made_from ~ '^[0-9a-f]{64}$');
grant update (reminder, reminder_made_from) on public.nudges to authenticated;

-- When a call is due is worked out from the last call, so a second copy of it could only go wrong.
create or replace function public.remove_person(person_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  member public.people := private.require_member(remove_person.person_id);
begin
  update public.people as person
  set removed_at = now(), user_id = null
  where person.id = member.id;

  update public.invites as invite
  set revoked_at = now()
  where invite.person_id = member.id and invite.used_at is null and invite.revoked_at is null;

  update public.nudges as nudge
  set every_days = null, snoozed_until = null, reminder = null, reminder_made_from = null
  where member.id in (nudge.owner_id, nudge.about_id);
end;
$$;

alter table public.nudges drop column next_due;

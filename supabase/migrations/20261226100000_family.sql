-- Families, the people in them, invite links, and what each person is to the others.
-- Browsers can read their own family. Every important change goes through a function below.

-- Browsers can't call anything in this schema directly, because the API only serves "public".
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated;


-- Tables

create table public.families (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (name = btrim(name) and char_length(name) between 1 and 80),
  is_sample boolean not null default false
);

create table public.people (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  family_id uuid not null references public.families (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 1 and 60),
  full_name text
    check (full_name = btrim(full_name) and char_length(full_name) between 1 and 120),
  role text not null default 'member' check (role in ('admin', 'member')),
  -- Empty for someone who never signs in, such as a grandmother without a phone.
  user_id uuid unique references auth.users (id) on delete set null,
  phone text check (phone ~ '^\+[1-9][0-9]{7,14}$'),
  language text not null default 'en' check (language in ('ta', 'kn', 'hi', 'en')),
  state text check (state ~ '^[A-Z]{2}$'),
  telegram_ok boolean not null default false,
  reminders_paused boolean not null default false,
  agreed_at timestamptz,
  removed_at timestamptz,
  -- Lets other tables link to a person and their family together, so a link can't cross families.
  unique (family_id, id),
  -- A removed person must never keep a login.
  check (removed_at is null or user_id is null)
);

create unique index people_one_admin on public.people (family_id) where role = 'admin';
-- Only within a family. Across families, a stranger could block a number by adding it first.
create unique index people_one_phone on public.people (family_id, phone) where removed_at is null;

create table public.invites (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  family_id uuid not null references public.families (id) on delete cascade,
  person_id uuid not null,
  -- Only the SHA-256 of the link's token, so a copy of the database can't be used to join.
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null default now() + interval '7 days',
  used_at timestamptz,
  revoked_at timestamptz,
  created_by uuid not null,
  foreign key (family_id, person_id) references public.people (family_id, id) on delete cascade,
  foreign key (family_id, created_by) references public.people (family_id, id) on delete cascade
);

create index invites_family on public.invites (family_id);
create unique index invites_one_live_link on public.invites (person_id)
  where used_at is null and revoked_at is null;

-- One row for each direction, such as "Arjun, about Paati". Paati has her own row about Arjun.
create table public.nudges (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  family_id uuid not null references public.families (id) on delete cascade,
  owner_id uuid not null,
  about_id uuid not null,
  calls_them text
    check (calls_them = btrim(calls_them) and char_length(calls_them) between 1 and 60),
  -- What "about" is to "owner". Words such as "parent" are used until someone says which.
  relation text check (relation in (
    'mother', 'father', 'parent',
    'son', 'daughter', 'child',
    'grandmother', 'grandfather', 'grandparent',
    'grandson', 'granddaughter', 'grandchild',
    'husband', 'wife', 'spouse',
    'brother', 'sister', 'sibling',
    'mother_in_law', 'father_in_law', 'parent_in_law',
    'son_in_law', 'daughter_in_law', 'child_in_law',
    'brother_in_law', 'sister_in_law', 'sibling_in_law'
  )),
  -- Empty means "Never".
  every_days integer check (every_days between 1 and 365),
  next_due date,
  snoozed_until date,
  unique (owner_id, about_id),
  check (owner_id <> about_id),
  foreign key (family_id, owner_id) references public.people (family_id, id) on delete cascade,
  foreign key (family_id, about_id) references public.people (family_id, id) on delete cascade
);

create index nudges_family on public.nudges (family_id);
create index nudges_about on public.nudges (about_id);
create index nudges_next_due on public.nudges (next_due);


-- Who is asking. These skip the access rules, or the rules on "people" would call themselves.
-- A removed person is not found, so they lose access at once, even with a valid session.

create function private.my_person()
returns uuid
language sql stable security definer set search_path = '' as $$
  select person.id
  from public.people as person
  where person.user_id = (select auth.uid()) and person.removed_at is null;
$$;

create function private.my_family()
returns uuid
language sql stable security definer set search_path = '' as $$
  select person.family_id
  from public.people as person
  where person.user_id = (select auth.uid()) and person.removed_at is null;
$$;

create function private.is_admin()
returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.people as person
    where person.user_id = (select auth.uid())
      and person.removed_at is null
      and person.role = 'admin'
  );
$$;


-- Access. Policies choose the rows, and grants choose the fields. Both must allow a change.
-- The server's secret key gets nothing here, because nothing on the server needs these tables yet.

alter table public.families enable row level security;
alter table public.people enable row level security;
alter table public.invites enable row level security;
alter table public.nudges enable row level security;

revoke all on public.families, public.people, public.invites, public.nudges
  from public, anon, authenticated, service_role;

grant select on public.families to authenticated;
create policy families_read_own on public.families for select to authenticated
  using (id = (select private.my_family()));

grant select on public.people to authenticated;
grant update (language, state, telegram_ok, reminders_paused) on public.people to authenticated;
create policy people_read_own_family on public.people for select to authenticated
  using (family_id = (select private.my_family()));
create policy people_update_self on public.people for update to authenticated
  using (id = (select private.my_person()))
  with check (id = (select private.my_person()));

-- Every field except token_hash, which nobody can read.
grant select (
  id, created_at, family_id, person_id, expires_at, used_at, revoked_at, created_by
) on public.invites to authenticated;
create policy invites_read_admin on public.invites for select to authenticated
  using (family_id = (select private.my_family()) and (select private.is_admin()));

grant select on public.nudges to authenticated;
grant update (calls_them, relation, every_days, snoozed_until) on public.nudges to authenticated;
create policy nudges_read_own on public.nudges for select to authenticated
  using (owner_id = (select private.my_person()));
create policy nudges_update_own on public.nudges for update to authenticated
  using (owner_id = (select private.my_person()))
  with check (owner_id = (select private.my_person()));


-- Helpers for the functions below

create function private.require_admin()
returns public.people
language plpgsql stable security definer set search_path = '' as $$
declare
  admin public.people;
begin
  select person.* into admin
  from public.people as person
  where person.id = private.my_person() and person.role = 'admin';

  if admin.id is null then
    raise exception 'not_allowed';
  end if;

  return admin;
end;
$$;

-- Finds someone the admin may change. The admin can't remove or disconnect themselves,
-- because nobody would be left to send invite links.
create function private.require_member(member_id uuid)
returns public.people
language plpgsql security definer set search_path = '' as $$
declare
  admin public.people := private.require_admin();
  member public.people;
begin
  select person.* into member
  from public.people as person
  where person.id = member_id
    and person.family_id = admin.family_id
    and person.removed_at is null
  for update;

  if member.id is null then
    raise exception 'person_not_found';
  end if;

  if member.role = 'admin' then
    raise exception 'not_allowed';
  end if;

  return member;
end;
$$;

-- The other side of a relation. It never guesses whether someone is a son or a daughter.
create function private.get_other_side(relation text)
returns text
language sql immutable set search_path = '' as $$
  select case
    when relation in ('mother', 'father', 'parent') then 'child'
    when relation in ('son', 'daughter', 'child') then 'parent'
    when relation in ('grandmother', 'grandfather', 'grandparent') then 'grandchild'
    when relation in ('grandson', 'granddaughter', 'grandchild') then 'grandparent'
    when relation in ('husband', 'wife', 'spouse') then 'spouse'
    when relation in ('brother', 'sister', 'sibling') then 'sibling'
    when relation in ('mother_in_law', 'father_in_law', 'parent_in_law') then 'child_in_law'
    when relation in ('son_in_law', 'daughter_in_law', 'child_in_law') then 'parent_in_law'
    when relation in ('brother_in_law', 'sister_in_law', 'sibling_in_law') then 'sibling_in_law'
  end;
$$;

create function private.find_live_invite(invite_token text)
returns uuid
language sql stable security definer set search_path = '' as $$
  select invite.id
  from public.invites as invite
  join public.people as person on person.id = invite.person_id
  where invite.token_hash = encode(sha256(convert_to(invite_token, 'UTF8')), 'hex')
    and invite.used_at is null
    and invite.revoked_at is null
    and invite.expires_at > now()
    and person.removed_at is null;
$$;


-- Functions the app calls. Each error is a short code that the app turns into its own words.

create function public.create_family(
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

  -- A login without an account can't be recovered, and a family must not lose its admin.
  if coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) then
    raise exception 'account_needed';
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

-- "relation" is what the new person is to the admin, such as "grandmother".
create function public.add_person(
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

-- Their records stay. Only their login, links and reminders end.
create function public.remove_person(person_id uuid)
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
  set every_days = null, next_due = null, snoozed_until = null
  where member.id in (nudge.owner_id, nudge.about_id);
end;
$$;

-- The server makes the token and sends only its hash, so the real link never reaches the database.
create function public.create_invite(person_id uuid, token_hash text)
returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  member public.people := private.require_member(create_invite.person_id);
  link_expires_at timestamptz;
begin
  update public.invites as invite
  set revoked_at = now()
  where invite.person_id = member.id and invite.used_at is null and invite.revoked_at is null;

  insert into public.invites (family_id, person_id, token_hash, created_by)
  values (member.family_id, member.id, create_invite.token_hash, private.my_person())
  returning expires_at into link_expires_at;

  return link_expires_at;
end;
$$;

-- For the join page. It changes nothing, because chat apps open links to build previews.
-- A used, expired or wrong link returns no row, so nobody can learn which links exist.
create function public.peek_invite(invite_token text)
returns table (person_name text, invited_by text, other_names text[])
language sql stable security definer set search_path = '' as $$
  select invited.name,
         inviter.name,
         array(
           select other.name
           from public.people as other
           where other.family_id = invite.family_id
             and other.id not in (invited.id, inviter.id)
             and other.removed_at is null
           order by other.created_at, other.name
         )
  from public.invites as invite
  join public.people as invited on invited.id = invite.person_id
  join public.people as inviter on inviter.id = invite.created_by
  where invite.id = private.find_live_invite(invite_token);
$$;

-- Joining on a new phone replaces the old login, so the old phone sees nothing from then on.
create function public.accept_invite(invite_token text)
returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  joined_person_id uuid;
begin
  if auth.uid() is null then
    raise exception 'not_signed_in';
  end if;

  if private.my_person() is not null then
    raise exception 'already_in_family';
  end if;

  -- Checked again on the row itself, so two people tapping together can't both use one link.
  update public.invites as invite
  set used_at = now()
  where invite.id = private.find_live_invite(invite_token)
    and invite.used_at is null
    and invite.revoked_at is null
  returning invite.person_id into joined_person_id;

  if joined_person_id is null then
    raise exception 'invite_invalid';
  end if;

  update public.people as person
  set user_id = auth.uid(), agreed_at = now()
  where person.id = joined_person_id and person.removed_at is null;

  if not found then
    raise exception 'invite_invalid';
  end if;

  return joined_person_id;
exception
  when unique_violation then
    raise exception 'already_in_family';
end;
$$;

-- For a lost phone. An unused link is cancelled too, in case it was on that phone.
create function public.disconnect_person(person_id uuid)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  member public.people := private.require_member(disconnect_person.person_id);
begin
  update public.people as person set user_id = null where person.id = member.id;

  update public.invites as invite
  set revoked_at = now()
  where invite.person_id = member.id and invite.used_at is null and invite.revoked_at is null;
end;
$$;


-- PostgreSQL lets everyone call a new function, so close them all and then open the few we need.

revoke execute on all functions in schema private from public, anon, authenticated, service_role;
grant execute on function private.my_person(), private.my_family(), private.is_admin()
  to authenticated;

revoke execute on function
  public.create_family(text, text, text),
  public.add_person(text, boolean, text, text, text),
  public.remove_person(uuid),
  public.create_invite(uuid, text),
  public.peek_invite(text),
  public.accept_invite(text),
  public.disconnect_person(uuid)
  from public, anon, authenticated, service_role;

grant execute on function
  public.create_family(text, text, text),
  public.add_person(text, boolean, text, text, text),
  public.remove_person(uuid),
  public.create_invite(uuid, text),
  public.accept_invite(text),
  public.disconnect_person(uuid)
  to authenticated;

grant execute on function public.peek_invite(text) to anon, authenticated;

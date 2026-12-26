-- The questions on Home, written by Sarvam from the names of what a family has saved.

create table public.ready_questions (
  family_id uuid primary key references public.families (id) on delete cascade,
  -- A hash of the medicines and tests they were written from. When it no longer fits, the app
  -- writes new ones.
  made_from text not null check (made_from ~ '^[0-9a-f]{64}$'),
  -- Each has a person_id, and a text with {name} where the person's name goes.
  questions jsonb not null
    check (jsonb_typeof(questions) = 'array' and pg_column_size(questions) < 10000),
  made_at timestamptz not null default now()
);

alter table public.ready_questions enable row level security;
revoke all on public.ready_questions from public, anon, authenticated, service_role;
grant select on public.ready_questions to authenticated;

create policy ready_questions_read_own_family on public.ready_questions
  for select to authenticated
  using (family_id = (select private.my_family()));

create function public.save_ready_questions(made_from text, questions jsonb)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.my_family() is null then
    raise exception 'no_family';
  end if;

  insert into public.ready_questions (family_id, made_from, questions)
  values (private.my_family(), save_ready_questions.made_from, save_ready_questions.questions)
  on conflict (family_id) do update
  set made_from = excluded.made_from, questions = excluded.questions, made_at = now();
end;
$$;

revoke execute on function public.save_ready_questions(text, jsonb)
  from public, anon, authenticated, service_role;
grant execute on function public.save_ready_questions(text, jsonb) to authenticated;


-- Writing these questions is counted too.
alter table public.ai_runs drop constraint ai_runs_pipeline_check;
alter table public.ai_runs add constraint ai_runs_pipeline_check
  check (pipeline in ('voice', 'family', 'ask', 'home'));

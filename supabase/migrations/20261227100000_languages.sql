-- The questions on Home in each language someone in the family uses, and reading answers aloud.

alter table public.ready_questions
  add column language text not null default 'en' check (language in ('ta', 'kn', 'hi', 'en'));
alter table public.ready_questions drop constraint ready_questions_pkey;
alter table public.ready_questions add primary key (family_id, language);

drop function public.save_ready_questions(text, jsonb);

create function public.save_ready_questions(
  made_from text,
  questions jsonb,
  question_language text
)
returns void
language plpgsql security definer set search_path = '' as $$
begin
  if private.my_family() is null then
    raise exception 'no_family';
  end if;

  insert into public.ready_questions (family_id, language, made_from, questions)
  values (
    private.my_family(),
    save_ready_questions.question_language,
    save_ready_questions.made_from,
    save_ready_questions.questions
  )
  on conflict (family_id, language) do update
  set made_from = excluded.made_from, questions = excluded.questions, made_at = now();
end;
$$;

revoke execute on function public.save_ready_questions(text, jsonb, text)
  from public, anon, authenticated, service_role;
grant execute on function public.save_ready_questions(text, jsonb, text) to authenticated;


-- "speech" reads an answer aloud. It has its own daily limit, like the others.
alter table public.ai_runs drop constraint ai_runs_pipeline_check;
alter table public.ai_runs add constraint ai_runs_pipeline_check
  check (pipeline in ('voice', 'family', 'ask', 'home', 'speech'));

# Database design

The database is PostgreSQL on Supabase: 18 tables, one view and a set of functions. AI drafts are kept apart from confirmed facts, and the database itself decides who can read or change each row.

A drawing of how the main tables link is in section 7 of System architecture.

## Rules every table follows

1. **Three standard fields.** Every table has `id` (random UUID), `created_at`, and `family_id`. The few exceptions are named below.
2. **Links cannot cross families.** A link carries both the ID and the family, so a visit in one family cannot point at a person in another.
3. **Facts arrive only through functions.** Browsers cannot insert medicines, readings or notes directly. They call a function that checks the draft was confirmed.
4. **The app never deletes health facts.** It sets `removed_at`, so a mistake can be undone. Deleting a whole family removes everything.
5. **Times are stored in UTC** and shown in Indian time. A date printed on a paper is stored as a plain date.
6. **Fixed choices are checked by the database,** so a typing mistake in code cannot save an unknown status.

## Family

### `families`

This table has no `family_id`; its own `id` is the family.

| Field | Type | Needed | Notes |
| --- | --- | --- | --- |
| `name` | text | Yes | Shown on the invite |
| `is_sample` | yes/no | Yes | Marks made-up data; turns off Telegram |

### `people`

| Field | Type | Needed | Notes |
| --- | --- | --- | --- |
| `name` | text | Yes | The name used at home, such as “Paati”. 1 to 60 letters. Used for anyone who has not chosen their own |
| `full_name` | text | No | As on prescriptions, such as “Akhila”. Typed when adding the person, or filled from the first confirmed paper. Only the admin can change it later |
| `role` | `admin`, `member` | Yes | Exactly one admin per family |
| `user_id` | link to login | No | Empty for Paati; one login belongs to one person |
| `phone` | text | No | With country code; one person per number in a family. Two families may hold the same number, or a stranger could block it |
| `language` | `ta`, `kn`, `hi`, `en` | Yes |  |
| `state` | text | No | Two letters, such as `TN`. Picks the emergency numbers |
| `telegram_ok` | yes/no | Yes | Off until they tap Start in our bot; they can switch it off again |
| `reminders_paused` | yes/no | Yes |  |
| `birth_year`, `sex`, `blood_group`, `allergies`, `conditions` | number, text | No | Typed by the family on the Details page. A year, because an age goes out of date. Never sent to Sarvam and never used for advice |
| `agreed_at` | time | No | When they, or the admin for them, agreed to records being kept |
| `removed_at` | time | No | A removed person can no longer sign in |

**Three kinds of name.** Paati is `name`, what the family says at home. Akhila is `full_name`, what a prescription says. Appa calls her “Amma”, which is `calls_them` on his own row in `nudges`. Each person sees their own word for someone, or `name` if they have none.

**Relationships have two sides.** For Appa, Paati is `mother`; for Paati, Appa is `son`. Each is `relation` on the speaker’s own row in `nudges`. The words, such as “Mom”, “Amma” and “அம்மா”, are matched to relations in `shared/family-words.ts`.

- When Appa adds Paati and picks “mother”, the other side is saved as `child`. It becomes `son` or `daughter` when someone says which; the app never guesses. “My son” and “my daughter” both match `child`. Every relation has a word like this for its other side: `parent`, `child`, `grandparent`, `grandchild`, `spouse`, `sibling`, `aunt_or_uncle`, `niece_or_nephew`, `parent_in_law`, `child_in_law` and `sibling_in_law`.
- Between two members, such as Appa and Paati when Priya added both, it stays empty until one of them says.
- If a word fits nobody, the app asks “Who is Mom?” once and saves the answer for that speaker only. If it fits two people, it asks every time.
- A note is saved against the person, never the word. Each viewer sees their own word for that person, beside the caller’s exact words.

**Matching a paper to a person.** Sarvam compares the name on the paper with every `full_name` in the family, whatever the title, initials, spelling or script. It only suggests, and a person confirms.

| The paper says | What happens |
| --- | --- |
| One clear match | That person is chosen; the uploader still sees “It says Mrs. Akhila R” and confirms |
| Close, such as “Akila” or “அகிலா” | Same as a clear match, if only one person fits |
| Two people could match, or Sarvam can’t say | Asks “Whose is it?” with nobody chosen |
| Nobody has a full name yet | Asks “Is this Paati?” and saves the full name when the paper is confirmed |
| A different name | Asks “Whose is it?” and never changes a saved name |

### `invites`

| Field | Type | Needed | Notes |
| --- | --- | --- | --- |
| `person_id` | person | Yes | Who the link is for |
| `token_hash` | text | Yes | Unique; the real token is never stored, and nobody can read this field |
| `expires_at` | time | Yes | 7 days |
| `used_at`, `revoked_at` | time | No | One live link per person |
| `created_by` | person | Yes |  |

## Papers

### `records`

One row for each uploaded prescription or report.

| Field | Type | Needed | Notes |
| --- | --- | --- | --- |
| `person_id` | person | Yes | Can be corrected when confirming |
| `file_type` | `image/jpeg`, `application/pdf` | Yes |  |
| `type` | `prescription`, `lab_report`, `other` | When confirmed |  |
| `status` | `uploaded`, `reading`, `ready`, `confirmed`, `failed` | Yes |  |
| `job_id` | text | No | Document AI job |
| `attempts`, `claimed_until` | number, time | Yes, no | Not built yet. For the 5-minute check. After 12 tries, about an hour, the paper is marked failed |
| `draft` | JSON | No | What the AI read; cleared once confirmed |
| `doctor_id` | doctor | For a confirmed prescription | “Unknown doctor” is a valid choice |
| `lab_name` | text | No |  |
| `document_date` | date | When confirmed | The date on the paper, not the upload date |
| `uploaded_by` | person | Yes | Only they see the draft |
| `confirmed_by`, `confirmed_at` | person, time | When confirmed |  |
| `removed_at` | time | No |  |

### `doctors`

| Field | Type | Needed | Notes |
| --- | --- | --- | --- |
| `name` | text | Yes | As printed |
| `specialty`, `hospital`, `address`, `phone` | text | No | From the paper, or added later |

Two doctors may share a name, so the app asks before joining them.

### `medicines`

One row for each medicine on a confirmed prescription.

| Field | Type | Needed | Notes |
| --- | --- | --- | --- |
| `person_id`, `record_id` | person, record | Yes |  |
| `name` | text | Yes | Exactly as confirmed |
| `name_key` | text | Yes | Name without “Tab.”, strength or capitals |
| `strength` | text | No | Such as “5 mg” |
| `times` | list of `morning`, `noon`, `evening`, `night`, `as_needed` | Yes | May be empty if not stated |
| `times_written` | text | No | The original, such as “1-0-1” |
| `food` | `before`, `after`, `with` | No |  |
| `days` | number | No | How long it was prescribed for |
| `ends_on` | date | No | Worked out from the date and days |
| `purpose` | text | No | Such as “BP” |
| `used_on` | text | No | Such as “both eyes” |
| `position` | number | Yes | Its place on the paper |
| `purpose_confirmed` | yes/no | Yes | Not built yet. Only purposes written on the paper are saved, and a person has checked them |
| `nickname` | text | No | Not built yet. “The small white one” |
| `edited_by`, `edited_at` | person, time | No | Not built yet. When the admin corrects it |
| `removed_at` | time | No |  |

The nickname and confirmed purpose are **copied forward** when the same medicine appears on a new prescription, so the family types them once.

## Health

### `readings`

| Field | Type | Needed | Notes |
| --- | --- | --- | --- |
| `person_id` | person | Yes |  |
| `kind` | `bp`, `sugar_fasting`, `sugar_after_food`, `sugar_random`, `hba1c`, `weight`, `lab` | Yes |  |
| `label` | text | For `lab` | The test name, such as “Cholesterol” |
| `value_written` | text | Yes | As printed, because some results are words, such as “Negative” |
| `value`, `value2` | number | For BP | Not built yet. The upper and lower numbers |
| `unit` | text | No | As printed |
| `measured_on` | date | Yes | Papers and calls give a day, not a time |
| `position` | number | Yes | Its place on the paper |
| `source` | `paper`, `call`, `voice`, `typed` | Yes | Not built yet. All readings come from papers so far |
| `record_id`, `recap_id` | record, recap | No | Where it came from |
| `confirmed_by` | person | Yes |  |
| `removed_at` | time | No |  |

The kind of sugar test matters, so an unclear one is saved as `sugar_random` only after the person agrees.

### `health_notes`

| Field | Type | Needed | Notes |
| --- | --- | --- | --- |
| `person_id` | person | Yes |  |
| `problem_key` | text | Yes | Groups notes about one problem, such as `knee_pain` |
| `problem` | text | Yes | Shown to the family |
| `words` | text | Yes | The caller’s own words |
| `noted_on` | date | Yes |  |
| `said_by` | person | Yes |  |
| `recap_id` | recap | No |  |
| `removed_at` | time | No |  |

## Calls and visits

### `nudges`

One row for each pair, such as “Arjun, about Paati”.

| Field | Type | Needed | Notes |
| --- | --- | --- | --- |
| `owner_id`, `about_id` | person | Yes | Unique pair; cannot be the same person |
| `calls_them` | text | No | What the owner calls them, such as “Amma”. Used for display. Empty means use their name at home |
| `relation` | text | No | What they are to the owner, from a fixed list, such as `mother`. Used to find who “Mom” or “my son” is. Shown to the owner on that person’s page, but never a word such as `child` |
| `every_days` | number | No | Starts as 2 for someone just added. Empty means “Never” |
| `snoozed_until` | date | No | “Remind me tomorrow” |
| `reminder` | text | No | Today’s reminder, as Sarvam wrote it. Only its owner can read it |
| `reminder_made_from` | text | No | A hash of the facts and language behind it, which shows when it must be written again |

Nothing stores when a call is due. It is the last call plus `every_days`, or `snoozed_until` if that is later. Someone never called is due at once.

### `calls`

| Field | Type | Needed | Notes |
| --- | --- | --- | --- |
| `caller_id`, `about_id` | person | Yes |  |
| `called_on` | date | Yes | The day in India, set by the database. One row a day for each pair, so a double tap can’t save two |
| `note` | text | No | The caller’s own words, up to 1,000 letters, checked by them before saving. The whole family can read it |

This replaces `recaps` for now: nothing is picked out of a note, because that missed too many problems in our tests.

### `recaps`

Not built. Kept here in case readings are picked out of notes later.

| Field | Type | Needed | Notes |
| --- | --- | --- | --- |
| `call_id` | call | No |  |
| `speaker_id`, `about_id` | person | Yes |  |
| `text`, `language` | text | Yes | What was heard |
| `draft` | JSON | No | Problems and readings picked out; cleared once confirmed |
| `status` | `draft`, `confirmed` | Yes | Drafts are visible to the speaker only |
| `confirmed_at` | time | No |  |

Voice itself has no field, because it is never stored.

### `appointments`

| Field | Type | Needed | Notes |
| --- | --- | --- | --- |
| `person_id` | person | Yes |  |
| `doctor_id` | doctor | No |  |
| `reason` | text | No |  |
| `starts_at` | time | Yes |  |
| `added_by` | person | Yes | They or the admin can change it |
| `taken_by` | person | No | Set once, by the first tap |
| `status` | `planned`, `done`, `cancelled` | Yes |  |

## News and system

| Table | Fields | Notes |
| --- | --- | --- |
| `updates` | `about_id`, `kind`, `facts` (JSON) | Stores facts, not sentences, so each person reads them in their language |
| `deliveries` | `person_id`, `about_id`, `kind`, `facts` (JSON), `unique_key`, `telegram_status`, `telegram_message_id`, `error_code`, `answered_at` | One row for each reminder. Home shows the rows with no answered\_at, so answering on Home or Telegram clears both. The unique key uses the Indian date and stops double sending. telegram\_status is not\_connected, waiting, sent or failed. Also has attempts and claimed\_until; a failed message is tried 3 times, the same day only |
| `answers` | `asked_by`, `text`, `language`, `expires_at` | Lets the app read aloud only its own sentences; deleted after a day |
| `telegram_links` | `person_id`, `token_hash`, `expires_at`, `used_at`, `chat_id`, `stopped_at` | Connects one person to one Telegram chat. Only the token’s hash is kept, and it lasts 15 minutes. A chat belongs to one person; a new link replaces the old one. stopped\_at is set when they block the bot. Kept out of `people` so the family cannot read anyone’s chat ID |
| `telegram_inbox` | `update_id`, `person_id`, `kind`, `handled_at` | No `family_id`; stops a repeated message being handled twice. Also has file\_id (Telegram’s own ID for a voice note, never the sound), button\_reply, attempts and claimed\_until, so an unfinished message can be picked up again |
| `ready_questions` | `family_id`, `language`, `made_from`, `questions`, `made_at` | The questions on Home, written by Sarvam from the names of saved medicines and tests. One row per family and language. The family reads its own rows; only `save_ready_questions` writes it. `made_from` is a hash that shows when they are out of date |
| `ai_runs` | `family_id`, `person_id`, `pipeline`, `model`, `milliseconds`, `result`, `error_code` | Also counts daily use per person, per family and for the whole app; no health content |

## Who can read and change what

Every table starts closed. This table lists everything that is then opened to signed-in people.

| Table | Can read | Can change directly |
| --- | --- | --- |
| `families` | Own family | Nothing |
| `people` | Own family | Own language, state, Telegram choice and pause. **Never role** |
| `invites` | Admin, without the hash | Nothing |
| `doctors` | Own family | Nothing; uses functions |
| `records` | Confirmed ones, plus own drafts | Add an upload as themselves |
| `medicines` | Own family | Admin only: strength, times, food, purpose, nickname, removed |
| `readings`, `health_notes` | Own family | Admin only: remove |
| `recaps` | Confirmed ones, plus own drafts | Nothing; uses functions |
| `appointments` | Own family | Add as themselves; the admin or whoever added it can change it |
| `nudges` | Own rows | Own gap, snooze, the reminder’s words, what they call the person, and what that person is to them |
| `calls`, `updates` | Own family | Nothing; uses functions |
| `deliveries` | Own rows | Nothing |
| `answers`, `telegram_links`, `telegram_inbox`, `ai_runs` | Nobody | Server only |

**Write every grant in the migration.** In our Supabase project, a new table gets no API access by default, and row-level security turns on by itself. Don't rely on either:

- Write `enable row level security` for every table anyway, so the migration is just as safe in another project.
- Write each `grant` explicitly, as below. A table without one can't be reached through the API at all.
- This includes server-only tables such as `telegram_inbox`. Grant them to `service_role` only, with just the actions the server needs.

**Two locks work together.** Policies choose which *rows* a person can touch. Column permissions choose which *fields*. Policies alone would let a member change their own role to admin, because it is their own row.

```sql
alter table people enable row level security;
revoke all on people from anon, authenticated;
grant select on people to authenticated;
grant update (language, state, telegram_ok, reminders_paused)
  on people to authenticated;

create policy people_read_own_family on people for select to authenticated
  using (family_id = (select private.my_family()));

create policy people_update_self on people for update to authenticated
  using (id = (select private.my_person()))
  with check (id = (select private.my_person()));
```

## Functions

| Function | Who | Does |
| --- | --- | --- |
| `my_person`, `my_family`, `is_admin` | Used by policies | Look up the signed-in person |
| `create_family` | Signed in, no family yet. Outside the demo, the app also asks for an account | Creates the family and its admin |
| `add_person` | Admin | Adds a member who has agreed, with a `nudges` row in each direction for everyone |
| `add_people` | Admin | Adds everyone on a checked list, or nobody |
| `start_ai_run`, `finish_ai_run` | Member | Checks today’s limits and notes a Sarvam call; then notes how it went |
| `remove_person` | Admin | Ends their login, links and reminders. Their records and notes stay |
| `create_invite` | Admin | Cancels the old link and saves a new one |
| `peek_invite` | Anyone with the link | Returns names for the join screen; changes nothing |
| `accept_invite` | Signed in, no family yet | Connects the login to the person and uses up the link |
| `disconnect_person` | Admin | Signs out a lost phone, and cancels any unused link |
| `add_paper` | Member | Checks today’s limits, which count papers, and creates the record |
| `start_reading_paper`, `finish_reading_paper` | Uploader | Move a paper through its states and store the draft |
| `remove_paper` | Admin; the uploader before it is saved | Hides a paper and everything saved from it |
| `confirm_prescription`, `confirm_report` | Uploader | Saves every fact and the family news together, and the full name if the person has none |
| `confirm_recap` | Speaker | Saves the ticked notes and readings |
| `add_reading` | Member | Saves one reading. Not built |
| `record_call` | Member | Saves today’s call to someone else in the family, or gives back the one already saved |
| `undo_call` | Caller | Removes today’s call if it has no note, for a tap by mistake |
| `save_call_note` | Caller; admin | The caller writes, changes or removes the note. The admin can only remove it |
| `take_appointment` | Member | Sets who is going, only if nobody is |
| `save_doctor_phone` | Member; admin | A member adds a missing number. Only the admin changes a saved one |
| `save_person_details` | Admin; the person themselves | Saves the full name, year of birth, sex, blood group, allergies and conditions |
| `join_doctors` | Admin | Joins two spellings. Not built |
| `create_telegram_link` | Signed-in person, for themselves | Cancels the old link and saves a new one |
| `connect_telegram` | Server only | Saves the chat ID and uses up the link |
| `claim_unfinished_papers`, `claim_unsent_reminders`, `claim_unhandled_messages` | Server only | Hand out unfinished work, each piece to one worker |

Functions that change data run with raised rights, so each one checks the person and family itself. Only signed-in people can call them, except `peek_invite`.

The three lookup functions, `my_person`, `my_family` and `is_admin`, live in a `private` schema that browsers cannot call directly.

## Current medicines

One view, `newest_medicines`, feeds the screens, Ask and the visit card. The real one is in `supabase/migrations/20261228180000_review_fixes.sql`, and differs from this first version in three ways:

- A medicine whose days are over stays in it, and in the main list, with “The 60 days on this prescription ended on 2 December. Ask Dr. Kumar.” The paper gives a supply. Only a doctor can say that a medicine has finished.
- Two papers that name no doctor are kept apart, because they may come from different doctors.
- When one prescription lists a medicine twice, such as 500 mg in the morning and 1000 mg at night, both lines are given.

```sql
create view current_medicines with (security_invoker = true) as
-- The newest confirmed prescription from each doctor, for each person.
with latest_record as (
  select distinct on (person_id, doctor_id) id, person_id, doctor_id
  from records
  where type = 'prescription' and status = 'confirmed' and removed_at is null
  order by person_id, doctor_id, document_date desc, confirmed_at desc
),
-- The newest row for each medicine name, even if it was removed or has ended.
newest_medicine as (
  select distinct on (medicine.person_id, record.doctor_id, medicine.name_key)
         medicine.*,
         record.doctor_id,
         record.document_date,
         (record.id = latest_record.id) as on_latest
  from medicines as medicine
  join records as record
    on record.id = medicine.record_id and record.removed_at is null
  join latest_record
    on latest_record.person_id = record.person_id
   and latest_record.doctor_id = record.doctor_id
  order by medicine.person_id, record.doctor_id, medicine.name_key,
           record.document_date desc, record.confirmed_at desc
)
-- Leave out removed and finished ones last. Doing it earlier would bring an old dose back.
select *
from newest_medicine
where removed_at is null
  and (ends_on is null
       or ends_on >= (now() at time zone 'Asia/Kolkata')::date);
```

The setting `security_invoker` matters: without it, the view would ignore the privacy rules.

It finds the newest row for each name **before** checking for removed or finished ones. In the other order, a removed medicine’s older dose would come back.

The same medicine from two doctors appears twice, once under each. The app shows both and says so, because only a doctor should decide which is right.

### Matching medicine names

| Written on the paper | `name_key` |
| --- | --- |
| Tab. Amlodipine 5 mg | `amlodipine` |
| TAB AMLODIPINE 5MG | `amlodipine` |
| Cap. Omeprazole 20 mg | `omeprazole` |
| Telma | `telma` |
| Telma-H | `telma h`, a different medicine |
| Tabrecta | `tabrecta`, not shortened |

Brand and generic names, such as Telma and Telmisartan, are **not** matched. The older one is shown as “not on the latest prescription”, which is safe but may need explaining.

## Indexes

| Index | Speeds up |
| --- | --- |
| `family_id` on every table | The privacy check |
| `records (person_id, doctor_id, document_date)` | Finding the latest prescription |
| `medicines (person_id, name_key)` | Current medicines, carrying names forward |
| `readings (person_id, kind, measured_at)` | “How has her BP been?” |
| `health_notes (person_id, problem_key, noted_on)` | Problems over time |
| `appointments (family_id, starts_at)` | Next visit, morning reminder |

## Files

The private `papers` bucket stores files as `family_id / record_id`. A file can be opened by whoever may see its record. Only the uploader can add one, and only the uploader (before saving) or the admin can remove it. Only JPEG and PDF up to 4 MB are accepted.

## Background jobs

Supabase Cron is the timer. Our own tables are the list of jobs, so there is no separate queue. The app does the work.

| Timer | Indian time | In UTC | Calls |
| --- | --- | --- | --- |
| Morning | 7:00 AM | `30 1 * * *` | `/api/cron/reminders?run=morning` |
| Evening | 6:00 PM | `30 12 * * *` | `/api/cron/reminders?run=evening` |
| Unfinished work | Every 5 minutes | `*/5 * * * *` | `/api/cron/unfinished` |

```sql
-- The app address and the shared secret live in Supabase Vault, never in this file.
create function private.call_app(path text)
returns bigint
language sql security definer set search_path = '' as $$
  select net.http_post(
    url := (select decrypted_secret from vault.decrypted_secrets where name = 'app_url') || path,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' ||
        (select decrypted_secret from vault.decrypted_secrets where name = 'cron_secret')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 10000
  );
$$;

select cron.schedule('unfinished-work', '*/5 * * * *',
  $$ select private.call_app('/api/cron/unfinished') $$);
```

The unfinished check asks for a small batch. Each row is held for 4 minutes, so two checks never do the same job, and a crashed job becomes free again by itself.

```sql
-- Lets the 5-minute check pick up papers that were left half read.
create function claim_unfinished_papers(batch_size integer)
returns setof public.records
language sql security definer set search_path = '' as $$
  update public.records as record
  set claimed_until = now() + interval '4 minutes',
      attempts = record.attempts + 1
  where record.id in (
    select waiting_record.id
    from public.records as waiting_record
    where waiting_record.status in ('uploaded', 'reading')
      and waiting_record.removed_at is null
      and waiting_record.created_at < now() - interval '1 minute'
      and (waiting_record.claimed_until is null or waiting_record.claimed_until < now())
      and waiting_record.attempts < 12
    order by waiting_record.created_at
    limit batch_size
    -- Skip rows another check is already holding, so no paper is read twice.
    for update skip locked
  )
  returning record.*;
$$;
revoke execute on function claim_unfinished_papers(integer) from public, anon, authenticated;
```

The other two claim functions follow the same pattern.

## What is built

| Part | Tables | Status |
| --- | --- | --- |
| 1. Family | `families`, `people`, `invites`, `nudges` | Written in `supabase/migrations/20261226100000_family.sql` and tested. On the Supabase project since December 26, 2026 |
| 2. AI limits | `ai_runs`, and `add_people` | Written in `supabase/migrations/20261226140000_ai_runs_and_add_people.sql` and tested. On the Supabase project since December 26, 2026 |
| 3. Papers | `records`, `doctors`, `medicines`, `readings`, the view and the `papers` bucket | Written in `supabase/migrations/20261226180000_papers.sql` and on the Supabase project since December 26. `updates` comes with family news |
| 4. Questions on Home | `ready_questions`, and `home` added to `ai_runs` | Written in `supabase/migrations/20261226200000_ready_questions.sql` and tested. On the Supabase project since December 26, 2026 |
| 5. Doctor’s number | `save_doctor_phone` | Written in `supabase/migrations/20261226220000_doctor_phone.sql` and tested. On the Supabase project since December 26, 2026 |
| 6. Person details | Five fields on `people`, and `save_person_details` | Written in `supabase/migrations/20261226240000_person_details.sql` and tested. On the Supabase project since December 26, 2026 |
| 7. Demo families | `create_family` accepts a login without an account | Written in `supabase/migrations/20261226260000_demo_families.sql` and tested. On the Supabase project since December 26, 2026. Undo it after the demo |
| 8. Nieces and nephews | Four more relations, and the two words that cover both | Written in `supabase/migrations/20261226280000_nieces_and_nephews.sql` and tested. On the Supabase project since December 26, 2026 |
| 9. Languages | `language` on `ready_questions`, and `speech` added to `ai_runs` | Written in `supabase/migrations/20261227100000_languages.sql` and tested. On the Supabase project since December 26, 2026 |
| 10. Calls | `calls`, its three functions, and the reminder’s words on `nudges` | Written in `supabase/migrations/20261227120000_calls.sql` and tested. On the Supabase project since December 26, 2026 |
| 11. Family size | `add_person` stops at 30 people | Written in `supabase/migrations/20261228100000_family_size.sql` and tested. On the Supabase project since December 27, 2026 |
| 12. Call every 2 days | New people start with a reminder every 2 days | Written in `supabase/migrations/20261228110000_call_every_two_days.sql`. On the Supabase project since December 27, 2026 |
| 13. Sample family | `create_sample_family`, and lower daily limits for it | Written in `supabase/migrations/20261228120000_sample_family.sql`. On the Supabase project since December 27, 2026 |
| 14. Sunday letter, removed | None | Tried and taken out on December 27, 2026. `supabase/migrations/20261228140000_sunday_letters.sql` added its table, and `20261228160000_remove_sunday_letters.sql` drops it |
| 15. Review fixes | Both doses of a medicine, a full name the family can correct, and separate daily limits for sample families | Written in `supabase/migrations/20261228180000_review_fixes.sql` and tested. On the Supabase project since December 29, 2026 |
| 16. Sample family’s words | None. The visitor’s language for what a medicine is for, how it is used, and call notes | Written in `supabase/migrations/20261229160000_sample_family_words.sql` and tested. On the Supabase project since December 29, 2026 |
| 17. Telegram and timers | `deliveries`, `telegram_links`, `telegram_inbox`, `answers`, timers | Later |
| 18. Visits | `appointments`, `health_notes` | Later |

`npm run test:db` applies every migration to PGlite, a small PostgreSQL inside the tests, and checks the rules as two families. PGlite has no Supabase sign-in, storage or timers, so those are checked on the real project.

## Tried before the build

Ten of the 18 tables, their access rules, five functions and the view were tried in a throwaway PostgreSQL database on December 24, 2026. All 41 checks pass, and so do 7 more for picking up unfinished papers. The timers themselves need a real Supabase project and are not tested yet. It was not a real Supabase project, so they run again there on December 25.

| Area | Confirmed |
| --- | --- |
| Privacy | Another family and signed-out visitors see nothing; drafts stay private |
| Roles | A member cannot become admin, invite, edit saved medicines or cancel another’s visit |
| Facts | Nobody can add a medicine or mark a paper confirmed directly |
| Medicines | New dose replaces old; missing ones stay, marked; finished courses disappear; a late upload changes nothing; an eye doctor does not affect Dr. Kumar’s list |
| Links | A visit cannot point at another family’s person |
| Invites | Work once; a new one replaces the old phone |

**One error was found and fixed.** The first name matching did not remove “5 mg”, so the list showed both the old and the new dose of Amlodipine. The cases in the matching table above are now permanent tests.

**Not tested yet:** `health_notes`, `nudges`, `updates`, `deliveries`, `answers`, `telegram_links`, `telegram_inbox`, storage rules, and the other functions.

## Open points

- [ ] Whether the admin can bring back a removed medicine from the app
- [ ] How long to keep `ai_runs` and `telegram_inbox`; 30 days is proposed
- [ ] Whether someone can download their family’s records; planned for after the hackathon

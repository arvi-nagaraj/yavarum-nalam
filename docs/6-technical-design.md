# Technical design

One Next.js app does everything: AI turns speech and photos into structured drafts, people confirm them, and answers come from the database. The language model never supplies a medicine, dose or reading from its own knowledge.

## Stack

| Part | Choice |
| --- | --- |
| App | Next.js App Router, TypeScript, Tailwind, on Vercel. Colours, type and components come from the [design system](https://claude.ai/artifact/WJzrcsr7Lyv6QwvK241sUH) |
| Database, sign-in (Supabase Auth) and photo storage | Supabase, with row-level security by family |
| Speech to text | Saaras (`saaras:v4`) |
| Text to speech | Bulbul (`bulbul:v4-flash`) |
| Understanding | Sarvam 105B (`sarvam-105b`), output checked with Zod |
| Prescriptions and lab reports | Document AI Extract |
| Recap and update translation | Mayura |
| Notifications | Home first, with news in the family feed; then the same reminder through the Telegram Bot API |

All Sarvam calls run on the server, so the API key never reaches the browser or the public repository.

## Where people use it

The web app is the main interface, on phone and laptop browsers. Everything can be done there. Reminders are on Home first. Telegram also brings people back with the same reminders and accepts voice notes, but nothing depends on it.

|  | Phone browser | Laptop browser |
| --- | --- | --- |
| Menu | Three tabs at the bottom, Ask in the centre | The same three on the left, Ask most prominent |
| Layout | One column | A centred column; lists and details side by side on wide screens |
| Adding papers | Take a photo or choose a file | Choose or drag in a file |
| Asking | Microphone or typing | Microphone or typing |
| Calling | Call button opens the dialer | Number shown large, with a copy button |

## Limits that shaped the design

- **Reminders run on Supabase Cron.** Vercel’s free timer can start at any minute of its hour, so we don’t use it. Reminders go out at 7:00 AM and 6:00 PM, and a check every 5 minutes finishes anything left half done. A private “send now” button covers the demo.
- **The app runs in Mumbai,** set in `vercel.json`, because the database is there too.
- **Photos go straight from the browser to Supabase storage,** so large files never hit Vercel’s request size limit.
- **One extraction per paper.** The same request returns the paper type and its medicines or lab values.
- **The app checks whether a paper is ready.** The Extract overview mentions no callback. The browser checks every few seconds, and the 5-minute check finishes the paper if the person has left.
- **The Telegram handler replies at once** and processes the voice note afterwards.
- **Database access uses the Supabase client with row-level security.** Only the Telegram handler, timed jobs and sample-family copy use the secret key.

Sources: [Vercel scheduled jobs](https://vercel.com/docs/cron-jobs/quickstart), [Vercel function limits](https://vercel.com/docs/functions/limitations), [Sarvam Extract](https://docs.sarvam.ai/doc-ai/extract/overview.md).

## How a nudge and recap work

**What is built is simpler.** Home works out who is due when it opens, without a timer or Telegram. The note is saved in the caller’s own words, and nothing is picked out of it. See “Call reminder” in [Architecture](3-architecture.md). The steps below are the plan for Telegram.

1. At 6:00 PM, Supabase Cron starts a job that finds calls that are due and events worth a call, and picks at most one nudge per person.
2. The nudge is saved, which puts it on Home. It is then sent on Telegram to anyone who has connected it. Both have the same two buttons: “I called her” and “Remind me tomorrow”.
3. The person calls as they normally would, outside the app.
4. “I called her” records the call and asks for a voice recap, on Home or in the Telegram chat.
5. The person speaks in the app, or sends a Telegram voice note, which arrives at the webhook. Saaras returns the text and language.
6. Sarvam 105B picks out symptoms and readings as drafts. The caller confirms them in the app or with a Telegram button, or corrects them in the web app.
7. Confirmed notes are saved, and Mayura translates the recap for the family feed.

If someone ignores a nudge, nothing more is sent about it that day. Recaps are limited to 30 seconds; longer ones get a polite request for a shorter version.

Translated audio uses a standard Bulbul voice, not a copy of the person’s voice.

## How the visit card works

The card links family calls to the doctor visit. It lists confirmed health notes since the person’s last visit, each with its date and who noted it, plus recent readings and current medicines. It adds no diagnosis or advice.

## How a spoken request works

1. The browser records up to 30 seconds and sends the audio to `/api/voice`.
2. Saaras returns the text and the detected language.
3. Sarvam 105B turns the text into one intent, the family member it concerns, and any details, as JSON.
4. Zod checks the JSON. If it is invalid or unclear, the app asks the person to repeat or choose.
5. For a question, the server runs a fixed database query. For a reading or appointment, it creates a draft to confirm.
6. A checked phrase template in the person’s language is filled with the result.
7. Sarvam words the answer in the person’s chosen language around blanks, and our code fills in the facts. The sentence appears with the saved records below it, and Bulbul reads it aloud. Reading starts by itself when the question was spoken.

Besides the emergency request described below, the intents are `ask_medicines`, `ask_prescriber`, `ask_readings`, `ask_appointments`, `call_recap`, `log_reading`, `add_appointment`, `change_language` and `unknown`.

Two more types cover common questions. `ask_recent_news` answers “How is Paati?” from confirmed health notes, readings and calls. `ask_advice` catches questions such as “Can she take two?” and replies that the app cannot advise, with the doctor’s call button.

## How an upload works

1. The photo or PDF goes to private storage, and a draft record is created. The browser uploads it directly.
2. The app submits one Document AI Extract job, which returns the paper type and its fields, and checks its status until it finishes. The uploader can correct the type.
3. The confirm screen shows the photo beside each field. Fields with low confidence are highlighted.
4. Sarvam 105B explains the times, food, days and tests, and suggests whose record it is from the full name on the paper. The uploader checks that, corrects mistakes and confirms.
5. Confirmed fields are saved to the medicine and reading tables.
6. For a prescription, the server compares the medicines with earlier ones and creates the family update.

**What a medicine is for.** Prescriptions often leave out the reason, yet “What is Paati taking for cholesterol?” depends on it. The app suggests a usual purpose for each medicine, and the uploader confirms, changes or clears it. An unconfirmed purpose is never used in an answer.

**What counts as current.** A medicine is current if it is on the latest confirmed prescription from that doctor. When its stated days are over it stays in the list, with a line that says so and names the doctor to ask. If a newer prescription leaves it out, it stays visible, marked “Not on the latest prescription”, and spoken answers say so too. Answers always include the prescription date.

## How emergency numbers work

The numbers come from a small list in the code, one entry per state, each with its source and the date it was checked. Sarvam 105B only understands the request (“Paati fell, who do I call?”) through an `ask_emergency` intent, and Mayura or a checked phrase puts the labels in the person’s language. The model never writes a number, because a wrong one could cost a life.

The state is where the person needing help is, not where the caller is. It is saved on each profile and can be switched on the screen. An unlisted state shows only 112.

The app lists 28 states and territories. Each shows 112, one ambulance number and, where one is verified, a health advice line. It leaves out everything not verified, and 102 where it is only transport for mothers and babies.

The numbers, sources and gaps are in [Medical emergency numbers](emergency-numbers.md). A test fails if the app shows a number that page doesn’t mark as verified.

## Database tables

The tables, access rules and key queries are in [Database design](4-database.md).

## Screens

| Screen | What is on it |
| --- | --- |
| Landing | The problem, Ask, how it works, a language list, and a way to Welcome, where people choose a language and sign in |
| Start a family | List of members and an “Add family member” button with what you call them, their name on prescriptions, phone number and consent |
| Current medicines | Photograph the prescriptions she has now, or choose who is near her and send them a link |
| Home | Ready questions to ask, call nudge, next appointment, family news. On the first day: add a prescription, resend invites |
| Ask | Listening (sound bars, no live words), finding the answer, the spoken answer with its source, and “I don’t have that yet” |
| Record and confirm a recap | One screen: the mic, then what it heard and the details to save |
| Family | Everyone in the family, call reminders, emergency numbers, “Add family member” |
| Profile: medicines | Medicines with time of day, what is new after a visit, last updated, links to prescriptions and emergency numbers |
| Profile: visits | Date, doctor, “I’ll take her”, visit card |
| Confirm a prescription | Whose it is, doctor, date and every medicine, each editable, with unclear ones highlighted |
| Profile: prescriptions | Original photos of prescriptions and reports, with doctor or lab and date |
| Join a family | Who invited you, what everyone can see, where reminders appear, two ways to join |
| Emergency numbers | Numbers for the state the person is in, a state switch, someone nearby, and a call button on each that opens the dialer |
| Profile: doctors | Each doctor’s specialty, hospital, address, number and call button, or “Add number” |
| Your settings | Language, who to be reminded to call and how often, connect or switch off Telegram, pause all, sign out |
| Add a visit | Person, doctor, date, time and an optional reason |
| Profile: health | Latest and earlier BP, sugar, lab values and problems, from the readings and health notes tables |
| Add papers | Photo or file, then a list of what was added, each with a check link |
| Check a report | Whose it is, lab, date and every value with its unit, each editable |

The menu has three items: Home, Ask and Family. Medicines, health, visits and doctors always sit inside one person’s profile, so it is clear whose they are.

## API routes

Every route is listed in section 5 of System architecture.

## Details that are easy to get wrong

- **Invite links:** chat apps open links to build a preview. Opening the link must not use it up; only tapping “Join” does.
- **Reminder times:** the scheduler runs in UTC, so 7:00 AM in India is 1:30 AM UTC, and 6:00 PM is 12:30 PM UTC. The unique key on each reminder prevents duplicates.
- **Telegram webhooks:** check the secret header first. The same message can arrive twice, so check its `update_id` next, and reply quickly before doing slow work.
- **Tapping Start:** a Telegram bot cannot write first. Offer the link after joining and in Your settings, never as a step someone must finish.
- **Button data:** a Telegram button carries at most 64 bytes, so send the reminder’s ID and a short action, never a name or health detail.
- **Call button in a Telegram message:** a stretch goal. Its buttons open web links, so it would open our page with the call button.
- **Knowing a call happened:** the app cannot detect it. It relies on “I called her” or a recap.
- **Keep the bot small:** nudges, recaps and reminders only, with no open-ended chat. Medicines and results are answered in the web app, behind sign-in.
- **Medicine names in speech:** send the family’s names, then their medicine names, to Saaras as key terms, up to 50 in all.
- **Two people tapping “I’ll take her”:** the first tap wins, and the second person sees who is going.

## Build plan

This plan uses 6 hours a day, 36 in total. What is done so far is in [Progress](progress.md).

| Day | Goal | Finished when |
| --- | --- | --- |
| Dec 25 | Sarvam tests, project setup, login, family group, language choice, phone and laptop layout; make the Telegram bot | Two people can join one family, on a phone and a laptop |
| Dec 26 | Prescription upload, confirm, medicine card with original photos, doctors, current medicines step, emergency numbers | A photo becomes a confirmed medicine card |
| Dec 27 | Ask by voice or typing | A Tamil question gets a correct spoken answer with its source |
| Dec 28 | Call reminders on Home, voice recap in the browser, confirmed notes and readings, family news, your settings; then reminders and voice notes through Telegram | A reminder leads to a call, and Ask can use the recap |
| Dec 29 | Lab report values, Health page, add a visit, “I’ll take her”, visit card, after-visit update, sample family | A visitor can follow the story alone |
| Dec 30 | Fixes, README, demo video, submission | Submitted by midday |

**Telegram decision point: night of December 28.** Home reminders are built first, then Telegram. If Telegram is not working by then, the demo uses reminders on Home only. The rest of the plan stays the same.

Commit every day for the build streak points. All P0 features should work by the night of December 28. If a day overruns, drop P2 first, then the after-visit update, then simplify the visit card to a plain list of notes. Do not cut the sample family.

If screens need cutting too, simplify them in this order:

1. **Settings:** keep only the language choice.
2. **Doctors:** show the name and number under each medicine, without a separate section.
3. **First-day Home:** use the normal Home with a “Take a photo” button.

## Test first on December 25

These results can change the design, so they come before any other code. Scores are in [Sarvam test results](test-results.md).

- [x] Extract 5–10 made-up prescriptions, handwritten and printed, and 2 made-up lab reports, and note which fields fail
- [ ] Transcribe Tamil questions containing medicine names, recorded on an iPhone and an Android phone
- [x] Get reliable JSON from Sarvam 105B for 20 sample requests
- [x] Choose a clear Bulbul voice for Tamil: Thenmozhi, chosen by Aravindh on December 26
- [x] Tap Start in our Telegram test bot, get a message with buttons, send a voice note back, and transcribe it. Telegram voice notes are OGG with Opus, so check that Saaras accepts them as they are

The [chat API reference](https://docs.sarvam.ai/api-reference/chat/chat-completions-v2.md) does not confirm tool calling or structured output for Sarvam 105B, although the [hackathon page](https://www.sarvam.ai/year-end-hackathon) mentions tool calling. This design avoids depending on either. If the JSON is unreliable, use a Token Factory model for this step.

## Sources

- [Speech to text](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe.md): 30-second limit, audio formats, key terms
- [Text to speech](https://docs.sarvam.ai/api-reference/text-to-speech/convert.md): languages, voices
- [Document AI Extract](https://docs.sarvam.ai/doc-ai/extract/overview.md): job steps, confidence scores
- [Sarvam 105B](https://docs.sarvam.ai/api/api-guides-tutorials/models/sarvam-105b.md)
- [Rate limits](https://docs.sarvam.ai/api/getting-started/rate-limits.md)
- [Telegram Bot API](https://core.telegram.org/bots/api): webhook secret, buttons, voice notes and files
- [Telegram bot limits](https://core.telegram.org/bots/faq): messages a second, 20 MB downloads

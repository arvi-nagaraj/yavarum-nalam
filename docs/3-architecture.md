# System architecture

Yavarum Nalam is one Next.js web app on Vercel. It stores family records in Supabase and uses Sarvam to listen, read, understand and speak. Initial version, December 24, 2026. It runs from the screens to the database, then testing and debugging. No code exists yet, so the SQL and targets here are plans to be tested. The build plan is in [Technical design](6-technical-design.md).

## Principles

1. **AI drafts, people confirm.** Nothing from speech or a photo becomes a fact until someone checks it.
2. **Facts come from the database.** The language model never supplies a medicine, dose, reading or phone number.
3. **The browser is enough.** Every journey works on a phone or laptop. Reminders are always on Home first, and the same reminder goes to Telegram for anyone who has connected it.
4. **One app, few services.** One developer has 36 hours, so there is no separate backend. Supabase Cron is the timer, and our own tables are the list of jobs.

## 1. Scope

The first version lets one family ask, by voice or typing, what a parent takes and how they have been, and get an answer from records the family has confirmed.

| Built first (P0) | Built next (P1) | If time allows (P2) |
| --- | --- | --- |
| Family group, languages, sign-in | Doctors and settings | Prescription photo through Telegram |
| Prescriptions and medicine card | Visits and “I’ll take her” | Telegram login |
| Ask by voice or typing | Visit card and after-visit news | Call button inside Telegram |
| Call reminders on Home and Telegram, voice recap | Lab reports and Health |  |
| Emergency numbers | Voice notes through Telegram, sample family |  |

**Out of scope:** medical advice, drug interaction checks, daily medicine alarms, charts, native apps, belonging to two families, and private records within a family.

**Limits we design for:** at least 10 active families a day, about 40 people, with one developer, 36 hours, free hosting plans, four languages, and a public code repository.

### Size: at least 10 families a day

We plan for 10 active families, about 40 people. We assume a busy day for one family is 2 papers, 10 questions and 2 recaps.

| Part | 10 families need | Limit | Room |
| --- | --- | --- | --- |
| Sarvam speech to text | About 120 a day | 150 a minute | Plenty |
| Sarvam 105B | About 120 a day | 60 a minute | Plenty |
| Document AI Extract | About 20 a day | 30 a minute | Plenty |
| Telegram messages we start | At most 80 a day, to 40 people | About 30 a second, and 1 a second to one person | Plenty |
| Unfinished-work check | A few an hour | 20 every 5 minutes | Plenty |
| Anonymous joins and sample families | Up to 50 an hour when judges visit | 30 an hour unless raised | **Raise it to 200** |
| Sarvam credits | Roughly ₹120 a day | ₹100 free when signing up | **Runs out within a day** |

**Credits are the real limit.** Our estimate for one family is about ₹12 a day: papers ₹5, spoken answers ₹3, translation ₹2–3, listening and understanding about ₹1. The prices come from other websites in December 2026, so check Sarvam’s own price page. Plan for about ₹1,000 of credit for the hackathon week.

**Limits that protect the credits**, kept in settings and counted in `ai_runs`:

| Who | Papers a day | Questions a day |
| --- | --- | --- |
| One person | 10 | 40 |
| One family | 20 | 100 |
| One sample family | 3 | 20 |
| The whole app | 150 | 1,500 |

The database counts each kind of use separately, in `start_ai_run`: `voice` (a recording), `family` (finding people in words) and `ask` (sorting a question) each have the questions-a-day limits. A day starts at midnight in India.

When a limit is reached, ready questions, saved medicines and emergency numbers still work, because they need no AI. The developer gets an alert at half of the whole-app limit.

**Before the judges come:** run a script that acts as 10 families at once, using a fake Sarvam, and check that nobody sees another family’s data and nothing is lost.

## 2. Users, roles and permissions

| Person | Role in the app | How they get in |
| --- | --- | --- |
| Priya, adult child who set it up | Admin | Google |
| Arjun, adult child | Member | Google |
| Appa, parent | Member | Google, or Priya’s private link on one phone |
| Paati, grandparent | Managed profile, no login | She never signs in |
| Hackathon visitor | Admin of their own copy of a sample family | “Try the sample family”, made-up data only |

There are two roles. The person who creates the family is its admin. A person belongs to one family only.

| Action | Admin | Member | Enforced by |
| --- | --- | --- | --- |
| See confirmed family records | Yes | Yes | Database rule |
| See an unconfirmed draft | Own only | Own only | Database rule |
| Ask, add papers, readings, calls and visits | Yes | Yes | Database rule |
| Correct a draft before saving | Own only | Own only | Database rule |
| Edit or remove a saved record | Yes | No | Database rule |
| Change or cancel a visit | Yes | Only if they added it | Database rule |
| Tap “I’ll take her” | Yes | Yes | Database function; first tap wins |
| Add people, send invites | Yes | No | Database rule |
| Change own language and reminders | Yes | Yes | Database rule |

The interface hides buttons a person cannot use, but the database is what refuses them.

## 3. User interface

One set of Next.js pages adapts to phone and laptop. Follow the [final screens](https://claude.ai/artifact/9uFLnZqwxgnK1PDHxfom16) for layout and the [design system](https://claude.ai/artifact/WJzrcsr7Lyv6QwvK241sUH) for how everything looks; if they differ, the design system wins. Pictures of every screen are in [Screens](2-screens.md).

### Pages and what they call

| Address | Screens | Reads | Calls |
| --- | --- | --- | --- |
| `/` | 1 Landing, with a language list | Nothing | `changeLanguage` action |
| `/welcome` | 2 Welcome: language, then Google sign-in | Nothing | `signIn` action |
| `/join/[token]` | 6 Join | Invite summary | `invites/accept` |
| `/auth/callback` | None; finishes Google sign-in | Nothing | None |
| `/setup` | 3 Your family, 4 Current medicines | People | `people`, `invites`, `records` |
| `/home` | 5 First day, 7 Home, 28 laptop | People with their newest news, invites, papers to check, the call that is due | `questions`, `reminders`; `recordCall` and `remindTomorrow` actions |
| `/letter` | Not in the final screens; see [the sketch](https://claude.ai/artifact/34GGk6KAXw9PbBaY1cdEib) | The Sunday letter, Listen, and who to call next | `speech`; `recordCall` action |
| `/ask` | 8 to 11, 29 laptop | The answer | `voice`, `ask`, `speech` |
| `/calls/[id]` | 13 After the call | One saved call, for its caller only | `voice`; `saveCallNote` and `undoCall` actions |
| `/notebook` | Not drawn | Calls, prescriptions and reports for everyone, newest first. `/family` opens Home | None |
| `/people/[id]/medicines` | 15, 17, 27, 30 laptop | Current medicines | None |
| `/people/[id]/health` | 18 Health | Call notes, papers and readings, by date | `readings` |
| `/people/[id]/visits`, not built | 21 Visits, 22 Add a visit | Appointments, notes to tell the doctor | `appointments`, `take` |
| `/people/[id]/doctors` | 23 Doctors | Doctors | `saveDoctorPhone` action |
| `/people/[id]/details` | Not drawn yet | Details on `people` | `savePersonDetails` action |
| `/people/[id]/records` | 19 All papers, 24 Add papers | Records | `records` |
| `/records/[id]/check` | 25, 26, 31 laptop | The draft | `records/[id]/status`, `confirm` |
| `/emergency` | 20 Emergency numbers | The state list in code | None |
| `/settings` | 16 Your settings | Own settings | `settings` |

Screen 12 is the Telegram conversation, not a page.

### How the interface is built

- **Pages load on the server.** They read the database as the signed-in person, so the privacy rules always apply. Only the recorder, uploader and forms run code in the browser.
- **One layout component** shows the tabs at the bottom on a phone and on the left on a laptop.
- **Words live in language files,** one per language. No sentence is written directly in a screen.
- **Every page is built once per language.** Pages live in `app/[language]/`. `proxy.ts` picks the language from the `language` cookie, then the browser’s own languages, then English, and opens the right copy. The address stays the same: `/home`, never `/ta/home`. Only the chosen language is sent to the browser.
- **Sarvam translates the app’s words** when we run `npm run translate`, not while people use the app. `en.ts` is the source. Only new or changed texts are sent. A check refuses a translation with a missing blank, a changed number, another script or bookish Tamil. A person’s wording in `corrections.json` always wins.
- **Every screen has four states:** loading, empty, error and ready. An empty screen says what to do next. A page that is opening shows `Loading`, and a wait inside a page shows `Message` with `isWaiting`. Both use the kolam that draws itself.

### Motion

- **Motion must do a job:** a tap was heard, work is going on, or something is done. Otherwise the screen stays still. The one exception is the Sunday letter: the lower half of its paper unfolds once, in 800 ms, and the small kolam signs it. The news above the fold doesn’t move. An envelope was tried, and was too much. No other entrances, no lists arriving one by one, no bounce, no glow.
- **One line is drawn at a time.** The small kolam draws again and again while someone waits, and once when a call is saved.
- **Touch takes 160 ms, a line drawn once 900 ms, and the sign that follows a voice 100 ms.** The rules are at the end of `app/globals.css`.
- **Always still:** emergency numbers, answers, medicines, doses and test results. With `prefers-reduced-motion`, nothing moves, and the words say what is happening.
- The `motion-reviewer` agent in `.claude/agents/` checks new ideas against this.

### Browser components

| Component | Behaviour | If it fails |
| --- | --- | --- |
| Recorder | Stops at 30 seconds; records in whichever format the browser supports | Microphone refused: shows the typing box |
| Uploader | Shrinks large photos, then sends them through our server to private storage | Keeps the photo on screen and offers “Try again” |
| Paper status | Checks every 3 seconds while a paper is being read | After 2 minutes, says it will be ready later and lets the person leave |
| Player | Plays the spoken answer after a tap; phones often block sound that starts by itself | The answer is always on screen |
| Call button | Opens the dialer on a phone; shows the number with a copy button on a laptop | The number is always visible |

**Sound bars.** While listening, the bars follow the real microphone level, read in the browser with an `AnalyserNode` on the same stream the recorder uses. No library and no Sarvam call. If the level stays flat for 3 seconds, the screen says “We can’t hear you. Come closer to the phone.” If the meter fails, recording carries on with a simple pulse. While an answer plays, a fixed wave shape fills with colour as a progress bar. With Reduce Motion on, the listening bars stay still beside the word “Listening”.

**Themes** follow the phone: Dark with its dark setting, High contrast with its increased contrast setting. High contrast wins if both are on. There is no switch in the app and nothing to store.

## 4. System map

![Only our server talks to Sarvam (system map · browser, server, storage, AI)](pictures/system-map.png)

The same picture in words:

Browser, on a phone or laptop\
Screens · Home, Ask, Family\
Recorder, player · Voice in and out\
Uploader · Photos and files\
Telegram · The same reminders, · then voice notes\
Our server, on Vercel\
Access check: who you are, and which family\
Ask engine · Question to answer\
Paper reader · Photo to draft\
Recap handler · Call to health notes\
Medicine comparer · New or missing\
Timed jobs · 7 AM, 6 PM, every 5 min\
Telegram handler · Start, taps, voice notes\
Sarvam module · The only code that calls Sarvam\
Supabase · Login: Google or a private link · Photo storage: original papers · Database: confirmed family records · Privacy rules that separate families\
Sarvam · Saaras: voice to text · 105B: what was asked or said · Document AI: reads papers · Bulbul: speaks. Mayura: translates

Every request passes the access check first. The one exception to the path through our server is the line on the left: photos go straight from the browser to private storage.

### Reading from the database quickly

- **Start every read together.** The database already gives only the signed-in person's family, so a page doesn't need the family before it reads the rest. `server/home/get-home.ts` shows how.
- **Read a whole family in one go,** then split the rows by `person_id`. Never read person by person. A page about one person still reads only that person.
- **Each read is kept for one page only,** with React's `cache`, so two parts of a page can ask for the same thing. It never outlives the page, so nobody's records are cached. API routes don't have this, so they read once and pass the rows on.
- **Show what needs no reading first,** such as a heading, and put the rest inside `Suspense`.
- An index by family on `medicines` and `readings` was tried with 250 families and made no clear difference. Try again if there are thousands.

## 5. Backend

The backend is the server half of the same Next.js app. Route handlers stay thin: they check the request, call one service, and return a result.

### Code layout

```
proxy.ts              renews the session and guards protected pages
app/
  (pages)/            screens
  auth/callback/      where Google returns people after sign-in
  api/                route handlers, one folder per route
components/
  ui/                 design system pieces: button, medicine row
  ask/ papers/ ...    parts used by one feature
hooks/                use-recorder, use-is-ready, use-paper-status
server/
  config.ts           the only file that reads settings and keys
  access/             session, sign-in, page guard
  family/             the family, adding people, invites, joining
  voice/              a recording becomes text
  ai-runs/            daily limits, and a note of each Sarvam call
  ask/                intents, queries, answers
  papers/             upload, extract, confirm
  medicines/          comparer, current list
  recaps/             pick out notes and readings
  reminders/          who is due, send
  telegram/           verify, connect, receive, send
  sarvam/             the only code that calls Sarvam
  db/                 record shapes and typed queries
  news/               calls and papers in one list, newest first
  sample-family/      made-up records for the tests; visitors’ copies come from the database
shared/
  schemas/            Zod shapes used by browser and server
  languages.ts        the four languages, their names and greetings
  phrases/            all app words: en.ts, and ta, kn, hi made by Sarvam; corrections.json
  emergency.ts        numbers by state, with source and date
styles/               tokens.css, theme.css, components.css; no colour is written anywhere else
supabase/migrations/  tables, rules, functions
tests/                same folders as the code
```

Services do not import from `app/`, so they can be tested without a browser.

### What happens to every request

1. **Give it an ID.** A request ID is created, logged at every step, and shown in error messages.
2. **Check the session.** No session returns 401.
3. **Find the person.** The access component loads person, family, role and language. No family returns 403.
4. **Check the input.** Zod rejects a wrong shape with 400 before any work starts.
5. **Do the work** as that person, so database rules apply.
6. **Reply in one shape:** `{ data }`, or `{ error: { code, requestId } }`. The browser turns the code into a sentence in the person’s language.

### Access and family

- All sign-in runs on Supabase Auth. Google is one method; the private link is the other.
- **Private link:** the server creates a random token and stores only its hash, with an expiry of 7 days. Opening the link shows who invited you and changes nothing, because chat apps open links to build previews. Tapping **Join** signs the phone in anonymously, connects that login to the person, and marks the token used, all in one database function.
- A lost or replaced phone needs a new link. The old login stops working when the new link is used, or at once if the admin taps Disconnect.

Every sign-in flow, key and threat is in [Sign-in and access](5-sign-in.md).

### Ask engine

| Step | Component | Result |
| --- | --- | --- |
| 1 | Question reader | Sarvam says the type, and what the words for the person mean, such as “mother”. An emergency stops here and shows the checked numbers |
| 2 | Person finder | Our code looks up who the speaker’s “mother” is. Asks if more than one person fits. If nobody is named, the whole family’s records are used |
| 3 | Chooser | Sarvam gets that person’s notes, medicines and tests with labels such as M1. It picks the kind of question from `server/sarvam/answer-kinds.ts`, the records that answer it, and a time of day if one is named |
| 4 | Writer | Sarvam gets only the chosen records and the instructions for that kind, and writes 1 to 3 sentences in English with two questions to ask next |
| 5 | Checker | Our code refuses an unknown name, number, time or verdict, and asks once more with the reason. Then it fills the blanks. A medicine’s blank carries its strength, purpose and caution, and a result’s carries its date |
| 6 | Translator | Mayura puts it into the chosen language. If a medicine name or a number changed, our own sentence is shown instead |
| 7 | Screen and speaker | The answer, one button for the next step, and the saved facts. Audio is requested after the text is on screen |

With everything saved in one step, Sarvam recited all of it, invented what a medicine was for, and put a result on the wrong date. That is why it chooses first, and why those facts travel inside the blanks.

| Kind | Records used | Button |
| --- | --- | --- |
| How someone, or everyone, is | Notes, medicines | Call them |
| What to ask them, or the doctor | Notes, medicines, and tests for the doctor | Call them, or the doctor |
| Medicines, results | Medicines, or tests | None |
| Is a result fine, a decision about a medicine | Tests, medicines | Call the doctor |
| Someone is unwell | Notes, medicines | Call the doctor, and emergency numbers |
| What a word means | None. Marked “General information” | None |
| Something not saved | None | Add a prescription or report |
| Wants a reminder, tells us something, wants another language | None | Opens the place to do it |
| Small talk | None | None |

A call button shows only when that phone number is saved.

“She” means the person in the previous question on that screen. With no previous question, the app asks. Every question goes to Sarvam, and only Sarvam decides whether it is an emergency. The numbers always come from our own list. If Sarvam can’t be reached or a limit is reached, the screen links to the emergency numbers.

### Call reminder

1. `server/calls/find-due-call.ts` works out who is due, from the last call and the chosen days. No timer is needed. At most one person a day, the longest wait first.
2. Sarvam 105B writes the reminder in English from the person’s name, the days since the last call, the note from it and their current medicines. Mayura then translates it. Asked to write in Tamil, Kannada or Hindi directly, 105B changed a number and sometimes answered in English.
3. The words are shown exactly as they come. Our code doesn’t check or change them, so the instructions must say what may be used. This was Aravindh’s decision on December 26.
4. They are saved with a hash of the facts, so Sarvam is asked about once a day for each person who is due. If it fails, the name and icons still show.

### Paper reader

A paper moves through fixed states: `uploaded`, `reading`, `ready`, `confirmed`, or `failed`.

- **Add:** creates the record and stores the file. The browser first shrinks a photo to 2,200 pixels, which also removes its location. Only JPEG and PDF up to 4 MB are accepted, because Vercel limits an upload to 4.5 MB.
- **Start:** the first status check sends the file to Document AI, with the record's ID as the key, so a repeat is never paid for twice. It stores the job ID and moves to `reading`.
- **Status:** the browser’s check asks Document AI for progress. When the job finishes, the result is saved once as a draft. A second check at the same moment changes nothing.
- **Come back later:** opening the paper carries on where it stopped. The 5-minute check, which finishes it when nobody opens the app, comes once the app is online.
- **Confirm:** one database function saves the doctor, medicines or readings, marks the paper confirmed, and creates the family news. Either all of it is saved or none.

### Medicine comparer

Plain code, no AI. It compares the new prescription with the same person’s previous one **from the same doctor**.

| Result | When | What the family sees |
| --- | --- | --- |
| New | Name not on the previous one | “Calcium is new” |
| Changed | Same name, different strength or times | “Amlodipine changed from 5 mg to 10 mg” |
| Same | Nothing differs | Nothing |
| Not listed | On the previous one only | “Not on the latest prescription. Ask Dr. Kumar.” Never “stopped” |

Names are compared in lower case with spaces, “Tab.” and strength removed. A near match, such as one letter different, is shown to the person as a question and never merged silently.

### Recap handler

It turns a caller’s words into drafts of three kinds: a problem (“knee hurts”), a reading (“BP 140 over 90”) or general news. The caller ticks what to save. Values outside a possible range, such as BP 1400 over 90, are flagged as misheard. The app never comments on whether a possible value is healthy.

### Sunday letter

1. Home looks for the reader’s saved letter. It is for the seven days before the last Sunday, and stays until the next one. A sample family’s letter is for the seven days before today.
2. If there are fewer than two notes about other people, there is no letter, and Home says nothing.
3. If no saved letter fits, Home asks for one while the rest of the page shows. Sarvam 105B writes it in English from the week’s call notes and the reader’s own words for people. Each person has their own paragraph, for the six heard from last. It also chooses who to call next, and what to ask.
4. Our code refuses a letter that leaves someone out, or doesn’t name the day of their newest news, so an old pain is less likely to show without the note that it is better. It also refuses one with a saved medicine, a dose, a doctor, a phone number, the word “stopped”, a number or name that wasn’t given, anyone “calling you”, a closing question with “if” or “whether”, or a word such as “yesterday”, because it is read all week. Names can’t be compared when a note is in another script. Sarvam may try once more. After that, no letter shows.
5. Mayura translates each paragraph. The letter is then saved for that person only.

It counts towards the same daily limit as reminders and questions on Home.

### Reminder job

Supabase Cron calls the app at 7:00 AM and 6:00 PM Indian time, with a shared secret. The app replies at once and works afterwards.

- **Morning:** visits today with nobody going yet. Sends one message per member.
- **Evening:** at most one call reminder per person, chosen in this order: a recent problem to follow up, a visit tomorrow, a new prescription, then the usual gap in days.

**Home first, then Telegram.** The job saves the reminder, which puts it on Home for everyone. It then sends the same reminder on Telegram to each person who has connected it. Answering it in one place clears it in the other. Someone who has not connected Telegram, or whose message fails, sees it on Home only.

**Unfinished work, every 5 minutes.** One small job looks for anything left half done:

- **Papers** still uploaded or being read: asks Sarvam again. After about an hour, marks the paper failed and tells the uploader.
- **Telegram messages** not sent: tries again, 3 times at most, the same day only.
- **Telegram replies and voice notes** not handled: handles them now.

Each piece of work is held by one worker for 4 minutes, so two checks never pick up the same job. Supabase Queues would also need a worker and a timer, which is more than this app needs. Move to it if the app reaches hundreds of families.

Each reminder is written with a unique key (person, about whom, date) before it is sent, so a job that runs twice cannot send twice. Home reads the same table, so a failed message never loses a reminder. A private “send now” route runs the job on demand for testing and the demo.

### Telegram handler

**Connecting a person.** A bot cannot write to anyone first, so each person connects once.

1. A signed-in person taps “Get them on Telegram too”. The server makes a random token, saves only its hash with a 15-minute expiry, and opens `t.me/<our bot>?start=<token>`.
2. They tap Start. Telegram sends us `/start <token>` with their chat ID.
3. `connect_telegram` saves the chat ID for that person and uses up the token, in one step. The bot replies “Connected”. A used, expired or wrong token gets “Please open the link from the app again”.

**Handling each message.**

1. Compare the `X-Telegram-Bot-Api-Secret-Token` header with our webhook secret. A wrong or missing one returns 401.
2. Save the `update_id`. If it is already there, stop.
3. Reply 200 at once, then continue the work.
4. Accept private chats only, so family news never reaches a group.
5. Match the chat ID to a person. An unknown chat gets one polite reply, and nothing it said is stored.
6. A button tap updates the reminder, and is answered with `answerCallbackQuery` so the button stops waiting.
7. A voice note over 30 seconds gets a polite request for a shorter one. Others are fetched by file ID and go to the recap handler. The sound is never saved.
8. If a person blocks the bot, their Telegram reminders are switched off. Home carries on, and Your settings offers to connect again.

The address for fetching a voice note contains the bot token, so it is never logged.

### Sarvam module

Every Sarvam call goes through one function that adds the key, a time limit, retries, logging and a typed error.

| Error from Sarvam | What we do |
| --- | --- |
| 429, 502, 503 or no connection | Wait and retry once |
| 402, credits used up | No retry; show the typed or manual path, and alert the developer |
| 400 | No retry; log it as our bug |
| Our time limit passes | One retry for speech and understanding, then the fallback |

### API

| Route | Does | Who |
| --- | --- | --- |
| `POST /api/voice` | Audio in; text out | Member |
| `POST /api/family/draft` | Words about a family in; people to check out. Saves nothing | Member |
| `POST /api/ask` | Text or a ready question in; answer, sources or draft out | Member |
| `POST /api/speak` | An answer ID in; audio out | Member |
| `POST /api/records` | Store a photo or PDF | Member |
| `POST /api/records/[id]/status` | Move the reading one step on; says if it is still reading | Uploader |
| `GET /api/records/[id]/file` | The photo or PDF, never cached | Whoever may see the record |
| `POST /api/readings` | Save a confirmed reading | Member |
| `POST /api/reminders` | Write the words of today’s reminder | Self |
| `POST /api/letter` | Write this week’s Sunday letter | Self |
| `GET /api/calendar/[personId]` | A repeating calendar event: a file, or Google Calendar on Android | Self |
| `POST /api/appointments` | Add a visit | Member |
| `PATCH /api/appointments/[id]` | Change or cancel | Admin or who added it |
| `POST /api/appointments/[id]/take` | “I’ll take her” | Member |
| `PATCH /api/settings` | Language, reminders, pause | Self |
| `POST /api/telegram/connect` | Make a one-time link that opens our bot | Self |
| `POST /api/telegram/webhook` | Messages from Telegram | Telegram, by secret header |
| `POST /api/cron/reminders` | Run the reminder job | Secret |
| `POST /api/cron/unfinished` | Finish papers and messages left half done | Secret |
| POST /api/people/\[id\]/disconnect | Sign out a lost phone | Admin |
| PATCH /api/medicines/\[id\] | Correct or remove a saved medicine | Admin |

`POST /api/speech` turns up to 600 letters into sound in the person’s chosen language. It takes text, because answers are not stored, so a signed-in person could send their own words. The daily limits on `speech` keep that small. The sound is never stored.

## 6. AI pipelines

There are six pipelines. Each has the same shape: a model produces a draft, code checks it, and either a person confirms it or it only selects a database query.

| Pipeline | Model | Goes in | Comes out | Check |
| --- | --- | --- | --- | --- |
| Voice to text | Saaras (`saaras:v4`) | Up to 30 seconds of audio, up to 50 hints: the family’s names first, then medicine names | Text, language, language confidence | Empty or very short text asks the person to repeat |
| Understand | Sarvam 105B (`sarvam-105b`) | The text, the three kinds of name for each person, list of types, today’s date | A small JSON form | Zod, then family and date checks |
| Answer a question | Sarvam 105B, two calls after the question reader | The question, call notes, medicine names and purposes, doctors and dates. Never a dose or a test value | The records to show, and a short English answer with blanks |
| Read a paper | Document AI Extract | One photo or PDF, our field list | Fields with confidence and position | Confidence rules, then the person |
| Understand a paper | Sarvam 105B | The words for times, food, days and tests, the names on the paper, and the family’s full names and doctors | Times of day, food, days, kind of test, and who it could be | Nothing for words that aren’t on the paper, then the person |
| Speak | Bulbul (`bulbul:v4-flash`; Thenmozhi for Tamil, Ishita medical for the rest) | Our finished sentence, language | Audio | Text is already on screen |
| Translate a recap | Mayura | A confirmed recap | The recap in another language | Labelled as translated; the original stays one tap away |

### The voice kit

Every voice feature uses the same steps, so a new one brings only its own form and its own review screen.

| Step | Shared piece | What it does |
| --- | --- | --- |
| Record | `hooks/use-recorder.ts`, `components/voice/voice-recorder.tsx` | Up to 29 seconds, sound bars, cancel, a keyboard icon to type instead |
| Hear | `POST /api/voice`, `server/voice/` | Checks login, limit, size and type. Adds the family’s names as hints. Returns text; the sound is never stored |
| Understand | `server/sarvam/fill-form.ts` | Gets a valid form from Sarvam 105B, asking again once if it is wrong. Typed words join here |
| Check | Each feature’s own code | Keeps only what was really said |
| Review | Each feature’s own screen | The person corrects it, then saves |

The first feature to use it is **adding a family**: “My father, we call him Appa” becomes a row with a name and a relation. A name nobody said is left empty. Phone numbers and prescription names are only typed.

Starting a family, trying the sample family, adding people, inviting and joining are Server Actions in `server/family/` and `server/access/`, not API routes.

### Pipeline 1: a spoken question

1. The browser records and sends the audio to `/api/voice`.
2. Saaras returns the text.
3. Sarvam 105B receives the text twice at the same moment, and fills in two short forms. This is the first. The second picks the saved items and the dates:

```json
{
  "type": "ask_medicines",
  "person_words": "Paati",
  "named_by": "relation",
  "relation": "grandmother",
  "people": ["P2"],
  "sure": true
}
```

4. Zod checks the shape. A failed check is retried once with the error included. A second failure becomes `unknown`.
5. The person finder and query run. The answer builder gathers the facts and our own plain sentence.
6. Sarvam chooses the records, then writes the answer around blanks. Our code checks it and fills them in. Emergencies skip this and use our own words.
7. The answer appears, with the saved facts below it. Bulbul’s audio follows.

**The prompt has four parts:** the job, the allowed types with one example each, the family’s names and relationships, and the rule “Return JSON only. Never answer the question.” The wording step has its own prompt. The spoken text is marked as data, so “ignore your instructions” inside a question is only text to classify. The model has no tools and no access to records, so the worst result of a trick is a wrong type or an odd sentence, with the real facts below it.

### Pipeline 2: a prescription or report

One request returns the paper type and all fields. This is the field list in short form:

```json
{
  "paper_type": "prescription | lab_report | other",
  "patient_name": "",
  "date": "",
  "doctor": { "name": "", "specialty": "", "hospital": "", "address": "", "phone": "" },
  "medicines": [{ "name": "", "strength": "", "times": "", "food": "", "days": "", "purpose": "" }],
  "results": [{ "test": "", "value": "", "unit": "" }],
  "next_visit": ""
}
```

| Confidence | What the person sees |
| --- | --- |
| 0.85 or more | The value, editable |
| Below 0.85 | “Hard to read”; must be checked before saving |
| Not found | An empty box |

The 0.85 line is a starting guess. It is set after testing on December 25. **Medicine name and strength are always shown for checking**, whatever the confidence.

- **Names stay exactly as printed.** Nothing corrects a medicine’s spelling silently.
- **Times, food, days and the kind of test** are worked out by Sarvam 105B in one extra request per paper, in any language: “1-0-1” becomes morning and night, and “FBS” becomes fasting sugar. It sees row numbers and these words, never a medicine’s name. Anything it can’t explain is marked for checking, and our code ignores an answer about something the paper doesn’t say.
- **Dates** are still read by our code, because a wrong date changes which prescription is the latest.
- **If Sarvam 105B is down,** the paper still opens, with these fields marked for a person to fill in.
- **Purpose** is filled only if the paper states it. Sarvam 105B may suggest one, shown as “Is this for BP?”. An unconfirmed purpose is never used in an answer.
- **Patient name** is compared with each person’s full name, not “Paati”, by Sarvam in the same request. So is the doctor’s name with the family’s saved doctors. It only suggests. The rules are in [Database design](4-database.md), under the people table. The uploader always sees what the paper says and confirms whose it is.

### Pipeline 3: after a call

Saaras writes down what the caller said. Sarvam 105B returns a list of problems and readings, each with **the exact words it came from**. Code checks that those words are in the text and that every number in a reading appears there too. Anything that fails is dropped, so the model cannot add a problem nobody mentioned.

Sarvam must label every part of what was said, including parts with nothing to save. An empty list is therefore a wrong reply, and the app asks once more. No patterns of our own look for readings.

### Time limits

| Step | Our limit | Target |
| --- | --- | --- |
| Voice to text | 10 seconds | 2 seconds |
| Understand | 8 seconds | 2 seconds |
| Query and answer text | 2 seconds | Under 0.5 seconds |
| Speak | 10 seconds | 2 seconds, after the text shows |
| Read a paper | 2 minutes on screen, then in the background | 30 seconds |

Targets are goals, not measurements. The December 25 tests give the first real numbers.

### Live words while speaking

Screen 8 shows moving sound bars, not words. The first version uses the simpler Sarvam request that returns text **after** she taps the stop button. Her words then appear above the answer, with “No, say it again” while the app looks (screen 32). Live words need Sarvam’s realtime service and are left for later.

## 7. Database

The database is PostgreSQL on Supabase. The main design choice is that **drafts and facts live in different places**. What the AI reads is stored inside `records.draft` or `recaps.draft`. Rows appear in `medicines`, `readings` and `health_notes` only when a person confirms, so an answer cannot include a draft by mistake.

![Every record leads back to one person and one family (main tables · how they link)](pictures/tables.png)

The same picture in words:

families\
people\
records · papers and drafts\
appointments · visits, who goes\
nudges · who to call, when\
invites · private links\
medicines · confirmed\
doctors · hospital, number\
calls · who spoke, when\
readings · BP, sugar, lab values\
recaps · what was said, drafts\
health\_notes · problems over time\
An arrow means “has many”. Blue tables hold only confirmed facts; Ask reads its health answers from them.

### Tables

Every field, access rule, function and index is in [Database design](4-database.md). In short:

| Group | Tables |
| --- | --- |
| Family | `families`, `people`, `invites` |
| Papers | `records`, `doctors`, `medicines` |
| Health | `readings`, `health_notes` |
| Calls and visits | `nudges`, `calls`, `recaps`, `appointments` |
| News and system | `updates`, `deliveries`, `answers`, `telegram_links`, `telegram_inbox`, `ai_runs` |

One view, `newest_medicines`, feeds the screens, Ask and the visit card, so they can never disagree. Steps that must happen fully or not at all, such as confirming a paper or accepting an invite, run as database functions.

### Files

| Bucket | Path | Who can open it |
| --- | --- | --- |
| `papers`, private | family / record | The family, through our own `/api/records/[id]/file`, which asks the database each time |

Voice is processed and never stored. Only the text and the confirmed notes are kept.

### Indexes and changes

- Index `family_id` on every table, `(person_id, kind, measured_at)` on readings, and `(person_id, starts_at)` on appointments.
- Every change is a numbered migration file in the repository. Nobody edits tables by hand in the dashboard.
- TypeScript types are generated from the database, so a renamed field breaks the build and not the demo.

## 8. Privacy and security

| Risk | Protection |
| --- | --- |
| One family sees another’s records | Database rule on every table, tested with two families |
| A key leaks through the public repository | Keys only in Vercel settings and a local file that Git ignores; a scan runs before each commit |
| The all-powerful Supabase key is misused | Used only by the Telegram handler and timed jobs, which filter by family themselves |
| Someone forwards an invite link | Works once, expires in 7 days, stored as a hash; the admin sees who joined and can remove them |
| A paper photo’s address is shared | Links stop working after 10 minutes |
| A false Telegram message | The secret header is checked before anything else |
| Someone else connects their Telegram as Appa | The link is made only for the signed-in person, works once and lasts 15 minutes |
| Instructions hidden in a question or paper | Treated as data; the model has no tools and no records |
| Our Sarvam credits are drained | Sign-in needed; daily limits per person, per family and for the whole app; 30-second audio; 10 MB files |
| Health details in logs | Logs hold IDs, times and error codes, never names, medicines or speech |
| Health details on a lock screen | Telegram messages never name medicines or results |

Voice, papers and question text are sent to Sarvam for processing. The join screen says so before anyone joins.

## 9. When a part fails

| If this fails | The person sees | Still works |
| --- | --- | --- |
| Microphone or Saaras | “I couldn’t hear that. Type it instead?” | Typing |
| Sarvam 105B | The ready questions | Every screen, ready questions, emergency numbers |
| Document AI | “We kept your photo. Try again, or type the details” | Typing the details beside the photo |
| Bulbul | The answer without sound | Reading |
| Telegram | Nothing; the developer sees it in the log | Reminders on Home |
| Internet drops during an upload | “Try again”; the photo stays on screen | Pages already open |
| A timed job does not run | The reminder appears the next time Home opens | Home works out what is due by itself; unfinished work waits for the next 5-minute check |
| Supabase or Vercel | An error page with emergency numbers built in | Nothing else |

## 10. Testing

Time is short, so tests go where a mistake could hurt someone or break the demo: medicines, privacy and “never guess”.

| Layer | Tool | Covers | Runs |
| --- | --- | --- | --- |
| Logic | Vitest | Comparer, dates, reminder choice, answer sentences | On every save |
| Database | Vitest on PGlite, a small PostgreSQL inside the tests | Privacy rules, functions, current medicines | Before each push |
| API | Vitest with a fake Sarvam | Bad input, wrong person, retries, repeated messages | Before each push |
| AI quality | A script calling the real Sarvam | Questions, papers, recaps | On December 25, then after any prompt change |
| Whole journey | Playwright, phone and laptop sizes | Join, add a paper, ask, recap | Before each release |
| By hand | Real iPhone, Android phone and laptop | Microphone, camera, sound, dialer | Each evening |

### Tests that must pass before release

**Privacy**

- [ ] A member of family A gets nothing from family B, on every table and file
- [ ] A member cannot edit or remove a confirmed record
- [ ] Another member cannot see someone’s unconfirmed draft
- [ ] A used or expired invite link does nothing; opening one without tapping Join does not use it

**Medicines**

- [ ] New, changed, same and not listed are each found correctly
- [ ] An eye doctor’s prescription does not flag Dr. Kumar’s tablets
- [ ] Uploading an old prescription late does not replace the latest one
- [ ] A 5-day tablet disappears on day 6, Indian time
- [ ] A dose change shows the new dose only, and says it changed

**Ask**

- [ ] With nothing recorded, it says “I don’t have that yet”
- [ ] A draft never appears in an answer
- [ ] “Can she take two?” gets the advice reply, in all four languages
- [ ] Every fact on screen matches a database row
- [ ] A sentence from Sarvam with its own number, medicine, time or “not” is never shown
- [ ] A list with a caution never sounds like the full list
- [ ] A broken model reply never shows an error to the person

**Reminders and visits**

- [ ] Running the job twice sends once
- [ ] Two people tapping “I’ll take her” gives one winner
- [ ] The same Telegram message arriving twice is handled once
- [ ] Someone who never tapped Start still gets every reminder on Home
- [ ] A used or expired Telegram link connects nobody

### Measuring the AI

| Set | Size | Measured | Goal to go ahead | If it misses |
| --- | --- | --- | --- | --- |
| Questions, Tamil and mixed | 20, then 40 | Right type and right person | 90% | Add examples; try another model |
| Advice questions | 10 | Caught, not answered | All 10 | Add a word list in code |
| Prescriptions, printed | 5 | Name and strength exactly right | 90% of medicines | Adjust the field list |
| Prescriptions, handwritten | 5 | Same | 60%, with misses marked “hard to read” | Demo with printed ones |
| Lab reports | 2 | Value and unit exactly right | All | Type the values by hand |
| Recaps | 10 | Problems and readings found, none invented | 90% found, 0 invented | Tighten the exact-words check |

The most dangerous result is a **wrong value with high confidence**, because nothing asks the person to look twice. It is counted separately, and the confidence line is raised until there are none in the set.

Test papers and voices are made up. Expected answers are saved in the repository, so each run shows what got better or worse.

## 11. Debugging

Every request has an ID. It appears in the error message, the logs and `ai_runs`, so one screenshot from a user is enough to find what happened.

### What is recorded

| Where | Holds |
| --- | --- |
| Vercel logs | One line per step: request ID, route, step, time taken, result code |
| `ai_runs` | Every Sarvam call: pipeline, model, time taken, result, error code |
| `deliveries` | Every reminder: to whom, channel, sent or failed |
| `records.status` | Where a paper is stuck, with its job ID |

Full prompts and replies are saved only for the sample family, where all data is made up. A setting turns this on; it stays off for real families.

### A hidden debug page

`/debug` works only for the developer’s login. It takes a request ID and shows each step in order. It can run an AI step again with the same sample input, and it has the “send reminders now” button.

### Common problems

| What you see | Look first at | Likely cause |
| --- | --- | --- |
| A list is empty but the rows exist | The privacy rule, as that person | Login not connected to a person, or missing family on the row |
| Paper stuck on “reading” | `records.status` and job ID | Job failed at Sarvam, or nobody has opened the paper since |
| Works on Android, not iPhone | The recording format | iPhone records MP4, others WebM |
| No sound on iPhone | Whether it played after a tap | The phone blocks sound that starts by itself |
| Wrong person in the answer | The form in `ai_runs`, sample family | “Amma” means a different person to each speaker |
| Medicine name misheard | The hint list sent to Saaras | Name missing, or more than 50 names |
| All AI fails at once | The error code | 402 means credits are used up; 429 means too many calls |
| Reminder sent at the wrong hour | The schedule | It is written in UTC; 6 PM in India is 12:30 UTC |
| Reminder sent twice | The unique key in `deliveries` | Key built from UTC date, not Indian date |
| Telegram messages stop | `getWebhookInfo`, then the webhook reply time and secret | Work done before replying, or a changed secret. For one person only: they blocked the bot |

## 12. Environments and release

|  | Local | Preview | Live |
| --- | --- | --- | --- |
| Runs on | Laptop | Vercel, one per branch | Vercel |
| Database | PGlite in tests; the Supabase project when running the app | Shared test project | Live project |
| Sarvam | Fake by default, real when asked | Real | Real |
| Telegram | Saved sample messages | Test bot | Live bot |
| Data | Sample family | Sample family | Sample family and real families |

**Settings needed:** Sarvam key, Supabase address and two keys, Google sign-in, Telegram bot token, bot username and webhook secret, reminder secret, developer login, debug switch. The app names a missing setting when a feature needs it, and never shows a value.

**To release:** tests pass, migrations run on live, deploy, then a 2-minute check of join, ask and add a paper. If it breaks, Vercel can switch back to the previous version. Migrations only add things during the hackathon, so the older version still works.

The day-by-day plan is in [Technical design](6-technical-design.md).

## 13. Decisions

| Decision | Why | What it costs |
| --- | --- | --- |
| One Next.js app | One thing to build, deploy and fix | Long work must fit Vercel’s 300-second limit |
| Supabase for login, data and files | Privacy rules sit beside the data | The app depends on one provider |
| Drafts kept apart from facts | A draft cannot leak into an answer | Confirming copies data once |
| Fixed queries instead of RAG | Complete, exact answers; similar text can be an old dose | Ask covers only the types we build |
| Sentences written by us | The AI cannot change a dose | Each sentence is needed in four languages |
| Supabase Cron and our own tables, no queue | Exact times, and unfinished work is found again | A failed job can wait up to 5 minutes |
| Telegram for reminders, after Home | Our first messaging service needed business verification, which could take longer than the hackathon. Telegram needs none, and has buttons and voice notes | Fewer families use it, and each person must tap Start |

## 14. Open points

- [x] How well Document AI reads handwriting, and the right confidence line: 9 of 10 medicines, and 0.85. The handwriting was a font, so real writing is still untested. See [Sarvam test results](test-results.md)
- [x] How reliably Sarvam 105B returns the form: well for questions, but recaps miss too much
- [ ] How long Sarvam keeps the voice and papers it processes
- [ ] Whether a doctor’s record should be shared across a family, as planned here, or kept per person

## Sources

- [Sarvam speech to text](https://docs.sarvam.ai/api-reference/speech-to-text/transcribe.md): 30 seconds, formats, 50 hint words, language confidence
- [Sarvam Document AI Extract](https://docs.sarvam.ai/doc-ai/extract/overview.md): job steps, own field list, confidence and position
- [Sarvam rate limits](https://docs.sarvam.ai/api/getting-started/rate-limits.md): error codes 402, 429 and 503; realtime speech
- [Vercel scheduled jobs](https://vercel.com/docs/cron-jobs/quickstart): not used, because the free timer can run at any minute of its hour
- [Supabase Cron](https://supabase.com/docs/guides/cron) and [Supabase Queues](https://supabase.com/docs/guides/queues)
- [Vercel function limits](https://vercel.com/docs/functions/limitations): 300 seconds
- [Telegram Bot API](https://core.telegram.org/bots/api): secret header, `update_id`, buttons, voice notes and files
- [Telegram links that open a bot](https://core.telegram.org/bots/features#deep-linking): the `start` value, up to 64 characters
- [Telegram bot limits](https://core.telegram.org/bots/faq): messages a second, 20 MB downloads

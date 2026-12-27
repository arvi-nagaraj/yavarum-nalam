@AGENTS.md

# Yavarum Nalam

"Everyone is well." A web app that helps a family call home more, and always know what a parent takes. One developer, 36 hours, December 25 to 30, 2026, for the Sarvam Year-End Hackathon, track Call Family More.

The developer is Aravindh. Explain things in plain words, keep questions few, and ask before changing the plan.

## Read before you build

| For | Read |
|---|---|
| What is done, what is next, what is waiting | `docs/progress.md`, first in every session |
| What the app does, priorities, rules | `docs/1-requirements.md` |
| Every screen and its journey | `docs/2-screens.md`, then the [final screens](https://claude.ai/artifact/9uFLnZqwxgnK1PDHxfom16) |
| Pages, API routes, AI pipelines, tests | `docs/3-architecture.md` |
| Tables, access rules, functions | `docs/4-database.md` |
| Sign-in, sessions, keys | `docs/5-sign-in.md` |
| Stack and day-by-day plan | `docs/6-technical-design.md` |
| How everything looks and speaks | The README in the [design system](https://claude.ai/artifact/WJzrcsr7Lyv6QwvK241sUH) |

Read only the parts a task needs. Each file is long.

**If two files disagree:** for tables and access, `4-database.md` wins. For sign-in, `5-sign-in.md` wins. For everything else technical, `3-architecture.md` wins. For looks, the design system wins. Then tell Aravindh, so the losing file gets fixed.

## Rules that must never break

1. **Never invent a health fact.** The language model never supplies a medicine, dose, reading, doctor or phone number. Answers come from confirmed rows in the database.
2. **AI drafts, people confirm.** Drafts live in `records.draft` and `recaps.draft`. Only a database function moves them into `medicines`, `readings` or `health_notes`.
3. **Never judge a value.** No good, bad, high or low. No red or green for health. Show the value, its date and who it came from.
4. **Never write "stopped".** Write "Not on the latest prescription. Ask Dr. Kumar."
5. **Medicine names stay in English, exactly as printed,** in every language.
6. **A person has three kinds of name.** `name` is what the family says ("Paati"), `full_name` is what a prescription says ("Akhila"), and `nudges.calls_them` is one person's own word ("Amma"). Show the viewer's own word, match papers by `full_name`, and never choose a person silently when two could fit.
7. **Emergency numbers come from `shared/emergency.ts`,** never from a model. Show only numbers marked Verified in `docs/emergency-numbers.md`.
8. **Every table has row-level security on.** A test fails if a new table is added without it.
9. **Use `getClaims()` on the server,** never `getSession()`. Never cache a signed-in page.
10. **The Supabase secret key is used only** by the Telegram handler and the timed jobs.
11. **Voice is never stored.** Keep the text and confirmed notes only.
12. **Never expose a key or secret,** in the code, the browser, the logs or production. See "Keys and secrets" below.
13. **Use made-up people and medicines only,** in code, tests, screenshots and commits.
14. **Telegram messages never name a medicine or a test result.**

## How to build

- One Next.js app: App Router, TypeScript, Tailwind, on Vercel, with Supabase. No separate backend. Supabase Cron is the timer, and our own tables are the list of jobs, so there is no queue.
- Built for at least 10 active families a day. Daily AI limits per person, per family and for the whole app protect the Sarvam credits.
- Follow the folder layout in section 5 of `docs/3-architecture.md`. Services in `server/` never import from `app/`.
- **Only `server/sarvam/` calls Sarvam.** It adds the key, a time limit, retries and logging.
- Check Sarvam's current documentation before writing each call. Model names in the docs were right on December 24, 2026.
- Ask is not RAG, and Sarvam does most of the work in three steps: who a question is about and whether it is urgent, which saved records answer it, and what to say. Sarvam sees call notes, medicine names, what they are for, doctors and dates, but never a dose or a test value. It writes blanks such as `{M1}`, and our code fills them in, refuses a fact of its own or a verdict, and then uses our own plain sentence. The saved facts always show below. General explanations of a word are marked “General information”. Emergency numbers stay in our own words.
- No sentence is written inside a screen. Write new words in `shared/phrases/en.ts`, then run `npm run translate`: Sarvam makes `ta`, `kn` and `hi`. Never edit those three by hand. Put better words in `corrections.json`, which always wins.
- Every screen has four states: loading, empty, error, ready. Use `Loading` for a page that is opening, and `Message` for the rest.
- Reminders are saved first and always shown on Home. They are then sent on Telegram to anyone who has connected it by tapping Start. Answering in one place clears both.
- Times are stored in UTC and shown in Indian time. Supabase Cron schedules are written in UTC.

## Keys and secrets

This repository is public and the app is live, so a leaked key can be used by anyone within minutes.

- **Real values live in two places only:** `.env.local` on Aravindh's computer, and Vercel's environment settings. Use different values for local, preview and production.
- `.env.example` lists the names with no values. When a new setting is needed, add its name there and ask Aravindh to fill in the real one.
- **Never ask for a key in chat, open `.env.local`, or print a value,** not even part of one.
- **Only two values may reach the browser:** `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. Never put `NEXT_PUBLIC_` on anything else without asking.
- Never put a secret in a web address, an error message, a log, a test, a screenshot or a comment.
- The `/debug` page and the "send now" button work only for the developer's login, in production too.
- **Before every commit,** scan the changes for secrets. **Before every release,** run `check:secrets`: it builds the app and fails if a secret value appears in the files sent to the browser.
- **If a key ever leaks, stop and tell Aravindh at once.** Replace the key first. Deleting it from the code isn't enough, because Git keeps the history.

## Code style

These are Aravindh's preferences. They apply to every file.

### Names

- **Use whole words that say what a thing is.** `latestPrescription`, not `lp`, `data` or `temp`.
- **No single-letter names anywhere,** including loops, sorting, `catch` and SQL. Write `medicines.map((medicine) => …)` and `catch (error)`.
- Functions start with a verb: `findPerson`, `confirmPrescription`. Yes/no values start with `is`, `has` or `can`.
- Put the unit in the name when it matters: `timeoutMilliseconds`, `recordingSeconds`.
- Short forms are fine only when everyone knows them: `id`, `url`, `api`, `bp`.
- Variables and functions `camelCase`, components and types `PascalCase`, fixed settings `UPPER_CASE`, database `snake_case`.
- Use the same word everywhere: record, reading, recap, visit, reminder. Don't call one thing two names.

### Comments

- Write short, plain English that a new developer would understand.
- Say **why**, not what: the reason, the rule or the surprise. If the code is clear, write no comment.
- Start each service file with one or two lines saying what it is for.
- Delete old code. Don't comment it out.

```ts
// Good: a late upload must not replace a newer prescription.
const isNewer = uploadedRecord.documentDate > latestRecord.documentDate;

// Bad: check if date is greater
const x = a.d > b.d;
```

### Layout

- Semicolons always, double quotes, two spaces, lines up to 100 letters. Prettier does this, so don't format by hand.
- Leave one empty line between steps in a function, and between functions.
- Use braces on every `if`. Don't nest more than three levels; return early instead.
- Order imports: packages, then our own files, then types.

### Files and folders

- File names are `kebab-case` and say what is inside: `medicine-row.tsx`, `use-recorder.ts`, `compare-medicines.ts`. Never `utils.ts`, `helpers.ts` or `misc.ts`.
- One main thing per file. The file name matches it: `MedicineRow` lives in `medicine-row.tsx`.
- A test sits in `tests/`, named after its file: `compare-medicines.test.ts`.
- Group by feature, not by kind. Make a folder when it has three files, not before.
- Import with `@/`, not `../../..`.

```
app/[language]/       pages, one copy per language; addresses have no language in them
app/api/, app/auth/   API routes only
components/ui/        design system pieces: button.tsx, medicine-row.tsx
components/<feature>/ parts used by one feature: ask/, papers/, visits/
hooks/                use-recorder.ts, use-paper-status.ts
server/               business logic, one folder per feature
shared/               schemas, phrases, emergency numbers
styles/               tokens.css, theme.css, components.css
scripts/              build-tokens.mjs, check-colors.mjs
supabase/migrations/  every database change
tests/                same folders as the code
tests/data/           made-up papers and questions, with correct answers
docs/                 the plan. Read these; the app never imports them
```

### Keep it simple

- Write the simplest thing that works. No setting, layer or option that nobody needs yet.
- Copying two lines is fine. Share code the third time.
- Ask before adding a package. Say what it does and why we can't do without it.
- TypeScript is in strict mode. No `any`, and no `@ts-ignore`.

More rules load by themselves when you work on matching files: `.claude/rules/nextjs-react.md`, `server-nodejs.md` and `database.md`.

## How it looks

- **No hard-coded colours anywhere.** Every colour is written once, in `styles/tokens.json`, which is a copy of `project/tokens.json` in the design system. After changing it, run `npm run tokens`. Never edit `styles/tokens.css`, `styles/theme.css` or `shared/theme-colors.ts` by hand.
- In `app/globals.css`, load in this order: `tailwindcss`, `styles/tokens.css`, `styles/theme.css`, `styles/components.css`.
- Use role names: `bg-action`, `text-ink`, `border-line`, or `var(--ink)` in CSS. Never a colour code, a colour name, or a shade such as `neem-600`. Icons use `currentColor`. If a token is missing, ask.
- Tailwind's own colours, text sizes and shadows are switched off, so `bg-blue-500` does nothing. Spacing is `0` to `7` from our tokens. For text, use our classes: `title`, `body`, `small`.
- `shared/theme-colors.ts` is only for places that can't read CSS, such as the browser bar and app manifest.
- Wrap each `yn-` class in a small React component. Use Tailwind for layout only.
- **The designs live online, not in this repository.** Read them with the artifact tools, `list_files` then `read_file`, and read the current version each time, because Aravindh edits them there:
  - [Final screens](https://claude.ai/artifact/9uFLnZqwxgnK1PDHxfom16): one `project/<Screen>.dc.html` per screen, with names and numbers in `project/canvas.json`.
  - [Design system](https://claude.ai/artifact/WJzrcsr7Lyv6QwvK241sUH): `project/README.md`, `tokens.json`, `components/bundle.css`, and a `README.md` and `preview.html` for each component.
- Match the layout and the words in the final screens. The HTML is a drawing: rebuild it as components, don't paste it.
- If `tokens.json` or `bundle.css` changes online, copy it to `styles/tokens.json` or `styles/components.css`, then run `npm run tokens`.
- **Keep screens plain.** No slogans, and no small labels above headings. Show each fact once.
- Buttons name the action: "Save for Paati", not "Submit".
- The main colour is only for headers and things you can tap. It is neem green, unless someone chooses Lotus or Red oxide in Settings. Use one yellow button per screen, at most.
- Safety lines and our design system always win over these three rules.
- Phone and laptop browsers are both primary. Test at 390px and 1280px wide.
- Buttons are at least 48px high. Body text is 18px on phones and 16px on laptops. This is for people of seventy too.
- Themes follow the phone: dark with `prefers-color-scheme`, high contrast with `prefers-contrast: more`. The switch at the top right can choose light or dark instead, but high contrast always wins. Set `data-theme` on `<html>` before the page paints.
- Load fonts with `next/font/google`: Tiro Tamil, Tiro Kannada, Tiro Devanagari Hindi, Hind Madurai, Anek Kannada, Hind.

## First-time setup

- Use the current long-term Node.js version (26) and the current Next.js (16.5). Let `create-next-app` choose versions that work together, and don't upgrade TypeScript or ESLint on their own.
- `create-next-app` needs an empty folder and writes its own `CLAUDE.md`. Create the app in a temporary folder, move its files here, and **keep this `CLAUDE.md`**. Keep its `AGENTS.md` too, and add the line `@AGENTS.md` at the top of this file.
- Turn on `strict` in TypeScript. Set up Prettier with `semi: true`, `singleQuote: false`, `printWidth: 100`.
- In ESLint, make these errors: `id-length` with `min: 2` and `properties: "never"`, `curly`, `max-depth` of 3, `no-explicit-any`, and unhandled promises. The tool then keeps the style, not memory.
- Check that `.gitignore` covers `.env*` but keeps `.env.example`. Turn on GitHub secret scanning and push protection before the first push, and add a secret scan, such as Gitleaks, that runs before each commit.
- Add these commands: `dev`, `build`, `check` (types, lint, format, `check:colors`, and `build-tokens.mjs --check`), `test`, `test:db`, `check:secrets`, `check:colors` (`node scripts/check-colors.mjs`), `tokens` (`node scripts/build-tokens.mjs`), `translate` (paid Sarvam calls, only for new or changed words).

## Order of work

Follow the build plan in `docs/6-technical-design.md`.

1. **First, test Sarvam. Build no screens yet.** Read made-up prescriptions, turn Tamil questions into text, and get clean JSON from Sarvam 105B. Use the papers and questions in `tests/data/`, and score them as its `README.md` says. Write the results in `docs/test-results.md`. If one is weak, stop and talk about it.
2. Project setup, sign-in, one family, two people.
3. A photo becomes a confirmed medicine card.
4. Ask, by voice and typing.
5. Reminders and recaps.
6. Health, visits, sample family.
7. Fixes, README, demo video. Submit by midday on December 30.

**P0 features come before any P1 feature.** If time runs short, cut in the order the build plan gives. Never cut the sample family.

Not planned: medical advice, drug interaction checks, daily medicine alarms, charts, native apps.

## Every work session

- Commit at least once a day during the hackathon, in small commits. Daily commits earn points.
- Before saying something is done, run `check` and `test`, and look at the screen on phone and laptop width.
- Update `docs/progress.md` in the same commit as the work: date, statuses, last check, and one line in the log.
- Test database rules as two different families, not only as the admin.
- Say plainly what you did not test.

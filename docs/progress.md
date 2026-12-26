# Progress

Last updated: December 26, 2026. Submit by midday on December 30.

This page says what is built, what comes next and what is waiting. The plan is in [Technical design](6-technical-design.md), and Sarvam scores are in [Sarvam test results](test-results.md).

## Where we are

**Someone can sign in, start a family, add people by talking or typing, and invite them with a link.** Home, papers, visits and the rest still say "Coming soon".

December 25's goal was for two people to join one family. It is built and passes its tests, but nobody has joined on the real project yet. **Next: Aravindh tries it, then Vercel and a real phone, then a photo becomes a medicine card.**

## Day by day

| Day | Goal | Status |
| --- | --- | --- |
| Dec 25 | Sarvam tests, setup, sign-in, family group, Telegram bot | Built; joining still to be tried for real |
| Dec 26 | A photo becomes a confirmed medicine card | Not started; reading papers with Sarvam is ready |
| Dec 27 | A Tamil question gets a correct spoken answer | Not started; typed Ask works with sample data |
| Dec 28 | Reminders and recaps, then Telegram | Not started |
| Dec 29 | Health, visits, sample family | Not started |
| Dec 30 | Fixes, README, demo video, submission | Not started |

## Features

"Partly" means some of the code exists, but a family can't use it yet.

| # | Feature | Priority | Status | What exists |
| --- | --- | --- | --- | --- |
| 1 | Family group and language | P0 | Partly | Start a family, add people by voice or typing, invite links, joining with or without Google, and the family page. Words exist in English only. No screen to remove someone or disconnect a phone |
| 2 | Prescriptions and medicine card | P0 | Partly | Server code reads a paper into a checked draft. No upload, screen or saving |
| 3 | Ask by voice | P0 | Partly | Typed questions, answered from sample data on this computer only. The shared voice recorder is built, but Ask doesn't use it yet |
| 4 | Call reminders | P0 | Not started | A test script has sent one Telegram reminder and received the tap |
| 5 | Voice recap after a call | P0 | Partly | Server code picks out drafts, but misses too many problems |
| 6 | Emergency numbers | P0 | Partly | The numbers are in the code. The page is not built |
| 7 | Doctors | P1 | Not started | |
| 8 | Your settings | P1 | Partly | Shows who is signed in, and signs out |
| 9 | Appointments and "I'll take her" | P1 | Not started | |
| 10 | Visit card | P1 | Not started | |
| 11 | After-visit update | P1 | Not started | |
| 12 | Sample family | P1 | Not started | Never cut this one |
| 13 | Reports and health tracking | P1 | Partly | Server code reads lab reports into a draft |
| 14 | Prescription photo through Telegram | P2 | Not started | |
| 15 | Voice notes through Telegram | P1 | Not started | Sarvam accepts Telegram's voice format as it is |

## Decisions waiting for Aravindh

- [ ] The five plan changes in [Sarvam test results](test-results.md#proposed-plan-changes-not-decided-yet). The one about recaps matters most, because it changes how feature 5 is built
- [ ] The landing page opening. The design starts with “The small white one, after breakfast.” The suggestion is to keep it, and add a plain line under it saying what the app does
- [ ] Whether to update the landing page and Ask in the app to match the new designs. They still use older words

## Waiting on Aravindh

- [ ] In Sarvam, open Settings → Workspace → Data policy and set Model APIs to "No retention". Until a period is chosen, Sarvam's page says data is kept with no end date. Do this before any real family joins
- [ ] Ask support@sarvam.ai how long Document AI keeps papers. One page says 45 days, and another says the workspace setting decides
- [ ] Replace the Telegram bot token that was pasted in chat: `/revoke` in BotFather, then save the new one in `.env.local`. Tick this once done
- [ ] Record the Tamil voice notes listed in [Sarvam test results](test-results.md#still-to-do), so Tamil voice can be tested
- [ ] Check the 104 health advice numbers for Tamil Nadu and Karnataka. The emergency screen design shows 104, but the app leaves it out until then
- [ ] Check that GitHub secret scanning and push protection are on

## Known gaps

- On the real Supabase project, the tables, access and permissions were checked by reading them. One real recording became a list there. Joining has not been tried.
- Adding a family by voice has not been checked in Tamil. Kannada and Hindi names can't be compared with what was said yet, so they rely on the person checking.
- The microphone has only been used in Chrome on a laptop, never on a phone or in Safari.
- `/api/ask` doesn't check for a login yet. It refuses to run in production until it does.
- Nothing has been tried on Vercel. Google sign-in there must be tested from `/family`, not only from `/welcome`.
- The Hindi and Kannada emergency words need checking by someone who speaks each language.
- The live Ask screen says "Something went wrong" while Ask is refused. It should say "Coming soon".
- When the database exists, delete `server/sample-family/sample-records.ts`, and give each medicine in an answer its row ID, so the same medicine from two doctors shows twice.
- Security review of sign-in, Ask and the database, with the `security-and-hardening` skill. Aravindh chose to do it once the database is built.
- The Hindi and Kannada family words, such as “Mom”, are not in the list yet.
- The pictures in `docs/pictures/` show the old designs.
- The secret check before a release, `check:secrets`, has never been run.
- `CLAUDE.md` mentions three rules files in `.claude/rules/`, but they don't exist.

## Last full check

December 26, after the family screens and voice. The build and browser tests ran on a copy without `.env.local`:

| Check | Result |
| --- | --- |
| `npm run check` | Passed |
| `npm test` | 386 passed, 52 of them for the database |
| Browser tests, phone and laptop widths | 104 passed, with pretend Sarvam, Supabase and microphone |
| `npm run build` | Passed |
| Real Google sign-in, on this computer | Worked before the code review; tried by Aravindh |

## Log

Newest first. One line for each finished piece of work.

| Date | Done |
| --- | --- |
| Dec 26 | Family screens, invite links and joining, and a voice kit every feature can share. The second database file, with daily AI limits, is on Supabase |
| Dec 26 | Family tables, access rules and seven functions, tested as two families with PGlite, then put on Supabase |
| Dec 26 | Added four skills in `.claude/skills/`: plain screens, security, accessibility and debugging |
| Dec 26 | All 38 screen designs checked for clutter and vague words. Seven were fixed online |
| Dec 26 | Designs moved online, and the local copies were deleted. The colour source is now `styles/tokens.json` |
| Dec 26 | Ask finds people by relationship: “Mom” or “my son” depends on who is speaking. The screens to choose it are not built |
| Dec 25 | Every question now goes to Sarvam. If it has emergency words, 112 shows at once and stays above the answer |
| Dec 25 | Code review by four reviewers, and fixes: sample data moved out of tests and refused on the live app, invented readings blocked, unclear paper fields marked, more emergency words, one function for all Sarvam calls |
| Dec 25 | Google sign-in, language choice, protected pages, sign out |
| Dec 25 | Script that prepares `.env.local` without showing values |
| Dec 25 | First voice test: Telegram's format works, but Sarvam heard English, so Tamil is untested |
| Dec 25 | Telegram bot sent a reminder and received the tap |
| Dec 25 | Telegram replaced the earlier messaging service in the plan and designs |
| Dec 25 | Sarvam tests: papers and questions passed, recaps did not |
| Dec 25 | Project setup, landing page, all page addresses, typed Ask |

## Keeping this page true

Update it in the same commit as the work: the date, the status tables, the lists, the last check, and one line in the log. "Done" means it works for a signed-in family and its tests pass. Say plainly what was not tested.

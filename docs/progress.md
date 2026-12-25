# Progress

Last updated: December 25, 2026, night. Submit by midday on December 30.

This page says what is built, what comes next and what is waiting. The plan is in [Technical design](6-technical-design.md), and Sarvam scores are in [Sarvam test results](test-results.md).

## Where we are

**The app has all its page addresses, a landing page and real Google sign-in. It has no families or database tables yet.** Most pages say "Coming soon".

December 25's goal was for two people to join one family. That is not met: sign-in works, but families are not built. **Next: the database tables, then creating a family and inviting a second person.**

## Day by day

| Day | Goal | Status |
| --- | --- | --- |
| Dec 25 | Sarvam tests, setup, sign-in, family group, Telegram bot | Partly done: family group is left |
| Dec 26 | A photo becomes a confirmed medicine card | Not started; reading papers with Sarvam is ready |
| Dec 27 | A Tamil question gets a correct spoken answer | Not started; typed Ask works with sample data |
| Dec 28 | Reminders and recaps, then Telegram | Not started |
| Dec 29 | Health, visits, sample family | Not started |
| Dec 30 | Fixes, README, demo video, submission | Not started |

## Features

"Partly" means some of the code exists, but a family can't use it yet.

| # | Feature | Priority | Status | What exists |
| --- | --- | --- | --- | --- |
| 1 | Family group and language | P0 | Partly | Google sign-in, and the language choice is saved. Words exist in English only |
| 2 | Prescriptions and medicine card | P0 | Partly | Server code reads a paper into a checked draft. No upload, screen or saving |
| 3 | Ask by voice | P0 | Partly | Typed questions, answered from sample data on this computer only. No voice |
| 4 | Call reminders | P0 | Not started | A test script has sent one Telegram reminder and received the tap |
| 5 | Voice recap after a call | P0 | Partly | Server code picks out drafts, but misses too many problems |
| 6 | Emergency numbers | P0 | Partly | The numbers are in the code. The page is not built |
| 7 | Doctors | P1 | Not started | |
| 8 | Your settings | P1 | Not started | |
| 9 | Appointments and "I'll take her" | P1 | Not started | |
| 10 | Visit card | P1 | Not started | |
| 11 | After-visit update | P1 | Not started | |
| 12 | Sample family | P1 | Not started | Never cut this one |
| 13 | Reports and health tracking | P1 | Partly | Server code reads lab reports into a draft |
| 14 | Prescription photo through Telegram | P2 | Not started | |
| 15 | Voice notes through Telegram | P1 | Not started | Sarvam accepts Telegram's voice format as it is |

## Decisions waiting for Aravindh

- [ ] The five plan changes in [Sarvam test results](test-results.md#proposed-plan-changes-not-decided-yet). The one about recaps matters most, because it changes how feature 5 is built

## Waiting on Aravindh

- [ ] Replace the Telegram bot token that was pasted in chat: `/revoke` in BotFather, then save the new one in `.env.local`. Tick this once done
- [ ] Record the Tamil voice notes listed in [Sarvam test results](test-results.md#still-to-do), so Tamil voice can be tested
- [ ] Check the 104 health advice numbers for Tamil Nadu and Karnataka
- [ ] Check that GitHub secret scanning and push protection are on

## Known gaps

- Run the browser tests and `npm run build` again. The code review changed sign-in and Ask after their last run.
- `/api/ask` doesn't check for a login yet. It refuses to run in production until it does.
- Nothing has been tried on Vercel. Google sign-in there must be tested from `/family`, not only from `/welcome`.
- The Hindi and Kannada emergency words need checking by someone who speaks each language.
- The live Ask screen says "Something went wrong" while Ask is refused. It should say "Coming soon".
- When the database exists, delete `server/sample-family/sample-records.ts`, and give each medicine in an answer its row ID, so the same medicine from two doctors shows twice.
- The secret check before a release, `check:secrets`, has never been run.
- `CLAUDE.md` mentions three rules files in `.claude/rules/`, but they don't exist.

## Last full check

December 25, after the code review:

| Check | Result |
| --- | --- |
| `npm run check` | Passed |
| `npm test` | 303 passed |
| Browser tests, phone and laptop widths | Not run since the code review. 80 passed before it |
| `npm run build` | Not run since the code review. Passed before it |
| Real Google sign-in, on this computer | Worked before the code review; tried by Aravindh |

## Log

Newest first. One line for each finished piece of work.

| Date | Done |
| --- | --- |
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

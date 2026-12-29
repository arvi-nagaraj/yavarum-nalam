# Progress

Last updated: December 29, 2026. Submit by midday on December 30.

This page says what is built, what comes next and what is waiting. The plan is in [Technical design](6-technical-design.md), and Sarvam scores are in [Sarvam test results](test-results.md).

## Where we are

**Someone can sign in, start a family, add people by talking or typing, and invite them with a link.** They can also photograph a prescription or lab report, check what was read, and see each person's medicines and test results. Ask is a conversation: it answers from saved medicines and test results, in the language each person chose, and reads answers aloud. The whole app works in Tamil, Kannada, Hindi and English. Emergency numbers work. In demo mode, anyone can start a family without an account. Call reminders on Home and notes after a call are live. Visits aren't built, so nothing in the app links to them.

December 25's goal was for two people to join one family. It is built and passes its tests, but nobody has joined on the real project yet.

### Next

1. Shorter answers from Nalam AI. It needs at most 45 paid Sarvam calls to check, so ask Aravindh first.
2. Try the newest instructions with the real Sarvam: 4 whole questions, and the 75 sorting sentences again, because that form changed. It needs Aravindh’s yes.
3. Try the live app on a real phone, with call reminders and the calendar icon.
4. The other 28 review findings, if there is time.

## Day by day

| Day | Goal | Status |
| --- | --- | --- |
| Dec 25 | Sarvam tests, setup, sign-in, family group, Telegram bot | Built; joining still to be tried for real |
| Dec 26 | A photo becomes a confirmed medicine card | Done. Aravindh uploaded papers with the real Sarvam and Supabase on December 26 |
| Dec 29 | The landing page shows the doctor’s card, as a third part. The card itself reads better: it asks “Should this continue?”, and lists this doctor’s medicines apart from the other doctors’. Two small animations on the landing page play once: the reminder follows Appa’s words, and the card comes out like paper from a printer. With reduced motion, both are still. Not tried on a real phone |
| Dec 29 | A new look and a stronger call home: a cream page, serif headings, no green header and no choice of colours. Home starts with who to call, their last words and the time in India for someone abroad. Reminders ask about life, never medicine: 4 paid calls with the real Sarvam, in English only. One big microphone for Ask and call notes. The landing page starts with calling home. Sign out is in the side menu. Database file 16 gives the sample family the visitor’s language. 382 unit and database tests and 132 browser tests pass. Not tried: a real phone, a real voice, or the new reminders in Tamil, Kannada and Hindi |
| Dec 29 | Alignment: titles, back arrows, columns and lists start at the same place on every page, and Tamil Settings no longer steps sideways |
| Dec 29 | Icons lose their circles: the word sits beside the icon, and only voice and phone calls stay round. The pencil and bin line up at the right edge |
| Dec 29 | The loader says what is opening, such as “Getting the medicines”, on seven pages. The rest still say “Getting this ready” |
| Dec 29 | On a laptop, loaders and empty pages sit in the middle of the space beside the menu, not in the middle of the text column |
| Dec 29 | A person’s page shows their full name first, then what you call them and who they are to you: “Paati, your grandmother”. Seen on phone and laptop, in four languages. Answers with medicine times are no longer translated, because a Tamil list mixed the times up: our own sentence and the saved times show instead. Database file 15 is on Supabase |
| Dec 28 | Four reviews (code, AI instructions, speed, accessibility) gave 45 findings. The 17 that matter most are fixed: a hidden second dose, medicines hidden by a time of day, unsafe sentences that passed the checks, the wrong “Amma”, a 10-second limit before 112 shows, a new link for someone who lost their sign-in, and more. 377 unit and database tests and 132 browser tests pass. Ten whole questions were tried with the real Sarvam in 40 calls. They showed a fever left out of an answer and a wrong “Amma”, now fixed. Questions about a time of day often still get our own sentence, and the newest wording is not yet tried. Also, database file 15 is not on Supabase yet |
| Dec 27 | The automatic tests are up to date again. The phone sign-in failures came from Next.js’s own developer badge covering the button, so it is switched off |
| Dec 27 | The printed visit card has the app’s name at the top and its address at the bottom, on one A4 page |
| Dec 27 | Tested the live site with the sample family, then fixed what it showed. When someone asks for every medicine, our code lists them all, and the answer must name each one. “0-1-0” is read by our code. New kind of question: what a doctor said. A word now sits under the call and photo icons |
| Dec 27 | A light and dark switch at the top right. Until someone taps it, the app follows the phone |
| Dec 27 | The visit card, opened from a doctor. Looked at on phone, laptop and as a printed A4 page, with pretend services. The automatic tests were not run |
| Dec 27 | A Sunday letter, written by Sarvam from the week’s call notes, was built, tried live and taken out. It felt like a cliché and not practical, and two of the letters had mistakes |
| Dec 27 | A Tamil question gets a correct spoken answer | Partly done. Answers are shown and read aloud in the chosen language, whatever language was asked in. Speaking a question in Tamil has not been tried with the real Sarvam |
| Dec 28 | Reminders and recaps, then Telegram | Partly done. Reminders on Home and notes after a call are live. Telegram not started |
| Dec 29 | Health, visits, sample family | Partly done. The sample family is built, and Health is one dated list. Visits are not started |
| Dec 30 | Fixes, README, demo video, submission | Partly done. The README and a demo video exist, but the video shows the old screens |

## Features

"Partly" means some of the code exists, but a family can't use it yet.

| # | Feature | Priority | Status | What exists |
| --- | --- | --- | --- | --- |
| 1 | Family group and language | P0 | Partly | Start a family, add people by voice or typing, invite links, joining with or without Google, a demo mode without accounts, a details page for each person, and one-tap invites on Home. Every screen in four languages, chosen on Welcome, on the landing page, when joining, or in Settings. No screen to remove someone or disconnect a phone |
| 2 | Prescriptions and medicine card | P0 | Partly | Photo or PDF, check screen, saving, medicines by time of day with the doctor under each, and all papers. No nicknames, and no correcting a saved medicine: the admin removes the paper and adds it again |
| 3 | Ask by voice | P0 | Partly | Spoken or typed questions, answered from the family's saved medicines, with a way to correct misheard words. It also answers about saved test results, says which doctor prescribed a medicine, and understands "that tablet" and "she" after an answer. Sarvam picks which saved medicines, tests and dates a question means, and writes the questions on Home. It also decides who is meant and whether it is an emergency: 68 of 75 test sentences right with the real Sarvam, 16 of 16 emergencies. Sarvam words the answer in the asker's language, and our code fills in every fact and checks the sentence. Earlier questions stay on screen, with next questions to tap. Answers are read aloud |
| 4 | Call reminders | P0 | Partly | Who to call and how often, a reminder on Home written by Sarvam, and a repeating event for the phone's calendar. No Telegram. A test script has sent one Telegram reminder and received the tap |
| 5 | Voice recap after a call | P0 | Partly | A spoken or typed note, checked before saving, on the Health tab and used by Ask. Server code that picks out problems exists but misses too many, so nothing uses it |
| 6 | Emergency numbers | P0 | Partly | The page works for everyone, signed in or not, with 112 first and 28 states and territories to choose from. Only numbers verified on government pages show. Nobody has phoned them |
| 7 | Doctors | P1 | Partly | Each person’s doctors from their prescriptions, with a call button, and adding or changing a number. No joining of two spellings yet |
| 8 | Your settings | P1 | Partly | Language, who is signed in, who to be reminded to call, and sign out, which asks first in demo mode |
| 9 | Appointments and "I'll take her" | P1 | Not started | |
| 10 | Visit card | P1 | Partly | One page for each doctor, to show or print, from what is saved. No Sarvam and no database change. The family can’t add its own questions yet. Seen with pretend services only |
| 11 | After-visit update | P1 | Not started | |
| 12 | Sample family | P1 | Partly | “Try a sample family” on the landing page gives each visitor their own copy, with no account. 20 questions and 3 papers a day. Seen working with pretend Sarvam and Supabase only |
| 13 | Reports and health tracking | P1 | Partly | Lab reports are checked and saved, and Health lists calls, prescriptions and reports by date, with each report’s results under it. No spoken readings or problems yet |
| 14 | Prescription photo through Telegram | P2 | Not started | |
| 15 | Voice notes through Telegram | P1 | Not started | Sarvam accepts Telegram's voice format as it is |

## Decisions waiting for Aravindh

- [ ] The five plan changes in [Sarvam test results](test-results.md#proposed-plan-changes-not-decided-yet). The one about recaps matters most, because it changes how feature 5 is built

## Waiting on Aravindh

- [ ] Remove the lab report that is waiting to be checked, and upload it again, because it keeps its old reading. If a report with Haemoglobin was saved before December 27, check its label under Health
- [ ] Read the Tamil on every screen, and put better words in `shared/phrases/corrections.json`
- [ ] Ask support@sarvam.ai to turn on "No retention" for Model APIs and Document AI. Sarvam’s guide shows a Model APIs setting, but Aravindh’s Data policy page doesn’t have it. The guide says data is kept with no end date until a period is set, and that Document AI keeps papers for 45 days. Do this before any real family joins
- [x] Raise the anonymous sign-in limit in Supabase from 30 to 200 an hour
- [ ] Replace the Telegram bot token that was pasted in chat: `/revoke` in BotFather, then save the new one in `.env.local`. Tick this once done
- [ ] Record the Tamil voice notes listed in [Sarvam test results](test-results.md#still-to-do), so Tamil voice can be tested
- [ ] Phone the emergency numbers for the states we will show in the demo
- [ ] Check that GitHub secret scanning and push protection are on

## Known gaps

- Nalam AI, with the real Sarvam: a note that hides an order still made Sarvam write “stopped” twice. Our check refused it, so the family sees our own line and the saved facts. Suggested next questions are often missing or weak. Translations mix in English words, and one Tamil answer said leg for knee.
- From the security review, not fixed yet: all demo visitors share one daily limit, so about 15 of them could use up the papers for everyone.
- PDFs can't be added in demo mode, because Sarvam charges for each page and pages are not counted. Google sign-in still accepts them.
- If a patient's name on a paper tells Sarvam it matches, Sarvam believes it. The person checking still sees both names.
- On a phone, an icon has no tooltip, so a new person must know it or try it. Nobody of seventy has tried the new icons yet.
- An old link that ends in `/papers` shows “We couldn’t find that page”. The page is now at `/records`.
- Call reminders: the calendar icon has not been tried on a real iPhone or Android phone.
- The reminder is shown exactly as Sarvam writes it. In 4 made-up cases the English was right each time, and Mayura kept the facts in all 12 translations. It mixes in English words, such as “5 days”.
- A name typed in English letters, such as “Paati”, may be spoken wrongly in a Tamil answer. It could be heard as “half”.
- Aravindh tried the new way of understanding prescriptions with the real Sarvam on December 26. It was then changed and scored on the test papers: 66 of 73 right. Six of the seven misses are blanks for a person to fill in. The other gave times for “once daily morning and night”, which contradicts itself. The new way of reading recaps has not been tried, and no screen uses it yet.
- The Tamil question and answer on the landing page needs checking by someone who speaks Tamil.
- Sarvam translated the app’s words, and Claude corrected 233 of them in `shared/phrases/corrections.json`. Aravindh must read the Tamil, and fluent speakers the Kannada and Hindi, which stay labelled beta.
- Words copied from a prescription, such as “for BP” or a specialty, are shown as printed, not translated.
- The speech route takes text, not an answer’s ID. Only the daily limits stop a signed-in person from sending other words.
- **After the demo:** clear `SIGN_IN_MODE`, and add a migration that makes `create_family` ask for an account again.
- On the real Supabase project, the tables, access and permissions were checked by reading them. One real recording became a list there. Joining has not been tried.
- Adding a family by voice has not been checked in Tamil. Kannada and Hindi names can't be compared with what was said yet, so they rely on the person checking.
- The microphone has only been used in Chrome on a laptop, never on a phone or in Safari.
- Sample families older than a day are deleted when the next visitor starts one, not by a timer. Photos a visitor added stay in private storage, where nobody can open them, until someone deletes them there. Their logins stay too.
- The words added on December 27 in Tamil, Kannada and Hindi were written by Claude, and nobody has read them.
- `db:fill` and `db:clear` work on the live database, because there is only one. Before other families join, give testing its own Supabase project.
- Nobody can set which state a person lives in yet, so Ask shows only 112. The emergency page lets people choose the state.
- Database file 3 is on Supabase, and its tables, rules and permissions were checked by reading them. Uploading made-up papers works there.
- A paper left half read carries on only when someone opens it. The 5-minute check needs the app to be online.
- With Google sign-in, a long PDF could use many credits, because pages are not counted. Papers are limited to 4 MB, and 10 a day for each person.
- The next visit written on a prescription is not saved yet, because Visits isn't built. The check screen shows it and asks the person to note it down.
- Sarvam 105B can still get a medicine time wrong or leave it blank. In 17 tries with made-up lists, every pattern of 0s and 1s was right on lists of up to 6 medicines. Longer lists had 4 blanks, and “2-0-1” was wrong once. Blank times are marked for checking; wrong ones are not.
- Once, “Paati fell down” had no answer for over 45 seconds on the live app. The next try took 2 seconds. The cause isn't known.
- The app is live at yavarum-nalam.vercel.app, in demo mode. Starting a family by voice works there. Ask, prescriptions, reading aloud, invites and a real phone have not been tried on it yet. Google sign-in there must be tested from `/notebook`, not only from `/`.
- The Hindi and Kannada emergency words need checking by someone who speaks each language.
- Security review of sign-in, Ask and the database, with the `security-and-hardening` skill. Aravindh chose to do it once the database is built.
- The Hindi and Kannada family words, such as “Mom”, are not in the list yet.
- The pictures in `docs/pictures/` show the old designs. The online design system and final screens are also behind the app: the cream look, the call card on Home, medicines by time of day, Ask as a conversation, and the kolam loading sign.
- `CLAUDE.md` mentions three rules files in `.claude/rules/`, but they don't exist.

## Last full check

The work since the map pin, on December 27, passed `npm run check` and `npm run check:secrets`, and was looked at on phone and laptop widths with pretend services. **The automatic tests have not been run on it.** The last full run before that:

December 27: `npm run check`, `npm run check:secrets` and 353 unit and database tests passed. In the browser, 122 of 130 tests passed. Two more, both about papers on a laptop, failed because a button has a new name; the test was corrected and all 10 laptop paper tests then passed. The other six are under “Next”.

The last time everything passed was earlier that day, after the four languages. The build and browser tests ran on copies without `.env.local`:

| Check | Result |
| --- | --- |
| `npm run check` | Passed |
| `npm test` | 333 passed |
| Browser tests, phone and laptop widths | 120 passed, with pretend Sarvam, Supabase and microphone |
| `npm run build` | Passed |
| Real Sarvam, answers in the chosen language | 15 questions. When asked in another language, all 3 were answered in the chosen one. One Hindi sentence was refused, and ours was shown |
| Real Sarvam, spoken Tamil answer | One. Sarvam heard “Amlodipine 5 mg” back correctly, but “Paati” in English letters came back as “பாதி”, which means half. A person must listen |
| Real Google sign-in, on this computer | Worked before the code review; not tried since Welcome came back |

## Log

Newest first. One line for each finished piece of work.

| Date | Done |
| --- | --- |
| Dec 27 | The way back sits on the same line as the title. Settings and a person’s page show it on phones only, because a laptop has Home in its menu |
| Dec 27 | Small, quiet motion with a job: every tap is felt, “I called” shows that it is saving, Home’s microphone shows that it hears you, and a small kolam is drawn once when a call is saved. The large kolam on Home is a little bigger, and stays still until someone clicks it. Saving a paper now says “Saved”. Looked at with pretend services on phone and laptop, and with animations turned off. The automatic tests were not run |
| Dec 27 | Home and Ask open faster. Home makes 12 database reads in 1 round, where it made 23 in 5, and its heading shows at once. Checked with pretend services: all 21 pages compared show the same words as before. The automatic tests were not run |
| Dec 27 | Every line in the Notebook opens. Cancel can be seen while talking on Home. Questions on Home get more room, because Sarvam’s reply was cut off for the sample family. A small kolam draws itself while Nalam AI writes |
| Dec 27 | A sample family for each visitor, made by one database function that needs no secret key |
| Dec 27 | Home asks “How is everyone?”: papers waiting to be checked, each person’s newest news, and one-tap invites. Medicines go by time of day, Health is one dated list, and Notebook replaces the Family page |
| Dec 27 | A choice of three colours in Settings. When an answer fails, calling 112 comes before trying again. The unfinished Visits page is gone |
| Dec 27 | A map pin beside a doctor’s address opens a Google Maps search for the clinic. Google gets only the clinic’s name and address, and only on a tap |
| Dec 27 | Settings reads one way: what it is on the left, the choice on the right, with words beside the calendar icon. Someone just added is called every 2 days, so “Choose who to call” left the first steps |
| Dec 27 | Nalam AI is told to be gentle and straight to the point, with no greetings or filler. 23 phrases in the app are kinder, in all four languages |
| Dec 27 | Call reminders sound like family, not a form, and no longer borrow facts from the examples in our instructions. Nalam AI drops only the sentence that breaks a rule, instead of the whole answer |
| Dec 27 | Home shows a new person what to do first: a “Get started” list that ticks itself, with one big button for the next step. Someone who joined by invite sees a shorter list. Settings can bring a closed list back |
| Dec 27 | Nalam AI answers almost any question about the family: Sarvam now chooses the records and writes the answer, with a button for the next step. Scores are in `test-results.md`. The last changes to its instructions have not been run with the real Sarvam |
| Dec 27 | A saved prescription or report now lists its medicines or results beside the photo, from what the family confirmed. The Details icon sits beside the person’s name, and Home lost a repeated title |
| Dec 27 | After an AI security review: a link from outside can no longer ask a question by itself, reminders and “How is Paati?” answers refuse phone numbers and links and treat notes as quotes, only photos can be added in demo mode, and a family has at most 30 people |
| Dec 27 | Four other prompt changes were tried with the real Sarvam and dropped, because each scored lower than before. See [Sarvam test results](test-results.md) |
| Dec 26 | Describing a family no longer splits one person in two. “I have a father, his name is …” had become an invented “Dad” and a second person. A son’s or brother’s wife is now a daughter-in-law or sister-in-law, not “wife”. The final wording got 10 of 10 made-up descriptions right with the real Sarvam, in four languages. A burst of 42 calls at once made Sarvam refuse most of them |
| Dec 26 | More icons in place of words on every screen: add, remove, open, undo, cancel, share and details. The next visit shows as “29 December” |
| Dec 26 | Sarvam is asked only about what is on the document, and compares one name at a time. Before, a report without medicines was matched to everyone, and Haemoglobin was sometimes sorted as HbA1c. Real Sarvam: 66 of 73 right, up from 57. Reports saved before this may have a wrong kind of test. 345 unit and database tests pass; the browser tests have not finished |
| Dec 26 | The page with someone’s prescriptions and reports is now at `/people/[id]/records`, not `/papers`. On a laptop it is one list, with the add button beside the title |
| Dec 26 | “May be incomplete” is gone from the Medicines page, because it confused more than it helped |
| Dec 26 | Plainer screens after a review of every page: icons in place of repeated words, one tooltip style for laptops, and less text. Signing out of the demo asks first, making an invite link says it stops the old one, and a document that can’t be read says so in its title. `check` passes, and the screens were looked at on phone and laptop widths with the stand-ins. The tests were not run |
| Dec 26 | New voices from Bulbul v4 Flash, at normal speed: Thenmozhi for Tamil, and Ishita medical for English, Kannada and Hindi. The greetings are recorded again |
| Dec 26 | A medicine list names the doctor once: when the days are over, it says “Ask the doctor”, because the name is just above |
| Dec 26 | Call reminders on Home, notes after a call, notes on the Health tab and in Ask. `check` passes, and the screens were looked at on phone and laptop widths with the stand-ins. 167 unit and database tests pass; the browser tests were not run. Live |
| Dec 26 | README written. Our own instruction made Sarvam read “1-0-1” as morning, noon and night. It is now exact, with worked steps. Medicines saved before this may have a wrong time, so compare them with the paper |
| Dec 26 | Small fixes from a review: Visits tab hidden, sound bars clear of the example, next visit shown when checking, a button on a used invite, narrower test results |
| Dec 26 | Demo video, recorded on the live app with made-up people: `docs/demo/yavarum-nalam-demo.mp4` |
| Dec 26 | Home has one “For you today” list, with saved papers beside it. Its new Tamil, Kannada and Hindi words need a speaker to check them |
| Dec 26 | A PDF shows beside its details on a laptop. Pages with nothing saved show their message in the middle |
| Dec 26 | Removing a paper asks in a dialog over the page, Listen is a speaker icon, and green headers line up with the page below on wide screens |
| Dec 26 | Laptop screens use the width: two columns where both sides have something to say, and small tasks together in the middle. Back no longer shows the family after signing out |
| Dec 26 | Before starting a family, people read who sees the records and what is sent to Sarvam, above the button. The tick box says the whole family can see them, and the microphone note says “We don’t keep your recording”. “beta” stays in English |
| Dec 26 | Shared links show a picture, title and description. Google gets a sitemap with two pages, the landing page and emergency numbers, and Welcome is hidden from search. `npm run share-picture` draws the picture again |
| Dec 26 | The browser tab and the iPhone home screen show our small kolam, light on green. `npm run icons` draws them again if the kolam or its colours change |
| Dec 26 | Describing a family finds everyone. Before, “குழந்தைங்க பேர் … and …” could lose the children. Real names said beside “Appa” or “Amma” are now kept for matching prescriptions. Tried 27 times with the real Sarvam and made-up families: nobody missed, two extra cards to remove |
| Dec 26 | The app is live at yavarum-nalam.vercel.app. Sarvam refused the first key saved in Vercel (403). Pasting the exact key and redeploying fixed it |
| Dec 26 | `next build` no longer checks the test files, so a mistake in a test can't stop a release. `npm run check` still does |
| Dec 26 | Welcome is back, and the whole app works in Tamil, Kannada, Hindi and English. The chosen language wins: answers are shown and read aloud in it, whatever language was spoken. Sarvam translates the words with `npm run translate`. Database file 9 is live. The old tests are fixed, so the build works again |
| Dec 26 | Screens say “prescription”, “report” or “document”. The word “paper” is only used in the code |
| Dec 26 | Papers waiting to be checked are named by what was read, such as “Prescription from Dr. Kumar” |
| Dec 26 | On the check screen, a medicine, test result or date can't be left empty. The box that is missing says so |
| Dec 26 | The assistant has a name, Nalam AI, wherever the AI works: Ask, voice, reading papers, adding people, and the landing page |
| Dec 26 | Emergency page moved into the menu, with 112 large beside the chosen state's numbers, and no back link |
| Dec 26 | Emergency numbers for 28 states and territories, each from a government page. The other eight show only 112 |
| Dec 26 | Sarvam explains times, food, days and tests on papers, matches patient and doctor names, and finds readings in recaps. Our word rules for these are gone |
| Dec 26 | Ask opens with the microphone in the middle and up to three questions to tap, the same ones as on Home. No more made-up example. “Your recording isn’t saved” is behind an “i” beside “Tap and talk”, and a small kolam draws itself while speech becomes words. “Hello” now gets a friendly reply and the same questions to tap |
| Dec 26 | The Ask button in the side menu is yellow on every page, Home and Ask too. A question about a test on Home must ask for its result, after Sarvam asked when a sugar test is “taken” |
| Dec 26 | Landing page: the kolam draws itself, a Tamil question is asked and answered as an animation, clearer words about photos, and a footer about the author |
| Dec 26 | Family is a grid of cards with each person’s relation and latest paper. Invites are made in one place, and Ask is at the top of the side menu on a laptop, with Emergency numbers at the bottom |
| Dec 26 | On a laptop, the kolam in the corner of Home draws itself once when the page opens |
| Dec 26 | While something loads, our kolam draws itself |
| Dec 26 | Shorter privacy lines. “Start a family” now says that we use Sarvam |
| Dec 26 | Ask no longer says “closest” when the question names the medicine |
| Dec 26 | Ask is now a conversation. Sarvam words each answer in the asker's language with blanks that our code fills, and suggests what to ask next. 37 real test calls |
| Dec 26 | Aunt, uncle, niece and nephew in the family list. Database file 8 is live |
| Dec 26 | `SIGN_IN_MODE=demo` lets anyone start a family without an account, and hides Google. Database file 7 is live |
| Dec 26 | A Details page for each person: year of birth, sex, blood group, allergies and conditions. Only kept, never used for advice or sent to Sarvam. Database file 6 is live |
| Dec 26 | Home and Ask answers have one box to talk or type in, and the microphone comes first. “Check with the doctor” on Home gives the reason for each medicine |
| Dec 26 | Fewer, smaller text sizes after a UX review: 28, 20, 18 and 16 on a phone, and 26, 18, 16 and 14 on a laptop. Medicines are grouped by prescription, so the doctor, date and any caution show once. An emergency answer has one large call button. Settings has a way back, and laptop pages keep the side menu. The online design system and final screens still show the old sizes |
| Dec 26 | Sarvam decides who a question is about and what is an emergency. Our lists of family words, Tamil endings and emergency words are gone |
| Dec 26 | Doctors tab: who prescribed, where they are, and a call button |
| Dec 26 | Sarvam writes the questions on Home and picks what Ask should look up; the fixed word lists are gone |
| Dec 26 | On a laptop, Ask is a yellow button on every page instead of a menu item |
| Dec 26 | Home has ready questions, a question box, medicines to ask the doctor about, latest papers, and adding a paper |
| Dec 26 | Ask answers about test results |
| Dec 26 | Ask says who prescribed a medicine, and remembers the last answer |
| Dec 26 | Ask by voice, with the same recorder as adding family |
| Dec 26 | `npm run db:fill` and `npm run db:clear`, to fill your own family with made-up papers and empty it again |
| Dec 26 | Removed the language screen. People sign in from the landing page |
| Dec 26 | Three safety fixes from the design audit: Ask uses the family's own medicines, real emergency numbers, and no medicine is hidden when its days are over |
| Dec 26 | Prescriptions and lab reports: photo or PDF, reading, checking, saving, medicine list, Health and all papers |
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

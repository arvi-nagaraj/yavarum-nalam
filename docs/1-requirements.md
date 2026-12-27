# Yavarum Nalam: product requirements

Dec 24, 2026 · @Aravindh

Yavarum Nalam (“everyone is well”) lets a family ask, out loud and in their own language, what their parents take and how they have been. It can answer because the family keeps it up to date in small ways: a photo of each prescription or report, and a short voice recap after a call home. It also reminds people to make that call. It supports Tamil, Kannada, Hindi and English, and is a solo build for the Call Family More track of the Sarvam Year-End Hackathon, December 25–30, 2026.

**Everything for this project is here:** requirements on this page, pictures of all the screens in [Screens](2-screens.md), how the parts connect in [System architecture](3-architecture.md), every table in [Database design](4-database.md), who gets in and how in [Sign-in and access](5-sign-in.md), the build plan in [Technical design](6-technical-design.md), what is done so far in [Progress](progress.md), and the [final screens](https://claude.ai/artifact/9uFLnZqwxgnK1PDHxfom16), and the [design system](https://claude.ai/artifact/WJzrcsr7Lyv6QwvK241sUH).

## Why it matters

Most of us could not name the tablets our parents take every day. Elderly parents often cannot either: they know “the small white one after breakfast”, not its name or strength. Nobody notices until a doctor or pharmacist asks, and by then it is urgent.

Yavarum Nalam means someone in the family always knows. Each call and each prescription adds a little, so the answer is ready when it is needed.

## The main story

One story about Paati shows both halves of the product. Asking (step 7) is the reason to use the app; calls and prescriptions are what make its answers good. Steps 1, 2, 3, 5 and 7 are built first, then steps 4 and 6.

1. **Nudge.** Arjun, in Bengaluru, sees a reminder on Home, and on Telegram because he connected it: “Five days since you heard Paati’s voice. Her knee was hurting.”
2. **Talk.** He calls her the way he always does. The app is not part of the call.
3. **Remember.** The app asks, “How is Paati?” He answers with a 20-second voice note: “She’s fine, but her knee hurts. BP was 140 over 90.” He confirms the details with one tap.
4. **Prepare.** On the morning of her appointment, the family is asked who will take her. Appa taps “I’ll take her”. The visit card reminds him: “Knee pain came up in two calls since her last visit.”
5. **Record.** After the visit, Appa photographs the prescription and confirms the details.
6. **Share.** Arjun gets the update in English and Priya gets it in Kannada.
7. **Be ready.** Weeks later, Paati feels unwell while travelling and a doctor asks what she takes. She cannot remember. Priya, in another city, asks aloud, or opens Paati’s medicine card, and has every name, strength and doctor in seconds.

## Users and roles

The main user is the adult child who looks after their parents’ care. Parents can use the web app too. Grandparents need nothing new: they answer the phone as they always have.

| Who | Example | What they need |
| --- | --- | --- |
| Adult child (main user) | Arjun and Priya, Appa’s children, living in other cities | Know what is happening without calling five people |
| Parent | Appa, just out of the clinic | Upload a prescription quickly and tell everyone once |
| Grandparent | Paati, Appa’s mother, speaks only Tamil | Hear from family more often, with nothing new to learn |
| Person without a smartphone | A child or an elder | Have records kept by an adult in the family |

There are two roles, plus managed profiles for people who do not log in.

| Action | Admin | Member | Managed profile |
| --- | --- | --- | --- |
| See all family records | Yes | Yes | No login |
| Ask questions by voice or text | Yes | Yes | No login |
| Add records, readings and appointments | Yes | Yes | An adult adds them |
| Correct details while confirming their own upload | Yes | Yes | No login |
| Tap “I’ll take her” | Yes | Yes | No login |
| Edit or delete saved records | Yes | No | No login |
| Invite people and create managed profiles | Yes | No | No login |

The person who creates the family group is its admin. Each person can belong to only one family group.

## User journeys

Each journey says where it starts. [Screens](2-screens.md) shows every screen and which journey it serves. To tap through them, open the [final screens](https://claude.ai/artifact/9uFLnZqwxgnK1PDHxfom16).

### 1. Start a family

**Starts on the landing page.**

1. Priya reads “The small white one, after breakfast” and taps “Add your family”.
2. She chooses her language and signs in with Google.
3. She adds Appa and Arjun with their phone numbers, and a managed profile for Paati, who agrees to it. For each person she picks what they are to her, such as “grandmother”, so the app knows who she means. She can also add the name on Paati’s prescriptions, Akhila, now or later. She becomes the admin.
4. She sends the invite link from her phone, in whichever app the family already uses.
5. She is asked, “What does Paati take today?” She photographs the prescriptions Paati has now, or, if she is not with her, picks who is near her, such as Appa, and sends them a link to take the photos. The app never guesses who that is. If they haven’t joined yet, the same link invites them.
6. She confirms each medicine, and lands on Home with a medicine card already filled.

### 2. Join a family

1. Appa opens the invite link.
2. The app suggests a language from his location, and he confirms or changes it.
3. He sees that the whole family can view the records, and agrees. He can also pick what each person is to him, such as “mother”, or skip it.
4. After joining, he can tap “Get them on Telegram too”. Telegram opens, and he taps Start. If he skips this, his reminders are on Home.

### 3. Ask a question

**Starts from the Ask button on any main screen, or from a ready question or the text box on Home.**

1. Priya presses Ask and says, “The doctor wants to know what Paati takes.”
2. Sound bars move while she speaks. She taps when she is done, and her question appears above the answer.
3. It answers in one or two sentences in the language she chose, and reads the answer aloud if she asked by voice. Medicine names stay in English.
4. Below the sentence, it lists each medicine with its time, its doctor and the date of the prescription.
5. She can tap a suggested next question, or ask her own. Earlier questions stay on screen, and “it” and “she” mean what the last answer showed.
6. If a medicine has a caution, the answer says to ask the doctor about it, so a short answer never passes for the whole list.

If it is not clear who the question is about, the app asks. If nothing is recorded, it says “I don’t have that yet” and never guesses. She can add the answer herself or ask someone who may know.

### 4. Call and remember

**Starts from the reminder on Home. Telegram comes later, so steps 1, 4 and 6 are only partly built: see [Screens](2-screens.md#call-and-remember).**

1. At 6 PM, a nudge appears on Arjun’s Home: “Five days since you heard Paati’s voice. Her knee was hurting.” He connected Telegram, so it arrives there too.
2. He calls her the way he always does, outside the app.
3. He taps “I called her”, and is asked how she is. If he can’t call now, he taps “Remind me tomorrow”.
4. He answers with a voice note in any supported language, in the app or on Telegram, or skips it.
5. The app shows the health details it heard, and saves only what he confirms.
6. The family feed shows the recap in each person’s language, and Ask can now use it.

A nudge is sent when a call is due, a few days after a health problem was noted, the day before an appointment, or after a new prescription. Each person chooses who to keep up with and how often, or pauses all reminders, in “Your settings”. It opens from the Family tab and is also where they change their language.

### 5. Go to an appointment

**Starts in Family, on Paati’s profile, under Visits.**

1. Someone taps “Add a visit”, picks Paati and Dr. Kumar, and sets next Tuesday at 10.
2. The visit appears on Paati’s profile and on everyone’s Home.
3. At 7 AM on the day, everyone’s Home asks who is taking her. Members who connected Telegram are asked there too.
4. Appa taps “I’ll take her”, and everyone can see that he is going.
5. He opens the visit to see what to tell Dr. Kumar: health notes from family calls, with who noted each one and when, plus recent readings and current medicines.

### 6. Update the family after the visit

**Starts from “Visit done” on the same visit.**

1. Appa photographs everything he was given, prescriptions and reports, or picks a PDF. The app works out which is which.
2. The prescription says “Mrs. Akhila R”, so the app chooses Paati and shows what the paper says. It also shows the doctor, the date and every medicine it read, with unclear ones marked. He corrects anything wrong and taps “Save for Paati”, which stays off until every unclear line is checked.
3. For a report, the app shows the lab, the date and each value it read. Confirmed values appear under Health. Results that come days later can be added any time.
4. The app compares it with Paati’s earlier medicines and updates her medicine card.
5. The news appears on everyone’s Home, in each person’s language, and on Telegram for those who connected it. It opens Paati’s Medicines, where a line at the top says what is new.
6. The same screen suggests calling her that evening.
7. If the prescription mentions a next visit, the app offers to add it.

### 7. Log a reading

**Starts from the Ask button.** This is added once questions work.

1. Appa says, “My BP is 130 over 85.”
2. The app shows what it heard, on the same kind of screen as after a call, and saves it once he confirms.
3. Anyone in the family can later ask how his BP has been.

### 8. Find a medicine name in a hurry

**Starts from Ask, or from Family.**

1. A doctor or pharmacist asks what Paati takes.
2. Priya asks aloud, or taps Family and then Paati. Medicines opens first, so the names are two taps away.
3. She reads out each name and strength, or shows the original prescription.
4. In an emergency, “Emergency numbers” on the same screen shows who to call where Paati is.

## Tabs and how they connect

The app has three tabs. Home shows what needs you today, Ask answers questions, and Family holds each person’s details. Ask is the raised button in the centre, so it is always one tap away.

![Everything the family confirms makes Ask better (app map · 3 tabs, 1 family record)](pictures/how-tabs-connect.png)

The same picture in words:

Home tab · Ready questions and · what needs you today\
Telegram · The same nudges · and visit reminders\
Ask tab · Say it aloud, · hear the answer\
Family tab · Everyone, invites · and your settings\
Record a recap · Say how she is, · confirm what to keep\
One person · Medicines, health, · visits, doctors\
Add papers · Prescription or report, · confirm the details\
The family record · Confirmed medicines, readings, health notes and visits\
I called her\
I called her\
tap a person\
answers come\
only from here

| Tab | The question it answers | What is on it | Where it leads |
| --- | --- | --- | --- |
| Home | What needs me today? | Ready questions, the call reminder, the next visit, the family feed | A question opens Ask; “I called her” opens the recap; a visit opens that person’s Visits |
| Ask | What do I want to know? | The question, the spoken answer, its source | The original prescription, or that person’s Medicines |
| Family | Who is everyone, and how are they? | One line on each person, invites, call reminders, emergency numbers | Tapping a person opens their profile; tapping yourself opens your own |

### A person’s profile

Medicines, health, visits and doctors are never separate tabs. They sit inside one person’s profile, so it is always clear whose they are. Every member has the same four sections, including you: tap your own name in Family.

| Section | What it shows | What you can do |
| --- | --- | --- |
| Medicines (opens first) | Each name, strength and time of day. Tapping one shows what it is for, what the person calls it and which doctor prescribed it | Add a prescription, see the originals, open emergency numbers |
| Health | Latest BP, sugar, other lab values and problems such as knee pain, with the one before, the date and who noted it | Open the full history, say a reading, add a report |
| Visits | Next appointment, who is taking them, what to tell the doctor | “I’ll take her”, add a visit, mark a visit done |
| Doctors | Every doctor the person sees: name, specialty, hospital, address and phone number, when the prescription has them | Call the doctor, add a missing number |

### How each part feeds the others

- **Prescriptions feed Medicines.** A confirmed photo updates the medicine card, and Ask can answer from it at once.
- **Calls feed Visits.** Health notes from a recap appear under what to tell the doctor.
- **Visits feed Medicines.** Marking a visit done leads straight to photographing the new prescription.
- **Everything feeds Ask.** It answers only from what the family has confirmed.
- **Reminders bring people back.** They are on Home first, and on Telegram for anyone who connects it. Each message leads to one action, such as “I called her” or “I’ll take her”.
- **Prescriptions feed Doctors.** The doctor, hospital, address and number are checked along with the medicines. A new spelling of a known doctor’s name asks “Is this the same doctor?”
- **Reports and calls feed Health.** Values from lab reports, spoken readings and problems heard on calls sit together, newest first.

### Rules for every screen

- One main action per screen, with large text and buttons.
- The tabs stay visible on Home, Ask, Family and profiles. They are hidden during setup, recording and confirming, so nobody leaves halfway by accident.
- Every screen inside a tab has a way back to where the person came from.
- Anything read by AI is shown for checking before it is saved.
- An empty screen says what to do next, such as “Photograph Paati’s prescription”.

## Features and priorities

**P0** makes the main promise work: ask, and get a true answer. **P1** adds doctor visits, reports and health tracking, and lets a visitor try the app. **P2** is added only if time allows.

| # | Feature | Family connection | Health | Priority |
| --- | --- | --- | --- | --- |
| 1 | Family group and personal language | Everyone in one place, each in their own language | One profile per person | P0 |
| 2 | Prescriptions and medicine card | Someone in the family always knows what she takes | Names, strengths, times, doctors and the original prescription, starting with what she takes today | P0 |
| 3 | Ask by voice | Anyone can find out without troubling her | Answers only from confirmed records, with the source | P0 |
| 4 | Call reminders on Home first, and on Telegram | A reason to call, at the right moment | Follows up on earlier problems | P0 |
| 5 | Voice recap after a call | Everyone hears how Paati is doing | Saves symptoms and readings such as BP or sugar | P0 |
| 6 | Emergency numbers | Shows someone near her to call | The right numbers for her state, one tap to dial | P0 |
| 7 | Doctors | Anyone can reach her doctor | Hospital, address and phone number from the prescription | P1 |
| 8 | Your settings | Each person chooses who to keep up with | Pauses reminders when needed | P1 |
| 9 | Appointments and “I’ll take her” | The family shares the care | No missed visits | P1 |
| 10 | Visit card | Whoever goes knows what she told the family | Brings notes, readings and medicines to the doctor | P1 |
| 11 | After-visit update | Everyone hears the news, then calls | Shows what changed | P1 |
| 12 | Sample family | A visitor can try the whole story alone | Uses made-up records | P1 |
| 13 | Reports and health tracking | Everyone can follow how she is doing over time | Reads values from lab reports; keeps BP, sugar and problems such as knee pain, each with its date and source | P1 |
| 14 | Prescription photo through Telegram | Appa can send it from the chat | Faster upload after a visit | P2 |
| 15 | Voice notes through Telegram | Answer “How is she?” without opening the app | Saves what was said, once confirmed | P1 |

The app is a web app for phone and laptop browsers, designed for phones first, with three menu items: Home, Ask and Family. Questions can be spoken or typed. Reminders are always on Home first, and also arrive on Telegram for anyone who has opened our bot and tapped Start. Opening a person in Family shows their profile, with their own medicines, visits and doctors. People log in with Google; elders can instead use a private link that works once and keeps them signed in on that phone. Telegram carries call nudges, voice recaps, appointment reminders and update alerts; the same items always appear inside the web app, so nobody needs Telegram.

## Design

The [final screens](https://claude.ai/artifact/9uFLnZqwxgnK1PDHxfom16) show 26 screens in order, with Paati’s Medicines both before and after the visit, plus laptop views, waiting and trouble screens, and two extra themes. Follow the screens for layout and the [design system](https://claude.ai/artifact/WJzrcsr7Lyv6QwvK241sUH) for how everything looks. If they differ, the design system wins.

- **Brand:** a kolam whose dots are small white tablets, joined by one line, as calls join a family. It is large on the landing page and small inside the app.
- **Colour:** neem green `#17573F` with warm near-white `#FCFBF6`. Turmeric yellow `#FFC23D` marks the Ask button. In Settings, someone can choose Lotus or Red oxide instead. Each phone or laptop remembers its own. High contrast has one set of colours.
- **Type:** Tiro Tamil, Tiro Kannada and Tiro Devanagari Hindi for headings and people’s words; Hind Madurai for everything else. Hind Madurai has no Kannada or Hindi letters, so Anek Kannada and Hind fill in for those.
- **Ask comes first:** it is the raised button in the centre of the menu, and Home opens with ready questions.
- **Paati’s own words:** each medicine can carry what she calls it, such as “the small white one, after breakfast”, beside its real name.
- **Easy to use:** one main action per screen, large text, and few boxes.

## Scope

The build has one developer, at most 6 hours a day, from December 25 to 30.

**Stretch goals, in order**

These wait until every P0 and P1 feature works.

1. Prescription photo through Telegram
2. Telegram login
3. Call button in the Telegram nudge. Call buttons for emergency numbers, family and doctors are in the main build, because they only open the phone’s dialer

**After the hackathon**

- Other medical records, such as scans and discharge summaries
- Follow-ups when nobody accepts an appointment
- More languages beyond the first four

* Private records, visibility settings and belonging to more than one family
* Charts of readings and lab results; the first version lists them by date

**Not planned**

- Medical advice, diagnosis or dose suggestions
- Drug interaction checks
- Daily medicine reminders
- ABHA integration
- Native Android or iPhone apps, or browser push notifications

* Relaying voice messages between family members, or a chatbot for grandparents

The demo script will be planned once the main story works. The sample family has time reserved on December 29.

## Rules the app must follow

**Accuracy**

- Nothing is saved as a fact until a person confirms it. The uploader confirms their own upload.
- Every record belongs to a named family member.
- Medicine and reading answers come from confirmed records, with the source and date.
- If a record is missing, the app says it does not know. Each prescription in the medicine list shows its doctor and date.
- A medicine missing from a new prescription is described as “not listed”, never as “stopped”. It stays on the medicine card, marked “Not on the latest prescription. Ask Dr. Kumar.”, until the admin removes it. Only prescriptions from the same doctor are compared.
- Health shows values, dates and sources only. It never calls a value good, bad, high or low.

**Privacy**

- Everyone in the family can see all of its records, and people are told this before they join.
- Families can never see each other’s records.
- Telegram messages never name medicines or test results; those details open in the web app. A nudge may mention a symptom, and a recap confirmation repeats only what the sender just said.
- Development uses made-up records, because the code repository is public.

**Calls and recaps**

- The app never joins, listens to or records a call. It knows only what the caller chooses to say afterwards.
- A recap is second-hand, so every note shows who said it and when.
- The person being discussed is told that the family saves these notes, and agrees when they are added.
- The app never declares anyone medically well or unwell. In an emergency it shows records, not advice, and the medicine card links to emergency numbers.
- Nudges go out at 6 PM, at most one a day per person, and anyone can pause them. Appointment reminders are separate.

**Language**

- The app supports Tamil, Kannada, Hindi and English. The developer checks the Tamil wording; Kannada and Hindi are labelled beta until a fluent speaker checks them.
- Language belongs to each person, not to the family. So does what they call someone: Priya sees “Paati” and Appa can see “Amma”.
- The chosen language always wins. A question in any of the four languages is understood, and the answer is shown and spoken in the chosen one. Words copied from a prescription, such as a medicine’s name or a specialty, stay as printed.
- A saved choice always overrides location.
- Medicine names stay in English on screen, to match the packaging.

## Decisions

- **Fixing a confirmed upload:** members ask the admin.
- **Changing or cancelling an appointment:** the admin or the person who added it.
- **Checking the Kannada and Hindi wording:** later. Both stay labelled beta until then.
- **Emergency numbers:** from a [checked list](emergency-numbers.md) for each state, never written by the AI. A state with no verified ambulance number shows only 112.
- **Later:** Tamil versions of the screens.

# Screens

These are the final designs, built from the [design system](https://claude.ai/artifact/WJzrcsr7Lyv6QwvK241sUH). The app has 26 screens. Pictures 1–31 include Paati’s Medicines before and after a visit, and four laptop views. Pictures 32–34 show waiting and trouble. [Open the final screens](https://claude.ai/artifact/9uFLnZqwxgnK1PDHxfom16) to tap through them. If a picture and the screens differ, the screens are newer.

The app now shows fewer words than these pictures. An icon stands alone only when most people know it, such as back, edit, remove and close, and a laptop then shows its name as a tooltip. Any other action has its word beside the icon, never under it. A circle means voice or a phone call. Words stay for saving, removing, signing out, consent, emergencies and medicine warnings.

**Changed on December 27, and not in the pictures:** Home shows each person with their newest news, and holds the invites. Medicines are grouped by time of day. Health is one list by date. Notebook, the same list for the whole family, replaces the Family page.

**Changed on December 29, and not in the pictures:**

- **Look:** a cream page, a serif for headings, white cards only for what matters now, and yellow only for the microphone. The green header and the choice of colours are gone.
- **Home:** the person to call today comes first. Their card says who they are to you, the reminder, the family’s last words in quotation marks, and for someone abroad the time in India. Then comes a box to ask Nalam AI, and then everyone else.
- **Talking:** Ask and “How was the call?” share one big round microphone in the middle.
- **Medicines:** one that is not on the latest prescription comes first, without its times, so it can’t look like one to take tonight.
- **Sign out:** in the side menu below Settings on a laptop, and on the Settings page on a phone.

## Landing page

Screen 1. It asks “When did you last call home?”, shows the card for a call that is due, then Ask with a grandmother’s “small white one”, then the one-page card for the doctor. “Try a sample family” lets a visitor or judge use the whole app without signing in.

![Landing page: The small white one, after breakfast, with a link to try a sample family](pictures/landing.png)

## Start and join

Screens 2–6. Priya sets up the family and its first medicines. Appa joins from her invite.

![Screens 2 to 6: choose language, your family, current medicines, first-day Home, join](pictures/start.png)

## Ask

Screens 7–11. Home leads with ready questions. Ask listens with moving sound bars, shows your words once you tap done, and answers from checked records, or says it does not know.

The app has moved on from these pictures. The assistant is called Nalam AI, and the app stays Yavarum Nalam. Every screen where the AI works uses that name, and the check screen says it read the paper. Error messages still say “we”. Screens say “prescription” or “report”, and “document” when the type isn’t known yet. They never say “paper”. A phone’s menu says only “Ask”, because the full name doesn’t fit. Ask opens with the microphone in the middle and up to three of Home’s ready questions below it, each one tappable. The Welcome screen is back. “Get started” on the landing page opens it, each language says its own greeting aloud, and the page changes language at once. The landing page and Settings have a language list too, and someone invited chooses a language before joining. Ask is now a conversation: each question is a bubble, the answer is a sentence in the person’s chosen language with a Listen button, and the saved facts sit below it with up to two next questions to tap.

![Screens 7 to 11: Home with a text box, listening, medicines answer, BP answer, nothing recorded](pictures/ask.png)

A new person sees “Get started” on Home: add your family, add a prescription, ask Nalam AI, and invite your family. Someone who joined by invite sees only asking. A step is ticked from what is saved, and only the next step is open. The list goes when every step is done, or when it is closed. Closing it, and having asked a question, are remembered on that phone or laptop only. Adding the first people, and joining, both open Home.

An answer starts with Sarvam’s sentence, then one button for the next step, such as “Call Dr. Kumar”, then the saved facts it came from. A link from outside only fills the question box, and nothing is sent until someone taps. A saved prescription or report lists its confirmed facts beside the photo.

Below the question box, Home has one list called “For you today”: papers to check, and medicines to ask the doctor about. A call reminder goes at the top of it. Saved papers are beside it on a laptop and under it on a phone. With nothing to do, saved papers take its place.

## Call and remember

Screens 12 and 13. The reminder is on Home first (screen 7). Screen 12 shows the same reminder on Telegram, for someone who has connected it. After the call, Arjun says how she is and picks what to save.

![Screens 12 and 13: Telegram reminder, then telling the app how she is](pictures/call.png)

**This part has changed, and is drawn in [Call reminders](https://claude.ai/artifact/TwznpudEbBoi6aNyjAU6jB).** The app has version 3B, with each word beside its icon:

1. Someone just added is called every 2 days. Settings changes that for each person, from “Never” to “Every 2 weeks”, and shows “Pause all reminders” when there are two or more. If everyone is on “Never”, Home asks “Who do you want to call?”. “Add to my calendar, 6 PM” adds a repeating 6 PM event to the phone’s own calendar, which says only “Call Paati”.
2. When a call is due, Home shows the person’s name, a reminder written by Sarvam, the family’s last note, and three buttons: “Call”, “I called” and “Tomorrow”. “Call” fills the row on a phone, and shows the number on a laptop. The reminder asks about life, such as a plan or a visit, and never about a medicine.
3. “I called” saves the call, with Undo. Then “How was the call?” takes a spoken or typed note, which is checked before it is saved. It can be skipped.
4. The family reads notes on the person’s Health tab, and Ask uses them for “How has Paati been?”.

## Family and medicines

Screens 14–20. Tapping a person on Home opens their medicines, with Health beside it for calls, prescriptions, reports and test results, newest first. Tapping your own name opens your own.

![Screens 14 to 20: Family, your own profile, settings, medicines, health, all papers, emergency numbers](pictures/family.png)

## Visits and doctors

**Visits isn't built yet, so its tab is hidden.** Until then, the check screen shows the next visit written on a prescription and asks the person to note it down.

Screens 21–27. A visit is added and someone offers to go. Afterwards, prescriptions and reports are photographed, checked and saved.

![Screens 21 to 27: visits, add a visit, doctors, add papers, check a prescription, check a report, medicines after the visit](pictures/visits.png)

**The visit card is built, and drawn in [its own sketch](https://claude.ai/artifact/Y5e6PmDQLkFjHiXdyuL4TT).** “Card for this visit” under each doctor opens one page to show or print. It has what to ask that doctor, the family’s notes since that doctor’s last prescription, the medicines on this doctor’s latest prescription and then on the other doctors’, each with who prescribed it, and up to three results for each test. Every line is copied from what is saved, and nothing is written by Sarvam. The card is in English for the doctor, and a note stays in the language it was written in. It says “On your latest prescription”, not “Takes now”, because the app knows only what was prescribed. On paper it also has the app’s name at the top and its address at the bottom. The family can’t add its own questions yet.

## On a laptop

Pictures 28–31. These are the same screens on a wider page: the menu moves to the left, and details sit beside the list. Screens not drawn here follow the same pattern.

A small task sits together in the middle of a laptop page (`MiddleBlock`): Welcome, “Who is in your family?”, and every page that has nothing saved yet. Start a family and an invite have more to read, so what to know is on the left and what to do on the right (`TwoSides`). Home, all papers, details and doctors use two columns. On a phone the same parts sit one after the other. A PDF shows beside its details on a laptop, and is a link on a phone.

![Laptop views of Home, Ask, Medicines and Check a prescription](pictures/laptop.png)

## Waiting, trouble and themes

While something loads, our small kolam draws its own line. It replaces the three dots in the pictures, and stays still for anyone who has reduced motion.

Pictures 32–34 show the app finding an answer, reading a paper, and not hearing someone. The others show Dark, which follows the phone, and High contrast, for weak eyesight. Every screen can use any of the three themes.

![Finding the answer, reading a paper, could not hear, Home and Ask in Dark, Medicines in High contrast](pictures/states.png)

## Which screen serves which journey

| Journey | Screens | Built on |
| --- | --- | --- |
| 1. Start a family | 1–5, 25 | Dec 25–26 |
| 2. Join a family | 6 | Dec 25 |
| 3. Ask a question | 7–11, 19 | Dec 27 |
| 4. Call and remember | 7, 12, 13, 16 | Dec 28 |
| 5. Go to an appointment | 21–23 | Dec 29 |
| 6. Update the family after the visit | 18, 24–27 | Dec 26 and 29 |
| 7. Log a reading | 13, reused, and 18 | After Ask works |
| 8. Find a medicine name in a hurry | 9, 14, 17, 19, 20, 23 | Dec 26–27 |

## Not drawn

- **The pencil and Add number** open a simple text box.
- **Other people’s profiles** use Paati’s layout.
- **The 7 AM “Who will take her?” message** looks like the Telegram message on screen 12.
- **Connecting Telegram** happens outside our app: “Get them on Telegram too” opens our bot, and the person taps Start. Until then, Your settings shows “Get them on Telegram too” in place of the ticked box on screen 16.
- **Sending an invite, or “Ask Appa”,** opens the phone’s own share menu, so the family can use any app. A laptop shows a copy button.
- **Correcting a saved medicine** and **Disconnect** are for the admin only: links inside the open medicine, and on a member’s profile. Both ask “Are you sure?” first.
- **What you call someone** is changed in Your settings: tap a name in the reminder list, such as changing “Paati” to “Amma” for yourself. What they are to you, such as “mother”, is changed there too.
- **Tamil versions** of the screens come later.

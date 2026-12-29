# Yavarum Nalam

**யாவரும் நலம், "everyone is well."** A web app that helps a family living apart call home more, and know what a parent or grandparent takes.

When did you last call home? The app says who to call today, and reminds you what they said last time: "He wants to plant tomatoes." After the call, say how it went, and the whole family can read it.

It also keeps the family's medicines ready. Ask Paati what she takes, and she says, "the small white one, after breakfast." The real answer is in a pile of prescriptions. Photograph one, check what the AI read, and anyone in the family can ask about it by voice in Tamil, Kannada, Hindi or English.

- **Try it:** [yavarum-nalam.vercel.app](https://yavarum-nalam.vercel.app). Tap **Try a sample family** to look around a made-up family, with no account.
- **Watch it:** [demo video](https://youtu.be/eYYqYIhk3XY). It was recorded before the newest look.

![Home, with who to call today, their last words, a box to ask Nalam AI, and news of everyone else](docs/demo/home.png)

Made for the Sarvam Year-End Hackathon, December 2026, track Call Family More. All people, prescriptions and reports shown are made up. The app keeps records. It does not give medical advice.

## What works today

| Working                                                            | Coming soon           |
| ------------------------------------------------------------------ | --------------------- |
| Start a family by talking or typing, and invite others with a link | Doctor visits         |
| Read prescriptions and lab reports from a photo or PDF             | Reminders on Telegram |
| Medicines by time of day, and a one-page card for the doctor       |                       |
| One dated list of calls, prescriptions and reports                 |                       |
| Try a made-up family, with no account                              |                       |
| Ask by voice or typing, and hear the answer                        |                       |
| Reminders to call home, and a note after each call                 |                       |
| Emergency numbers by state                                         |                       |
| The whole app in four languages                                    |                       |

## How it fits together

There is one Next.js app and one database. There is no separate backend.

```mermaid
flowchart LR
  Browser["Browser<br/>phone or laptop"] --> App["Next.js app on Vercel<br/>pages and server code"]
  App --> Database["Supabase<br/>sign-in, database, photos"]
  App --> Sarvam["Sarvam<br/>listens, reads, understands, speaks"]
```

- **The browser** shows the pages and records the voice. It never talks to Sarvam and never holds a secret key.
- **The Next.js server** checks who is asking, calls Sarvam, and decides what may be shown.
- **Supabase** keeps the sign-in, the records and the photos. Every table has row-level security, so the database itself refuses to show one family's records to another.

### From a photo to a saved medicine

1. The browser shrinks the photo, which also removes its location.
2. Sarvam Document AI reads the text on it.
3. Sarvam 105B works out what short notes mean. For example, `1-0-1` is morning and night.
4. The result is kept as a **draft**. Someone in the family checks it and corrects it.
5. Only then is it saved.

**The AI can be wrong, so nothing is saved until a person confirms it.** Please compare the times with the prescription before saving.

## How Ask works

Sarvam understands the question and writes the sentence. It never supplies the medical facts.

```mermaid
flowchart TD
  Voice["1. Someone asks, by voice or typing"] --> Text["2. Saaras turns speech into text"]
  Text --> Sort["3. Sarvam 105B says what kind of question it is,<br/>who it is about, and which saved items it means"]
  Sort --> Find["4. Our code finds the family's confirmed records"]
  Find --> Word["5. Sarvam 105B writes a sentence with blanks,<br/>such as: Paati takes {medicines}."]
  Word --> Fill["6. Our code checks the sentence and fills in the blanks"]
  Fill --> Speak["7. Bulbul reads the answer aloud"]
```

- **It can't make up a dose in an answer.** When Sarvam writes the sentence, it sees `{medicines}`, not the medicine. If the sentence contains a fact of its own, our code throws it away and uses a plain one.
- **“How is Paati?” is answered from the family’s own notes after calls.** Sarvam reads those notes, and they always show under the answer.
- **The saved records always show under the answer,** with the doctor and date, so the family can check.
- **Any of the four languages can be spoken.** The answer comes in the language the person chose for the app.
- **Some questions are not answered.** "Can she take two?" gets "Please ask the doctor".
- **Emergencies** such as "Paati fell down" get a button to call 112. Emergency numbers come from a checked list, never from the AI.

This is a lookup, not a search through documents (RAG), because a wrong medicine is worse than no answer.

## How we use Sarvam

| Product                             | What it does here                                                                                                                                                    | Where in the code                             |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- |
| **Saaras v4**, speech to text       | Hears questions, and people describing their family. It is given the family's and medicines' names as hints                                                          | `server/sarvam/request-transcript.ts`         |
| **Document AI**, Extract            | Reads photos and PDFs of prescriptions and lab reports                                                                                                               | `server/sarvam/read-paper.ts`                 |
| **Sarvam 105B**, language model     | Lists family members from speech, explains the notes on a prescription, sorts questions, words answers, suggests questions for Home, and writes the reminder to call | `server/sarvam/`                              |
| **Sarvam 105B**, before a release   | Translates the app's own words into Tamil, Kannada and Hindi. We correct the ones that sound wrong                                                                   | `scripts/sarvam/translate-phrases.ts`         |
| **Mayura**                          | Translates the call reminder and the answer to “How is Paati?” into everyday Tamil, Kannada or Hindi                                                                 | `server/sarvam/request-spoken-translation.ts` |
| **Bulbul v4 Flash**, text to speech | Reads answers aloud, and speaks the greetings                                                                                                                        | `server/sarvam/request-speech.ts`             |

- Only `server/sarvam/` calls Sarvam. It adds the key, a time limit and retries.
- Sarvam 105B must reply in a fixed JSON form, and our code checks every reply.
- **Voice recordings are never stored.**
- How well it did, including where it did badly, is in [Sarvam test results](docs/test-results.md).

## Our design system

It is made for people of seventy as well as people of twenty.

- **Look:** a kolam, the pattern drawn at South Indian doorways, on a calm cream page. Green is for things you can tap. Yellow is only for the microphone.
- **Size:** buttons are at least 48 pixels high, and body text is 18 pixels on phones.
- **Words:** plain and short, with buttons that say what they do, such as "Save for Paati". Medicine names stay in English, as printed.
- **Never judging:** a test result is never called good or bad, and never turns red or green.
- **Fonts:** the Tiro family for headings, and the Anek family for text, so every script looks at home.
- **Themes:** light, dark and high contrast, following the phone's setting.

Every colour, size and space is written once, in `styles/tokens.json`. `npm run tokens` turns that into the CSS, and a check fails if a colour is written anywhere else. The building blocks, such as buttons and rows, are in `components/ui/`.

## Run it on your computer

### What you need

- [Node.js](https://nodejs.org) 26
- Google Chrome, only for the browser tests
- For real answers: a [Sarvam](https://www.sarvam.ai) API key, and your own free [Supabase](https://supabase.com) project

### Look around without any accounts

Stand-ins for Sarvam and Supabase are included. They know only our made-up examples, and they forget everything when they stop.

```bash
git clone https://github.com/arvi-nagaraj/yavarum-nalam.git
cd yavarum-nalam
npm install
```

Create a file called `.env.local` with these lines:

```bash
SIGN_IN_MODE=demo
SARVAM_MODE=fake
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:3102
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=no-key
```

Then run each of these in its own terminal, and open [localhost:3000](http://localhost:3000):

```bash
npm run fake:sarvam
node tests/fakes/run-fake-supabase.mjs
npm run dev
```

### Use the real services

1. In your Supabase project, turn on **anonymous sign-ins** under Authentication.
2. Create the tables with the [Supabase command tool](https://supabase.com/docs/guides/cli):

   ```bash
   npx supabase login
   npx supabase link --project-ref your-project-ref
   npx supabase db push
   ```

3. Put your own values in `.env.local`:

   | Name                                   | Value                                |
   | -------------------------------------- | ------------------------------------ |
   | `SIGN_IN_MODE`                         | `demo`, so no Google setup is needed |
   | `SARVAM_MODE`                          | `real`. This uses Sarvam credits     |
   | `SARVAM_API_KEY`                       | Your Sarvam key                      |
   | `NEXT_PUBLIC_SUPABASE_URL`             | Your Supabase project address        |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Its publishable key                  |

4. Run `npm run dev`.

The other names in `.env.example` are for features still being built. Never commit `.env.local`.

### Useful commands

| Command                 | What it does                                                                     |
| ----------------------- | -------------------------------------------------------------------------------- |
| `npm run check`         | Types, code style, format and colours                                            |
| `npm test`              | Unit tests, then browser tests. Both use the stand-ins. Stop `npm run dev` first |
| `npm run check:secrets` | Builds the app and fails if a secret reaches the browser                         |
| `npm run translate`     | Translates new words. Uses Sarvam credits                                        |

## Find your way around

```
app/          pages and API routes
components/   what you see, grouped by feature
server/       the logic: ask, papers, family, medicines, sarvam
shared/       words in four languages, emergency numbers, data shapes
styles/       design tokens and CSS
supabase/     every database change
tests/        tests, and made-up prescriptions to try
docs/         the full plan
```

More detail: [requirements](docs/1-requirements.md), [architecture](docs/3-architecture.md), [database](docs/4-database.md), [sign-in](docs/5-sign-in.md), [progress](docs/progress.md).

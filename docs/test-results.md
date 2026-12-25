# Sarvam test results

Tested December 25, 2026, with the made-up papers and sentences in `tests/data/`. Voice is not tested yet.

**Verdict:** go ahead with the app, but don't let recaps depend on Sarvam. It reads papers well and sorts questions well. It often misses health problems in what someone says.

## Scores

| Set | Score | Goal | Met? |
| --- | --- | --- | --- |
| Printed prescriptions, medicines | 11 of 11 | 90% | Yes |
| Handwritten prescriptions, medicines | 9 of 10; the miss was marked for checking | 60% | Yes |
| Lab report values, photos and PDF | 10 of 10 | All | Yes |
| Pharmacy bill | Came back as "other", with no medicines | "other" | Yes |
| 20 questions, type and person | 20 of 20 | 90% | Yes |
| 4 tricky questions | 2 of 4 from Sarvam alone, 4 of 4 with our person check | None set | – |
| 10 advice questions, spotted as advice | 10 of 10 | All 10 | Yes |
| Recaps, the 10 used while improving | 8 of 11 from Sarvam alone, 9 of 11 with our safety net | 90% | No |
| **Recaps, 10 new ones, run once** | **4 of 11 from Sarvam alone, 5 of 11 with our safety net** | 90% | **No** |
| Voice | Not tested | – | – |

The new recaps are the fairest score for recaps, because nothing was changed after seeing them. One item in that run had the wrong kind: a before-food sugar came back as "type not known". It counts as both missed and invented, and the goal is 0 invented.

## Models and time

| Job | Model | Usual time | Slowest |
| --- | --- | --- | --- |
| Papers | Document AI Extract, basic mode, `en-IN` | About 5 seconds | 9.8 seconds |
| Questions and recaps | `sarvam-105b`, strict JSON form | About 0.2 seconds | 1.6 seconds |

A paper costs ₹1 a page plus GST at the list price. The actual charge was not checked.

## What we learned

- **Sarvam's certainty can't be trusted alone.** It was "sure" about the wrong person in both tricky misses. It gave an empty, stained strength a confidence of 1.00. Our own code now checks both.
- **Keep the 0.85 confidence line.** Misread values scored 0.79 or lower, and clean ones 0.92 or higher. Only one paper was hard to read, so this is thin evidence.
- **Ask for dates as written.** Our code turns them into dates, day first.
- **"Where to use it" needs its own field.** Without it, "both eyes" was dropped at full confidence.
- **It drops doctor and language names** from questions, so our code finds them in the sentence.
- **Recaps fail by missing things.** Empty replies used only 5 to 17 tokens and were not cut off, so there was no real thinking, even at high effort. The strict form may be the cause. That is not tested.
- **One recap run called dizziness "headache" and listed "high blood sugar".** So a person must always see their own words beside what Sarvam found.

## How far to trust these scores

- The sets are small and made up.
- The handwriting is a font, which is neater than a real doctor's.
- The person check was written knowing the 34 sentences, so expect a lower score on new ones. It reads names in Tamil and English letters only.
- `new-recaps.json` has now been seen. The next fair test of recaps needs new sentences.

## Proposed plan changes, not decided yet

1. Build recaps around the person's own words. Always show them with "save as note", let people add a problem by tapping, and show Sarvam's finds only as suggestions.
2. Add a "where to use it" column for medicines to `4-database.md`.
3. In `6-technical-design.md`, correct the line saying structured output is not confirmed for Sarvam 105B. It works.
4. In `3-architecture.md`:
   - Add 401 (Document AI) and 403 (chat and speech) for a rejected key. Never retry them.
   - Change the retry row to once.
   - Correct the cost of papers.
5. Tell families that Document AI lists an 8-day retention period, before they upload real papers.

## Still to do

- [ ] Voice, Step 4: record questions from `tests/data/read-aloud.md` into `tests/data/voice/`, then test Saaras and Bulbul
- [ ] Copy a few prescriptions by hand, photograph them, and test those
- [ ] Check the "impossible value" limits in `server/recaps/is-possible-reading.ts`
- [ ] Send the previous person from the Ask screen, so "she" works in a second question
- [ ] Optional: one recap test without the strict form, on new sentences

## Run them again

Saved replies are in `tests/ai/output/`, which Git ignores. They are reused, so running a test again is free unless you add `--fresh`.

```
node --env-file=.env.local tests/ai/run.mjs test-papers
node --env-file=.env.local tests/ai/run.mjs test-understanding
node --env-file=.env.local tests/ai/run.mjs test-recaps simple
node --env-file=.env.local tests/ai/run.mjs test-recaps final new-recaps
```

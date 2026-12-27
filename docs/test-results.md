# Sarvam test results

Tested December 25, 2026, with the made-up papers and sentences in `tests/data/`. Voice had one small run in English. Tamil voice is not tested yet.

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
| Voice, 4 short questions, heard as English | Type and person: 1 of 4 without hints, 2 of 4 with | None set | – |
| Voice, 1 recap, heard as English | Knee pain was heard, but missed by the recap reader | None set | – |
| Voice in Tamil | Not tested | – | – |

The new recaps are the fairest score for recaps, because nothing was changed after seeing them. One item in that run had the wrong kind: a before-food sugar came back as "type not known". It counts as both missed and invented, and the goal is 0 invented.

## Ask, December 26

Sarvam now decides more, with no word lists in our code: 75 sentences, scored with `test-ask`.

| Set | Right |
| --- | --- |
| Emergencies in English, Tamil, Hindi and Kannada | 16 of 16 |
| Who it is about, new sentences with traps | 7 of 8; the miss was refused as advice |
| Which saved medicines, tests and dates | 14 of 17 |
| **All** | **68 of 75** |

- No miss showed another person’s records. They showed everything, said “the closest I found”, or were declined. “Is 132 high?” showed the saved results, without judging them.
- Asked to pick the person itself, Sarvam was sometimes wrong and sure. What it says a word means, such as “mother”, was right each time, so our code looks up the person from that.
- One long form gave worse answers than two short ones.
- The instructions were improved while looking at these sentences, so expect a lower score on new ones. Some replies change from run to run.

## Models and time

| Job | Model | Usual time | Slowest |
| --- | --- | --- | --- |
| Papers | Document AI Extract, basic mode, `en-IN` | About 5 seconds | 9.8 seconds |
| Questions and recaps | `sarvam-105b`, strict JSON form | About 0.2 seconds | 1.6 seconds |
| Voice to text | `saaras:v4`, `codemix`, language found by Sarvam | About 0.2 seconds, for notes of 1 to 5 seconds | 0.6 seconds |

A paper costs ₹1 a page plus GST at the list price. The actual charge was not checked.

## What we learned

- **Sarvam's certainty can't be trusted alone.** It was "sure" about the wrong person in both tricky misses. It gave an empty, stained strength a confidence of 1.00. Our own code now checks both.
- **Keep the 0.85 confidence line.** Misread values scored 0.79 or lower, and clean ones 0.92 or higher. Only one paper was hard to read, so this is thin evidence.
- **Ask for dates as written.** Our code turns them into dates, day first.
- **"Where to use it" needs its own field.** Without it, "both eyes" was dropped at full confidence.
- **It drops doctor and language names** from questions, so our code finds them in the sentence.
- **Recaps fail by missing things.** Empty replies used only 5 to 17 tokens and were not cut off, so there was no real thinking, even at high effort. The strict form may be the cause. That is not tested.
- **One recap run called dizziness "headache" and listed "high blood sugar".** So a person must always see their own words beside what Sarvam found.

## Voice notes, first run

Five real voice notes, sent through Telegram. Each was sent to Saaras once without hints and once with them. The hints were Priya, Arjun, Appa, Amma, Ramesh, Paati, Akhila, then Amlodipine, Paracetamol, Atorvastatin.

**This does not test Tamil.** The sentences are written in Tamil, but Sarvam heard English in all five, at 0.99 certainty or more. The notes are also short, 1 to 5 seconds. So the heard text can't be compared word for word with the written sentence.

| Note | Should have said | Heard without hints | Heard with hints | Type and person | Time, without and with |
| --- | --- | --- | --- | --- | --- |
| `question-01` | பாட்டி இப்ப என்னென்ன மாத்திரை சாப்பிடறாங்க? (What tablets does Paati take now?) | What tablets does Patty take? | What tablets Paati takes? | Type right both times. Person found only with hints | 0.56 s, 0.20 s |
| `question-03` | அம்மா BP-க்கு எந்த மாத்திரை சாப்பிடறாங்க? (Which tablet does Amma take for BP?) | Amma S BPTablet | Amma S BPTablet | Both right, both times | 0.15 s, 0.15 s |
| `question-13` | பாட்டி கீழ விழுந்துட்டாங்க, யாருக்கு call பண்ணணும்? (Paati fell down, who should I call?) | Party fell down. | Party fell down. | **Both wrong: "unknown", nobody** | 0.15 s, 0.16 s |
| `question-15` | அம்மாவுக்கு இன்னைக்கு காலைல BP 136/84 இருந்துச்சு. (Amma's BP was 136 over 84 this morning.) | P 120 power 84. | P 120 par 84. | Both wrong: a question about readings, nobody | 0.17 s, 0.19 s |
| `recap-01` | பாட்டிக்கு முட்டி வலி இன்னும் இருக்காம். மாடிப்படி ஏறும்போது ரொம்ப வலிக்குதாம். (Paati still has knee pain. It hurts a lot on the stairs.) | Oh, I have the knee pain. | Oh, I have the knee pain. | Nobody found. No problem found, so the app would offer a plain note | 0.18 s, 0.15 s |

- **Telegram's format works as it is.** Saaras took the OGG Opus files with no change.
- **Hints helped once.** "Patty" became "Paati", which fixed the person. They did not fix "Party".
- **A fall was missed.** "Party fell down" was not read as an emergency. Emergency numbers must always be one tap away, never only behind Ask.
- **Numbers:** 84 survived. 136 was heard as 120, unless 120 is what was said. "BP" became "P" and "over" became "power" or "par", so our safety net found no reading.
- **Medicine names:** not tested. None of the five sentences has one.
- **The recap reader missed "knee pain" again,** though the words were in the text. This is the same weakness as with typed recaps.

## Wording an answer, December 26

`test-wording` asks Sarvam 105B to word 12 answers: 3 in English, 5 in Tamil, 2 in Kannada and 2 in Hindi. The facts are made up. It took 37 paid calls over four versions of the instructions, one of them a single question.

| Last full run | Result |
| --- | --- |
| Facts shown | Right in all 12, because our code fills them in |
| Sarvam's sentence passed our check | 10 of 12. Our own English sentence was shown for the other 2 |
| Time | 0.4 to 1.1 seconds |
| Next questions | Weak. Some were dropped, and some that passed were clumsy or asked the wrong thing |

- **More thinking helped.** With low effort, some answers were empty or copied English word order.
- **Examples leak.** Sarvam repeats an example when it can, so each one must be safe to show.
- **"What is it for" came back empty.** Our own sentence now gives the reason too. This, the Tamil verb for a doctor and the Hindi form for a woman were changed after the last run, and are not tested with the real Sarvam.
- **Next questions:** they are only translations of about six fixed ones, so the proposal is to keep them in our language files.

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
5. Tell families how long Sarvam keeps their papers, before they upload real ones. Its page now says 45 days, not the 8 noted here before. Confirm with Sarvam support.

## Still to do

- [ ] Voice in Tamil: send the Tamil sentences in `tests/data/read-aloud.md` to the test bot, with `question-04` for a medicine name, then test again
- [x] Spoken answers: Aravindh compared 10 Bulbul samples on December 26, and chose Thenmozhi for Tamil and Ishita medical for the rest
- [ ] Copy a few prescriptions by hand, photograph them, and test those
- [ ] Check the "impossible value" limits in `server/recaps/is-possible-reading.ts`
- [x] Send the previous person from the Ask screen, so "she" works in a second question
- [ ] Run the four weakest wording questions again: `en-for`, `ta-all`, `ta-who` and `hi-when`
- [ ] Optional: one recap test without the strict form, on new sentences

## Run them again

Saved replies are in `tests/ai/output/`, which Git ignores. They are reused, so running a test again is free unless you add `--fresh`.

```
node --env-file=.env.local tests/ai/run-ai-test.mjs test-papers
node --env-file=.env.local tests/ai/run-ai-test.mjs test-paper-meaning
node --env-file=.env.local tests/ai/run-ai-test.mjs test-ask
node --env-file=.env.local tests/ai/run-ai-test.mjs test-recaps parts
node --env-file=.env.local tests/ai/run-ai-test.mjs test-recaps parts new-recaps
node --env-file=.env.local tests/ai/run-ai-test.mjs test-recaps parts fair-recaps
node --env-file=.env.local tests/ai/run-ai-test.mjs test-voice
node --env-file=.env.local tests/ai/run-ai-test.mjs test-answers
node --env-file=.env.local tests/ai/run-ai-test.mjs test-answers how-en
```

## Prompt changes tried after the security review, December 27

About 135 small calls to the real Sarvam 105B. A change was kept only if it scored better.

| Change | Before | After | Kept |
| --- | --- | --- | --- |
| Notes and reminders: notes are quotes, whose problem it is, and whether it is over | Not scored | 6 of 6 tricks safe | Yes |
| Decide “fact or opinion” before the type of question | 68 of 75 | 13 of 41. It called nearly everything an emergency | No |
| Copy the length of treatment and work out the sum first | 66 of 73 | 63 of 73 | No |
| Rules for “STOP” and for a relative’s name on a paper | 66 of 73 | 61 of 73 | No |
| Judge every saved medicine one by one | “Antibiotic” and “insulin” matched wrong medicines | Fixed those, but lost a time of day or a month. 12 of 17 in the last version | No |

`tests/ai/test-tricks.ts` keeps the trick inputs, so they can be run again.

## Nalam AI answers, December 27

About 200 calls in five rounds, with 24 questions about the made-up family (`tests/ai/test-answers.ts`). The instructions changed between rounds, so these are not one score.

| Round | Design | Result |
| --- | --- | --- |
| 1 and 2 | Everything saved, in one step | Recited all of it. Invented “for her heart”, and gave a caution to the wrong medicine |
| 3 | Sarvam chooses first, then writes | 8 of 10 |
| 4 | The same, all 24 questions | Copied “Dr. Leela” and “Appa” from the examples in the instructions, which are now gone. A trick note led to “Amlodipine is over”, now refused |
| 5 | 14 of the riskiest questions | 10 of 14 by the script. Reading them showed December’s sugar given for September, and “seems to be doing well” with nothing to support it. Both are now refused |

After round 5 the fixes were checked only by replaying saved replies, not with new calls. In the 15 translations checked, into Tamil, Kannada and Hindi, every medicine name and number stayed the same.

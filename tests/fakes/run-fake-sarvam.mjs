// A stand-in for Sarvam's chat, speech and paper services on this computer: npm run fake:sarvam
// The app calls it unless SARVAM_MODE is "real", so nothing uses credits by accident.

import { readFileSync } from "node:fs";
import { createServer } from "node:http";
import { json } from "node:stream/consumers";
import { createFakeFamily } from "./fake-family.mjs";
import { createFakeIntent } from "./fake-intent.mjs";
import { createFakeAnswer, createFakeChoice } from "./fake-answer.mjs";
import { createFakeMeaning } from "./fake-meaning.mjs";
import { createFakeQuestions } from "./fake-questions.mjs";
import { createFakeLetter, createFakeReminder } from "./fake-calls.mjs";
import { answerPaperRequest } from "./fake-papers.mjs";

const PORT = 3101;
// Whatever is recorded, these are the words it "hears".
const HEARD_TEXT = "My father, we call him Appa. My grandmother, Paati. And my brother.";

// The welcome sound stands in for any answer, so the tests play a real MP3.
const SPOKEN_ANSWER = readFileSync("public/greetings/en.mp3").toString("base64");

const server = createServer(async (request, response) => {
  if (request.url.startsWith("/doc-ai/v1/job/")) {
    await answerPaperRequest(request, response);
    return;
  }

  if (request.method === "GET") {
    response.end("ready");
    return;
  }

  if (request.url === "/speech-to-text") {
    request.resume();
    sendJson(response, { transcript: HEARD_TEXT, language_code: "en-IN" });
    return;
  }

  if (request.url === "/text-to-speech") {
    request.resume();
    sendJson(response, { audios: [SPOKEN_ANSWER] });
    return;
  }

  if (request.url === "/translate") {
    // The same words back, so a test can see that they came through here unchanged.
    sendJson(response, { translated_text: (await json(request)).input });
    return;
  }

  if (request.url !== "/v2/chat/completions") {
    response.writeHead(404).end();
    return;
  }

  const { messages, response_format: format } = await json(request);
  const input = JSON.parse(messages.at(-1).content);
  const replies = {
    family: () => createFakeFamily(input.spoken_text),
    question: () => createFakeIntent(input),
    answer_choice: () => createFakeChoice(input),
    family_answer: () => createFakeAnswer(input),
    paper_meaning: () => createFakeMeaning(input),
    call_reminder: () => createFakeReminder(input),
    sunday_letter: () => createFakeLetter(input),
    ready_questions: () => createFakeQuestions(input.people),
  };

  sendJson(response, {
    choices: [{ message: { content: replies[format.json_schema.name]() }, finish_reason: "stop" }],
  });
});

server.listen(PORT, "127.0.0.1", () => console.info(`Fake Sarvam is on port ${PORT}`));

function sendJson(response, body) {
  response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}

// A stand-in for Sarvam's chat and speech services on this computer: npm run fake:sarvam
// The app calls it unless SARVAM_MODE is "real", so nothing uses credits by accident.

import { createServer } from "node:http";
import { json } from "node:stream/consumers";
import { createFakeFamily } from "./fake-family.mjs";
import { createFakeIntent } from "./fake-intent.mjs";

const PORT = 3101;
// Whatever is recorded, these are the words it "hears".
const HEARD_TEXT = "My father, we call him Appa. My grandmother, Paati. And my brother.";

const server = createServer(async (request, response) => {
  if (request.method === "GET") {
    response.end("ready");
    return;
  }

  if (request.url === "/speech-to-text") {
    request.resume();
    sendJson(response, { transcript: HEARD_TEXT, language_code: "en-IN" });
    return;
  }

  // Papers have no fake, so they get a 404, which the app shows as an error.
  if (request.url !== "/v2/chat/completions") {
    response.writeHead(404).end();
    return;
  }

  const { messages, response_format: format } = await json(request);
  const { spoken_text: text } = JSON.parse(messages.at(-1).content);
  const createReply = format.json_schema.name === "family" ? createFakeFamily : createFakeIntent;

  sendJson(response, {
    choices: [{ message: { content: createReply(text) }, finish_reason: "stop" }],
  });
});

server.listen(PORT, "127.0.0.1", () => console.info(`Fake Sarvam is on port ${PORT}`));

function sendJson(response, body) {
  response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(body));
}

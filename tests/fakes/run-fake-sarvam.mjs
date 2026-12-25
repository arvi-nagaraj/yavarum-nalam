// A stand-in for Sarvam's chat service on this computer: npm run fake:sarvam
// The app calls it unless SARVAM_MODE is "real", so nothing uses credits by accident.

import { createServer } from "node:http";
import { json } from "node:stream/consumers";
import { createFakeIntent } from "./fake-intent.mjs";

const PORT = 3101;

const server = createServer(async (request, response) => {
  if (request.method === "GET") {
    response.end("ready");
    return;
  }

  // Only questions have a fake. Papers and voice get a 404, which the app shows as an error.
  if (request.url !== "/v2/chat/completions") {
    response.writeHead(404).end();
    return;
  }

  const { messages } = await json(request);
  const { spoken_text: question } = JSON.parse(messages.at(-1).content);
  const reply = {
    choices: [{ message: { content: createFakeIntent(question) }, finish_reason: "stop" }],
  };

  response.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify(reply));
});

server.listen(PORT, "127.0.0.1", () => console.info(`Fake Sarvam is on port ${PORT}`));

// Records the greeting for each language, played on the welcome screen: npm run greetings
// They are saved once, because nobody there has signed in, and anyone could use up the credits.

import { mkdir, writeFile } from "node:fs/promises";
import { requestSpeech } from "@/server/sarvam/request-speech";
import { languageDetails, LANGUAGES } from "@/shared/languages";

const FOLDER = "public/greetings";

export async function run() {
  await mkdir(FOLDER, { recursive: true });

  await Promise.all(
    LANGUAGES.map(async (language) => {
      const audio = await requestSpeech(languageDetails[language].greeting, language);
      await writeFile(`${FOLDER}/${language}.mp3`, Buffer.from(audio, "base64"));
    }),
  );
}

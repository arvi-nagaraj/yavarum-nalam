import type { AskAnswer } from "@/shared/schemas/ask";

/** What is read aloud: the answer itself. The saved facts it comes from stay on the screen. */
export function describeForListening(answer: AskAnswer) {
  if (answer.kind !== "message") {
    return answer.sentence;
  }

  const phoneNumbers = answer.phoneNumbers.map(
    ({ label, phoneNumber }) => `${label}: ${[...phoneNumber].join(" ")}`,
  );

  return [answer.title, answer.text, ...phoneNumbers]
    .map((part) => (/[.?!।]$/.test(part) ? part : `${part}.`))
    .join(" ");
}

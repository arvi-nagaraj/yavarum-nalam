// Stands in for Sarvam when it words an answer. It writes English and some Tamil. For anything
// else it gives nothing, so the app's own sentence can be seen too.

/** @param {{ answer_language: string, plain_answer: string, blanks: object, must_use: string[], can_ask_next: string[] }} input */
export function createFakeWording(input) {
  const { answer_language: language, plain_answer: plainAnswer, blanks, can_ask_next } = input;
  if (language === "Tamil" && "medicines" in blanks && "when" in blanks) {
    return JSON.stringify({
      answer: "{person} {when} {medicines} சாப்பிடுறாங்க.",
      next_questions: ["{person} ராத்திரி என்ன மாத்திரை சாப்பிடுறாங்க?"],
    });
  }

  if (language !== "English") {
    return "";
  }

  const nextQuestions = [
    ["Which doctor", "Which doctor prescribed it?"],
    ["at night", "What does {person} take at night?"],
  ];

  return JSON.stringify({
    answer: plainAnswer,
    next_questions: nextQuestions
      .filter(([topic]) => can_ask_next.some((next) => next.includes(topic)))
      .map(([, text]) => text),
  });
}

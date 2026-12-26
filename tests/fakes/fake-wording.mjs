// Stands in for Sarvam when it words an answer. It answers in English, or in Tamil for a question
// about medicines in Tamil letters, so both ways can be seen without paying.

/** @param {{ question: string, plain_answer: string, blanks: object, must_use: string[], can_ask_next: string[] }} input */
export function createFakeWording({ question, plain_answer: plainAnswer, blanks, can_ask_next }) {
  const isTamil = /\p{Script=Tamil}/u.test(question) && "medicines" in blanks && "when" in blanks;

  if (isTamil) {
    return JSON.stringify({
      language: "ta",
      answer: "{person} {when} {medicines} சாப்பிடுறாங்க.",
      next_questions: ["{person} ராத்திரி என்ன மாத்திரை சாப்பிடுறாங்க?"],
    });
  }

  const nextQuestions = [
    ["Which doctor", "Which doctor prescribed it?"],
    ["at night", "What does {person} take at night?"],
  ];

  return JSON.stringify({
    language: "en",
    answer: plainAnswer,
    next_questions: nextQuestions
      .filter(([topic]) => can_ask_next.some((next) => next.includes(topic)))
      .map(([, text]) => text),
  });
}

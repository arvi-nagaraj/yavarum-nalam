// Home opens Ask with a question in the address. Anyone could make a link like that, so Ask only
// sends a question by itself when Home left a mark for it in this browser tab.

const QUESTION_KEY = "question-from-home";
const SPOKEN_KEY = "question-from-home-spoken";

export function markQuestion(question: string, wasSpoken = false) {
  try {
    sessionStorage.setItem(QUESTION_KEY, question);
    sessionStorage.setItem(SPOKEN_KEY, wasSpoken ? "yes" : "no");
  } catch {
    // Without storage, Ask puts the question in its box, and one more tap sends it.
  }
}

/** Given once for each mark, so opening the page again doesn't ask again. */
export function takeMark(question: string) {
  try {
    const isMarked = sessionStorage.getItem(QUESTION_KEY) === question;
    const wasSpoken = sessionStorage.getItem(SPOKEN_KEY) === "yes";
    sessionStorage.removeItem(QUESTION_KEY);
    sessionStorage.removeItem(SPOKEN_KEY);
    return isMarked ? { wasSpoken } : null;
  } catch {
    return null;
  }
}

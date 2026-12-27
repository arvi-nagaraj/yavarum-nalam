// Home opens Ask with a question in the address. Anyone could make a link like that, so Ask only
// sends a question by itself when Home left a mark for it in this browser tab.

const STORAGE_KEY = "question-from-home";

export function markQuestion(question: string) {
  try {
    sessionStorage.setItem(STORAGE_KEY, question);
  } catch {
    // Without storage, Ask puts the question in its box, and one more tap sends it.
  }
}

/** True once for each mark, so opening the page again doesn't ask again. */
export function takeMark(question: string) {
  try {
    const isMarked = sessionStorage.getItem(STORAGE_KEY) === question;
    sessionStorage.removeItem(STORAGE_KEY);
    return isMarked;
  } catch {
    return false;
  }
}

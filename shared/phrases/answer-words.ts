// The words our code puts into an answer, in each language it can be asked in. Sarvam words the
// sentence around them, so a time or a meal never comes from a model.

import type { TimeOfDay } from "@/shared/schemas/paper";

export const ANSWER_LANGUAGES = ["en", "ta", "kn", "hi"] as const;
export type AnswerLanguage = (typeof ANSWER_LANGUAGES)[number];

type AnswerWords = {
  times: Record<TimeOfDay, string>;
  food: Record<"before" | "after" | "with", string>;
  askDoctorAbout: (medicines: string) => string;
};

export const answerWords: Record<AnswerLanguage, AnswerWords> = {
  en: {
    times: {
      morning: "in the morning",
      noon: "at noon",
      evening: "in the evening",
      night: "at night",
      as_needed: "when needed",
    },
    food: { before: "before food", after: "after food", with: "with food" },
    askDoctorAbout: (medicines) => `Ask the doctor about ${medicines}.`,
  },
  ta: {
    times: {
      morning: "காலையில",
      noon: "மதியம்",
      evening: "சாயங்காலம்",
      night: "ராத்திரி",
      as_needed: "தேவைப்படும்போது",
    },
    food: {
      before: "சாப்பாட்டுக்கு முன்னாடி",
      after: "சாப்பாட்டுக்கு அப்புறம்",
      with: "சாப்பாட்டோட",
    },
    askDoctorAbout: (medicines) => `${medicines} பத்தி டாக்டர்கிட்ட கேளுங்க.`,
  },
  kn: {
    times: {
      morning: "ಬೆಳಿಗ್ಗೆ",
      noon: "ಮಧ್ಯಾಹ್ನ",
      evening: "ಸಂಜೆ",
      night: "ರಾತ್ರಿ",
      as_needed: "ಬೇಕಾದಾಗ",
    },
    food: { before: "ಊಟಕ್ಕೆ ಮುಂಚೆ", after: "ಊಟದ ನಂತರ", with: "ಊಟದ ಜೊತೆ" },
    askDoctorAbout: (medicines) => `${medicines} ಬಗ್ಗೆ ಡಾಕ್ಟರ್ ಹತ್ತಿರ ಕೇಳಿ.`,
  },
  hi: {
    times: {
      morning: "सुबह",
      noon: "दोपहर में",
      evening: "शाम को",
      night: "रात को",
      as_needed: "ज़रूरत पड़ने पर",
    },
    food: { before: "खाने से पहले", after: "खाने के बाद", with: "खाने के साथ" },
    askDoctorAbout: (medicines) => `${medicines} के बारे में डॉक्टर से पूछिए।`,
  },
};

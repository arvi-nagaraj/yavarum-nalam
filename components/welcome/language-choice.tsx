import { Choice } from "@/components/ui/choice";
import { LANGUAGES } from "@/shared/languages";
import { phrases } from "@/shared/phrases/en";

export function LanguageChoice({ chosen }: { chosen: (typeof LANGUAGES)[number] }) {
  return (
    <fieldset className="m-0 border-0 p-0">
      <legend className="body yn-muted mb-4 p-0">{phrases.welcome.question}</legend>
      {LANGUAGES.map((language) => (
        <Choice
          key={language}
          name="language"
          value={language}
          defaultChecked={language === chosen}
        >
          <span className="flex flex-col py-5">
            <span className="title" lang={language}>
              {phrases.languages[language].greeting}
            </span>
            <span className="small yn-muted">{phrases.languages[language].name}</span>
          </span>
        </Choice>
      ))}
    </fieldset>
  );
}

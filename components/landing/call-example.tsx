import { getPhrases } from "@/server/language/get-phrases";
import { fill } from "@/shared/phrases/fill";

/** The card that Home shows on the day of a call, with a made-up family. */
export async function CallExample() {
  const { landing, voice } = await getPhrases();

  return (
    <div className="yn-card flex w-auto! flex-col gap-3 self-stretch p-5! laptop:p-6!">
      <h3 className="fact">Appa</h3>
      <p className="body">{landing.exampleReminder}</p>
      <p className="body">
        {fill(voice.quote, { text: landing.exampleNote })}{" "}
        <span className="small yn-muted">{landing.exampleNoteFrom}</span>
      </p>
    </div>
  );
}

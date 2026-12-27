import { KolamMark } from "@/components/ui/kolam-mark";
import { Icon, type IconName } from "@/components/ui/icon";

/** For the button or link around it. Its `aria-label` must contain the word that shows. */
export const ICON_WORD_CLASSES =
  "flex min-w-(--tap-main) cursor-pointer flex-col items-center gap-1 rounded-md border-0 bg-transparent p-0 text-ink no-underline";

const QUIET = "border-control-line bg-transparent text-action";

const CIRCLES = {
  main: "border-action bg-action text-on-action",
  second: QUIET,
  /** Second on a phone, where calling comes first. A laptop can't call. */
  mainOnLaptop: `${QUIET} laptop:border-action laptop:bg-action laptop:text-on-action`,
};

type IconWordProps = {
  icon: IconName;
  word: string;
  look?: keyof typeof CIRCLES;
  isWaiting?: boolean;
};

/** A round icon with a word under it, for an action the icon alone doesn't explain. */
export function IconWord({ icon, word, look = "second", isWaiting = false }: IconWordProps) {
  return (
    <>
      <span
        className={`flex size-(--tap-main) flex-none items-center justify-center rounded-pill border ${CIRCLES[look]}`}
      >
        {isWaiting ? <KolamMark isDrawing size={28} /> : <Icon name={icon} />}
      </span>
      <span className="small">{word}</span>
    </>
  );
}

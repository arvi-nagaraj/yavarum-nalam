import { Icon } from "@/components/ui/icon";
import { ROUND_BUTTON_CLASSES } from "@/components/ui/round-button";
import { getPhrases } from "@/server/language/get-phrases";

const AUTHOR_LINKS = [
  {
    name: "LinkedIn",
    icon: "linkedin",
    href: "https://www.linkedin.com/in/aravindh-nagarajan-58b91191/",
  },
  { name: "GitHub", icon: "github", href: "https://github.com/arvi-nagaraj" },
] as const;

export async function LandingFooter() {
  const { landing } = await getPhrases();
  return (
    <footer className="border-0 border-t border-solid border-line bg-surface-raised">
      <div className="mx-auto flex max-w-page flex-col gap-6 px-5 pt-7 pb-6">
        <section lang="en" className="flex flex-col gap-2">
          <p className="body">{landing.authorText}</p>
          <div className="flex gap-4">
            {AUTHOR_LINKS.map(({ name, icon, href }) => (
              <a key={name} href={href} aria-label={name} className={ROUND_BUTTON_CLASSES.second}>
                <Icon name={icon} />
              </a>
            ))}
          </div>
        </section>
        <div className="border-0 border-t border-solid border-line pt-5">
          <p className="small yn-muted">{landing.footer}</p>
        </div>
      </div>
    </footer>
  );
}

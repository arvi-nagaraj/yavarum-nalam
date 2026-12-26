import { phrases } from "@/shared/phrases/en";

const { landing } = phrases;

const AUTHOR_LINKS = [
  { name: "LinkedIn", href: "https://www.linkedin.com/in/aravindh-nagarajan-58b91191/" },
  { name: "GitHub", href: "https://github.com/arvi-nagaraj" },
];

export function LandingFooter() {
  return (
    <footer className="border-0 border-t border-solid border-line bg-surface-raised">
      <div className="mx-auto flex max-w-page flex-col gap-6 px-5 pt-7 pb-6">
        <section className="flex flex-col gap-2">
          <h2 className="fact">{landing.authorTitle}</h2>
          <p className="body">{landing.authorText}</p>
          <div className="flex gap-6">
            {AUTHOR_LINKS.map(({ name, href }) => (
              <a key={name} href={href} className="yn-link body-strong">
                {name}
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

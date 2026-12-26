type HeaderProps = {
  title: string;
  note?: string;
};

export function Header({ title, note }: HeaderProps) {
  return (
    <header className="yn-header laptop:px-7! laptop:py-6!">
      <h1 className="title wrap-anywhere">{title}</h1>
      {note && <p className="body text-on-header-muted">{note}</p>}
    </header>
  );
}

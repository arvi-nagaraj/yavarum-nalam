export function Header({ title, label }: { title: string; label?: string }) {
  return (
    <header className="yn-header laptop:px-7! laptop:py-6!">
      {label && <p className="yn-sub body">{label}</p>}
      <h1 className="title">{title}</h1>
    </header>
  );
}

export function Header({ title }: { title: string }) {
  return (
    <header className="yn-header laptop:px-7! laptop:py-6!">
      <h1 className="title wrap-anywhere">{title}</h1>
    </header>
  );
}

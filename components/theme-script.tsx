// Runs before the page paints, so nobody sees a flash of the wrong theme.
// High contrast wins when a phone asks for both.
const SET_THEME = `(() => {
  const contrast = matchMedia("(prefers-contrast: more)");
  const dark = matchMedia("(prefers-color-scheme: dark)");
  const setTheme = () => {
    document.documentElement.dataset.theme = contrast.matches ? "contrast" : dark.matches ? "dark" : "light";
  };
  setTheme();
  contrast.addEventListener("change", setTheme);
  dark.addEventListener("change", setTheme);
})()`;

export function ThemeScript() {
  return <script dangerouslySetInnerHTML={{ __html: SET_THEME }} />;
}

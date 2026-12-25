# Yavarum Nalam design system

Yavarum Nalam means “everyone is well”. It helps a family call each other more, and always know what a parent takes. The people using it range from a daughter in a hurry to a father of seventy, so every choice here favours large, plain and calm.

## Four rules

1. **One thing to do on each screen.** One main `Button`, everything else quieter.
2. **People speak in serif, papers speak in sans.** Names, questions and what someone said use `voice`, `title` or `display`. Medicine names, strengths and readings use `fact`.
3. **Turmeric means talk.** `ask` belongs to the microphone, plus the thin line under the open profile tab.
4. **Never judge a health value.** No red, no green, no arrows, no “high”. Show the value, its date and who it came from.

## How it speaks

Write as a calm family member would. Short sentences, everyday words, and the names people use at home: Paati, Appa.

| Write | Not |
|---|---|
| Five days since you heard Paati’s voice | Reminder: call overdue |
| I don’t have that yet | No results found |
| Not on the latest prescription. Ask Dr. Kumar. | Medication discontinued |
| Save for Paati | Submit |
| Is this right? | Verify extracted data |

Use “you” for the reader and “we” for the app. No emoji and no exclamation marks. Never scold someone for not calling.

## Colour

- Page ground is `surface`; text is `ink`, with `ink-muted` for dates and sources.
- The top of a main screen is `header` with `on-header` text. Listening and language choice fill the whole screen with it.
- Buttons and links are `action`. Fields and secondary buttons are outlined in `control-line`.
- `caution` means “please check this”, always with words that say what to do. It is also how the app reports that something failed.
- Use the named roles in a design, not the `neem-` and `turmeric-` steps. Only the roles change between themes.

Three themes: **Light** is the default. **Dark** follows the phone’s dark setting. **High contrast** follows the phone’s increased contrast setting and wins over Dark. It is for weak eyesight, with darker lines around everything that can be tapped. There is no theme switch inside the app.

## Type

- Tiro for voice, Hind Madurai for reading. Tiro has one weight, so never make it bold; use size instead.
- Tiro Kannada, Tiro Devanagari Hindi, Anek Kannada and Hind fill in Kannada and Hindi. All are free Google Fonts.
- Reading text is `body`, 18px. `small` at 16px is only for dates, sources and help. `nav` is only for the tab bar.
- Tamil, Kannada and Hindi run longer and taller than English. Let lines wrap, never cut them off, and set line height to at least 1.4 for headings in those scripts.
- Medicine names stay in English in every language, to match the packet.

## Space, corners and lines

- Phone screens have `space-5` margins at the sides. Separate rows with a `line`, not with cards or shadows.
- If it has `radius-pill`, it can be tapped. Fields use `radius-md`, notes `radius-sm`, the photo tile `radius-lg`.
- No shadows. Lines and the green header do the separating.

## Touch, keyboard and movement

- Anything tapped is at least `tap-min` high; main buttons are `tap-main`.
- Keyboard focus is a solid 3px ring in `focus`, or `focus-on-header` on green.
- Movement is short, 200 milliseconds or less, and only shows what changed. The sound bars move while listening. With Reduce Motion on, nothing moves.

## On a laptop

The tab bar becomes the `SideNav` on the left, with Ask first. Text columns stop at `read-width`, and a list sits beside its details. Headings may use `hero` on the landing page only.

## Waiting, empty and trouble

Every screen has all three, using `Message`. While someone speaks, show the moving sound bars, not their words. Their words appear above the answer once they tap done.

## Icons and kolam

Icons are simple rounded outlines on a 24px grid, 1.8px thick, always with a word beside or under them. The set is Home, Ask, Family, Phone, Visits and Medicines.

The kolam is the only decoration: unbroken looping lines, with small white tablets for dots. See `Kolam` for where it goes.

## Building with it

- `tokens.json` is the source of every value. In the app, `npm run tokens` builds the style files in `styles/` from it. The `tokens.css` and `components.css` here are for the drawings.
- Component classes start with `yn-`. `components/<Name>.md` says when to use each one, and `components/<Name>.html` shows its markup.
- Set text with the type style’s class, such as `class="yn-btn body-strong"`.
- Set `data-theme` on the page, or on any one part of it, to `light`, `dark` or `contrast`.
- The final screens in `screens/` are the layout to follow. This system decides how everything looks. If the two differ, this system wins.
- Never write a colour, size or corner by hand. If a token is missing, add it here first.

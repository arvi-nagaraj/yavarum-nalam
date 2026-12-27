import type { CSSProperties } from "react";

const DOT_SPACING = 84;
const DOT_ROWS = [-3, -2, -1, 0, 1, 2, 3];
const LOOP_TURNS = [0, 90, 180, 270];

const OUTER_LINE =
  "M26.9 -252.0C26.9 -232.6 13.8 -223.8 0.0 -210.0C-16.4 -193.6 -25.6 -184.4 -42.0 -168.0C-58.4 -151.6 -67.6 -142.4 -84.0 -126.0C-100.4 -109.6 -109.6 -100.4 -126.0 -84.0C-142.4 -67.6 -151.6 -58.4 -168.0 -42.0C-184.4 -25.6 -193.6 -16.4 -210.0 0.0C-223.8 13.8 -232.6 26.9 -252.0 26.9C-266.8 26.9 -278.9 14.8 -278.9 0.0C-278.9 -14.8 -266.8 -26.9 -252.0 -26.9C-232.6 -26.9 -223.8 -13.8 -210.0 0.0C-193.6 16.4 -184.4 25.6 -168.0 42.0C-151.6 58.4 -142.4 67.6 -126.0 84.0C-109.6 100.4 -100.4 109.6 -84.0 126.0C-67.6 142.4 -58.4 151.6 -42.0 168.0C-25.6 184.4 -16.4 193.6 0.0 210.0C13.8 223.8 26.9 232.6 26.9 252.0C26.9 266.8 14.8 278.9 0.0 278.9C-14.8 278.9 -26.9 266.8 -26.9 252.0C-26.9 232.6 -13.8 223.8 0.0 210.0C16.4 193.6 25.6 184.4 42.0 168.0C58.4 151.6 67.6 142.4 84.0 126.0C100.4 109.6 109.6 100.4 126.0 84.0C142.4 67.6 151.6 58.4 168.0 42.0C184.4 25.6 193.6 16.4 210.0 0.0C223.8 -13.8 232.6 -26.9 252.0 -26.9C266.8 -26.9 278.9 -14.8 278.9 0.0C278.9 14.8 266.8 26.9 252.0 26.9C232.6 26.9 223.8 13.8 210.0 0.0C193.6 -16.4 184.4 -25.6 168.0 -42.0C151.6 -58.4 142.4 -67.6 126.0 -84.0C109.6 -100.4 100.4 -109.6 84.0 -126.0C67.6 -142.4 58.4 -151.6 42.0 -168.0C25.6 -184.4 16.4 -193.6 0.0 -210.0C-13.8 -223.8 -26.9 -232.6 -26.9 -252.0C-26.9 -266.8 -14.8 -278.9 0.0 -278.9C14.8 -278.9 26.9 -266.8 26.9 -252.0Z";
const LOOP_LINE =
  "M-84.0 -126.0C-97.8 -139.8 -110.9 -148.6 -110.9 -168.0C-110.9 -182.8 -98.8 -194.9 -84.0 -194.9C-64.6 -194.9 -55.8 -181.8 -42.0 -168.0C-25.6 -151.6 -16.4 -142.4 0.0 -126.0C16.4 -109.6 25.6 -100.4 42.0 -84.0C58.4 -67.6 67.6 -58.4 84.0 -42.0C100.4 -25.6 109.6 -16.4 126.0 0.0C142.4 16.4 151.6 25.6 168.0 42.0C181.8 55.8 194.9 64.6 194.9 84.0C194.9 98.8 182.8 110.9 168.0 110.9C148.6 110.9 139.8 97.8 126.0 84.0C109.6 67.6 100.4 58.4 84.0 42.0C67.6 25.6 58.4 16.4 42.0 0.0C25.6 -16.4 16.4 -25.6 0.0 -42.0C-16.4 -58.4 -25.6 -67.6 -42.0 -84.0C-58.4 -100.4 -67.6 -109.6 -84.0 -126.0Z";

const tablets = DOT_ROWS.flatMap((row) =>
  DOT_ROWS.filter((column) => Math.abs(row) + Math.abs(column) <= 3).map((column) => ({
    horizontal: column * DOT_SPACING,
    vertical: row * DOT_SPACING,
    // Turns each tablet a little differently, as in the drawing.
    turn: column * 37 + row * 61,
    stepsFromCentre: Math.abs(row) + Math.abs(column),
  })),
);

type KolamProps = { className?: string; onClick?: () => void };

/** The large kolam sits on the green header, so its tablets are scored in the header colour. */
export function Kolam({ className, onClick }: KolamProps) {
  return (
    <svg aria-hidden="true" viewBox="-297 -297 594 594" className={className} onClick={onClick}>
      <g fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinejoin="round">
        {/* A length of 100 lets the CSS draw each line in per cent. */}
        <path d={OUTER_LINE} pathLength={100} />
        {LOOP_TURNS.map((turn) => (
          <path key={turn} d={LOOP_LINE} pathLength={100} transform={`rotate(${turn})`} />
        ))}
      </g>
      {tablets.map(({ horizontal, vertical, turn, stepsFromCentre }) => (
        <g
          key={`${horizontal} ${vertical}`}
          transform={`translate(${horizontal} ${vertical}) rotate(${turn})`}
          // The large kolam on the landing page starts from its centre.
          style={{ "--steps": stepsFromCentre } as CSSProperties}
        >
          <circle r="8.4" fill="currentColor" />
          <path d="M0 -5.2V5.2" stroke="var(--header)" strokeWidth="1.1" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
}

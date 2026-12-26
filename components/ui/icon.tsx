const ICON_PATHS = {
  stop: "M7 7h10v10H7z",
  home: "M4 11.500L12 4l8 7.500V20h-5.500v-5.500h-5V20H4z",
  ask: "M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM5.500 11.500a6.500 6.500 0 0013 0M12 18v3",
  family:
    "M12.500 8.500a3.500 3.500 0 01-7 0 3.500 3.500 0 017 0zM3 20c0-3.800 2.700-5.800 6-5.800s6 2 6 5.800M15.500 5.300a3.500 3.500 0 010 6.400M17.500 14.800c2.200.8 3.500 2.500 3.500 5.200",
};

export type IconName = keyof typeof ICON_PATHS;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={ICON_PATHS[name]} />
    </svg>
  );
}

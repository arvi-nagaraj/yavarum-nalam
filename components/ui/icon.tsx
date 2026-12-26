const ICON_PATHS = {
  stop: "M7 7h10v10H7z",
  back: "M15 5l-7 7 7 7",
  open: "M9 5l7 7-7 7",
  call: "M6.500 3.500h3l1.500 4.500-2 1.500a12 12 0 005.500 5.500l1.500-2 4.500 1.500v3a2 2 0 01-2.200 2A17 17 0 014.500 5.700a2 2 0 012-2.200z",
  home: "M4 11.500L12 4l8 7.500V20h-5.500v-5.500h-5V20H4z",
  ask: "M12 3a3 3 0 013 3v5a3 3 0 01-6 0V6a3 3 0 013-3zM5.500 11.500a6.500 6.500 0 0013 0M12 18v3",
  listen:
    "M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 010 6M18 6.500a7.500 7.500 0 010 11",
  done: "M5 12.500l4.500 4.500L19 7.500",
  later: "M21 12a9 9 0 01-18 0 9 9 0 0118 0zM12 7v5l3.500 2",
  calendar: "M5 6h14v14H5zM5 10.500h14M9 3.500V7M15 3.500V7",
  change: "M4.500 19.500l1-4L16 5l3 3L8.500 18.500z",
  info: "M21 12a9 9 0 01-18 0 9 9 0 0118 0zM12 11v5.500M12 7.500v.1",
  settings:
    "M4 8h7M17 8h3M4 16h3M13 16h7M17 8a3 3 0 01-6 0 3 3 0 016 0zM13 16a3 3 0 01-6 0 3 3 0 016 0z",
  firstAid: "M4 8h16v11H4zM9 8V5h6v3M12 10.500v6M9 13.500h6",
  camera: "M4 8h4l1.500-2.500h5L16 8h4v11H4zM15.500 13a3.500 3.500 0 01-7 0 3.500 3.500 0 017 0z",
  file: "M6 3.500h8l4 4v13H6zM14 3.500v4h4",
  keyboard: "M3 6.500h18v11H3zM7 10.500v.1M10.300 10.500v.1M13.700 10.500v.1M17 10.500v.1M8 14h8",
  send: "M12 19.500v-15M5.500 11L12 4.500l6.500 6.500",
  copy: "M8.500 8.500h11v11h-11zM5.500 15.500h-1v-11h11v1",
  share: "M12 15V3.500M8 7.500l4-4 4 4M6 11.500H4.500v9h15v-9H18",
  addPerson:
    "M13 8.500a3.500 3.500 0 01-7 0 3.500 3.500 0 017 0zM3.500 20c0-3.800 2.700-5.800 6-5.800s6 2 6 5.800M18.500 8v6M15.500 11h6",
  skip: "M5 5l9 7-9 7zM18 5v14",
  replay: "M5 4.500V9.500h5M5.500 9.500A7.500 7.500 0 114.500 13",
  family:
    "M12.500 8.500a3.500 3.500 0 01-7 0 3.500 3.500 0 017 0zM3 20c0-3.800 2.700-5.800 6-5.800s6 2 6 5.800M15.500 5.300a3.500 3.500 0 010 6.400M17.500 14.800c2.200.8 3.500 2.500 3.500 5.200",
};

export type IconName = keyof typeof ICON_PATHS;

export function Icon({ name, size = 24 }: { name: IconName; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      // Long words beside an icon must not squeeze it.
      className="flex-none"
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

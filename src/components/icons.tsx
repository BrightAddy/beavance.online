const paths = {
  menu: "M4 7h16M4 12h16M4 17h16",
  close: "M6 6l12 12M18 6 6 18",
  home: "M3.500 10.500 12 3.500l8.500 7V20a.5.5 0 0 1-.5.5h-5.500v-6h-5v6H4a.5.5 0 0 1-.5-.5z",
  stores: "M4 9.500 5.500 4h13L20 9.500M4 9.500a2.700 2.700 0 0 0 5.300 0 2.700 2.700 0 0 0 5.400 0 2.700 2.700 0 0 0 5.300 0M5.500 12.500v8h13v-8",
  search: "M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13ZM15.500 15.500 20.500 20.500",
  cart: "M5.500 8.500h13l1 12h-15zM8.500 11V7a3.500 3.500 0 0 1 7 0v4",
  sell: "M12 5v14M5 12h14",
  orders: "M6 3.500h12v17l-3-2-3 2-3-2-3 2zM9 8.500h6M9 12.500h6",
  add: "M5 5h1.800l2 10.500h9L19.500 9M9.500 19.500h.01M17 19.500h.01M14 4v6M11 7h6",
  check: "M5 12.500 10 17.500 19.500 7",
  pin: "M12 21s6.500-6 6.500-11a6.500 6.500 0 0 0-13 0c0 5 6.500 11 6.500 11ZM12 12.200a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400Z",
  live: "M4 7.500h10.500v9H4zM14.500 11l5.500-3v8l-5.500-3",
  tag: "M4 4.500h7.500l8.500 8.500-7 7L4.500 11.500zM8.200 8.200h.01",
  categories: "M4.500 4.500h6v6h-6zM13.500 4.500h6v6h-6zM4.500 13.500h6v6h-6zM13.500 13.500h6v6h-6z",
  trash: "M4.500 7h15M9.500 7V4.500h5V7M6.500 7l.8 12.500h9.400L17.500 7M10.200 10.500v5.500M13.800 10.500v5.500",
  star: "M12 4l2.400 5.100 5.600.7-4.100 3.800 1.100 5.500L12 16.400l-5 2.700 1.100-5.500L4 9.800l5.600-.7z",
  up: "M6 14.500 12 8.500l6 6",
  down: "M6 9.500 12 15.500l6-6",
  left: "M14.500 5.500 8 12l6.500 6.500",
  right: "M9.500 5.500 16 12l-6.500 6.500",
};

export type IconName = keyof typeof paths;

export function Icon({ name, className = "size-6" }: { name: IconName; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.750"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}

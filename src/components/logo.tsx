export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <svg viewBox="0 0 48 48" className="size-9" aria-hidden="true">
        <rect width="48" height="48" rx="11" className={inverted ? "fill-white" : "fill-pine"} />
        <path
          className={inverted ? "fill-pine" : "fill-white"}
          fillRule="evenodd"
          d="M13 9h13.500c6 0 9.500 3.200 9.500 8 0 2.700-1.200 4.800-3.200 6.100 2.900 1.300 4.700 3.900 4.700 7.300 0 5.300-4 8.600-10.300 8.600H13V9Zm6.500 5.600v6h6c2.300 0 3.700-1.100 3.700-3s-1.400-3-3.700-3h-6Z"
        />
        <path
          className="fill-marigold stroke-marigold"
          strokeWidth="1.500"
          strokeLinejoin="round"
          d="m20.500 26 8.500 4.500-8.500 4.500z"
        />
      </svg>
      <span className="text-xl font-semibold tracking-tight">Beavance</span>
    </span>
  );
}

/** A lowercase b whose bowl is a live ring with a red dot. */
export function LogoMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 48" className={className} aria-hidden="true">
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M2 2h8v13.400A17 17 0 1 1 2 29.500V2Zm17 18.500a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z"
      />
      <circle cx="19" cy="29.500" r="4.500" className="fill-[var(--dot,var(--color-live))]" />
    </svg>
  );
}

/** The mark stands in for the first letter of the name. */
export function Logo() {
  return (
    <span className="inline-flex items-end">
      <LogoMark className="h-[1.875rem] w-auto" />
      <span className="font-display -ml-0.5 text-[2rem] font-bold leading-[0.780] tracking-[-0.04em]">eavance</span>
    </span>
  );
}

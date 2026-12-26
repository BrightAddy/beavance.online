import { Icon } from "./icons";

type Props = { value: number; onChange: (value: number) => void; label: string; className?: string };

export function QuantitySelect({ value, onChange, label, className = "" }: Props) {
  // A cart can already hold more than ten.
  const most = Math.max(10, value);

  return (
    <span className={`relative inline-flex h-11 items-center rounded-md border border-line bg-white hover:border-ink has-focus-visible:outline-3 has-focus-visible:outline-palm ${className}`}>
      <select
        aria-label={label}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="size-full cursor-pointer appearance-none bg-transparent pl-3 pr-9 text-base font-medium outline-none"
      >
        {Array.from({ length: most }, (_, index) => (
          <option key={index} value={index + 1}>
            {index + 1}
          </option>
        ))}
      </select>
      <Icon name="down" className="pointer-events-none absolute right-2.5 size-4" />
    </span>
  );
}

import { Icon, type IconName } from "./icons";

type Props = { label: string; icon?: IconName; value: string; onChange: (value: string) => void; children: React.ReactNode };

/** A rounded picker that opens the phone's own list. */
export function PillSelect({ label, icon, value, onChange, children }: Props) {
  return (
    <label className="relative flex h-11 shrink-0 items-center rounded-full border border-line bg-white text-ink hover:border-ink has-focus-visible:outline-3 has-focus-visible:outline-palm">
      {icon && <Icon name={icon} className="pointer-events-none absolute left-3 size-5" />}
      <span className="sr-only">{label}</span>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={`h-full cursor-pointer appearance-none rounded-full bg-transparent pr-9 text-base font-medium outline-none ${icon ? "pl-9" : "pl-4"}`}
      >
        {children}
      </select>
      <Icon name="down" className="pointer-events-none absolute right-3 size-4" />
    </label>
  );
}

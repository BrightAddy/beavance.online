import { useId } from "react";

export const input =
  "h-13 w-full rounded-md border border-line bg-white px-4 text-base placeholder:text-muted hover:border-ink focus-visible:border-palm aria-invalid:border-alert";

/** A label, its box and a line of help. The box is given the ids it needs. */
export function Field({
  label,
  help,
  children,
}: {
  label: string;
  help?: React.ReactNode;
  children: (props: { id: string; "aria-describedby"?: string }) => React.ReactNode;
}) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block font-medium">
        {label}
      </label>
      {children({ id, "aria-describedby": help ? `${id}-help` : undefined })}
      {help && (
        <p id={`${id}-help`} className="mt-1.5 text-sm text-muted">
          {help}
        </p>
      )}
    </div>
  );
}

/** A few choices side by side, one of which is on. */
export function Choices<Value extends string>({
  label,
  values,
  value,
  onChange,
}: {
  label: string;
  values: readonly Value[];
  value: Value | "";
  onChange: (value: Value) => void;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 font-medium">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {values.map((option) => (
          <label
            key={option}
            className="flex h-12 cursor-pointer items-center rounded-full border border-line px-5 font-medium hover:border-ink has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-palm"
          >
            <input type="radio" name={name} required checked={value === option} onChange={() => onChange(option)} className="sr-only" />
            {option}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function ErrorLine({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="font-medium text-alert empty:hidden">
      {children}
    </p>
  );
}

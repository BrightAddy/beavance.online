"use client";

import { Icon } from "@/components/icons";
import { Choices, input } from "./fields";

export type StockLine = { key: string; option: string; quantity: number; /** What was saved when the form opened. */ was?: number };

export const newLine = (option = "", quantity = 1): StockLine => ({ key: crypto.randomUUID(), option, quantity });

const kinds = ["One kind only", "Sizes", "Colours"] as const;
const labels: Record<(typeof kinds)[number], string> = { "One kind only": "", Sizes: "Size", Colours: "Colour" };

type Props = { label: string; lines: StockLine[]; onChange: (label: string, lines: StockLine[]) => void };

/** Asks how many there are, of each size or colour if the item has them. */
export function StockEditor({ label, lines, onChange }: Props) {
  const kind = kinds.find((name) => labels[name] === label) ?? "One kind only";
  const change = (key: string, update: Partial<StockLine>) =>
    onChange(
      label,
      lines.map((line) => (line.key === key ? { ...line, ...update } : line)),
    );

  return (
    <div className="space-y-4">
      <Choices
        label="Does it come in sizes or colours?"
        values={kinds}
        value={kind}
        onChange={(next) => {
          // Going between sizes and colours keeps what was typed.
          const starting = label === "" || labels[next] === "";
          onChange(labels[next], starting ? [newLine()] : lines);
        }}
      />
      <div>
        <p className="mb-1.5 font-medium">How many do you have?</p>
        <ul className="space-y-2">
          {lines.map((line, index) => (
            <li key={line.key} className="flex items-center gap-2">
              {label && (
                <input
                  required
                  maxLength={20}
                  aria-label={`${label} ${index + 1}`}
                  placeholder={label === "Size" ? "Such as 42 or M" : "Such as Black"}
                  value={line.option}
                  onChange={(event) => change(line.key, { option: event.target.value })}
                  className={`${input} min-w-0 flex-1`}
                />
              )}
              <Stepper
                label={line.option ? `How many in ${line.option}` : "How many"}
                value={line.quantity}
                onChange={(quantity) => change(line.key, { quantity })}
              />
              {label && lines.length > 1 && (
                <button
                  type="button"
                  aria-label={`Remove ${line.option || label.toLowerCase()}`}
                  onClick={() =>
                    onChange(
                      label,
                      lines.filter((other) => other !== line),
                    )
                  }
                  className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-md text-muted hover:bg-mist hover:text-ink"
                >
                  <Icon name="trash" className="size-5" />
                </button>
              )}
            </li>
          ))}
        </ul>
        {label && lines.length < 30 && (
          <button
            type="button"
            onClick={() => onChange(label, [...lines, newLine()])}
            className="mt-1 flex h-12 cursor-pointer items-center gap-1.5 font-semibold text-palm"
          >
            <Icon name="sell" className="size-5" />
            Add another {label.toLowerCase()}
          </button>
        )}
      </div>
    </div>
  );
}

function Stepper({ label, value, onChange }: { label: string; value: number; onChange: (value: number) => void }) {
  const set = (next: number) => onChange(Math.min(9999, Math.max(0, next)));
  const button = "grid h-full w-12 cursor-pointer place-items-center text-2xl hover:bg-mist disabled:cursor-default disabled:text-line";

  return (
    <span className="flex h-13 shrink-0 items-center overflow-hidden rounded-md border border-line has-[input:focus-visible]:border-palm has-[input:focus-visible]:outline-3 has-[input:focus-visible]:outline-palm">
      <button type="button" aria-label="One less" disabled={value === 0} onClick={() => set(value - 1)} className={button}>
        −
      </button>
      <input
        inputMode="numeric"
        aria-label={label}
        value={value}
        onFocus={(event) => event.target.select()}
        onChange={(event) => set(Number(event.target.value.replace(/\D/g, "")))}
        className="h-full w-12 bg-transparent text-center text-lg font-semibold outline-none!"
      />
      <button type="button" aria-label="One more" onClick={() => set(value + 1)} className={button}>
        +
      </button>
    </span>
  );
}

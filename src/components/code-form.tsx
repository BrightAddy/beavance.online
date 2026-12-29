"use client";

import { useState } from "react";
import type { CodeAnswer } from "@/lib/order";
import { ErrorLine, Field, input } from "./desk/fields";

/** Where the rider or seller types the shopper's delivery code. */
export function CodeForm({ locked, onTry, onDone }: { locked: boolean; onTry: (code: string) => Promise<CodeAnswer>; onDone: () => void }) {
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function check() {
    setBusy(true);
    setError("");
    try {
      const answer = await onTry(code);
      if (answer.result === "wrong") {
        setError(`That code is wrong. ${answer.left} ${answer.left === 1 ? "try" : "tries"} left.`);
        setCode("");
      } else {
        onDone();
      }
    } catch {
      setError("That did not go through. Check your connection and try again.");
    }
    setBusy(false);
  }

  if (locked) {
    return (
      <div className="rounded-lg border-2 border-alert p-4">
        <p className="font-semibold">Too many wrong codes</p>
        <p className="mt-1 text-muted">Ask the shopper to open their order and tap “Make a new code”. Keep the package until it works.</p>
        <button type="button" onClick={onDone} className="button mt-3">
          They have a new code
        </button>
      </div>
    );
  }
  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        check();
      }}
    >
      <Field label="Delivery code" help="The shopper checks the package, then tells you the 4 numbers.">
        {(props) => (
          <input
            {...props}
            required
            inputMode="numeric"
            autoComplete="off"
            pattern="\d{4}"
            title="4 numbers"
            maxLength={4}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            className={`${input} h-16 text-center text-3xl font-semibold tracking-[0.3em]`}
          />
        )}
      </Field>
      <ErrorLine>{error}</ErrorLine>
      <button type="submit" disabled={busy || code.length < 4} className="button h-14 w-full text-lg disabled:opacity-60">
        {busy ? "Checking" : "Confirm delivery"}
      </button>
    </form>
  );
}

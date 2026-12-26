"use client";

import { useState } from "react";
import { ask, database, explain } from "@/lib/seller/database";
import { ghanaPhone, readablePhone } from "@/lib/seller/phone";
import { ErrorLine, Field, input } from "./fields";

/** Signs someone in with a code sent to their phone. A new number gets an account the same way. */
export function SignIn() {
  const [typed, setTyped] = useState("");
  /** The number the code went to. */
  const [phone, setPhone] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (problem) {
      setError(explain(problem));
    } finally {
      setBusy(false);
    }
  }

  const send = (to: string) =>
    run(async () => {
      await ask(database.auth.signInWithOtp({ phone: to }));
      setPhone(to);
    });

  if (!phone) {
    return (
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          const number = ghanaPhone(typed);
          if (number) send(number);
          else setError("Check the number. It should look like 024 123 4567.");
        }}
      >
        <Field label="Your phone number" help="We text you a code, so there is no password to remember.">
          {(props) => (
            <input
              {...props}
              type="tel"
              autoComplete="tel"
              required
              placeholder="024 123 4567"
              value={typed}
              onChange={(event) => setTyped(event.target.value)}
              className={input}
            />
          )}
        </Field>
        <ErrorLine>{error}</ErrorLine>
        <button type="submit" disabled={busy} className="button h-14 w-full text-lg disabled:opacity-60">
          {busy ? "Sending" : "Send my code"}
        </button>
      </form>
    );
  }

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        run(() => ask(database.auth.verifyOtp({ phone, token: code.trim(), type: "sms" })));
      }}
    >
      <Field label="Your code" help={`Sent to ${readablePhone(phone)}.`}>
        {(props) => (
          <input
            {...props}
            autoFocus
            inputMode="numeric"
            autoComplete="one-time-code"
            required
            maxLength={6}
            value={code}
            onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
            className={`${input} text-2xl font-semibold tracking-[0.3em]`}
          />
        )}
      </Field>
      <ErrorLine>{error}</ErrorLine>
      <button type="submit" disabled={busy || code.length < 6} className="button h-14 w-full text-lg disabled:opacity-60">
        {busy ? "Checking" : "Continue"}
      </button>
      <div className="flex justify-between">
        <button type="button" disabled={busy} onClick={() => send(phone)} className="h-11 cursor-pointer font-medium underline underline-offset-4">
          Send a new code
        </button>
        <button
          type="button"
          onClick={() => {
            setPhone(null);
            setCode("");
            setError("");
          }}
          className="h-11 cursor-pointer font-medium underline underline-offset-4"
        >
          Change number
        </button>
      </div>
    </form>
  );
}

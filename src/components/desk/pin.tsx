"use client";

import { useCallback, useEffect, useState } from "react";
import { ask, checkPin, database, explain, Problem, type PinAnswer } from "@/lib/seller/database";
import { ErrorLine, Field, input } from "./fields";
import { Loading, LoadFailed } from "./states";

/** A box for a 6-number PIN. The numbers stay hidden while typing. */
export function PinField({
  label,
  help,
  value,
  onChange,
  fresh = false,
  autoFocus,
}: {
  label: string;
  help?: string;
  value: string;
  onChange: (pin: string) => void;
  /** Set for a PIN being made, so the browser does not fill in the old one. */
  fresh?: boolean;
  autoFocus?: boolean;
}) {
  return (
    <Field label={label} help={help}>
      {(props) => (
        <input
          {...props}
          type="password"
          inputMode="numeric"
          autoComplete={fresh ? "new-password" : "current-password"}
          autoFocus={autoFocus}
          required
          minLength={6}
          maxLength={6}
          value={value}
          onChange={(event) => onChange(event.target.value.replace(/\D/g, ""))}
          className={`${input} text-2xl font-semibold tracking-[0.3em]`}
        />
      )}
    </Field>
  );
}

/** Shows its pages once this sign-in has given the PIN. Someone without a PIN makes one first. */
export function PinGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<"none" | "needed" | "ok">();
  const [failed, setFailed] = useState("");
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      ask(database.rpc("pin_state")).then(
        (found) => {
          setState(found);
          setFailed("");
        },
        (problem) => setFailed(explain(problem)),
      ),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  if (state === "ok") return children;
  if (failed) return <LoadFailed message={failed} onRetry={load} />;
  if (!state) return <Loading />;
  const making = state === "none";

  async function submit() {
    setBusy(true);
    setError("");
    try {
      if (making) {
        if (pin !== again) throw new Problem("The two PINs are not the same.");
        await ask(database.rpc("set_pin", { new_pin: pin }));
      } else {
        checkPin((await ask(database.rpc("enter_pin", { pin }))) as PinAnswer);
      }
      setState("ok");
    } catch (problem) {
      setError(explain(problem));
      if (!making) setPin("");
    }
    setBusy(false);
  }

  return (
    <div className="mx-auto max-w-md py-12">
      <h1 className="heading">{making ? "Make a secret PIN" : "Enter your PIN"}</h1>
      <p className="mb-6 mt-2 text-muted">
        {making
          ? "We ask for it when you sign in, so nobody can open your store with only your phone number. Never tell it to anyone. Beavance will never ask you for it."
          : "It keeps your store and your money safe."}
      </p>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <PinField label={making ? "Choose 6 numbers" : "Your 6-number PIN"} value={pin} onChange={setPin} fresh={making} autoFocus />
        {making && <PinField label="Type it again" value={again} onChange={setAgain} fresh />}
        <ErrorLine>{error}</ErrorLine>
        <button type="submit" disabled={busy || pin.length < 6} className="button h-14 w-full text-lg disabled:opacity-60">
          {busy ? "Checking" : making ? "Save my PIN" : "Continue"}
        </button>
      </form>
      {!making && <p className="mt-5 text-muted">Forgot it? Contact Beavance. We check that it is you, then you make a new one.</p>}
      <button
        type="button"
        onClick={() => database.auth.signOut({ scope: "local" })}
        className="mt-4 h-11 cursor-pointer font-medium text-muted underline underline-offset-4"
      >
        Sign out
      </button>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { ErrorLine, Field, input } from "@/components/desk/fields";
import { Loading, LoadFailed } from "@/components/desk/states";
import { readablePhone } from "@/lib/phone";
import { ask, database, explain, Problem, type PasswordAnswer } from "@/lib/seller/database";

const quiet = "h-11 cursor-pointer font-medium underline underline-offset-4";

/** none: they have yet to choose a password. needed: this phone has to give it. ok: logged in. */
type State = "none" | "needed" | "ok";

/** Asks a shopper whose phone has had a code for their password, and lets them log out again. */
export function AccountDoor({ phone, onChange }: { phone: string; onChange: () => Promise<unknown> }) {
  const [state, setState] = useState<State>();
  const [failed, setFailed] = useState("");
  /** Set while replacing a password they forgot. */
  const [forgot, setForgot] = useState(false);
  const [password, setPassword] = useState("");
  const [shown, setShown] = useState(false);
  /** Why a code is on its way: the last one is too old, or they forgot their password. */
  const [codeFor, setCodeFor] = useState<"log in" | "reset" | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(
    () =>
      ask(database.rpc("password_state")).then(
        (found) => {
          setState((found as { state: State }).state);
          setFailed("");
        },
        (problem) => setFailed(explain(problem)),
      ),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  if (failed) return <LoadFailed message={failed} onRetry={load} />;
  if (!state) return <Loading />;

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await work();
    } catch (problem) {
      setError(explain(problem));
    }
    setBusy(false);
  }

  if (state === "ok") {
    return (
      <>
        <p className="flex flex-wrap items-center justify-between gap-x-4">
          <span>Logged in with {readablePhone(phone)}</span>
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              run(async () => {
                await ask(database.rpc("log_out"));
                setState("needed");
                // Someone who came in with a seller's PIN may have no password yet.
                await load();
                await onChange();
              })
            }
            className={quiet}
          >
            Log out
          </button>
        </p>
        <ErrorLine>{error}</ErrorLine>
      </>
    );
  }

  const choosing = state === "none" || forgot;

  async function finish() {
    setState("ok");
    setForgot(false);
    setPassword("");
    await onChange();
  }

  async function sendCode(reason: "log in" | "reset") {
    await ask(database.auth.signInWithOtp({ phone }));
    setCodeFor(reason);
  }

  async function givePassword() {
    const answer = (await ask(database.rpc("enter_password", { password }))) as PasswordAnswer;
    if (answer === "wrong") throw new Problem("That password is wrong.");
    if (answer === "locked") throw new Problem("Too many wrong tries. Wait an hour, or choose a new password with “Forgot password”.");
    if (answer === "code_needed") await sendCode("log in");
    else await finish();
  }

  async function submit() {
    if (codeFor) {
      await ask(database.auth.verifyOtp({ phone, token: code, type: "sms" }));
      setCodeFor(null);
      setCode("");
      if (codeFor === "log in") await givePassword();
      else setForgot(true);
    } else if (choosing) {
      await ask(database.rpc("set_password", { new_password: password }));
      await finish();
    } else {
      await givePassword();
    }
  }

  const title = codeFor ? "Enter your code" : state === "none" ? "Choose a password" : forgot ? "Choose a new password" : "Log in";

  return (
    <>
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mb-5 mt-1 text-muted">
        {codeFor
          ? `We sent a new code to ${readablePhone(phone)}. It can take a few minutes.`
          : choosing
            ? "You need it to see your orders, so nobody can open your account with only your phone number. Never tell it to anyone."
            : `Your number is ${readablePhone(phone)}.`}
      </p>
      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          run(submit);
        }}
      >
        {/* Lets the phone save the password under the right number. */}
        <input type="text" name="username" autoComplete="username" value={phone} readOnly hidden />
        {codeFor ? (
          <Field label="Your code">
            {(props) => (
              <input
                {...props}
                key="code"
                autoFocus
                required
                inputMode="numeric"
                autoComplete="one-time-code"
                maxLength={6}
                value={code}
                onChange={(event) => setCode(event.target.value.replace(/\D/g, ""))}
                className={`${input} text-2xl font-semibold tracking-[0.3em]`}
              />
            )}
          </Field>
        ) : (
          <div>
            <Field label={choosing ? "New password" : "Your password"} help={choosing ? "At least 8 letters or numbers." : undefined}>
              {(props) => (
                <input
                  {...props}
                  key={choosing ? "new" : "current"}
                  type={shown ? "text" : "password"}
                  autoComplete={choosing ? "new-password" : "current-password"}
                  autoCapitalize="none"
                  required
                  minLength={choosing ? 8 : undefined}
                  maxLength={72}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className={input}
                />
              )}
            </Field>
            <label className="mt-1 flex h-11 w-fit cursor-pointer items-center gap-2">
              <input type="checkbox" checked={shown} onChange={(event) => setShown(event.target.checked)} className="size-5 accent-palm" />
              Show password
            </label>
          </div>
        )}
        <ErrorLine>{error}</ErrorLine>
        <button type="submit" disabled={busy || (codeFor !== null && code.length < 6)} className="button h-14 w-full text-lg disabled:opacity-60">
          {busy ? "Checking" : codeFor ? "Continue" : choosing ? "Save my password" : "Log in"}
        </button>
      </form>
      <div className="mt-2 flex flex-wrap justify-between gap-x-4">
        {codeFor ? (
          <button type="button" disabled={busy} onClick={() => run(() => sendCode(codeFor))} className={quiet}>
            Send a new code
          </button>
        ) : (
          !choosing && (
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  setPassword("");
                  // No second text for someone who has only just had one.
                  const { fresh_code } = (await ask(database.rpc("password_state"))) as { fresh_code: boolean };
                  if (fresh_code) setForgot(true);
                  else await sendCode("reset");
                })
              }
              className={quiet}
            >
              Forgot password
            </button>
          )
        )}
        <button type="button" onClick={() => database.auth.signOut({ scope: "local" })} className={quiet}>
          Use another number
        </button>
      </div>
    </>
  );
}

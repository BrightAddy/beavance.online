"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ask, checkPin, database, explain, Problem, uploadCard, type Payout, type PinAnswer } from "@/lib/seller/database";
import { ghanaPhone, readablePhone } from "@/lib/phone";
import { Choices, ErrorLine, Field, input } from "./fields";
import { ChangeWarning } from "./payout-notice";
import { PinField } from "./pin";
import { useSeller } from "./seller-context";
import { Loading, LoadFailed } from "./states";

const networks = ["MTN", "Telecel", "AT"] as const;
type Network = (typeof networks)[number];

const quiet = "h-11 cursor-pointer font-medium underline underline-offset-4";
const panel = "mt-3 rounded-lg border border-line p-4 md:p-5";

export function PayoutPage() {
  const [payout, setPayout] = useState<Payout | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(
    () =>
      ask(database.rpc("my_payout")).then(
        (found) => {
          setPayout(found);
          setError("");
        },
        (problem) => setError(explain(problem)),
      ),
    [],
  );

  useEffect(() => {
    load();
  }, [load]);

  if (error && !payout) return <LoadFailed message={error} onRetry={load} />;
  if (!payout) return <Loading />;
  const { account, waiting, card } = payout;

  return (
    <div className="mx-auto max-w-xl py-6 md:py-10">
      <Link href="/sell" className="inline-flex h-11 items-center font-medium underline underline-offset-4">
        Back to your store
      </Link>
      <h1 className="heading mt-2">Getting paid</h1>
      <ErrorLine>{error}</ErrorLine>
      {waiting && <ChangeWarning waiting={waiting} onStopped={load} />}

      <h2 className="mt-8 text-xl font-semibold">Your mobile money</h2>
      <Account payout={payout} onSaved={load} />

      {(account || waiting) && (
        <>
          <h2 className="mt-9 text-xl font-semibold">Your Ghana Card</h2>
          {card && card.status !== "refused" ? (
            <div className={panel}>
              <p className="font-semibold">{card.status === "approved" ? "Checked" : "We are checking your card"}</p>
              <p className="mt-1">{card.name}</p>
              <p className="mt-1 text-muted">
                {card.status === "approved"
                  ? "You do not need to send it again."
                  : "You can keep selling while you wait. Payouts start once it is approved."}
              </p>
            </div>
          ) : (
            <CardForm refusedFor={card?.status === "refused" ? (card.note ?? "") : null} onSent={load} />
          )}
        </>
      )}

      <h2 className="mt-9 text-xl font-semibold">Your PIN</h2>
      <ChangePin />
    </div>
  );
}

function Account({ payout: { account, waiting, card }, onSaved }: { payout: Payout; onSaved: () => Promise<unknown> }) {
  const ownPhone = useOwnPhone();
  const [open, setOpen] = useState(false);
  const [network, setNetwork] = useState<Network | "">("");
  const [number, setNumber] = useState("");
  const [holder, setHolder] = useState("");
  const [pin, setPin] = useState("");
  /** Set once the PIN is right and a code is on its way. */
  const [codeSent, setCodeSent] = useState(false);
  const [code, setCode] = useState("");
  /** Set once the code is right, so a mistake in the form does not need another code. */
  const [proven, setProven] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  if (account && !open) {
    return (
      <div className={panel}>
        <p className="text-lg font-semibold">
          {readablePhone(account.number)} <span className="font-normal">({account.network})</span>
        </p>
        <p>{account.holder}</p>
        {card?.status === "approved" && !account.checked && <p className="mt-1 text-muted">We are checking the name on this number before we pay it.</p>}
        {!waiting && (
          <button type="button" onClick={() => setOpen(true)} className={`${quiet} mt-1`}>
            Change this number
          </button>
        )}
      </div>
    );
  }

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const to = ghanaPhone(number);
      if (!to) throw new Problem("Check the number. It should look like 024 123 4567.");
      const givePin = async () => checkPin((await ask(database.rpc("enter_pin", { pin }))) as PinAnswer);
      if (account && !proven && !codeSent) {
        await givePin();
        await ask(database.auth.signInWithOtp({ phone: ownPhone! }));
        setCodeSent(true);
      } else {
        if (codeSent) {
          await ask(database.auth.verifyOtp({ phone: ownPhone!, token: code, type: "sms" }));
          setCodeSent(false);
          setCode("");
          setProven(true);
          // The code begins a new sign-in, which needs the PIN like any other.
          await givePin();
        }
        checkPin(
          (await ask(
            database.rpc("save_payout_account", { pin, account_network: network, account_number: to, account_holder: holder }),
          )) as PinAnswer,
        );
        setOpen(false);
        setPin("");
        setProven(false);
        await onSaved();
      }
    } catch (problem) {
      // The code was right, but too long ago.
      if (/code_needed/.test((problem as Error).message)) setProven(false);
      setError(explain(problem));
    }
    setBusy(false);
  }

  return (
    <form
      className={`${panel} space-y-5`}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {account && (
        <p className="rounded-md bg-mist p-3">To keep your money safe, the new number starts after 24 hours. Until then we pay the old one.</p>
      )}
      <fieldset disabled={codeSent} className="space-y-5 disabled:opacity-60">
        <Choices label="Network" values={networks} value={network} onChange={setNetwork} />
        <Field label="Mobile money number">
          {(props) => (
            <input {...props} type="tel" required placeholder="024 123 4567" value={number} onChange={(event) => setNumber(event.target.value)} className={input} />
          )}
        </Field>
        <Field label="Name on the mobile money account" help="It must be the same as the name on your Ghana Card.">
          {(props) => (
            <input {...props} required minLength={3} maxLength={60} autoComplete="name" value={holder} onChange={(event) => setHolder(event.target.value)} className={input} />
          )}
        </Field>
        <PinField label="Your 6-number PIN" value={pin} onChange={setPin} />
      </fieldset>
      {codeSent && (
        <Field label="Your code" help={`We sent a new code to ${readablePhone(ownPhone!)}.`}>
          {(props) => (
            <input
              {...props}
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
      )}
      <ErrorLine>{error}</ErrorLine>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
        <button type="submit" disabled={busy || (Boolean(account) && !ownPhone)} className="button px-8 disabled:opacity-60">
          {busy ? "Checking" : account && !codeSent && !proven ? "Send me a code" : "Save"}
        </button>
        {account && (
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setCodeSent(false);
              setPin("");
              setCode("");
              setError("");
            }}
            className={quiet}
          >
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

/** The number this person signs in with. */
function useOwnPhone() {
  const [phone, setPhone] = useState<string>();
  useEffect(() => {
    database.auth.getSession().then(({ data: { session } }) => setPhone(session?.user.phone));
  }, []);
  return phone;
}

function CardForm({ refusedFor, onSent }: { refusedFor: string | null; onSent: () => Promise<unknown> }) {
  const { store } = useSeller();
  const [name, setName] = useState("");
  const [number, setNumber] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit() {
    setBusy(true);
    setError("");
    try {
      const digits = number.replace(/\D/g, "");
      if (digits.length !== 10) throw new Problem("Check your card number. It should look like GHA-123456789-0.");
      if (!file) throw new Problem("Add a photo of the front of your card.");
      const card_photo = await uploadCard(store.owner, file);
      await ask(database.rpc("send_id", { card_name: name, card_number: `GHA-${digits.slice(0, 9)}-${digits[9]}`, card_photo }));
      await onSent();
    } catch (problem) {
      setError(explain(problem));
    }
    setBusy(false);
  }

  return (
    <form
      className={`${panel} space-y-5`}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      {/* Real cards must wait until Beavance is registered with the Data Protection Commission. */}
      <p className="rounded-lg bg-ink p-4 font-medium text-white">Testing only. Do not send a real Ghana Card yet. Use a made-up name, number and photo.</p>
      {refusedFor !== null && (
        <p className="font-medium text-alert">Your card was not accepted{refusedFor ? `: “${refusedFor}”` : "."} Please send it again.</p>
      )}
      <p className="text-muted">We check it once, before your first payout. Only Beavance sees the photo, and we delete it after the check.</p>
      <Field label="Full name on the card">
        {(props) => <input {...props} required minLength={3} maxLength={60} value={name} onChange={(event) => setName(event.target.value)} className={input} />}
      </Field>
      <Field label="Card number" help="It starts with GHA.">
        {(props) => (
          <input {...props} required placeholder="GHA-123456789-0" autoCapitalize="characters" value={number} onChange={(event) => setNumber(event.target.value)} className={input} />
        )}
      </Field>
      <label className="flex min-h-14 cursor-pointer items-center justify-center rounded-md border-2 border-dashed border-palm px-4 text-center font-semibold text-palm hover:bg-mist has-focus-visible:outline-3 has-focus-visible:outline-palm">
        <span className="min-w-0 truncate">{file ? file.name : "Add a photo of the front"}</span>
        <input type="file" accept="image/*" className="sr-only" onChange={(event) => setFile(event.target.files?.[0] ?? null)} />
      </label>
      <ErrorLine>{error}</ErrorLine>
      <button type="submit" disabled={busy} className="button px-8 disabled:opacity-60">
        {busy ? "Sending" : "Send my card"}
      </button>
    </form>
  );
}

function ChangePin() {
  const [open, setOpen] = useState(false);
  const [old, setOld] = useState("");
  const [pin, setPin] = useState("");
  const [again, setAgain] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!open) {
    return (
      <div className={panel}>
        <p role="status">{done ? "Your PIN is changed. Other phones will need the new one." : "Change it if someone may have seen it."}</p>
        <button type="button" onClick={() => setOpen(true)} className={`${quiet} mt-1`}>
          Change my PIN
        </button>
      </div>
    );
  }

  async function submit() {
    setBusy(true);
    setError("");
    try {
      if (pin !== again) throw new Problem("The two new PINs are not the same.");
      checkPin((await ask(database.rpc("change_pin", { old_pin: old, new_pin: pin }))) as PinAnswer);
      setOpen(false);
      setDone(true);
      setOld("");
      setPin("");
      setAgain("");
    } catch (problem) {
      setError(explain(problem));
    }
    setBusy(false);
  }

  return (
    <form
      className={`${panel} space-y-5`}
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <PinField label="Your PIN now" value={old} onChange={setOld} autoFocus />
      <PinField label="New PIN" value={pin} onChange={setPin} fresh />
      <PinField label="Type the new PIN again" value={again} onChange={setAgain} fresh />
      <ErrorLine>{error}</ErrorLine>
      <div className="flex items-center gap-5">
        <button type="submit" disabled={busy} className="button px-8 disabled:opacity-60">
          {busy ? "Checking" : "Save new PIN"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className={quiet}>
          Cancel
        </button>
      </div>
    </form>
  );
}

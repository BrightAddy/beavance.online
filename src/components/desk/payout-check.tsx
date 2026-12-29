"use client";

import { useEffect, useState } from "react";
import { ask, database, explain, removeCards, type Payout } from "@/lib/seller/database";
import { readablePhone } from "@/lib/phone";
import type { Listing } from "./admin";
import { ErrorLine, input } from "./fields";

/** The number to check: a change that is on its way, or the one in use. */
const numberToCheck = ({ account, waiting }: Payout) => [waiting, account].find((one) => one && !one.checked) ?? null;

export const needsCheck = (payout: Payout) =>
  payout.card?.status === "waiting" ||
  (payout.card?.status === "approved" && numberToCheck(payout) !== null) ||
  // A photo that failed to delete stays here until it is gone.
  Boolean(payout.card?.photo);

/** A Ghana Card, a payout number or both, for the admin to compare. */
export function PayoutCheck({ store, seller, payout, onChanged }: Listing & { onChanged: () => Promise<void> }) {
  const { card } = payout;
  const newCard = card?.status === "waiting";
  const account = numberToCheck(payout) ?? payout.waiting ?? payout.account;
  const [image, setImage] = useState("");
  const [refusing, setRefusing] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const photo = card?.photo;

  useEffect(() => {
    if (!photo) return;
    ask(database.storage.from("ids").createSignedUrl(photo, 600)).then(
      (link) => setImage(link?.signedUrl ?? ""),
      (problem) => setError(explain(problem)),
    );
  }, [photo]);

  async function run(work: () => Promise<unknown>) {
    setBusy(true);
    setError("");
    try {
      await work();
      await onChanged();
    } catch (problem) {
      setError(explain(problem));
    }
    setBusy(false);
  }

  /** Photos of cards are worth stealing, so none is kept longer than it is needed. */
  async function forgetPhoto() {
    await removeCards(store.owner);
    await ask(database.rpc("forget_id_photo", { target: store.id }));
  }

  const answer = (approve: boolean) =>
    run(async () => {
      if (newCard) {
        await ask(database.rpc("review_id", { target: store.id, account: account?.id ?? null, approve, new_note: note }));
        await forgetPhoto();
      } else {
        await ask(database.rpc("review_account", { target: account?.id, approve }));
      }
    });

  const plain = "h-12 cursor-pointer rounded-full border border-line px-6 font-semibold hover:border-ink disabled:opacity-60";

  return (
    <li className="rounded-lg border border-line p-4 md:p-5">
      <h3 className="text-xl font-semibold leading-tight">{store.name}</h3>
      <p className="mt-0.5 text-muted">
        {newCard ? "New Ghana Card" : "New payout number"} from {seller?.name}
        {seller && (
          <>
            ,{" "}
            <a href={`tel:+${seller.phone}`} className="underline underline-offset-4">
              {readablePhone(seller.phone)}
            </a>
          </>
        )}
      </p>
      <dl className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-[auto_1fr]">
        <dt className="text-muted">Name on card</dt>
        <dd className="font-medium">{card?.name}</dd>
        <dt className="text-muted">Card number</dt>
        <dd className="font-medium">{card?.number}</dd>
        {account && (
          <>
            <dt className="text-muted">Mobile money</dt>
            <dd className="font-medium">
              {readablePhone(account.number)} ({account.network}), {account.holder}
            </dd>
          </>
        )}
      </dl>
      {/* eslint-disable-next-line @next/next/no-img-element -- a private photo behind a link that ends after 10 minutes */}
      {image && <img src={image} alt={`Ghana Card from ${seller?.name}`} className="mt-4 max-h-96 max-w-full rounded-md border border-line" />}

      {newCard || (card?.status === "approved" && numberToCheck(payout)) ? (
        <>
          <p className="mt-4 rounded-md bg-mist p-3">
            {newCard && "Check that the photo shows this name and card number. Then check the mobile money. "}
            Start sending money to {account ? readablePhone(account.number) : "the number"}, read the name your network shows, and cancel before you
            pay. Approve only if it is the same person.
          </p>
          {refusing && newCard ? (
            <form
              className="mt-4 space-y-3"
              onSubmit={(event) => {
                event.preventDefault();
                answer(false);
              }}
            >
              <label className="block font-medium">
                Tell the seller why
                <textarea
                  required
                  autoFocus
                  rows={2}
                  maxLength={300}
                  value={note}
                  onChange={(event) => setNote(event.target.value)}
                  className={`${input} mt-1.5 h-auto py-3 font-normal`}
                />
              </label>
              <div className="flex gap-2">
                <button type="submit" disabled={busy} className="button bg-alert hover:bg-ink disabled:opacity-60">
                  Refuse card
                </button>
                <button type="button" onClick={() => setRefusing(false)} className={plain}>
                  Cancel
                </button>
              </div>
            </form>
          ) : (
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => answer(true)} className="button px-8 disabled:opacity-60">
                Approve
              </button>
              <button type="button" disabled={busy} onClick={() => (newCard ? setRefusing(true) : answer(false))} className={plain}>
                {newCard ? "Refuse" : "Refuse this number"}
              </button>
            </div>
          )}
        </>
      ) : (
        <button type="button" disabled={busy} onClick={() => run(forgetPhoto)} className="button mt-4 disabled:opacity-60">
          Delete the card photo
        </button>
      )}
      <ErrorLine>{error}</ErrorLine>
    </li>
  );
}

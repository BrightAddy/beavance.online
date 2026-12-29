"use client";

import { useState } from "react";
import { runPublic } from "@/lib/database";
import { problems, type Order, type ProblemKind } from "@/lib/order";
import { shrinkPhoto } from "@/lib/seller/shrink-photo";
import { ErrorLine, Field, input, Pill } from "./desk/fields";

const most = 3;

/** A shopper's photo, made small, as a data link. */
async function readPhoto(file: File) {
  const sizes = await shrinkPhoto(file);
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(sizes[sizes.length - 1].blob);
  });
}

export function ProblemForm({ token, shop, onSent, onCancel }: { token: string; shop: Order["shops"][number]; onSent: () => Promise<void>; onCancel: () => void }) {
  // Before it is delivered, or without a code, the only question is whether it came.
  const kinds = (Object.keys(problems) as ProblemKind[]).filter((kind) => shop.stage === "delivered" || kind === "not_arrived");
  const [kind, setKind] = useState<ProblemKind | null>(kinds.length === 1 ? kinds[0] : null);
  const [details, setDetails] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function add(files: File[]) {
    setBusy(true);
    setError("");
    for (const file of files.slice(0, most - photos.length)) {
      try {
        const photo = await readPhoto(file);
        setPhotos((current) => [...current, photo]);
      } catch {
        setError("That photo could not be opened. Try another one.");
      }
    }
    setBusy(false);
  }

  async function send() {
    if (!kind) return setError("Choose what went wrong.");
    if (kind !== "not_arrived" && photos.length === 0) return setError("Add at least one photo that shows the problem.");
    setBusy(true);
    setError("");
    try {
      await runPublic("report_problem", { order_token: token, target: shop.id, what: kind, details, photos: photos.map((photo) => photo.split(",")[1]) });
      await onSent();
    } catch {
      setError("That did not go through. Check your connection and try again.");
      setBusy(false);
    }
  }

  return (
    <form
      className="mt-4 space-y-4 rounded-lg border border-line p-4"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      <fieldset>
        <legend className="mb-2 font-semibold">What went wrong with your order from {shop.name}?</legend>
        <div className="flex flex-wrap gap-2">
          {kinds.map((option) => (
            <Pill key={option} type="radio" name={`problem-${shop.id}`} checked={kind === option} onChange={() => setKind(option)}>
              {problems[option]}
            </Pill>
          ))}
        </div>
      </fieldset>
      <Field label="Tell us what happened">
        {(props) => (
          <textarea {...props} required rows={3} maxLength={1000} value={details} onChange={(event) => setDetails(event.target.value)} className={`${input} h-auto py-3`} />
        )}
      </Field>
      {kind && kind !== "not_arrived" && (
        <div>
          <p className="mb-1.5 font-medium">Photos of the problem</p>
          <div className="flex flex-wrap gap-2">
            {photos.map((photo, index) => (
              <button
                key={photo.length + index}
                type="button"
                aria-label={`Remove photo ${index + 1}`}
                onClick={() => setPhotos(photos.filter((_, other) => other !== index))}
                className="size-20 cursor-pointer overflow-hidden rounded-md bg-mist"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt="" className="size-full object-cover" />
              </button>
            ))}
            {photos.length < most && (
              <label className="grid size-20 cursor-pointer place-items-center rounded-md border-2 border-dashed border-palm text-sm font-semibold text-palm has-focus-visible:outline-3 has-focus-visible:outline-palm">
                {busy ? "Wait" : "Add"}
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={busy}
                  className="sr-only"
                  onChange={(event) => {
                    add([...(event.target.files ?? [])]);
                    event.target.value = "";
                  }}
                />
              </label>
            )}
          </div>
        </div>
      )}
      <p className="text-sm text-muted">Beavance compares this with the seller’s photo of the package. If you get your money back for an item you have, you must return it first.</p>
      <ErrorLine>{error}</ErrorLine>
      <div className="flex flex-wrap gap-3">
        <button type="submit" disabled={busy} className="button disabled:opacity-60">
          {busy ? "Wait" : "Send report"}
        </button>
        <button type="button" onClick={onCancel} className="h-12 cursor-pointer px-3 font-medium underline underline-offset-4">
          Cancel
        </button>
      </div>
    </form>
  );
}

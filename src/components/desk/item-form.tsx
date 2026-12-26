"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { categories, formatCedi, type Category } from "@/lib/catalogue";
import { commissionPercent, sellerShare } from "@/lib/seller/commission";
import { ask, database, explain, Problem, removePhotos, type SellerItem } from "@/lib/seller/database";
import { Choices, ErrorLine, Field, input } from "./fields";
import { PhotoPicker } from "./photo-picker";
import { useSeller } from "./seller-context";
import { newLine, StockEditor, type StockLine } from "./stock-editor";

/** Adds an item, or changes one. Goes back to where the seller came from when done. */
export function ItemForm({ item, back }: { item?: SellerItem; back: string }) {
  const router = useRouter();
  const { store, reload } = useSeller();
  const [photos, setPhotos] = useState(item?.photos ?? []);
  const [name, setName] = useState(item?.name ?? "");
  const [price, setPrice] = useState(item ? String(item.price) : "");
  const [category, setCategory] = useState<Category>(item?.category ?? store.category);
  const [optionLabel, setOptionLabel] = useState(item?.option_label ?? "");
  const [lines, setLines] = useState<StockLine[]>(
    () => item?.item_stock.map(({ option, quantity }) => ({ ...newLine(option, quantity), was: quantity })) ?? [newLine()],
  );
  const [description, setDescription] = useState(item?.description ?? "");
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");

  const amount = Number(price);

  async function run(work: () => Promise<void>) {
    setBusy(true);
    setError("");
    try {
      await work();
      await reload();
      router.push(back);
    } catch (problem) {
      setError(explain(problem));
      setBusy(false);
    }
  }

  const save = () =>
    run(async () => {
      if (photos.length === 0) throw new Problem("Add at least one photo.");
      const options = lines.map((line) => line.option.trim().toLowerCase());
      if (new Set(options).size < options.length) throw new Problem(`Each ${optionLabel.toLowerCase()} can only be listed once.`);
      await ask(
        database.rpc("save_item", {
          target: item?.id ?? null,
          item_name: name,
          item_category: category,
          item_price: amount,
          item_description: description,
          item_photos: photos,
          item_option_label: optionLabel,
          // A renamed size is a new one to the database, so what it held before does not count.
          stock: lines.map(({ option, quantity, was }) => ({
            option: option.trim(),
            quantity,
            ...(item?.item_stock.some((row) => row.option === option.trim()) && was !== undefined ? { was } : {}),
          })),
        }),
      );
      if (item) await removePhotos(item.photos.filter((photo) => !photos.includes(photo)));
    });

  return (
    <form
      className="mx-auto max-w-xl space-y-6 py-6 md:py-10"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <h1 className="heading">{item ? "Change item" : "Add an item"}</h1>
      {item?.blocked && <p className="rounded-md bg-mist p-4 font-medium">Beavance has taken this item down, so shoppers cannot see it.</p>}
      <PhotoPicker owner={store.owner} photos={photos} onChange={setPhotos} onBusy={setUploading} />
      <Field label="Name">
        {(props) => (
          <input
            {...props}
            required
            minLength={2}
            maxLength={60}
            placeholder="Such as Red wax print dress"
            value={name}
            onChange={(event) => setName(event.target.value)}
            className={input}
          />
        )}
      </Field>
      <Field
        label="Price in cedi"
        help={
          amount >= 1
            ? `You get ${formatCedi(sellerShare(amount))}. Beavance keeps ${commissionPercent}%.`
            : `Beavance keeps ${commissionPercent}% when it sells.`
        }
      >
        {(props) => (
          <span className="flex h-13 items-center rounded-md border border-line pl-4 hover:border-ink has-focus-visible:border-palm has-focus-visible:outline-3 has-focus-visible:outline-palm">
            <span className="text-muted">GH₵</span>
            <input
              {...props}
              type="number"
              inputMode="decimal"
              required
              min={1}
              max={999999}
              step={0.01}
              value={price}
              onChange={(event) => setPrice(event.target.value)}
              className="h-full min-w-0 flex-1 bg-transparent px-2 text-xl font-semibold outline-none!"
            />
          </span>
        )}
      </Field>
      <StockEditor
        label={optionLabel}
        lines={lines}
        onChange={(label, next) => {
          setOptionLabel(label);
          setLines(next);
        }}
      />
      <Choices label="Kind of item" values={categories} value={category} onChange={setCategory} />
      <Field label="Details (optional)" help="What it is made of, how it fits, or anything buyers ask on your lives.">
        {(props) => (
          <textarea
            {...props}
            rows={4}
            maxLength={600}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className={`${input} h-auto py-3`}
          />
        )}
      </Field>
      <ErrorLine>{error}</ErrorLine>
      <div className="sticky bottom-0 -mx-4 flex gap-3 border-t border-line bg-white px-4 py-3 sm:mx-0 sm:px-0">
        <button
          type="button"
          onClick={() => router.push(back)}
          className="h-14 cursor-pointer rounded-full border border-line px-6 font-semibold hover:border-ink"
        >
          Cancel
        </button>
        <button type="submit" disabled={busy || uploading} className="button h-14 flex-1 text-lg disabled:opacity-60">
          {uploading ? "Uploading photos" : busy ? "Saving" : item ? "Save" : "Add item"}
        </button>
      </div>
      {item && (
        <div className="flex min-h-12 items-center justify-center gap-4">
          {deleting ? (
            <>
              <span>Delete it for good?</span>
              <button
                type="button"
                disabled={busy}
                onClick={() =>
                  run(async () => {
                    await ask(database.rpc("delete_item", { target: item.id }));
                    await removePhotos([...new Set([...item.photos, ...photos])]);
                  })
                }
                className="h-12 cursor-pointer font-semibold text-alert underline underline-offset-4"
              >
                Yes, delete
              </button>
              <button type="button" onClick={() => setDeleting(false)} className="h-12 cursor-pointer font-semibold underline underline-offset-4">
                Keep it
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => setDeleting(true)}
              className="h-12 cursor-pointer font-medium text-alert underline underline-offset-4"
            >
              Delete this item
            </button>
          )}
        </div>
      )}
    </form>
  );
}

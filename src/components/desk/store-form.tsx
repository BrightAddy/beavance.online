"use client";

import { useState } from "react";
import { categories, type Category, type Platform } from "@/lib/catalogue";
import { commissionPercent } from "@/lib/seller/commission";
import { ask, database, explain, Problem, type SellerStore } from "@/lib/seller/database";
import { Choices, ErrorLine, Field, input } from "./fields";

const platforms: Platform[] = ["TikTok", "Instagram", "Facebook"];

const cities = [
  "Accra",
  "Bolgatanga",
  "Cape Coast",
  "Ho",
  "Kasoa",
  "Koforidua",
  "Kumasi",
  "Obuasi",
  "Sunyani",
  "Takoradi",
  "Tamale",
  "Techiman",
  "Tema",
  "Wa",
];

export const toLink = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-/, "")
    .slice(0, 40);

/** Opens a new store, or changes one when store is given. */
export function StoreForm({ store, onSaved }: { store?: SellerStore; onSaved: () => Promise<void> }) {
  const [sellerName, setSellerName] = useState("");
  const [name, setName] = useState(store?.name ?? "");
  /** Follows the store name until the seller types their own. */
  const [ownLink, setOwnLink] = useState<string | null>(null);
  const [category, setCategory] = useState<Category | "">(store?.category ?? "");
  const [area, setArea] = useState(store?.area ?? "");
  const [city, setCity] = useState(store?.city ?? "");
  const [platform, setPlatform] = useState<Platform | "">(store?.platform ?? "");
  const [liveUrl, setLiveUrl] = useState(store?.live_url ?? "");
  const [about, setAbout] = useState(store?.about ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const link = (ownLink ?? toLink(name)).replace(/-$/, ownLink === null ? "" : "-");

  async function save() {
    setBusy(true);
    setError("");
    const details = {
      shop_name: name,
      shop_category: category,
      shop_area: area,
      shop_city: city,
      shop_platform: platform,
      shop_live_url: liveUrl.trim(),
      shop_about: about,
    };
    try {
      if (store) {
        await ask(database.rpc("update_shop", details));
      } else {
        const slug = link.replace(/-$/, "");
        if (slug.length < 3) throw new Problem("Your store link needs at least 3 letters or numbers.");
        await ask(database.rpc("open_shop", { ...details, seller_name: sellerName, shop_slug: slug }));
      }
      await onSaved();
    } catch (problem) {
      setError(explain(problem));
      setBusy(false);
    }
  }

  return (
    <form
      className="mx-auto max-w-xl space-y-6 py-8 md:py-12"
      onSubmit={(event) => {
        event.preventDefault();
        save();
      }}
    >
      <h1 className="heading">{store ? "Store details" : "Tell us about your store"}</h1>
      {!store && (
        <Field label="Your full name" help="Only Beavance sees this.">
          {(props) => (
            <input
              {...props}
              required
              minLength={2}
              maxLength={60}
              autoComplete="name"
              value={sellerName}
              onChange={(event) => setSellerName(event.target.value)}
              className={input}
            />
          )}
        </Field>
      )}
      <Field label="Store name">
        {(props) => (
          <input {...props} required minLength={2} maxLength={40} value={name} onChange={(event) => setName(event.target.value)} className={input} />
        )}
      </Field>
      {store ? (
        <div>
          <p className="font-medium">Store link</p>
          <p className="mt-1 text-muted">beavance.online/{store.slug}. This cannot change, so links you have shared keep working.</p>
        </div>
      ) : (
        <Field label="Store link" help="Put this in your bio. You cannot change it later.">
          {(props) => (
            <span className="flex h-13 items-center rounded-md border border-line pl-4 hover:border-ink has-focus-visible:border-palm has-focus-visible:outline-3 has-focus-visible:outline-palm">
              <span className="text-muted">beavance.online/</span>
              <input
                {...props}
                required
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={link}
                onChange={(event) => setOwnLink(toLink(event.target.value))}
                className="h-full min-w-0 flex-1 bg-transparent pr-4 text-base font-medium outline-none!"
              />
            </span>
          )}
        </Field>
      )}
      <Choices label="What do you mostly sell?" values={categories} value={category} onChange={setCategory} />
      <div className="grid gap-6 sm:grid-cols-2">
        <Field label="Town or city">
          {(props) => (
            <input
              {...props}
              required
              minLength={2}
              maxLength={40}
              list="cities"
              value={city}
              onChange={(event) => setCity(event.target.value)}
              className={input}
            />
          )}
        </Field>
        <datalist id="cities">
          {cities.map((option) => (
            <option key={option} value={option} />
          ))}
        </datalist>
        <Field label="Area or market (optional)">
          {(props) => (
            <input
              {...props}
              minLength={2}
              maxLength={40}
              placeholder="Such as Circle or Makola"
              value={area}
              onChange={(event) => setArea(event.target.value)}
              className={input}
            />
          )}
        </Field>
      </div>
      <Choices label="Where do you go live?" values={platforms} value={platform} onChange={setPlatform} />
      <Field label="Link to your page there" help="We look at it to check your store is really yours.">
        {(props) => (
          <input
            {...props}
            type="url"
            required
            maxLength={300}
            placeholder="https://www.tiktok.com/@yourname"
            value={liveUrl}
            onChange={(event) => setLiveUrl(event.target.value)}
            className={input}
          />
        )}
      </Field>
      <Field label="One line about your store (optional)" help={`${160 - about.length} letters left`}>
        {(props) => (
          <textarea
            {...props}
            rows={2}
            maxLength={160}
            value={about}
            onChange={(event) => setAbout(event.target.value)}
            className={`${input} h-auto py-3`}
          />
        )}
      </Field>
      <ErrorLine>{error}</ErrorLine>
      <button type="submit" disabled={busy} className="button h-14 w-full text-lg disabled:opacity-60">
        {busy ? "Saving" : store ? "Save" : "Open my store"}
      </button>
      {!store && (
        <p className="text-center text-sm text-muted">
          Beavance keeps {commissionPercent}% of each sale. By opening a store you agree to the{" "}
          {/* In a new tab, so what they have typed here is not lost. */}
          <a href="/terms" target="_blank" className="font-medium text-ink underline underline-offset-4">
            seller terms
          </a>
          .
        </p>
      )}
    </form>
  );
}

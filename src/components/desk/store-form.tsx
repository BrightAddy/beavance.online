"use client";

import { useState } from "react";
import { categories, platforms, type Category, type Platform } from "@/lib/catalogue";
import { storePages } from "@/lib/pages";
import { commissionPercent } from "@/lib/seller/commission";
import { ask, database, explain, Problem, type SellerStore } from "@/lib/seller/database";
import { pageLink, pageName } from "@/lib/seller/page-link";
import { Choices, ErrorLine, Field, input, linkBox, linkInput, Pill } from "./fields";
import { PageField } from "./page-field";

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
  const [saved] = useState(() => (store ? storePages(store) : []));
  const [chosen, setChosen] = useState<Platform[]>(saved.map(({ platform }) => platform));
  const [noPage, setNoPage] = useState(store !== undefined && saved.length === 0);
  const [names, setNames] = useState<Record<Platform, string>>(() => ({
    TikTok: "",
    Instagram: "",
    Facebook: "",
    ...Object.fromEntries(saved.map(({ platform, url }) => [platform, pageName(platform, url)])),
  }));
  const [about, setAbout] = useState(store?.about ?? "");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const link = (ownLink ?? toLink(name)).replace(/-$/, ownLink === null ? "" : "-");

  /** The link to save for one app, or null if they do not use it. */
  function chosenLink(platform: Platform) {
    if (!chosen.includes(platform)) return null;
    const url = pageLink(platform, names[platform]);
    if (url) return url;
    throw new Problem(`Check your ${platform} name.${platform === "Facebook" ? "" : " It has no spaces."} Type it just as it shows on ${platform}.`);
  }

  async function save() {
    setBusy(true);
    setError("");
    try {
      if (chosen.length === 0 && !noPage) throw new Problem("Pick where you sell, or None of these.");
      const details = {
        shop_name: name,
        shop_category: category,
        shop_area: area,
        shop_city: city,
        shop_tiktok: chosenLink("TikTok"),
        shop_instagram: chosenLink("Instagram"),
        shop_facebook: chosenLink("Facebook"),
        shop_about: about,
      };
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
            <span className={linkBox}>
              <span className="text-muted">beavance.online/</span>
              <input
                {...props}
                required
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                value={link}
                onChange={(event) => setOwnLink(toLink(event.target.value))}
                className={linkInput}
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
      <fieldset>
        <legend className="font-medium">Do you sell on any of these?</legend>
        <p className="mt-0.5 mb-2 text-sm text-muted">Pick every one you use.</p>
        <div className="flex flex-wrap gap-2">
          {platforms.map((platform) => (
            <Pill
              key={platform}
              type="checkbox"
              checked={chosen.includes(platform)}
              onChange={() => {
                setNoPage(false);
                setChosen(chosen.includes(platform) ? chosen.filter((other) => other !== platform) : [...chosen, platform]);
              }}
            >
              {platform}
            </Pill>
          ))}
          <Pill
            type="checkbox"
            checked={noPage}
            onChange={() => {
              setNoPage(!noPage);
              setChosen([]);
            }}
          >
            None of these
          </Pill>
        </div>
      </fieldset>
      {noPage && <p className="text-muted">That is fine. We may call you to check your store. You can add a page later.</p>}
      {platforms
        .filter((platform) => chosen.includes(platform))
        .map((platform) => (
          <PageField key={platform} platform={platform} value={names[platform]} onChange={(value) => setNames({ ...names, [platform]: value })} />
        ))}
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

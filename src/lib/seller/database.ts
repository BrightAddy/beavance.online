import { createClient } from "@supabase/supabase-js";
import type { Category } from "@/lib/catalogue";
import type { PageColumns } from "@/lib/pages";
import { databaseKey, databaseUrl } from "@/lib/database";
import { sellerWidths } from "@/lib/photos";
import type { Decision, ProblemKind, Stage } from "@/lib/order";
import { shrinkDocument, shrinkPhoto } from "./shrink-photo";

/** Only the seller and admin pages load this. They are not shown at all without a database. */
export const database = createClient(databaseUrl ?? "http://localhost", databaseKey);

export type StoreStatus = "pending" | "approved" | "refused" | "paused";

export type SellerStore = {
  id: string;
  owner: string;
  slug: string;
  name: string;
  category: Category;
  area: string | null;
  city: string;
  about: string;
  status: StoreStatus;
  note: string | null;
  created_at: string;
  /** Where they send from. Stores opened before the list of places may not have one. */
  place: string | null;
  /** Their own delivery prices. Empty ones follow the usual rate. */
  fee_start: number | null;
  fee_per_km: number | null;
  fee_most: number | null;
} & PageColumns;

export type SellerStock = { option: string; position: number; quantity: number };

export type SellerItem = {
  id: string;
  shop_id: string;
  slug: string;
  name: string;
  category: Category;
  price: number;
  description: string;
  photos: string[];
  option_label: string | null;
  hidden: boolean;
  blocked: boolean;
  item_stock: SellerStock[];
};

/** One paid order, as the seller sees it. The code is never part of it. */
export type SellerOrder = {
  id: string;
  reference: string;
  test: boolean;
  paid_at: string;
  stage: Stage;
  buyer: string;
  phone: string;
  address: string;
  area: string;
  items_total: number;
  delivery_fee: number;
  commission: number;
  locked: boolean;
  /** Only while the package is on its way. */
  rider_token: string | null;
  problem: ProblemKind | null;
  details: string | null;
  decision: Decision | null;
  note: string | null;
  items: { name: string; photo: string; option: string; price: number; quantity: number }[];
};

export const readOrders = async () => (await ask(database.rpc("seller_orders"))) as SellerOrder[];

/** Something the person can read and act on. */
export class Problem extends Error {}

const messages: [RegExp, string][] = [
  [/link_taken|shops_slug/, "That store link is taken. Try another one."],
  [/(tiktok|instagram|facebook)_url/, "Check the name of your TikTok, Instagram or Facebook page."],
  [/shops_slug_check/, "Use small letters, numbers and dashes in your store link."],
  [/out_of_range/, "The prices to choose from have just changed. Reload this page."],
  [/most_in_range/, "The usual price must be between the lowest and the highest."],
  [/no_place/, "Pick your area from the list."],
  [/already_sent|not_on_the_way|no_order/, "This order has changed since you opened it. Look at it again."],
  [/amount_changed/, "The amount changed since you opened this page. Load it again before you send any money."],
  [/already_decided/, "This was already settled. Load the page again."],
  [/no_photo/, "The photo did not arrive. Add it again."],
  [/none_left/, "There are none left to mark as sold."],
  [/too_many_items/, "Your store is full at 200 items. Delete some you no longer sell."],
  [/pin_needed/, "Your PIN is needed again. Reload this page."],
  [/code_needed/, "Your code is too old. Ask for a new one."],
  [/bad_password/, "Use at least 8 letters or numbers in your password."],
  [/weak_password/, "That password is too easy to guess. Try another one."],
  [/bad_pin/, "Your PIN must be 6 numbers."],
  [/weak_pin/, "That PIN is too easy to guess. Try another one."],
  [/pin_exists/, "You already have a PIN. Reload this page."],
  [/name_differs/, "The name on your Ghana Card and on your mobile money must be the same."],
  [/account_changed/, "The seller has changed this since you opened it. Reload this page."],
  [/id_sent/, "You have already sent your card."],
  [/id_checks_card_number/, "Check your card number. It should look like GHA-123456789-0."],
  [/payout_accounts_number/, "Check the mobile money number."],
  [/(card_name|holder)_check/, "Write the full name."],
  [/not_signed_in|JWT/, "You have been signed out. Sign in again."],
  [/Ghana/, "Use a Ghana phone number."],
  [/not set up/, "Sign-in codes are not switched on yet."],
  [/expired or is invalid|invalid.*token/i, "That code is wrong or too old. Check it, or ask for a new one."],
  [/security purposes|rate limit/i, "Wait a minute before asking for another code."],
];

export function explain(error: unknown) {
  if (error instanceof Problem) return error.message;
  const text = error && typeof error === "object" && "message" in error ? String(error.message) : "";
  return messages.find(([pattern]) => pattern.test(text))?.[1] ?? "That did not work. Check your connection and try again.";
}

/** Hands back the data, or throws what went wrong. */
export async function ask<Data>(call: PromiseLike<{ data: Data; error: unknown }>): Promise<Data> {
  const { data, error } = await call;
  if (error) throw error;
  return data;
}

const itemColumns = "*, item_stock(option, position, quantity)";

const tidy = (items: SellerItem[]) => {
  for (const item of items) item.item_stock.sort((a, b) => a.position - b.position);
  return items;
};

export async function readItems(storeId: string) {
  return tidy(
    (await ask(
      database.from("items").select(itemColumns).eq("shop_id", storeId).order("created_at", { ascending: false }).returns<SellerItem[]>(),
    )) ?? [],
  );
}

/** Saves a photo in every size and gives back its name. */
export async function uploadPhoto(owner: string, file: File) {
  const sizes = await shrinkPhoto(file).catch(() => {
    throw new Problem("That photo could not be opened. Try another one.");
  });
  const name = `${owner}/${crypto.randomUUID()}`;
  await Promise.all(
    sizes.map(({ width, blob }) =>
      ask(database.storage.from("photos").upload(`${name}-${width}.jpg`, blob, { contentType: "image/jpeg", cacheControl: "31536000" })),
    ),
  );
  return name;
}

/** Saves a photo of a package. Only the seller and Beavance can open it. */
export async function uploadProof(owner: string, file: File) {
  const sizes = await shrinkPhoto(file).catch(() => {
    throw new Problem("That photo could not be opened. Try another one.");
  });
  const name = `${owner}/${crypto.randomUUID()}.jpg`;
  await ask(database.storage.from("proof").upload(name, sizes[sizes.length - 1].blob, { contentType: "image/jpeg" }));
  return name;
}

export type PayoutAccount = { id: string; network: string; number: string; holder: string; checked: boolean };

export type Payout = {
  /** The one in use now. */
  account: PayoutAccount | null;
  /** A change that has not started yet. */
  waiting: (PayoutAccount & { active_from: string }) | null;
  card: { name: string; number: string; status: "waiting" | "approved" | "refused"; note: string | null; photo: string | null } | null;
};

/** What the database says about a PIN someone typed. */
export type PinAnswer = "ok" | "wrong" | "locked";

export function checkPin(answer: PinAnswer) {
  if (answer === "wrong") throw new Problem("That PIN is wrong.");
  if (answer === "locked") throw new Problem("Too many wrong tries. Wait an hour, then try again.");
}

/** What the database says about a password. code_needed: it is right, but this phone needs a new code too. */
export type PasswordAnswer = "ok" | "wrong" | "locked" | "code_needed";

/** Saves a photo of a Ghana Card where only the admin can open it, and gives back its name. */
export async function uploadCard(owner: string, file: File) {
  const blob = await shrinkDocument(file).catch(() => {
    throw new Problem("That photo could not be opened. Try another one.");
  });
  const name = `${owner}/${crypto.randomUUID()}.jpg`;
  await ask(database.storage.from("ids").upload(name, blob, { contentType: "image/jpeg" }));
  return name;
}

/** Deletes every card photo a seller sent. */
export async function removeCards(owner: string) {
  const files = await ask(database.storage.from("ids").list(owner));
  if (files?.length) await ask(database.storage.from("ids").remove(files.map(({ name }) => `${owner}/${name}`)));
}

/** Clears photos nothing uses any more. A failure only leaves a spare file behind. */
export async function removePhotos(names: string[]) {
  if (names.length === 0) return;
  await database.storage.from("photos").remove(names.flatMap((name) => sellerWidths.map((width) => `${name}-${width}.jpg`)));
}

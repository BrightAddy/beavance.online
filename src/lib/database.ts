/** Where the sellers' database is. Without it, the site shows sample stores and seller sign-up is closed. */
export const databaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
export const databaseKey = process.env.NEXT_PUBLIC_SUPABASE_KEY ?? "";

export const sellingOpen = Boolean(databaseUrl);
export const sellHref = sellingOpen ? "/sell" : "/#sell";

/** Reads public rows. Shoppers' pages use this, so they do not have to download the whole database library. */
export async function readRows<Row>(path: string, init?: RequestInit): Promise<Row[]> {
  const response = await fetch(`${databaseUrl}/rest/v1/${path}`, { ...init, headers: { apikey: databaseKey } });
  if (!response.ok) throw new Error(`The database answered ${response.status} for ${path}`);
  return response.json();
}

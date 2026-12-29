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

/** Runs a database function that needs no account, such as those a private link gives access to. */
export async function runPublic<Result>(name: string, values: object): Promise<Result> {
  const response = await fetch(`${databaseUrl}/rest/v1/rpc/${name}`, {
    method: "POST",
    headers: { apikey: databaseKey, "Content-Type": "application/json" },
    body: JSON.stringify(values),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`The database answered ${response.status} for ${name}`);
  const text = await response.text();
  return (text ? JSON.parse(text) : null) as Result;
}

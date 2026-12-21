export const categories = ["Fashion", "Bags & shoes", "Beauty", "Electronics", "Home"] as const;

export type Category = (typeof categories)[number];

export type Product = {
  slug: string;
  name: string;
  detail: string;
  category: Category;
  /** Price in Ghana cedi. */
  price: number;
  shownOn: "Facebook" | "Instagram" | "TikTok";
};

// Sample items, shown until real vendors list their own.
export const products: Product[] = [
  { slug: "dress", name: "Kente-print midi dress", detail: "Sizes 8 to 18", category: "Fashion", price: 380, shownOn: "TikTok" },
  { slug: "tote", name: "Leather tote bag", detail: "Tan, fits a 13-inch laptop", category: "Bags & shoes", price: 290, shownOn: "Instagram" },
  { slug: "shea", name: "Raw shea butter", detail: "500 g jar", category: "Beauty", price: 60, shownOn: "Facebook" },
  { slug: "earbuds", name: "Wireless earbuds", detail: "With charging case", category: "Electronics", price: 220, shownOn: "TikTok" },
  { slug: "sneakers", name: "Low-top sneakers", detail: "Sizes 38 to 45", category: "Bags & shoes", price: 450, shownOn: "Instagram" },
  { slug: "blender", name: "Kitchen blender", detail: "1.5 litre jug", category: "Home", price: 520, shownOn: "Facebook" },
  { slug: "beads", name: "Glass bead bracelets", detail: "Set of three", category: "Fashion", price: 45, shownOn: "TikTok" },
  { slug: "watch", name: "Smart watch", detail: "Silicone strap", category: "Electronics", price: 340, shownOn: "Instagram" },
];

export function formatCedi(amount: number) {
  return `GH₵${amount.toLocaleString("en-GH")}`;
}

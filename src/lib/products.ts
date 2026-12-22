export const categories = ["Fashion", "Bags", "Shoes", "Beauty", "Accessories", "Home"] as const;

export type Category = (typeof categories)[number];

export type Platform = "Facebook" | "Instagram" | "TikTok";

export type Product = {
  slug: string;
  name: string;
  category: Category;
  /** Price in Ghana cedi. */
  price: number;
  vendor: string;
  city: string;
  shownOn: Platform;
  description: string;
  details: string[];
  options?: { label: string; values: string[] };
};

// Sample items, shown until real vendors list their own. Each photo is public/photos/<slug>-<width>.webp.
export const products: Product[] = [
  {
    slug: "wax-print-dress",
    name: "Wax print dress",
    category: "Fashion",
    price: 380,
    vendor: "Ama's Closet",
    city: "Accra",
    shownOn: "TikTok",
    description: "A bright wax print dress, cut to move. Dress it up for a wedding or wear it with flat sandals.",
    details: ["Cotton wax print", "Lined bodice", "Wash cold, dry in shade"],
    options: { label: "Size", values: ["8", "10", "12", "14", "16"] },
  },
  {
    slug: "leather-satchel",
    name: "Leather satchel",
    category: "Bags",
    price: 640,
    vendor: "Osu Leather",
    city: "Accra",
    shownOn: "Instagram",
    description: "A structured everyday bag in deep brown leather that looks better the more you carry it.",
    details: ["Full leather", "Two front pockets", "Adjustable strap"],
  },
  {
    slug: "suede-shoes",
    name: "Suede lace-up shoes",
    category: "Shoes",
    price: 450,
    vendor: "Kofi Kicks",
    city: "Kumasi",
    shownOn: "TikTok",
    description: "Green suede with a brogue finish. Smart enough for a wedding, easy enough for a Friday.",
    details: ["Suede upper", "Rubber sole", "Brush clean"],
    options: { label: "Size", values: ["39", "40", "41", "42", "43", "44"] },
  },
  {
    slug: "shea-butter",
    name: "Raw shea butter",
    category: "Beauty",
    price: 85,
    vendor: "Tamale Naturals",
    city: "Tamale",
    shownOn: "Facebook",
    description: "Golden, unrefined shea. A little goes a long way on skin and hair.",
    details: ["250 g jar", "Unrefined shea", "No added scent"],
  },
  {
    slug: "gold-hoops",
    name: "Gold-tone hoops",
    category: "Accessories",
    price: 120,
    vendor: "Ama's Closet",
    city: "Accra",
    shownOn: "Instagram",
    description: "Light hoops you can wear all day, from the office to the evening.",
    details: ["Gold-tone finish", "Hinged clasp", "Sold as a pair"],
  },
  {
    slug: "woven-basket",
    name: "Woven storage basket",
    category: "Home",
    price: 210,
    vendor: "Bolga Weave",
    city: "Bolgatanga",
    shownOn: "Facebook",
    description: "Woven by hand with a fitted lid. Keep blankets, toys or fabric in it.",
    details: ["Natural grass", "Fitted lid", "Each one is slightly different"],
  },
  {
    slug: "wrist-watch",
    name: "Classic wrist watch",
    category: "Accessories",
    price: 520,
    vendor: "Kofi Kicks",
    city: "Kumasi",
    shownOn: "TikTok",
    description: "A silver dial on a brown leather strap, for every day and every dress code.",
    details: ["Quartz movement", "Leather strap", "Splash resistant"],
  },
  {
    slug: "eau-de-parfum",
    name: "Eau de parfum",
    category: "Beauty",
    price: 350,
    vendor: "Scent House",
    city: "Accra",
    shownOn: "Instagram",
    description: "A warm evening scent in a heavy glass bottle.",
    details: ["50 ml", "Spray bottle", "Sealed box"],
  },
  {
    slug: "linen-dress",
    name: "Linen sundress",
    category: "Fashion",
    price: 290,
    vendor: "Ama's Closet",
    city: "Accra",
    shownOn: "TikTok",
    description: "Loose, breathable linen with a gathered skirt, made for hot afternoons.",
    details: ["Pure linen", "Relaxed fit", "Wash warm"],
    options: { label: "Size", values: ["S", "M", "L", "XL"] },
  },
  {
    slug: "sunglasses",
    name: "Everyday sunglasses",
    category: "Accessories",
    price: 160,
    vendor: "Scent House",
    city: "Accra",
    shownOn: "TikTok",
    description: "A shape that suits most faces, with lenses dark enough for noon in Accra.",
    details: ["Tinted lenses", "Light frame", "Case included"],
  },
  {
    slug: "leather-sandals",
    name: "Leather sandals",
    category: "Shoes",
    price: 240,
    vendor: "Kofi Kicks",
    city: "Kumasi",
    shownOn: "TikTok",
    description: "Hand-cut leather sandals with a buckle strap and a soft footbed.",
    details: ["Leather upper", "Ankle strap", "Black, cream or tan"],
    options: { label: "Size", values: ["38", "39", "40", "41", "42", "43"] },
  },
  {
    slug: "stoneware-bowls",
    name: "Stoneware bowls",
    category: "Home",
    price: 260,
    vendor: "Bolga Weave",
    city: "Bolgatanga",
    shownOn: "Facebook",
    description: "Five speckled bowls, right for soup, waakye or fruit.",
    details: ["Set of five", "Glazed stoneware", "Safe in the microwave"],
  },
];

export function getProduct(slug: string) {
  return products.find((product) => product.slug === slug);
}

export function formatCedi(amount: number) {
  return `GH₵${amount.toLocaleString("en-GH")}`;
}

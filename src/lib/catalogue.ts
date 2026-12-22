export const categories = ["Fashion", "Phones", "Shoes", "Bags", "Beauty", "Accessories", "Home"] as const;

export type Category = (typeof categories)[number];

export type Platform = "Facebook" | "Instagram" | "TikTok";

export type Store = {
  /** The store's own link: beavance.online/<slug>. */
  slug: string;
  name: string;
  category: Category;
  city: string;
  platform: Platform;
  about: string;
};

export type Product = {
  slug: string;
  storeSlug: string;
  name: string;
  category: Category;
  /** Price in Ghana cedi. */
  price: number;
  /** How many photos there are, saved as public/photos/<slug>-<number>-<width>.webp. */
  photos: number;
  description: string;
  details: string[];
  options?: { label: string; values: string[] };
};

// Sample stores and items, shown until real vendors list their own.
export const stores: Store[] = [
  { slug: "amas-closet", name: "Ama's Closet", category: "Fashion", city: "Accra", platform: "TikTok", about: "Wax print, linen and the jewellery to go with them." },
  { slug: "circle-gadgets", name: "Circle Gadgets", category: "Phones", city: "Accra", platform: "TikTok", about: "Phones, earbuds and headphones, tested before they leave the shop." },
  { slug: "kofi-kicks", name: "Kofi Kicks", category: "Shoes", city: "Kumasi", platform: "Facebook", about: "Sandals, slides and smart shoes for women and men." },
  { slug: "osu-leather", name: "Osu Leather", category: "Bags", city: "Accra", platform: "Instagram", about: "Leather bags made to be carried for years." },
  { slug: "tamale-naturals", name: "Tamale Naturals", category: "Beauty", city: "Tamale", platform: "Facebook", about: "Shea, oils and scents for skin that glows." },
  { slug: "bolga-weave", name: "Bolga Weave", category: "Home", city: "Bolgatanga", platform: "Instagram", about: "Hand-woven baskets and tableware for the home." },
];

export const products: Product[] = [
  {
    slug: "wax-print-dress",
    storeSlug: "amas-closet",
    name: "Wax print dress",
    category: "Fashion",
    price: 380,
    photos: 4,
    description: "An off-shoulder wax print dress with a gathered waist. Dress it up for a wedding or wear it with flat sandals.",
    details: ["Cotton wax print", "Elastic neckline", "Wash cold, dry in shade"],
    options: { label: "Size", values: ["8", "10", "12", "14", "16"] },
  },
  {
    slug: "blue-print-dress",
    storeSlug: "amas-closet",
    name: "Blue print mini dress",
    category: "Fashion",
    price: 420,
    photos: 3,
    description: "Royal blue print with wide flared sleeves and open shoulders. Made for photos.",
    details: ["Cotton print", "Open shoulders", "Wash cold, dry in shade"],
    options: { label: "Size", values: ["8", "10", "12", "14"] },
  },
  {
    slug: "linen-dress",
    storeSlug: "amas-closet",
    name: "Linen sundress",
    category: "Fashion",
    price: 290,
    photos: 3,
    description: "Loose, breathable linen with a gathered skirt, made for hot afternoons.",
    details: ["Pure linen", "Relaxed fit", "Wash warm"],
    options: { label: "Size", values: ["S", "M", "L", "XL"] },
  },
  {
    slug: "gold-hoops",
    storeSlug: "amas-closet",
    name: "Gold-tone hoops",
    category: "Accessories",
    price: 120,
    photos: 3,
    description: "Light hoops you can wear all day, from the office to the evening.",
    details: ["Gold-tone finish", "Hinged clasp", "Sold as a pair"],
  },
  {
    slug: "smartphone",
    storeSlug: "circle-gadgets",
    name: "Smartphone, 128 GB",
    category: "Phones",
    price: 2400,
    photos: 2,
    description: "A bright edge-to-edge screen and enough space for every photo.",
    details: ["128 GB storage", "Two SIM cards", "Charger included"],
  },
  {
    slug: "wireless-earbuds",
    storeSlug: "circle-gadgets",
    name: "Wireless earbuds",
    category: "Phones",
    price: 260,
    photos: 2,
    description: "Small black earbuds with a pocket-size charging case.",
    details: ["Charging case", "Three sizes of ear tip", "Works with any phone"],
  },
  {
    slug: "wireless-headphones",
    storeSlug: "circle-gadgets",
    name: "Wireless headphones",
    category: "Phones",
    price: 780,
    photos: 2,
    description: "Soft ear cushions and a light frame you forget you are wearing.",
    details: ["Folds flat", "Built-in microphone", "USB-C charging"],
  },
  {
    slug: "studio-headphones",
    storeSlug: "circle-gadgets",
    name: "Studio headphones",
    category: "Phones",
    price: 650,
    photos: 2,
    description: "Big, clear sound for music, mixing and going live.",
    details: ["Coiled cable", "Padded headband", "3.5 mm plug"],
  },
  {
    slug: "leather-sandals",
    storeSlug: "kofi-kicks",
    name: "Ankle strap sandals",
    category: "Shoes",
    price: 240,
    photos: 3,
    description: "Leather sandals with a buckled ankle strap and a soft footbed.",
    details: ["Leather upper", "Buckle strap", "Cream, black or tan"],
    options: { label: "Size", values: ["37", "38", "39", "40", "41"] },
  },
  {
    slug: "block-heels",
    storeSlug: "kofi-kicks",
    name: "Block heel mules",
    category: "Shoes",
    price: 360,
    photos: 3,
    description: "A high block heel that stays comfortable through a long party.",
    details: ["Platform sole", "Open toe", "Slip on"],
    options: { label: "Colour", values: ["Pink", "Blue"] },
  },
  {
    slug: "leather-slides",
    storeSlug: "kofi-kicks",
    name: "Cross strap slides",
    category: "Shoes",
    price: 180,
    photos: 2,
    description: "Easy slides with a cut-out cross strap.",
    details: ["Leather upper", "Stitched sole", "White or olive"],
    options: { label: "Size", values: ["38", "39", "40", "41", "42", "43"] },
  },
  {
    slug: "suede-shoes",
    storeSlug: "kofi-kicks",
    name: "Suede lace-up shoes",
    category: "Shoes",
    price: 450,
    photos: 2,
    description: "Green suede with a brogue finish. Smart enough for a wedding, easy enough for a Friday.",
    details: ["Suede upper", "Rubber sole", "Brush clean"],
    options: { label: "Size", values: ["40", "41", "42", "43", "44"] },
  },
  {
    slug: "leather-satchel",
    storeSlug: "osu-leather",
    name: "Leather satchel",
    category: "Bags",
    price: 640,
    photos: 4,
    description: "A structured everyday bag in deep brown leather that looks better the more you carry it.",
    details: ["Full leather", "Two front pockets", "Adjustable strap"],
  },
  {
    slug: "shoulder-bag",
    storeSlug: "osu-leather",
    name: "Curved shoulder bag",
    category: "Bags",
    price: 480,
    photos: 2,
    description: "A slim shoulder bag with a curved flap and a magnetic close.",
    details: ["Smooth leather", "Magnetic close", "Fits a phone and purse"],
  },
  {
    slug: "messenger-bag",
    storeSlug: "osu-leather",
    name: "Messenger bag",
    category: "Bags",
    price: 560,
    photos: 2,
    description: "A soft tan bag that sits flat against you, with room for a tablet.",
    details: ["Waxed leather", "Front zip pocket", "Long strap"],
  },
  {
    slug: "wrist-watch",
    storeSlug: "osu-leather",
    name: "Classic wrist watch",
    category: "Accessories",
    price: 520,
    photos: 2,
    description: "A silver dial on a brown leather strap, for every day and every dress code.",
    details: ["Quartz movement", "Leather strap", "Splash resistant"],
  },
  {
    slug: "shea-butter",
    storeSlug: "tamale-naturals",
    name: "Raw shea butter",
    category: "Beauty",
    price: 85,
    photos: 3,
    description: "Golden, unrefined shea. A little goes a long way on skin and hair.",
    details: ["250 g jar", "Unrefined shea", "No added scent"],
  },
  {
    slug: "body-oil",
    storeSlug: "tamale-naturals",
    name: "Glow body oil",
    category: "Beauty",
    price: 140,
    photos: 2,
    description: "A light oil that sinks in quickly and leaves a soft shine.",
    details: ["100 ml", "Pump bottle", "For skin and hair"],
  },
  {
    slug: "eau-de-parfum",
    storeSlug: "tamale-naturals",
    name: "Eau de parfum",
    category: "Beauty",
    price: 350,
    photos: 2,
    description: "A warm evening scent in a heavy glass bottle.",
    details: ["50 ml", "Spray bottle", "Sealed box"],
  },
  {
    slug: "body-lotion",
    storeSlug: "tamale-naturals",
    name: "Daily body lotion",
    category: "Beauty",
    price: 95,
    photos: 3,
    description: "A simple lotion for every morning, light enough for the heat.",
    details: ["200 ml", "Not greasy", "For all skin types"],
  },
  {
    slug: "woven-basket",
    storeSlug: "bolga-weave",
    name: "Stacking baskets",
    category: "Home",
    price: 310,
    photos: 2,
    description: "Three hand-woven baskets with lids that stack into one tower.",
    details: ["Set of three", "Natural grass", "Each one is slightly different"],
  },
  {
    slug: "market-basket",
    storeSlug: "bolga-weave",
    name: "Tall market basket",
    category: "Home",
    price: 210,
    photos: 2,
    description: "A tall basket with colour woven through it and handles for carrying.",
    details: ["Natural grass", "Wrapped handles", "Woven by hand"],
  },
  {
    slug: "stoneware-bowls",
    storeSlug: "bolga-weave",
    name: "Speckled bowls",
    category: "Home",
    price: 260,
    photos: 2,
    description: "Five speckled bowls, right for soup, waakye or fruit.",
    details: ["Set of five", "Glazed finish", "Safe in the microwave"],
  },
  {
    slug: "dinner-set",
    storeSlug: "bolga-weave",
    name: "White dinner set",
    category: "Home",
    price: 540,
    photos: 2,
    description: "Plates and a bowl in soft white stoneware for a proper table.",
    details: ["Four pieces", "Glazed stoneware", "Safe in the dishwasher"],
  },
];

export function getStore(slug: string) {
  return stores.find((store) => store.slug === slug);
}

export function getProduct(slug: string) {
  return products.find((product) => product.slug === slug);
}

export function getStoreProducts(storeSlug: string) {
  return products.filter((product) => product.storeSlug === storeSlug);
}

export function productPhotos(product: Product) {
  return Array.from({ length: product.photos }, (_, index) => `${product.slug}-${index + 1}`);
}

export function formatCedi(amount: number) {
  return `GH₵${amount.toLocaleString("en-GH")}`;
}

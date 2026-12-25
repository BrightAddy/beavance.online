export const categories = ["Phones & tech", "Shoes", "Fashion", "Bags", "Beauty", "Accessories", "Household"] as const;

export type Category = (typeof categories)[number];

export type Platform = "Facebook" | "Instagram" | "TikTok";

export type Store = {
  /** The store's own link: beavance.online/<slug>. */
  slug: string;
  name: string;
  category: Category;
  /** The market or neighbourhood shoppers know, such as Circle in Accra. */
  area?: string;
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
  { slug: "sneaker-spot", name: "Sneaker Spot", category: "Shoes", area: "Circle", city: "Accra", platform: "TikTok", about: "Fresh sneakers and trainers, shown live every weekend." },
  { slug: "circle-gadgets", name: "Circle Gadgets", category: "Phones & tech", area: "Circle", city: "Accra", platform: "TikTok", about: "Phones, watches and sound, tested before they leave the shop." },
  { slug: "amas-closet", name: "Ama's Closet", category: "Fashion", area: "Osu", city: "Accra", platform: "TikTok", about: "Wax print, linen and the jewellery to go with them." },
  { slug: "nii-menswear", name: "Nii Menswear", category: "Fashion", area: "Makola", city: "Accra", platform: "Instagram", about: "Shirts and basics for men, from print to plain." },
  { slug: "osu-leather", name: "Osu Leather", category: "Bags", area: "Osu", city: "Accra", platform: "Instagram", about: "Leather bags made to be carried for years." },
  { slug: "kofi-kicks", name: "Kofi Kicks", category: "Shoes", area: "Adum", city: "Kumasi", platform: "Facebook", about: "Sandals, slides and smart shoes for women and men." },
  { slug: "tamale-naturals", name: "Tamale Naturals", category: "Beauty", city: "Tamale", platform: "Facebook", about: "Shea, oils and scents for skin that glows." },
  { slug: "bolga-weave", name: "Bolga Weave", category: "Household", city: "Bolgatanga", platform: "Instagram", about: "Hand-woven baskets and tableware for the home." },
];

export const products: Product[] = [
  {
    slug: "court-sneakers",
    storeSlug: "sneaker-spot",
    name: "Court sneakers",
    category: "Shoes",
    price: 650,
    photos: 2,
    description: "White leather sneakers with bright blue panels.",
    details: ["Leather upper", "Rubber sole", "Cushioned insole"],
    options: { label: "Size", values: ["40", "41", "42", "43", "44", "45"] },
  },
  {
    slug: "green-trainers",
    storeSlug: "sneaker-spot",
    name: "Green stripe trainers",
    category: "Shoes",
    price: 580,
    photos: 2,
    description: "An off-white trainer with deep green trim that goes with everything.",
    details: ["Leather and mesh", "Rubber sole", "Padded collar"],
    options: { label: "Size", values: ["40", "41", "42", "43", "44", "45"] },
  },
  {
    slug: "cream-runners",
    storeSlug: "sneaker-spot",
    name: "Cream chunky runners",
    category: "Shoes",
    price: 490,
    photos: 2,
    description: "A chunky cream sneaker that stays light on your feet.",
    details: ["Mesh lining", "Thick sole", "Lace up"],
    options: { label: "Size", values: ["40", "41", "42", "43", "44", "45"] },
  },
  {
    slug: "high-tops",
    storeSlug: "sneaker-spot",
    name: "Red and black high tops",
    category: "Shoes",
    price: 720,
    photos: 2,
    description: "High tops in red and black for people who like to be noticed.",
    details: ["Leather upper", "Ankle support", "Lace up"],
    options: { label: "Size", values: ["40", "41", "42", "43", "44", "45"] },
  },
  {
    slug: "camera-phone",
    storeSlug: "circle-gadgets",
    name: "Camera phone, 256 GB",
    category: "Phones & tech",
    price: 5200,
    photos: 3,
    description: "A large phone with a strong set of cameras for going live and taking product photos.",
    details: ["256 GB storage", "Two SIM cards", "Fast charging"],
  },
  {
    slug: "big-battery-phone",
    storeSlug: "circle-gadgets",
    name: "Big battery phone, 64 GB",
    category: "Phones & tech",
    price: 1350,
    photos: 2,
    description: "A simple phone that gets through a long day on one charge.",
    details: ["64 GB storage", "Two SIM cards", "Charger included"],
  },
  {
    slug: "smart-watch",
    storeSlug: "circle-gadgets",
    name: "Smart watch",
    category: "Phones & tech",
    price: 890,
    photos: 3,
    description: "See calls and messages on your wrist and count your steps.",
    details: ["Rubber strap", "Splash resistant", "Magnetic charger"],
  },
  {
    slug: "round-speaker",
    storeSlug: "circle-gadgets",
    name: "Round Bluetooth speaker",
    category: "Phones & tech",
    price: 420,
    photos: 2,
    description: "Small enough for a shelf and loud enough for a room.",
    details: ["Bluetooth", "USB charging", "Fabric front"],
  },
  {
    slug: "print-shirt",
    storeSlug: "nii-menswear",
    name: "Red print shirt",
    category: "Fashion",
    price: 220,
    photos: 2,
    description: "A short-sleeve patchwork print shirt for Fridays and family days.",
    details: ["Cotton print", "Short sleeves", "Wash cold"],
    options: { label: "Size", values: ["S", "M", "L", "XL", "XXL"] },
  },
  {
    slug: "panel-shirt",
    storeSlug: "nii-menswear",
    name: "Wine panel shirt",
    category: "Fashion",
    price: 260,
    photos: 2,
    description: "Wine cotton with print panels down the front.",
    details: ["Cotton", "Chest pocket", "Wash cold"],
    options: { label: "Size", values: ["S", "M", "L", "XL", "XXL"] },
  },
  {
    slug: "leaf-shirt",
    storeSlug: "nii-menswear",
    name: "Leaf print shirt",
    category: "Fashion",
    price: 240,
    photos: 2,
    description: "A long-sleeve shirt in a small black and white leaf print.",
    details: ["Cotton", "Long sleeves", "Regular fit"],
    options: { label: "Size", values: ["S", "M", "L", "XL", "XXL"] },
  },
  {
    slug: "black-tee",
    storeSlug: "nii-menswear",
    name: "Heavy black T-shirt",
    category: "Fashion",
    price: 110,
    photos: 2,
    description: "A thick cotton T-shirt that keeps its shape.",
    details: ["Heavy cotton", "Loose fit", "Wash cold"],
    options: { label: "Size", values: ["S", "M", "L", "XL", "XXL"] },
  },
  {
    slug: "sunglasses",
    storeSlug: "nii-menswear",
    name: "Black sunglasses",
    category: "Accessories",
    price: 150,
    photos: 2,
    description: "A bold black frame for bright afternoons.",
    details: ["Dark lenses", "Light frame", "Case included"],
  },
  {
    slug: "black-backpack",
    storeSlug: "osu-leather",
    name: "Everyday backpack",
    category: "Bags",
    price: 390,
    photos: 2,
    description: "A plain black backpack with room for a laptop and lunch.",
    details: ["Laptop pocket", "Front zip pocket", "Padded straps"],
  },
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
    category: "Phones & tech",
    price: 2400,
    photos: 2,
    description: "A bright edge-to-edge screen and enough space for every photo.",
    details: ["128 GB storage", "Two SIM cards", "Charger included"],
  },
  {
    slug: "wireless-earbuds",
    storeSlug: "circle-gadgets",
    name: "Wireless earbuds",
    category: "Phones & tech",
    price: 260,
    photos: 2,
    description: "Small black earbuds with a pocket-size charging case.",
    details: ["Charging case", "Three sizes of ear tip", "Works with any phone"],
  },
  {
    slug: "wireless-headphones",
    storeSlug: "circle-gadgets",
    name: "Wireless headphones",
    category: "Phones & tech",
    price: 780,
    photos: 2,
    description: "Soft ear cushions and a light frame you forget you are wearing.",
    details: ["Folds flat", "Built-in microphone", "USB-C charging"],
  },
  {
    slug: "studio-headphones",
    storeSlug: "circle-gadgets",
    name: "Studio headphones",
    category: "Phones & tech",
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
    category: "Household",
    price: 310,
    photos: 2,
    description: "Three hand-woven baskets with lids that stack into one tower.",
    details: ["Set of three", "Natural grass", "Each one is slightly different"],
  },
  {
    slug: "market-basket",
    storeSlug: "bolga-weave",
    name: "Tall market basket",
    category: "Household",
    price: 210,
    photos: 2,
    description: "A tall basket with colour woven through it and handles for carrying.",
    details: ["Natural grass", "Wrapped handles", "Woven by hand"],
  },
  {
    slug: "stoneware-bowls",
    storeSlug: "bolga-weave",
    name: "Speckled bowls",
    category: "Household",
    price: 260,
    photos: 2,
    description: "Five speckled bowls, right for soup, waakye or fruit.",
    details: ["Set of five", "Glazed finish", "Safe in the microwave"],
  },
  {
    slug: "dinner-set",
    storeSlug: "bolga-weave",
    name: "White dinner set",
    category: "Household",
    price: 540,
    photos: 2,
    description: "Plates and a bowl in soft white stoneware for a proper table.",
    details: ["Four pieces", "Glazed stoneware", "Safe in the dishwasher"],
  },
];

/** The photo that stands for each category. */
export const categoryPhotos: Record<Category, string> = {
  "Phones & tech": "wireless-headphones-1",
  Shoes: "green-trainers-1",
  Fashion: "blue-print-dress-2",
  Bags: "leather-satchel-1",
  Beauty: "body-oil-1",
  Accessories: "sunglasses-1",
  Household: "market-basket-1",
};

export function getStore(slug: string) {
  return stores.find((store) => store.slug === slug);
}

export function getProduct(slug: string) {
  return products.find((product) => product.slug === slug);
}

export function getStoreProducts(storeSlug: string) {
  return products.filter((product) => product.storeSlug === storeSlug);
}

/** The area if there is one, else the town. This is what shoppers filter by. */
export function storePlace(store: Store) {
  return store.area ?? store.city;
}

export const places = [...new Set(stores.map(storePlace))].sort();

export function storeAddress(store: Store) {
  return store.area ? `${store.area}, ${store.city}` : store.city;
}

/** Every item, taking one from each store in turn so no single store fills the page. */
export const mixedProducts: Product[] = (() => {
  const shelves = stores.map((store) => getStoreProducts(store.slug));
  const longest = Math.max(...shelves.map((shelf) => shelf.length));
  return Array.from({ length: longest }, (_, turn) => shelves.flatMap((shelf) => shelf.slice(turn, turn + 1))).flat();
})();

/** True when every word typed begins a word in the texts. "Sneakers" also finds "sneaker". */
export function matchesQuery(query: string, ...texts: string[]) {
  const text = ` ${texts.join(" ").toLowerCase()}`;
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  return words.every((word) => text.includes(` ${word.length > 3 ? word.replace(/s$/, "") : word}`));
}

export function productPhotos(product: Product) {
  return Array.from({ length: product.photos }, (_, index) => `${product.slug}-${index + 1}`);
}

export function formatCedi(amount: number) {
  return `GH₵${amount.toLocaleString("en-GH")}`;
}

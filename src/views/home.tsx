import Link from "next/link";
import { AdBanner } from "@/components/ad-banner";
import { AreaSelect } from "@/components/area-select";
import { CategoryLink } from "@/components/category-link";
import { LiveCard } from "@/components/live-card";
import { Photo } from "@/components/photo";
import { ProductGrid } from "@/components/product-grid";
import { ProductRow } from "@/components/product-row";
import { SearchBox } from "@/components/search-box";
import { SpotlightTile } from "@/components/spotlight-tile";
import { StoreCard } from "@/components/store-card";
import { StoreFeature } from "@/components/store-feature";
import { topAds, wideAd, withSponsored } from "@/lib/ads";
import { categories, formatCedi, getProduct, getStore, mixedProducts, stores, type Category } from "@/lib/catalogue";
import { lives } from "@/lib/lives";

/** The items at the top of the page. The first one shows large. */
const spotlight = ["court-sneakers", "camera-phone", "wax-print-dress", "shea-butter", "black-backpack"].map((slug) => getProduct(slug)!);

const categoryPhotos: Record<Category, string> = {
  "Phones & tech": "wireless-headphones-1",
  Shoes: "green-trainers-1",
  Fashion: "blue-print-dress-2",
  Bags: "leather-satchel-1",
  Beauty: "body-oil-1",
  Accessories: "sunglasses-1",
  Household: "market-basket-1",
};

const featuredStore = getStore("nii-menswear")!;
const bargainPrice = 200;
const bargains = mixedProducts.filter((product) => product.price < bargainPrice);

const feed = withSponsored(mixedProducts.filter((product) => !spotlight.includes(product)));
/** Divides evenly into rows at every screen width. */
const shelf = 12;

const sellPoints = [
  { title: "Your own store link", text: "Put it in your bio and say it on air, whichever app you use." },
  { title: "Prices people can see", text: "Photos, sizes and cedi prices are on the page, so nobody has to ask in the comments." },
  { title: "Orders in one list", text: "Stop scrolling through messages to work out who wanted what." },
];

export function HomeView() {
  return (
    <main>
      <div className="shell pt-3 lg:hidden">
        <SearchBox />
      </div>

      <section className="shell pt-4 lg:grid lg:h-[clamp(23rem,calc(100svh-9.500rem),36rem)] lg:grid-cols-[5fr_7fr] lg:gap-3">
        <div className="relative isolate flex-col justify-end overflow-hidden rounded-lg lg:flex lg:bg-cinema lg:p-8 lg:text-white">
          <div className="absolute inset-0 -z-10 hidden lg:block">
            <Photo name="hero" alt="" sizes="42vw" className="translate-x-[24%] object-[50%_70%]" />
            <div className="absolute inset-0 bg-linear-to-t from-cinema via-cinema/50 via-35% to-transparent to-65%" />
            <div className="absolute inset-y-0 left-[24%] w-1/4 bg-linear-to-r from-cinema to-transparent" />
          </div>
          <h1 className="text-[clamp(1.375rem,6.700vw,2.500rem)] font-bold leading-none tracking-[-0.045em] lg:text-[clamp(2.750rem,4.700vw,4.500rem)] lg:leading-[0.92]">
            Seen it live? <span className="lg:block">Buy it here.</span>
          </h1>
          <p className="mt-1.5 text-muted lg:mt-3 lg:max-w-sm lg:text-lg lg:leading-snug lg:text-white">
            Ghana’s live sellers, all in one shop.
          </p>
          <Link href="/shop" className="button mt-5 hidden self-start bg-white text-ink hover:bg-mist lg:inline-flex">
            Shop all products
          </Link>
        </div>
        <ul className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:mt-0 lg:min-h-0 lg:grid-rows-2 lg:gap-3">
          {spotlight.map((product, index) => (
            <li key={product.slug} className={index === 0 ? "col-span-2 aspect-[5/4] sm:row-span-2 sm:aspect-auto lg:min-h-0" : "aspect-square lg:aspect-auto lg:min-h-0"}>
              <SpotlightTile product={product} large={index === 0} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-label="Ads" className="pt-4 lg:pt-3">
        <ul className="shell flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto [scrollbar-width:none] sm:scroll-px-6 lg:grid lg:grid-cols-[5fr_5fr_3fr]">
          {topAds.map((ad) => (
            <li key={ad.storeSlug} className="w-[86vw] max-w-md shrink-0 snap-start lg:w-auto lg:max-w-none">
              <AdBanner ad={ad} />
            </li>
          ))}
          <li className="w-[62vw] max-w-xs shrink-0 snap-start lg:w-auto lg:max-w-none">
            <Link
              href="/#sell"
              className="flex h-full min-h-52 flex-col justify-between rounded-lg border-2 border-dashed border-palm p-4 text-palm hover:bg-mist lg:min-h-60 lg:p-6"
            >
              <span className="font-display text-[1.75rem] font-bold leading-[0.98] tracking-[-0.04em]">Your ad here</span>
              <span className="leading-snug">Put your store in front of every shopper. Ads open with vendor sign-up.</span>
            </Link>
          </li>
        </ul>
      </section>

      <section aria-labelledby="categories-title" className="pt-9 lg:pt-14">
        <h2 id="categories-title" className="heading shell">
          Shop by category
        </h2>
        <ul className="shell mt-4 flex gap-3 overflow-x-auto [scrollbar-width:none] lg:mt-6 lg:grid lg:grid-cols-7">
          {categories.map((category) => (
            <li key={category} className="w-28 shrink-0 lg:w-auto">
              <CategoryLink category={category} className="group block">
                <span className="block aspect-square overflow-hidden rounded-lg bg-mist">
                  <Photo name={categoryPhotos[category]} alt="" sizes="(min-width: 1024px) 13vw, 112px" className="zoom" />
                </span>
                <span className="mt-2 block font-medium leading-tight">{category}</span>
              </CategoryLink>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="products-title" className="shell pt-10 lg:pt-16">
        <div className="mb-4 flex items-center justify-between gap-4 lg:mb-6">
          <h2 id="products-title" className="heading">
            All products
          </h2>
          <AreaSelect />
        </div>
        <ProductGrid products={feed.slice(0, shelf)} showStore showAds />
      </section>

      <section id="lives" className="mt-12 bg-ink py-10 text-white lg:mt-20 lg:py-16">
        <h2 className="heading shell">Shop the lives</h2>
        <ul className="shell mt-5 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto [scrollbar-width:none] sm:scroll-px-6 sm:gap-5 lg:mt-8 lg:grid lg:grid-cols-4">
          {lives.map((live) => (
            <li key={live.photo} className="w-[62vw] max-w-72 shrink-0 snap-start lg:w-auto lg:max-w-none">
              <LiveCard live={live} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="bargains-title" className="pt-10 lg:pt-16">
        <h2 id="bargains-title" className="heading shell">
          Under {formatCedi(bargainPrice)}
        </h2>
        <ProductRow products={bargains} />
      </section>

      <StoreFeature store={featuredStore} />

      <section id="stores" aria-labelledby="stores-title" className="pt-10 lg:pt-16">
        <div className="shell flex items-center justify-between gap-4">
          <h2 id="stores-title" className="heading">
            More stores to visit
          </h2>
          <Link href="/stores" className="shrink-0 py-2 font-medium underline underline-offset-4">
            All stores
          </Link>
        </div>
        <ul className="shell mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto [scrollbar-width:none] sm:scroll-px-6 sm:gap-4 lg:mt-6 lg:grid lg:grid-cols-4">
          {stores
            .filter((store) => store !== featuredStore)
            .slice(0, 4)
            .map((store) => (
              <li key={store.slug} className="w-[78vw] max-w-80 shrink-0 snap-start lg:w-auto lg:max-w-none">
                <StoreCard store={store} />
              </li>
            ))}
        </ul>
      </section>

      <section aria-label="Ad" className="shell pt-10 lg:pt-16">
        <AdBanner ad={wideAd} wide />
      </section>

      <section aria-labelledby="more-title" className="shell pt-10 lg:pt-16">
        <h2 id="more-title" className="heading mb-4 lg:mb-6">
          Keep browsing
        </h2>
        <ProductGrid products={feed.slice(shelf, shelf * 2)} showStore showAds />
        <div className="mt-9 text-center">
          <CategoryLink category="All" className="button">
            See all {mixedProducts.length} products
          </CategoryLink>
        </div>
      </section>

      <section id="sell" className="mt-12 grid bg-palm text-white lg:mt-20 lg:grid-cols-2">
        <div className="aspect-[4/3] bg-palm-deep lg:aspect-auto lg:min-h-[44rem]">
          <Photo
            name="sell"
            alt="Vendor arranging folded wax print fabric at a stall"
            sizes="(min-width: 1024px) 50vw, 100vw"
          />
        </div>
        <div className="self-center px-4 py-14 sm:px-6 lg:px-16 xl:px-24">
          <h2 className="title">You go live. We keep the shop open.</h2>
          <ul className="mt-9 max-w-xl divide-y divide-white/25">
            {sellPoints.map((point) => (
              <li key={point.title} className="py-5">
                <h3 className="text-xl font-semibold">{point.title}</h3>
                <p className="mt-1 text-lg leading-snug text-white/85">{point.text}</p>
              </li>
            ))}
          </ul>
          <p className="mt-6 text-lg font-semibold">Vendor sign-up opens soon.</p>
        </div>
      </section>
    </main>
  );
}

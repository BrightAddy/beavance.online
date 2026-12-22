import Link from "next/link";
import { AreaSelect } from "@/components/area-select";
import { LiveCard } from "@/components/live-card";
import { Photo } from "@/components/photo";
import { ProductGrid } from "@/components/product-grid";
import { SearchBox } from "@/components/search-box";
import { StoreCard } from "@/components/store-card";
import { mixedProducts, stores } from "@/lib/catalogue";
import { lives } from "@/lib/lives";

const sellPoints = [
  { title: "Your own store link", text: "Put it in your bio and say it on air, whichever app you use." },
  { title: "Prices people can see", text: "Photos, sizes and cedi prices are on the page, so nobody has to ask in the comments." },
  { title: "Orders in one list", text: "Stop scrolling through messages to work out who wanted what." },
];

/** How many products show before the first break in the page. */
const firstShelf = 12;

export function HomeView() {
  return (
    <main>
      <div className="shell pt-3 lg:hidden">
        <SearchBox />
      </div>
      <section aria-labelledby="products-title" className="shell pt-4 lg:pt-8">
        <div className="mb-3 flex items-center justify-between gap-4 lg:mb-6">
          <h1 id="products-title" className="heading">
            Shop every store
          </h1>
          <AreaSelect />
        </div>
        <ProductGrid products={mixedProducts.slice(0, firstShelf)} showStore first />
      </section>

      <section className="relative isolate mt-10 flex min-h-[30rem] items-end overflow-hidden bg-cinema text-white md:min-h-[34rem] md:items-center lg:mt-16">
        <div className="absolute inset-0 -z-10 md:left-auto md:w-[58%]">
          <Photo name="hero" alt="" sizes="(min-width: 768px) 58vw, 100vw" className="object-top md:object-[50%_20%]" />
          <div className="absolute inset-0 bg-linear-to-t from-cinema via-cinema/20 via-55% to-transparent md:bg-linear-to-r md:via-transparent md:via-40%" />
        </div>
        <div className="shell w-full py-7 md:py-16">
          <h2 className="max-w-[11ch] text-[clamp(3rem,1.500rem+6vw,6.500rem)] font-bold leading-[0.9] tracking-[-0.05em]">
            Seen it live? Buy it here.
          </h2>
          <p className="mt-4 max-w-md text-lg leading-snug md:text-xl">
            The best of Ghana’s Facebook, Instagram and TikTok sellers, in one place.
          </p>
        </div>
      </section>

      <section id="lives" className="bg-ink py-10 text-white lg:py-16">
        <h2 className="heading shell">Shop the lives</h2>
        <ul className="shell mt-5 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto [scrollbar-width:none] sm:scroll-px-6 sm:gap-5 lg:mt-8 lg:grid lg:grid-cols-4">
          {lives.map((live) => (
            <li key={live.photo} className="w-[62vw] max-w-72 shrink-0 snap-start lg:w-auto lg:max-w-none">
              <LiveCard live={live} />
            </li>
          ))}
        </ul>
      </section>

      <section id="stores" aria-labelledby="stores-title" className="pt-10 lg:pt-16">
        <div className="shell flex items-center justify-between gap-4">
          <h2 id="stores-title" className="heading">
            Stores
          </h2>
          <Link href="/stores" className="py-2 font-medium underline underline-offset-4">
            All stores
          </Link>
        </div>
        <ul className="shell mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto [scrollbar-width:none] sm:scroll-px-6 sm:gap-4 lg:mt-6 lg:grid lg:grid-cols-4">
          {stores.slice(0, 4).map((store) => (
            <li key={store.slug} className="w-[78vw] max-w-80 shrink-0 snap-start lg:w-auto lg:max-w-none">
              <StoreCard store={store} />
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="more-title" className="shell pt-10 lg:pt-16">
        <h2 id="more-title" className="heading mb-4 lg:mb-6">
          More products
        </h2>
        <ProductGrid products={mixedProducts.slice(firstShelf)} showStore />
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

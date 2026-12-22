import Link from "next/link";
import { LiveCard } from "@/components/live-card";
import { Photo } from "@/components/photo";
import { SearchBox } from "@/components/search-box";
import { StoreRow } from "@/components/store-row";
import { getStoreProducts, stores } from "@/lib/catalogue";
import { lives } from "@/lib/lives";

const sellPoints = [
  { title: "Your own store link", text: "Put it in your bio and say it on air, whichever app you use." },
  { title: "Prices people can see", text: "Photos, sizes and cedi prices are on the page, so nobody has to ask in the comments." },
  { title: "Orders in one list", text: "Stop scrolling through messages to work out who wanted what." },
];

export function HomeView() {
  return (
    <main>
      <div className="shell py-3 lg:hidden">
        <SearchBox />
      </div>
      <section className="relative isolate flex min-h-[min(34rem,calc(100svh-19rem))] items-end overflow-hidden bg-cinema text-white md:min-h-[min(42rem,calc(100svh-9rem))] md:items-center">
        <div className="absolute inset-0 -z-10 md:left-auto md:w-[58%]">
          <Photo name="hero" alt="" sizes="(min-width: 768px) 58vw, 100vw" priority className="object-top md:object-[50%_20%]" />
          <div className="absolute inset-0 bg-linear-to-t from-cinema via-cinema/20 via-55% to-transparent md:bg-linear-to-r md:via-transparent md:via-40%" />
        </div>
        <div className="shell w-full py-7 md:py-16">
          <h1 className="max-w-[11ch] text-[clamp(3rem,1.500rem+7.500vw,8rem)] font-bold leading-[0.9] tracking-[-0.05em]">
            Seen it live? Buy it here.
          </h1>
          <p className="mt-4 max-w-md text-lg leading-snug md:text-xl">
            The best of Ghana’s Facebook, Instagram and TikTok sellers, in one place.
          </p>
          <Link href="/#stores" className="button mt-5 h-14 bg-white px-9 text-lg text-ink hover:bg-mist">
            See the stores
          </Link>
        </div>
      </section>

      <section id="stores" aria-labelledby="stores-title" className="pt-8 lg:pt-14">
        <h2 id="stores-title" className="title shell">
          Stores
        </h2>
        <ul className="shell mt-5 flex gap-4 overflow-x-auto [scrollbar-width:none] lg:gap-10">
          {stores.map((store) => (
            <li key={store.slug} className="shrink-0">
              <Link href={`/${store.slug}`} className="group block w-21 text-center lg:w-32">
                <span className="block aspect-square overflow-hidden rounded-full border-2 border-white bg-mist ring-2 ring-palm">
                  <Photo name={`${getStoreProducts(store.slug)[0].slug}-1`} alt="" sizes="128px" className="zoom" />
                </span>
                <span className="mt-2.5 block text-sm font-medium leading-tight lg:text-base">{store.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {stores.slice(0, 3).map((store) => (
        <StoreRow key={store.slug} store={store} />
      ))}

      <section id="lives" className="mt-14 bg-ink py-12 text-white lg:mt-24 lg:py-20">
        <h2 className="title shell">Shop the lives</h2>
        <ul className="shell mt-6 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto [scrollbar-width:none] sm:scroll-px-6 sm:gap-5 lg:mt-10 lg:grid lg:grid-cols-4">
          {lives.map((live) => (
            <li key={live.photo} className="w-[68vw] max-w-80 shrink-0 snap-start lg:w-auto lg:max-w-none">
              <LiveCard live={live} />
            </li>
          ))}
        </ul>
      </section>

      {stores.slice(3).map((store) => (
        <StoreRow key={store.slug} store={store} />
      ))}

      <section id="sell" className="mt-14 grid bg-palm text-white lg:mt-24 lg:grid-cols-2">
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

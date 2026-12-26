"use client";

import Link from "next/link";
import { AdBanner } from "@/components/ad-banner";
import { AreaSelect } from "@/components/area-select";
import { useCatalogue } from "@/components/catalogue-context";
import { CategoryLink } from "@/components/category-link";
import { DealRow } from "@/components/deal-row";
import { Icon, type IconName } from "@/components/icons";
import { LiveCard } from "@/components/live-card";
import { Photo } from "@/components/photo";
import { ProductFeed } from "@/components/product-feed";
import { ProductRow } from "@/components/product-row";
import { StoreCard } from "@/components/store-card";
import { topAds, wideAd } from "@/lib/ads";
import { formatCedi } from "@/lib/catalogue";
import { sellHref, sellingOpen } from "@/lib/database";
import { lives } from "@/lib/lives";
import { bargainPrice, homePicks } from "@/lib/picks";

const reasons: { icon: IconName; text: string }[] = [
  { icon: "live", text: "Watch sellers live" },
  { icon: "stores", text: sellingOpen ? "Stores across Ghana" : "Stores from Accra to Tamale" },
  { icon: "tag", text: "Every price in cedi" },
  { icon: "cart", text: "One cart for every store" },
];

const sellPoints = [
  { title: "Your own store link", text: "Put it in your bio and say it on air, whichever app you use." },
  { title: "Prices people can see", text: "Photos, sizes and cedi prices are on the page, so nobody has to ask in the comments." },
  { title: "Orders in one list", text: "Stop scrolling through messages to work out who wanted what." },
];

export function HomeView() {
  const catalogue = useCatalogue();
  const { mixedProducts, stores } = catalogue;
  const { topPicks, topBargains, bargains } = homePicks(catalogue);
  // Top picks come last here, since they already show above.
  const feed = [...mixedProducts.filter((product) => !topPicks.includes(product)), ...topPicks];

  return (
    <main>
      <div className="shell pt-3">
        <div className="flex items-center justify-between gap-4 rounded-full bg-palm py-1 pl-4 pr-1 text-white lg:pl-6">
          <ul aria-label="Why shop on Beavance" className="flex min-w-0 flex-1 gap-x-8 text-sm font-medium lg:text-base">
            {reasons.map(({ icon, text }, index) => (
              <li key={text} className={`items-center gap-2 ${index === 0 ? "flex min-w-0" : index === 3 ? "hidden xl:flex" : "hidden lg:flex"}`}>
                <Icon name={icon} className="size-5 shrink-0" />
                <span className="truncate">{text}</span>
              </li>
            ))}
          </ul>
          <AreaSelect />
        </div>
      </div>

      <section aria-labelledby="picks-title" className="pt-3">
        <CategoryLink category="All" className="group block bg-live text-white [--focus:var(--color-ink)]">
          <span className="shell flex min-h-13 items-center justify-center gap-2 py-2 lg:min-h-14">
            <h1 id="picks-title" className="text-[clamp(1.500rem,6.600vw,2.125rem)] font-extrabold italic leading-none tracking-[-0.045em]">
              Seen it live? Buy it here.
            </h1>
            <Icon name="right" className="size-6 shrink-0 lg:size-8" />
          </span>
        </CategoryLink>
        {mixedProducts.length > 0 ? (
          <div className="shell mt-3 grid gap-5 lg:grid-cols-2 lg:gap-3">
            <DealRow title="Top picks" icon="star" tone="text-palm" href="/shop" more="See all" products={topPicks} />
            {topBargains.length > 0 && (
              <DealRow
                title={`Under ${formatCedi(bargainPrice)}`}
                icon="tag"
                tone="text-alert"
                href="/#budget"
                more="See more"
                products={topBargains}
              />
            )}
          </div>
        ) : (
          <p className="shell py-16 text-center text-lg">The first stores are setting up. Come back soon.</p>
        )}
      </section>

      {!sellingOpen && (
        <section aria-label="Ads" className="pt-6 lg:pt-8">
          <ul className="shell flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto [scrollbar-width:none] sm:scroll-px-6 lg:grid lg:grid-cols-[5fr_5fr_3fr]">
            {topAds.map((ad) => (
              <li key={ad.storeSlug} className="w-[86vw] max-w-md shrink-0 snap-start lg:w-auto lg:max-w-none">
                <AdBanner ad={ad} />
              </li>
            ))}
            <li className="w-[62vw] max-w-xs shrink-0 snap-start lg:w-auto lg:max-w-none">
              <Link
                href={sellHref}
                className="flex h-full min-h-52 flex-col justify-between rounded-lg border-2 border-dashed border-palm p-4 text-palm hover:bg-mist lg:min-h-60 lg:p-6"
              >
                <span className="font-display text-[1.75rem] font-bold leading-[0.98] tracking-[-0.04em]">Your ad here</span>
                <span className="leading-snug">Put your store in front of every shopper. Ads open with vendor sign-up.</span>
              </Link>
            </li>
          </ul>
        </section>
      )}

      {mixedProducts.length > 0 && (
        <section aria-labelledby="products-title" className="shell pt-9 lg:pt-12">
          <h2
            id="products-title"
            className="mb-3 text-center text-[1.625rem] font-extrabold uppercase leading-tight tracking-[-0.02em] lg:mb-4 lg:text-3xl"
          >
            What are you looking for?
          </h2>
          <ProductFeed products={feed} />
        </section>
      )}

      {!sellingOpen && (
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
      )}

      {bargains.length > 0 && (
        <section id="budget" aria-labelledby="bargains-title" className="pt-10 lg:pt-16">
          <h2 id="bargains-title" className="heading shell">
            Under {formatCedi(bargainPrice)}
          </h2>
          <ProductRow products={bargains} />
        </section>
      )}

      {stores.length > 0 && (
        <section id="stores" aria-labelledby="stores-title" className="pt-10 lg:pt-16">
          <div className="shell flex items-center justify-between gap-4">
            <h2 id="stores-title" className="heading">
              Stores to visit
            </h2>
            <Link href="/stores" className="shrink-0 py-2 font-medium underline underline-offset-4">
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
      )}

      {!sellingOpen && (
        <section aria-label="Ad" className="shell pt-10 lg:pt-16">
          <AdBanner ad={wideAd} wide />
        </section>
      )}

      <section id="sell" className="mt-12 grid bg-palm text-white lg:mt-20 lg:grid-cols-2">
        <div className="aspect-[4/3] bg-palm-deep lg:aspect-auto lg:min-h-[44rem]">
          <Photo name="sell" alt="Vendor arranging folded wax print fabric at a stall" sizes="(min-width: 1024px) 50vw, 100vw" />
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
          {sellingOpen ? (
            <Link href={sellHref} className="button mt-6 bg-white text-palm hover:bg-mist">
              Open your store
            </Link>
          ) : (
            <p className="mt-6 text-lg font-semibold">Vendor sign-up opens soon.</p>
          )}
        </div>
      </section>
    </main>
  );
}

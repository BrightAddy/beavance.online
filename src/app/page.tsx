import { LivePreview } from "@/components/live-preview";
import { Logo } from "@/components/logo";
import { ProductBrowser } from "@/components/product-browser";
import { SearchProvider } from "@/components/search-context";
import { SiteHeader } from "@/components/site-header";

const steps = [
  { title: "Watch the live", text: "Follow vendors you like on Facebook, Instagram or TikTok, as you do now." },
  { title: "Find the item here", text: "Everything they show is listed on Beavance with its price, sizes and photos." },
  { title: "Order in a few taps", text: "Buy it on Beavance instead of sending a message and waiting for a reply." },
];

const vendorPoints = [
  { title: "One shop for every live", text: "Share a single link, whichever app you go live on." },
  { title: "Clear prices in cedis", text: "Buyers see the price and sizes without asking in the comments." },
  { title: "Orders in one list", text: "No more searching through comments and messages to see who wants what." },
];

export default function Home() {
  return (
    <SearchProvider>
      <div id="top">
        <SiteHeader />

        <main>
          <section className="bg-pine-deep text-white">
            <div className="mx-auto grid max-w-7xl items-center gap-12 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.25fr_1fr] lg:gap-16 lg:px-8 lg:py-20">
              <div>
                <h1 className="text-[2.625rem] font-semibold leading-[1.05] tracking-[-0.03em] sm:text-6xl lg:text-7xl">
                  Shop Ghana’s live sales in one place
                </h1>
                <p className="mt-6 max-w-xl text-lg leading-relaxed text-white/85">
                  Vendors go live on Facebook, Instagram and TikTok. Beavance is where you find what they showed, see
                  the price in cedis and buy it.
                </p>
                <div className="mt-8 flex flex-wrap gap-3 font-semibold">
                  <a href="#shop" className="rounded-lg bg-marigold px-6 py-3.5 text-ink hover:bg-white">
                    Browse the shop
                  </a>
                  <a href="#sell" className="rounded-lg border border-white/40 px-6 py-3.5 hover:border-white">
                    Sell on Beavance
                  </a>
                </div>
                <p className="mt-6 text-white/85">Opening soon in Ghana.</p>
              </div>
              <LivePreview />
            </div>
          </section>

          <section id="shop" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
            <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">Seen on live</h2>
            <p className="mt-3 max-w-2xl text-muted">
              These are sample items that show how the shop will look. Buying opens when our first vendors join.
            </p>
            <ProductBrowser />
          </section>

          <section id="how-it-works" className="bg-mist">
            <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-24">
              <h2 className="text-3xl font-semibold tracking-tight sm:text-4xl">How buying will work</h2>
              <ol className="mt-10 grid gap-8 md:grid-cols-3 md:gap-10">
                {steps.map((step, index) => (
                  <li key={step.title} className="border-t-2 border-pine pt-5">
                    <h3 className="text-xl font-semibold">
                      {index + 1}. {step.title}
                    </h3>
                    <p className="mt-2 leading-relaxed text-muted">{step.text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          <section id="sell" className="bg-marigold">
            <div className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-24">
              <div>
                <h2 className="text-4xl font-semibold leading-[1.08] tracking-[-0.025em] sm:text-5xl">
                  You run the live. Beavance keeps the orders.
                </h2>
                <p className="mt-5 max-w-lg text-lg leading-relaxed">
                  We are building a shop for vendors who already sell on social media and want an easier way to take
                  orders.
                </p>
                <p className="mt-6 text-lg font-semibold">
                  Vendor sign-up opens soon
                </p>
              </div>
              <ul className="divide-y divide-ink/25 self-center">
                {vendorPoints.map((point) => (
                  <li key={point.title} className="py-5 first:pt-0 last:pb-0">
                    <h3 className="text-xl font-semibold">{point.title}</h3>
                    <p className="mt-1 leading-relaxed">{point.text}</p>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        </main>

        <footer className="bg-ink text-white">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-8 gap-y-6 px-4 py-10 sm:px-6 lg:px-8">
            <Logo inverted />
            <nav aria-label="Footer" className="-mx-3 flex flex-wrap">
              <a href="#shop" className="px-3 py-2.5 hover:underline">
                Shop
              </a>
              <a href="#how-it-works" className="px-3 py-2.5 hover:underline">
                How it works
              </a>
              <a href="#sell" className="px-3 py-2.5 hover:underline">
                Sell
              </a>
            </nav>
            <p className="w-full text-sm text-white/75">© 2026 Beavance. Made for Ghana.</p>
          </div>
        </footer>
      </div>
    </SearchProvider>
  );
}

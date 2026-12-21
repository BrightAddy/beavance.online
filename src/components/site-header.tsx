import { Logo } from "./logo";
import { SearchBox } from "./search-box";

export function SiteHeader() {
  return (
    <header className="border-b border-line bg-white md:sticky md:top-0 md:z-20">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3 sm:px-6 lg:px-8">
        <a href="#top" aria-label="Beavance home" className="rounded-lg">
          <Logo />
        </a>
        <div className="order-last w-full md:order-none md:w-auto md:max-w-md md:flex-1">
          <SearchBox />
        </div>
        <nav aria-label="Main" className="ml-auto flex items-center gap-1 text-[0.9375rem] font-medium">
          <a href="#shop" className="hidden rounded-lg px-3 py-2.5 hover:bg-mist sm:block">
            Shop
          </a>
          <a href="#how-it-works" className="hidden rounded-lg px-3 py-2.5 hover:bg-mist sm:block">
            How it works
          </a>
          <a href="#sell" className="rounded-lg bg-pine px-4 py-2.5 text-white hover:bg-pine-deep sm:ml-2">
            Sell
          </a>
        </nav>
      </div>
    </header>
  );
}

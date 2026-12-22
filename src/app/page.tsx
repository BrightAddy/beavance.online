import Link from "next/link";
import { CategoryLink } from "@/components/category-link";
import { Photo } from "@/components/photo";
import { ProductList } from "@/components/product-list";
import { lives } from "@/lib/lives";
import { formatCedi, getProduct } from "@/lib/products";

const edits = [
  { category: "Fashion", photo: "edit-fashion", className: "col-span-2 aspect-[4/3] md:row-span-2 md:aspect-auto" },
  { category: "Beauty", photo: "edit-beauty", className: "aspect-[3/4] md:aspect-[4/3]" },
  { category: "Home", photo: "edit-home", className: "aspect-[3/4] md:aspect-[4/3]" },
] as const;

const sellPoints = [
  { title: "One link for every live", text: "Put your shop link in your bio and say it on air, whichever app you use." },
  { title: "Prices people can see", text: "Sizes, stock and cedi prices are on the page, so nobody has to ask in the comments." },
  { title: "Orders in one list", text: "Stop scrolling through messages to work out who wanted what." },
];

export default function Home() {
  return (
    <main>
      <section className="relative isolate flex min-h-[calc(100svh-15.500rem)] items-end overflow-hidden bg-cinema text-white md:min-h-[min(48rem,calc(100svh-7rem))] md:items-center">
        <div className="absolute inset-0 -z-10 md:left-auto md:w-[58%]">
          <Photo name="hero" alt="" sizes="(min-width: 768px) 58vw, 100vw" priority className="object-top md:object-[50%_20%]" />
          <div className="absolute inset-0 bg-linear-to-t from-cinema via-cinema/20 via-55% to-transparent md:bg-linear-to-r md:via-transparent md:via-40%" />
        </div>
        <div className="shell w-full py-10 md:py-16">
          <h1 className="max-w-[11ch] text-[clamp(3.250rem,1.500rem+7.500vw,8rem)] font-bold leading-[0.9] tracking-[-0.05em]">
            Seen it live? Buy it here.
          </h1>
          <p className="mt-5 max-w-md text-lg leading-snug md:text-xl">
            The best of Ghana’s Facebook, Instagram and TikTok sellers, in one shop.
          </p>
          <Link href="/#shop" className="button mt-7 h-14 bg-white px-9 text-lg text-ink hover:bg-mist">
            Shop now
          </Link>
        </div>
      </section>

      <section id="lives" className="py-14 lg:py-24">
        <div className="shell">
          <h2 className="title">Shop the lives</h2>
        </div>
        <ul className="shell mt-7 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto [scrollbar-width:none] sm:gap-5 lg:mt-10 lg:grid lg:grid-cols-4">
          {lives.map((live) => {
            const product = getProduct(live.productSlug)!;
            return (
              <li key={live.photo} className="w-[68vw] max-w-80 shrink-0 snap-start lg:w-auto lg:max-w-none">
                <Link
                  href={`/product/${product.slug}`}
                  className="group relative isolate flex aspect-[9/15] flex-col justify-between overflow-hidden rounded-md bg-mist p-3"
                >
                  <Photo
                    name={live.photo}
                    alt={live.alt}
                    sizes="(min-width: 1024px) 24vw, 68vw"
                    className="zoom absolute inset-0 -z-10"
                  />
                  <span className="self-start rounded-full bg-ink/80 px-3 py-1.5 text-sm font-medium text-white">
                    {live.vendor} on {live.platform}
                  </span>
                  <span className="flex items-center gap-3 rounded-md bg-white p-2">
                    <span className="size-14 shrink-0 overflow-hidden rounded-sm bg-mist">
                      <Photo name={product.slug} alt="" sizes="56px" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">{product.name}</span>
                      <span className="block font-semibold">{formatCedi(product.price)}</span>
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-label="Shop by category" className="shell">
        <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3">
          {edits.map((edit) => (
            <li key={edit.category} className={edit.className}>
              <CategoryLink
                category={edit.category}
                className="group relative isolate flex size-full items-end overflow-hidden rounded-md bg-ink p-5 text-white lg:p-8"
              >
                <Photo
                  name={edit.photo}
                  alt=""
                  sizes="(min-width: 768px) 66vw, 100vw"
                  className="zoom absolute inset-0 -z-20 object-[50%_22%]"
                />
                <span className="absolute inset-0 -z-10 bg-linear-to-t from-ink/70 to-transparent to-60%" />
                <span className="title font-display">{edit.category}</span>
              </CategoryLink>
            </li>
          ))}
        </ul>
      </section>

      <section id="shop" className="shell py-14 lg:py-24">
        <h2 className="title">New in the shop</h2>
        <ProductList />
      </section>

      <section id="sell" className="bg-palm text-white">
        <div className="grid lg:grid-cols-2">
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
            <p className="mt-6 text-lg font-semibold">Vendor sign-up opens soon.</p>
          </div>
        </div>
      </section>
    </main>
  );
}

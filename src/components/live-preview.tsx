import { formatCedi, products } from "@/lib/products";

const dress = products[0];

/** An illustration of a vendor's live sale with the item for sale pinned to it. */
export function LivePreview() {
  return (
    <div
      role="img"
      aria-label={`Illustration of a live sale on a phone, with a ${dress.name} for ${formatCedi(dress.price)} pinned to it`}
      className="relative mx-auto w-full max-w-[21rem] pb-10 sm:pr-10 lg:max-w-[24rem]"
    >
      <div aria-hidden="true" className="relative aspect-[10/17] overflow-hidden rounded-[2.5rem] border-[7px] border-ink bg-[#17684e]">
        {/* Ring light behind the dress */}
        <div className="absolute left-1/2 top-[13%] aspect-square w-[84%] -translate-x-1/2 rounded-full border-[14px] border-[#fff6de]" />
        <div className="absolute inset-x-0 bottom-0 h-[24%] bg-[#0f523d]" />
        <img
          src="/products/dress-cutout.svg"
          alt=""
          width={200}
          height={330}
          className="absolute left-1/2 top-[17%] h-[62%] w-auto max-w-none -translate-x-1/2"
        />

        <div className="absolute inset-x-4 top-4 flex items-center justify-between text-xs font-semibold text-white">
          <span className="flex items-center gap-1.5 rounded-md bg-live px-2 py-1">
            <span className="live-dot size-1.5 rounded-full bg-white" />
            LIVE
          </span>
          <span className="rounded-md bg-ink/70 px-2 py-1">Sample</span>
        </div>

        <div className="absolute bottom-20 left-3 space-y-1.5 text-[0.8125rem] text-white">
          <p className="w-fit rounded-xl bg-ink/75 px-3 py-1.5">Do you have size 12?</p>
          <p className="w-fit rounded-xl bg-ink/75 px-3 py-1.5">Can you deliver to Kumasi?</p>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="absolute bottom-0 left-6 right-0 flex items-center gap-3 rounded-2xl bg-white p-3 text-ink shadow-[0_18px_40px_-12px_rgb(0_0_0/0.5)] sm:left-16"
      >
        <img src="/products/dress.svg" alt="" width={64} height={64} className="size-16 rounded-xl" />
        <div className="min-w-0">
          <p className="truncate text-sm">{dress.name}</p>
          <p className="text-lg font-semibold">{formatCedi(dress.price)}</p>
        </div>
      </div>
    </div>
  );
}

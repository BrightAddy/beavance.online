"use client";

import { useRef, useState } from "react";
import { productPhotos, type Product } from "@/lib/catalogue";
import { Icon } from "./icons";
import { Photo } from "./photo";

/** All photos of one item: swipe on a phone, or use the arrows and thumbnails. */
export function Gallery({ product, sizes, priority, page = false }: { product: Product; sizes: string; priority?: boolean; /** Square photos, with the small ones down the side on computers. */ page?: boolean }) {
  const track = useRef<HTMLUListElement>(null);
  const [current, setCurrent] = useState(0);
  const photos = productPhotos(product);

  function show(index: number) {
    const list = track.current;
    list?.scrollTo({ left: index * list.clientWidth, behavior: "smooth" });
  }

  const arrow =
    "absolute top-1/2 hidden size-11 -translate-y-1/2 cursor-pointer place-items-center rounded-full bg-white disabled:invisible md:grid";

  return (
    <div className={page ? "lg:flex lg:flex-row-reverse lg:items-start lg:gap-3" : undefined}>
      <div className={`relative ${page ? "min-w-0 flex-1" : ""}`}>
        <ul
          ref={track}
          tabIndex={0}
          aria-label={`Photos of ${product.name}`}
          onScroll={(event) => setCurrent(Math.round(event.currentTarget.scrollLeft / event.currentTarget.clientWidth))}
          className="flex snap-x snap-mandatory overflow-x-auto bg-mist [scrollbar-width:none]"
        >
          {photos.map((name, index) => (
            <li key={name} className={`w-full shrink-0 snap-center ${page ? "aspect-square" : "aspect-[4/5]"}`}>
              <Photo
                name={name}
                alt={`${product.name}, photo ${index + 1} of ${photos.length}`}
                sizes={sizes}
                priority={priority && index === 0}
              />
            </li>
          ))}
        </ul>
        <button type="button" aria-label="Previous photo" disabled={current === 0} onClick={() => show(current - 1)} className={`${arrow} left-3`}>
          <Icon name="left" />
        </button>
        <button type="button" aria-label="Next photo" disabled={current === photos.length - 1} onClick={() => show(current + 1)} className={`${arrow} right-3`}>
          <Icon name="right" />
        </button>
        <span className="absolute bottom-3 right-3 rounded-full bg-ink/80 px-3 py-1 text-sm font-medium text-white" aria-hidden="true">
          {current + 1}/{photos.length}
        </span>
      </div>
      <ul className={`flex gap-2 px-4 pt-2 md:px-0 ${page ? "lg:flex-col lg:pt-0" : ""}`}>
        {photos.map((name, index) => (
          <li key={name}>
            <button
              type="button"
              aria-label={`Show photo ${index + 1}`}
              aria-current={current === index}
              onClick={() => show(index)}
              className="block h-20 w-16 cursor-pointer overflow-hidden rounded-md border-2 border-transparent bg-mist aria-[current=true]:border-ink"
            >
              <Photo name={name} alt="" sizes="64px" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

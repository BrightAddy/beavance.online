import { databaseUrl } from "./database";

/** Sample photos are in public/photos, saved as name-width.webp. Sources are in PHOTO-CREDITS.md. */
const sampleWidths = [480, 960, 1440];
/** Sellers' photos are in the database's photo store as <seller>/<photo>-<width>.jpg, so their names have a slash. */
export const sellerWidths = [480, 960];

export function photoSources(name: string) {
  const [widths, url] = name.includes("/")
    ? [sellerWidths, (width: number) => `${databaseUrl}/storage/v1/object/public/photos/${name}-${width}.jpg`]
    : [sampleWidths, (width: number) => `/photos/${name}-${width}.webp`];
  return { src: url(960), srcSet: widths.map((width) => `${url(width)} ${width}w`).join(", ") };
}

/** The photo for link previews. Samples have a JPEG copy, since WhatsApp and others do not all read WebP. */
export function shareUrl(photo: string) {
  return photo.includes("/") ? photoSources(photo).src : `/photos/${photo.replace(/-\d+$/, "")}-share.jpg`;
}

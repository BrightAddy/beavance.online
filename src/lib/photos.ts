/** Photographs in public/photos, saved as name-width.webp. Sources are in PHOTO-CREDITS.md. */
export const photoWidths = [480, 960, 1600] as const;

/** JPEG copy for link previews, since WhatsApp and others do not all read WebP. */
export function shareUrl(name: string) {
  return `/photos/${name}-share.jpg`;
}

export function photoUrl(name: string, width: (typeof photoWidths)[number]) {
  return `/photos/${name}-${width}.webp`;
}

/** Photographs in public/photos, saved as name-width.webp. Sources are in PHOTO-CREDITS.md. */
export const photoWidths = [480, 960, 1440] as const;

export function photoUrl(name: string, width: (typeof photoWidths)[number]) {
  return `/photos/${name}-${width}.webp`;
}

/** JPEG copy for link previews, since WhatsApp and others do not all read WebP. */
export function shareUrl(slug: string) {
  return `/photos/${slug}-share.jpg`;
}

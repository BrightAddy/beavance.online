/** Photographs in public/photos, saved as name-width.webp. Sources are in public/photos/CREDITS.md. */
export const photoWidths = [480, 960, 1600] as const;

export function photoUrl(name: string, width: (typeof photoWidths)[number]) {
  return `/photos/${name}-${width}.webp`;
}

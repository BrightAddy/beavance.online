import { sellerWidths } from "@/lib/photos";

/**
 * Makes a phone photo small enough to upload on mobile data, in each size the site uses.
 * Redrawing it also drops the hidden details phones add, such as where it was taken.
 */
export async function shrinkPhoto(file: File): Promise<{ width: number; blob: Blob }[]> {
  const image = await createImageBitmap(file);
  try {
    return await Promise.all(sellerWidths.map(async (width) => ({ width, blob: await draw(image, width) })));
  } finally {
    image.close();
  }
}

/** One readable copy of a photo, for checking a document. */
export async function shrinkDocument(file: File) {
  const image = await createImageBitmap(file);
  try {
    return await draw(image, 1400);
  } finally {
    image.close();
  }
}

function draw(image: ImageBitmap, width: number) {
  // Never larger than the original, and never taller than twice the width.
  const scale = Math.min(1, width / image.width, (width * 2) / image.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d")!;
  // See-through parts would turn black in a JPEG.
  context.fillStyle = "#fff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.imageSmoothingQuality = "high";
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("The photo could not be saved"))), "image/jpeg", 0.82),
  );
}

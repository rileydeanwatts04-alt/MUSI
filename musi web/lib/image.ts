// Shrinks a picture to a square JPEG so it fits in browser storage.
export async function squareImage(file: File, size: number) {
  const img = await createImageBitmap(file), side = Math.min(img.width, img.height);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  c.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
  return c.toDataURL("image/jpeg", 0.75);
}

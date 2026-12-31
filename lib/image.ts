// Shrinks a picture to a square JPEG so it fits in browser storage.
export async function squareImage(file: File, size: number) {
  const img = await createImageBitmap(file), side = Math.min(img.width, img.height);
  const c = document.createElement("canvas");
  c.width = c.height = size;
  c.getContext("2d")!.drawImage(img, (img.width - side) / 2, (img.height - side) / 2, side, side, 0, 0, size, size);
  return c.toDataURL("image/jpeg", 0.75);
}
// Keeps the whole photo and shrinks it until it fits the database limit.
export async function fitImage(file: File, max = 1080, limit = 390000) {
  const img = await createImageBitmap(file), c = document.createElement("canvas");
  for (let size = max; size >= 320; size = Math.round(size * 0.8)) {
    const s = Math.min(1, size / Math.max(img.width, img.height));
    c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    for (const q of [0.85, 0.7]) { const url = c.toDataURL("image/jpeg", q); if (url.length < limit) return url; }
  }
  throw new Error("Picture too large");
}
// A wide profile banner, cropped from the middle and kept small enough to store on the profile.
export async function bannerImage(f: File) {
  const url = URL.createObjectURL(f), img = new Image(); img.src = url; try { await img.decode(); } finally { URL.revokeObjectURL(url); }
  const c = document.createElement("canvas"); c.width = 1500; c.height = 500; const s = Math.max(1500 / img.width, 500 / img.height), w = img.width * s, h = img.height * s;
  c.getContext("2d")!.drawImage(img, (1500 - w) / 2, (500 - h) / 2, w, h);
  for (const q of [0.82, 0.65, 0.5, 0.35]) { const d = c.toDataURL("image/jpeg", q); if (d.length < 390000) return d; } throw new Error("too big");
}

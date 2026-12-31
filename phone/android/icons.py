import os, sys
from PIL import Image, ImageDraw
# The logo is a white note on a black tile. Keep only the note, so phones can cut their own icon shape.
src, res = Image.open(sys.argv[1]).convert("RGBA"), sys.argv[2]; tile = Image.new("RGBA", src.size, "black"); tile.alpha_composite(src)
logo = Image.new("RGBA", src.size, "white"); logo.putalpha(tile.convert("L")); logo = logo.crop(logo.getbbox())
def fit(n, part):
    c = Image.new("RGBA", (n, n)); i = logo.copy(); i.thumbnail((int(n * part), int(n * part)), Image.LANCZOS); c.alpha_composite(i, ((n - i.width) // 2, (n - i.height) // 2)); return c
if __name__ == "__main__":
    for name, k in [("mdpi", 1), ("hdpi", 1.5), ("xhdpi", 2), ("xxhdpi", 3), ("xxxhdpi", 4)]:
        d = f"{res}/mipmap-{name}"; os.makedirs(d, exist_ok=True); fit(int(108 * k), .42).save(d + "/front.png")
        n = int(48 * k); b = Image.new("RGBA", (n * 4, n * 4)); ImageDraw.Draw(b).ellipse((0, 0, n * 4 - 1, n * 4 - 1), fill="black"); b = b.resize((n, n), Image.LANCZOS); b.alpha_composite(fit(n, .56)); b.save(d + "/icon.png")

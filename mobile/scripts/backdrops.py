"""The soft landscapes behind every page: our own trek and gym photos, blurred once here so phones never have to blur them."""
from pathlib import Path
from PIL import Image, ImageFilter, ImageEnhance
import random

A = Path(__file__).resolve().parents[1] / "assets"
W, H = 390, 844
TONES = {  # photo, colour wash from top to bottom: (position, rgb, strength)
    "hills": ("trek", [(0, (24, 88, 110), .96), (.3, (30, 92, 104), .74), (.58, (38, 84, 40), .42), (1, (8, 22, 14), .84)]),
    "forest": ("trek", [(0, (38, 82, 34), .84), (.38, (24, 58, 34), .7), (1, (8, 24, 18), .9)]),
    "sea": ("gym-weights", [(0, (10, 44, 64), .96), (.48, (26, 100, 124), .76), (1, (6, 20, 30), .94)]),
    "dusk": ("home/hero-trek", [(0, (12, 32, 48), .9), (.5, (84, 50, 44), .5), (1, (10, 16, 20), .92)]),
    "night": ("treks-hero", [(0, (12, 20, 20), .88), (.55, (10, 34, 30), .88), (1, (6, 10, 11), .96)]),
}
random.seed(7)
(A / "backdrop").mkdir(exist_ok=True)
for name, (photo, wash) in TONES.items():
    im = Image.open(A / "photos" / f"{photo}.webp").convert("RGB")
    k = max(W / im.width, H / im.height) * 1.3
    im = im.resize((round(im.width * k), round(im.height * k)))
    im = im.filter(ImageFilter.GaussianBlur(34))
    x, y = (im.width - W) // 2, (im.height - H) // 2
    im = ImageEnhance.Brightness(ImageEnhance.Color(im.crop((x, y, x + W, y + H))).enhance(1.25)).enhance(.62)
    px = im.load()
    for j in range(H):
        t = j / (H - 1)
        a, b = next((p, q) for p, q in zip(wash, wash[1:]) if p[0] <= t <= q[0])
        u = (t - a[0]) / (b[0] - a[0])
        rgb = [a[1][c] + (b[1][c] - a[1][c]) * u for c in range(3)]
        s = a[2] + (b[2] - a[2]) * u
        for i in range(W):
            g = random.random() - .5  # a little grain, or the colours show in bands
            px[i, j] = tuple(max(0, min(255, round(px[i, j][c] * (1 - s) + rgb[c] * s + g * 2))) for c in range(3))
    im.save(A / "backdrop" / f"{name}.webp", quality=95, method=6)
    print(name, (A / "backdrop" / f"{name}.webp").stat().st_size)

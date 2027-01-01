"""Packs render.mjs output into one sheet per layer (7 x 2 cells) for the app: python3 pack.py <in dir>"""
import os, sys
from PIL import Image
src, out = sys.argv[1], os.path.join(os.path.dirname(os.path.abspath(__file__)), "../../assets/body")
os.makedirs(out, exist_ok=True)
W, H, COLS = 260, 568, 7
for layer in ("base", "water", "chest", "back", "shoulders", "arms", "core", "legs"):
    sheet = Image.new("RGBA", (W * COLS, H * 2))
    for i in range(13):
        im = Image.open(f"{src}/{layer}-{i * 15}.png").convert("RGBA").convert("RGBa").resize((W, H), Image.LANCZOS).convert("RGBA")
        sheet.paste(im, (i % COLS * W, i // COLS * H))
    p = f"{out}/{layer}.webp"
    sheet.save(p, quality=80, alpha_quality=85, method=6)
    print(layer, os.path.getsize(p) // 1024, "KB")
# one small figure for the week, front view only
for layer in ("base", "water", "chest", "shoulders", "arms", "core", "legs"):
    im = Image.open(f"{src}/{layer}-0.png").convert("RGBA").convert("RGBa").resize((130, 284), Image.LANCZOS).convert("RGBA")
    im.save(f"{out}/mini-{layer}.webp", quality=82, method=6)
print("minis", sum(os.path.getsize(f"{out}/mini-{l}.webp") for l in ("base", "water", "chest", "shoulders", "arms", "core", "legs")) // 1024, "KB")

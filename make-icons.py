from PIL import Image, ImageDraw
import os

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "icons")
os.makedirs(OUT, exist_ok=True)

BG = (217, 112, 79)
BG_DARK = (184, 90, 60)
CREAM = (251, 246, 239)
WHITE = (255, 253, 250)
LINE = (240, 226, 214)
GREEN = (127, 168, 139)
GOLD = (217, 164, 65)

S = 4  # supersample


def rounded(size, radius, fill):
    img = Image.new("RGBA", (size * S, size * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rounded_rectangle([0, 0, size * S - 1, size * S - 1], radius=radius * S, fill=fill)
    return img


def draw_icon(size, maskable=False):
    img = Image.new("RGBA", (size * S, size * S), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    r = size * 0.22 if not maskable else size * 0.5
    d.rounded_rectangle([0, 0, size * S - 1, size * S - 1], radius=r * S, fill=BG)

    scale = 0.78 if maskable else 0.88
    cx, cy = size * S / 2, size * S / 2

    def pt(x, y):
        # x,y in 0..1 of icon box, centered and scaled
        return (cx + (x - 0.5) * size * S * scale, cy + (y - 0.5) * size * S * scale)

    # open book: two rounded pages
    left = [pt(0.14, 0.40), pt(0.48, 0.34), pt(0.48, 0.74), pt(0.16, 0.80)]
    right = [pt(0.52, 0.34), pt(0.86, 0.40), pt(0.84, 0.80), pt(0.52, 0.74)]
    d.polygon(left, fill=WHITE)
    d.polygon(right, fill=WHITE)

    # page lines
    lw = max(2, int(size * S * 0.012))
    for i, t in enumerate((0.47, 0.55, 0.63)):
        l = pt(0.20, t)
        rr = pt(0.44, t - 0.03)
        d.line([l, rr], fill=LINE, width=lw)
        l2 = pt(0.56, t - 0.03)
        r2 = pt(0.80, t)
        d.line([l2, r2], fill=LINE, width=lw)

    # spine
    d.line([pt(0.50, 0.33), pt(0.50, 0.775)], fill=(240, 210, 194), width=max(2, int(size * S * 0.014)))

    # bookmark ribbon
    rib = [pt(0.42, 0.315), pt(0.42, 0.50), pt(0.465, 0.445), pt(0.51, 0.50), pt(0.51, 0.325)]
    d.polygon(rib, fill=GOLD)

    # little green leaf above
    leaf = [pt(0.62, 0.24), pt(0.70, 0.14), pt(0.78, 0.16), pt(0.72, 0.26)]
    d.polygon(leaf, fill=GREEN)
    d.line([pt(0.63, 0.235), pt(0.76, 0.165)], fill=(90, 130, 105), width=max(2, int(size * S * 0.008)))

    return img.resize((size, size), Image.LANCZOS)


for size, name in ((512, "icon-512.png"), (192, "icon-192.png"), (180, "apple-touch-icon.png")):
    draw_icon(size).save(os.path.join(OUT, name))

draw_icon(512, maskable=True).save(os.path.join(OUT, "icon-maskable-512.png"))

# apple-touch icon should not be transparent
p = os.path.join(OUT, "apple-touch-icon.png")
im = Image.open(p).convert("RGBA")
bg = Image.new("RGBA", im.size, CREAM)
bg.alpha_composite(im)
bg.convert("RGB").save(p)

print("icons written:", sorted(os.listdir(OUT)))

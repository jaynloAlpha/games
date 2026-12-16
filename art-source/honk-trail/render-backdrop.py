"""Paint the Honk Trail backdrop (1600x1000).

The cloud and sky are rendered procedurally with layered gouache-like shading,
texture strokes and broken ink lines. The snow landscape, pines and foreground
hills come from landscape.svg (rasterized to landscape.png with Chrome).

Requirements: numpy, Pillow, scipy, scikit-image.
"""
import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter
from scipy.ndimage import gaussian_filter
from skimage.measure import find_contours

W, H = 1600, 1000
YY, XX = np.mgrid[0:H, 0:W].astype(np.float32)
SRC = Path(__file__).resolve().parent
OUT = SRC.parent.parent / "games" / "honk-trail" / "backdrop.jpg"
LANDSCAPE = SRC / "landscape.png"


# ------------------------------------------------------------------ basic tools
def smoothstep(e0, e1, x):
    t = np.clip((x - e0) / (e1 - e0), 0.0, 1.0)
    return t * t * (3 - 2 * t)


_grid_cache = {}


def _grid(seed, cellx, celly):
    key = (seed, cellx, celly)
    if key not in _grid_cache:
        gw = int(W / cellx) + 4
        gh = int(H / celly) + 4
        _grid_cache[key] = np.random.default_rng(seed).random((gh, gw)).astype(np.float32)
    return _grid_cache[key]


def noise(seed, cellx, celly, x=None, y=None):
    if x is None:
        x, y = XX, YY
    g = _grid(seed, cellx, celly)
    gx = x / cellx
    gy = y / celly
    ix = np.floor(gx).astype(np.int32)
    iy = np.floor(gy).astype(np.int32)
    fx = gx - ix
    fy = gy - iy
    ix = np.clip(ix, 0, g.shape[1] - 2)
    iy = np.clip(iy, 0, g.shape[0] - 2)
    fx = fx * fx * (3 - 2 * fx)
    fy = fy * fy * (3 - 2 * fy)
    a = g[iy, ix]
    b = g[iy, ix + 1]
    c = g[iy + 1, ix]
    d = g[iy + 1, ix + 1]
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy


def fbm(seed, cellx, celly, octaves=4, x=None, y=None, gain=0.5):
    total = 0.0
    amp = 1.0
    norm = 0.0
    for o in range(octaves):
        total = total + amp * noise(seed + o * 31, cellx / (2 ** o), celly / (2 ** o), x, y)
        norm += amp
        amp *= gain
    return total / norm


def blur(arr, radius):
    return gaussian_filter(arr.astype(np.float32), sigma=radius, mode="nearest")


def ramp(v, stops):
    pos = [s[0] for s in stops]
    cols = np.array([s[1] for s in stops], dtype=np.float32)
    out = np.empty(v.shape + (3,), dtype=np.float32)
    for c in range(3):
        out[..., c] = np.interp(v, pos, cols[:, c])
    return out


def new_layer():
    return Image.new("RGBA", (W, H), (0, 0, 0, 0))


def overlay_arr(img_arr, layer):
    base = Image.fromarray(np.clip(img_arr, 0, 255).astype(np.uint8), "RGB").convert("RGBA")
    out = Image.alpha_composite(base, layer)
    return np.asarray(out.convert("RGB"), dtype=np.float32)


def mask_layer(layer, mask):
    if not isinstance(mask, Image.Image):
        mask = Image.fromarray(np.clip(mask * 255, 0, 255).astype(np.uint8), "L")
    r, g, b, a = layer.split()
    return Image.merge("RGBA", (r, g, b, ImageChops.multiply(a, mask)))


def tapered_curve(draw, pts, color, width, alpha=255, taper=0.35):
    n = len(pts)
    for i, (x, y) in enumerate(pts):
        t = i / max(1, n - 1)
        w = width * (taper + (1 - taper) * math.sin(math.pi * t) ** 0.6)
        if w < 0.6:
            continue
        draw.ellipse((x - w / 2, y - w / 2, x + w / 2, y + w / 2), fill=(*color, int(alpha)))


def bezier(p0, p1, p2, p3, n=70):
    out = []
    for i in range(n):
        t = i / (n - 1)
        mt = 1 - t
        x = mt ** 3 * p0[0] + 3 * mt * mt * t * p1[0] + 3 * mt * t * t * p2[0] + t ** 3 * p3[0]
        y = mt ** 3 * p0[1] + 3 * mt * mt * t * p1[1] + 3 * mt * t * t * p2[1] + t ** 3 * p3[1]
        out.append((x, y))
    return out


# ------------------------------------------------------------------ sky
def paint_sky():
    sky = np.zeros((H, W, 3), dtype=np.float32)
    for c, (a, b, d) in enumerate(((6, 30, 108), (84, 150, 198), (150, 190, 214))):
        sky[..., c] = np.interp(YY, [0, 620, 1000], [a, b, d])
    sky += (fbm(5, 420, 200, 3)[..., None] - 0.5) * np.array([16, 20, 26], dtype=np.float32)
    sky += (fbm(6, 120, 70, 2)[..., None] - 0.5) * np.array([8, 10, 12], dtype=np.float32)
    glow = np.exp(-(((XX - 760) ** 2) / 520000 + ((YY - 260) ** 2) / 240000))
    sky += glow[..., None] * np.array([8, 12, 10], dtype=np.float32)
    glow2 = np.exp(-(((XX - 240) ** 2) / 420000 + ((YY - 120) ** 2) / 260000))
    sky += glow2[..., None] * np.array([30, 20, -6], dtype=np.float32)
    return np.clip(sky, 0, 255)


# ------------------------------------------------------------------ cloud painter
def paint_cloud(img, blobs, seed, opts, swirl_curves):
    rng = np.random.default_rng(opts["rng"])
    xmin = min(c[0] - c[2] for c in blobs)
    xmax = max(c[0] + c[2] for c in blobs)
    ymin = min(c[1] - c[2] for c in blobs)
    ymax = max(c[1] + c[2] for c in blobs)
    spanx = max(1.0, xmax - xmin)
    spany = max(1.0, ymax - ymin)

    warp_x = (fbm(seed + 1, 190, 190, 2) - 0.5) * opts["warp_x"]
    warp_y = (fbm(seed + 2, 150, 150, 2) - 0.5) * opts["warp_y"]
    XW = XX + warp_x
    YW = YY + warp_y
    sd = np.full((H, W), 1e9, dtype=np.float32)
    height = np.zeros((H, W), dtype=np.float32)
    for (cx, cy, r) in blobs:
        dx = XW - cx
        dy = YW - cy
        dd = np.sqrt(dx * dx + dy * dy)
        sd = np.minimum(sd, dd - r)
        hh = np.sqrt(np.maximum(0.0, r * r - dd * dd))
        height = np.maximum(height, hh)
    sd += (fbm(seed + 3, 26, 26, 2) - 0.5) * opts["edge_wobble"]
    alpha = smoothstep(1.1, -1.1, sd)
    height = np.maximum(blur(height, 5), 0)

    gy, gx = np.gradient(height)
    strength = 0.86
    nx = -gx * strength
    ny = -gy * strength
    nz = np.ones_like(nx)
    ln = np.sqrt(nx * nx + ny * ny + nz * nz)
    nx /= ln
    ny /= ln
    nz /= ln
    Lx, Ly, Lz = -0.50, -0.66, 0.56
    ll = math.sqrt(Lx * Lx + Ly * Ly + Lz * Lz)
    Lx, Ly, Lz = Lx / ll, Ly / ll, Lz / ll
    diff = np.clip(nx * Lx + ny * Ly + nz * Lz, 0, 1)

    hb = blur(height, 26)
    cav = np.clip((hb - height) * 0.016, 0, 0.7)
    low = smoothstep(ymin + spany * 0.32, ymax - spany * 0.06, YY)
    diffm = np.clip((diff - 0.10) / 0.70, 0, 1)
    shade = 0.55 * diffm + 0.45 * smoothstep(0.16, 0.72, diffm)
    shade = shade * (1.0 - cav * 0.95) - low * 0.12
    shade -= (
        smoothstep(xmin + spanx * 0.62, xmin + spanx * 0.98, XX)
        * smoothstep(ymin + spany * 0.34, ymax - spany * 0.04, YY)
        * 0.11
    )
    shade = np.clip(shade, 0, 1)
    shade += (fbm(seed + 4, 60, 50, 3) - 0.5) * 0.15
    bright = np.clip((shade - 0.55) / 0.45, 0, 1)
    shade = np.clip(shade + (fbm(seed + 5, 20, 20, 2) - 0.5) * 0.07, 0, 1)

    stops = [
        (0.0, (78, 104, 152)),
        (0.15, (110, 135, 177)),
        (0.32, (150, 173, 207)),
        (0.50, (191, 211, 233)),
        (0.66, (223, 236, 247)),
        (0.80, (244, 249, 252)),
        (0.90, (255, 251, 241)),
        (1.0, (255, 253, 247)),
    ]
    cloud_rgb = ramp(shade, stops)
    cloud_rgb += (bright * 5.0)[..., None] * np.array([1.0, 0.5, -0.1], dtype=np.float32)
    cloud_rgb -= (low * 4.0)[..., None] * np.array([0.2, 0.4, 0.9], dtype=np.float32)
    cloud_rgb = np.clip(cloud_rgb, 0, 255)

    # fill cloud
    a = np.clip(alpha, 0, 1)[..., None]
    img = img * (1 - a) + cloud_rgb * a
    cloud_mask = np.clip(alpha, 0, 1)

    # ink outline (broken, varied width)
    ink = (50, 78, 113)
    lw = (1.5 + 2.0 * noise(seed + 31, 70, 70) + 0.9 * noise(seed + 32, 18, 18)) * opts["line_scale"]
    band = 1.0 - smoothstep(lw - 0.7, lw + 1.0, np.abs(sd))
    brk = 0.50 + 0.45 * noise(seed + 33, 35, 35)
    ink_alpha = np.clip(band * brk * opts["ink_alpha"], 0, 1)
    img = img * (1 - ink_alpha[..., None]) + np.array(ink, dtype=np.float32) * ink_alpha[..., None]

    # brush dabs
    ys_all, xs_all = np.nonzero(cloud_mask > 0.86)
    if len(xs_all):
        picks = rng.integers(0, len(xs_all), opts["stroke_count"])
        strokes = new_layer()
        sdw = ImageDraw.Draw(strokes)
        for k in picks:
            x = float(xs_all[k])
            y = float(ys_all[k])
            cx = min(W - 1, max(0, int(x)))
            cy = min(H - 1, max(0, int(y)))
            col = cloud_rgb[cy, cx].copy()
            delta = rng.normal(0, 16)
            col[0] = np.clip(col[0] + delta + 4, 0, 255)
            col[1] = np.clip(col[1] + delta + 2, 0, 255)
            col[2] = np.clip(col[2] + delta - 2, 0, 255)
            ang = math.atan2(gy[cy, cx], gx[cy, cx]) + math.pi / 2 + rng.normal(0, 0.45)
            length = rng.uniform(9, 30)
            width = rng.uniform(1.6, 5.5)
            pts = [(x, y)]
            for j in range(1, 5):
                tt = j / 4
                pts.append((x + math.cos(ang + 0.3 * tt) * length * tt, y + math.sin(ang + 0.3 * tt) * length * tt))
            sdw.line(pts, fill=(int(col[0]), int(col[1]), int(col[2]), int(rng.uniform(22, 56))),
                     width=max(1, int(round(width))), joint="curve")
        strokes = strokes.filter(ImageFilter.GaussianBlur(0.45))
        strokes = mask_layer(strokes, cloud_mask)
        img = overlay_arr(img, strokes)

    # soft light/shadow washes
    if opts.get("wash_count", 0) > 0:
        wash = new_layer()
        dw = ImageDraw.Draw(wash)
        for i in range(opts["wash_count"]):
            x = rng.uniform(xmin + 40, xmax - 40)
            y = rng.uniform(ymin + 40, ymax - 40)
            if cloud_mask[min(H - 1, int(y)), min(W - 1, int(x))] < 0.6:
                continue
            col = (255, 249, 236) if i % 3 == 0 else (116, 143, 186)
            pts = bezier(
                (x, y),
                (x + rng.uniform(20, 60), y - rng.uniform(8, 26)),
                (x + rng.uniform(40, 90), y + rng.uniform(10, 30)),
                (x + rng.uniform(60, 130), y + rng.uniform(0, 20)),
                24,
            )
            tapered_curve(dw, pts, col, rng.uniform(8, 20), alpha=int(rng.uniform(12, 26)), taper=0.2)
        wash = wash.filter(ImageFilter.GaussianBlur(2.4))
        wash = mask_layer(wash, cloud_mask)
        img = overlay_arr(img, wash)

    # interior lobe contours, restricted to the shadow side
    if opts.get("contours"):
        contours = new_layer()
        dc = ImageDraw.Draw(contours)
        hmax = float(np.max(height)) or 1.0
        for frac, alpha_c, width in ((0.26, 55, 2.6), (0.50, 72, 3.0), (0.70, 56, 2.4)):
            for c in find_contours(height, hmax * frac):
                if len(c) < 45 or len(c) > 720:
                    continue
                run = []
                for (cy, cx) in c:
                    iy = int(round(cy))
                    ix = int(round(cx))
                    ok = (
                        0 <= iy < H and 0 <= ix < W
                        and cloud_mask[iy, ix] > 0.94
                        and sd[iy, ix] < -11
                        and shade[iy, ix] < 0.62
                    )
                    if ok and rng.random() > 0.05:
                        run.append((float(cx), float(cy)))
                    else:
                        if len(run) > 5:
                            dc.line(run, fill=(72, 98, 133, alpha_c), width=width, joint="curve")
                        run = []
                if len(run) > 5:
                    dc.line(run, fill=(72, 98, 133, alpha_c), width=width, joint="curve")
        contours = contours.filter(ImageFilter.GaussianBlur(0.55))
        contours = mask_layer(contours, cloud_mask * 0.95)
        img = overlay_arr(img, contours)

    # hand-drawn swirls
    if swirl_curves:
        swirls = new_layer()
        ds = ImageDraw.Draw(swirls)
        for i, (p0, p1, p2, p3) in enumerate(swirl_curves):
            tapered_curve(
                ds, bezier(p0, p1, p2, p3, 80), (62, 91, 126),
                5.2 * opts["swirl_scale"] if i < 3 else 4.0 * opts["swirl_scale"],
                alpha=135, taper=0.28,
            )
        for (p0, p1, p2, p3) in opts.get("light_curls", []):
            tapered_curve(ds, bezier(p0, p1, p2, p3, 50), (236, 243, 250), 3.6, alpha=110, taper=0.2)
        swirls = mask_layer(swirls, cloud_mask * 0.95)
        img = overlay_arr(img, swirls)

    return img


BIG_BLOBS = [
    (790, 350, 215), (662, 330, 145), (930, 346, 160), (746, 228, 140),
    (874, 208, 145), (748, 140, 78), (960, 150, 72), (642, 240, 98),
    (1062, 288, 90), (560, 408, 115), (1048, 408, 105), (700, 438, 128),
    (902, 444, 126), (500, 480, 80), (1148, 478, 62), (790, 478, 88),
    (842, 468, 110), (590, 302, 78), (1088, 232, 52), (688, 170, 58),
    (700, 505, 78), (870, 505, 96), (1000, 498, 74), (620, 468, 70),
    (820, 520, 88), (955, 510, 70), (740, 480, 80),
    (1205, 430, 46), (445, 435, 52), (704, 116, 44), (856, 88, 38),
    (1048, 184, 42), (992, 532, 48), (574, 540, 42), (1160, 522, 34),
]
BIG_SWIRLS = [
    ((838, 412), (898, 338), (990, 366), (958, 448)),
    ((958, 448), (926, 492), (862, 486), (846, 442)),
    ((846, 442), (836, 418), (856, 396), (878, 404)),
    ((648, 488), (702, 456), (778, 468), (786, 506)),
    ((738, 180), (770, 144), (814, 152), (820, 184)),
    ((1038, 422), (1062, 396), (1092, 408), (1086, 440)),
]
BIG_LIGHT_CURLS = [
    ((690, 384), (720, 356), (760, 360), (768, 388)),
    ((850, 250), (880, 230), (912, 240), (916, 264)),
    ((1040, 476), (1064, 462), (1094, 470), (1090, 492)),
]
BIG_OPTS = {
    "rng": 21, "warp_x": 34, "warp_y": 24, "edge_wobble": 3.2,
    "stroke_count": 3200, "wash_count": 90, "contours": True,
    "line_scale": 1.0, "ink_alpha": 0.72, "swirl_scale": 1.0,
    "light_curls": BIG_LIGHT_CURLS,
}

SMALL_BLOBS = [
    (1390, 300, 86), (1292, 326, 58), (1456, 330, 64), (1368, 248, 50),
    (1488, 286, 42), (1248, 350, 46), (1408, 358, 78), (1320, 366, 46),
    (1342, 280, 40), (1438, 268, 38), (1530, 330, 30),
]
SMALL_OPTS = {
    "rng": 91, "warp_x": 20, "warp_y": 14, "edge_wobble": 2.2,
    "stroke_count": 850, "wash_count": 0, "contours": False,
    "line_scale": 0.72, "ink_alpha": 0.64, "swirl_scale": 0.6,
    "light_curls": [],
}
SMALL_SWIRLS = [
    ((1372, 330), (1400, 296), (1446, 306), (1438, 342)),
    ((1302, 344), (1320, 320), (1350, 328), (1346, 352)),
]


# ------------------------------------------------------------------ landscape layer
def load_landscape():
    land = Image.open(LANDSCAPE).convert("RGBA")
    land = land.filter(ImageFilter.GaussianBlur(0.35))
    arr = np.asarray(land, dtype=np.float32)
    rgb = arr[..., :3]
    al = arr[..., 3] / 255.0
    # gentle painterly color mottling so the vector landscape sits with the cloud
    mott = (fbm(911, 230, 170, 3) - 0.5) * 0.18 + (fbm(912, 70, 60, 2) - 0.5) * 0.09
    rgb = rgb * (1.0 + mott[..., None])
    # painterly warm/cool touches across snow and slopes
    rgb += (fbm(913, 150, 110, 2) - 0.5)[..., None] * np.array([5.0, 4.0, -2.0], dtype=np.float32)
    rgb = np.clip(rgb, 0, 255)
    # brush texture strokes
    rng = np.random.default_rng(912)
    ys, xs = np.nonzero((al > 0.86) & (YY > 430) & (YY < 985))
    strokes = new_layer()
    sd = ImageDraw.Draw(strokes)
    if len(xs):
        for k in rng.integers(0, len(xs), 3200):
            x = float(xs[k]); y = float(ys[k])
            ci = min(H - 1, int(y)); cj = min(W - 1, int(x))
            col = rgb[ci, cj].copy()
            dlt = rng.normal(0, 13)
            c = tuple(int(np.clip(col[c2] + dlt, 0, 255)) for c2 in range(3))
            ang = rng.normal(-0.25, 0.65)
            ln = rng.uniform(7, 32)
            pts = [(x, y)]
            for j in range(1, 4):
                tt = j / 3
                pts.append((x + math.cos(ang) * ln * tt, y + math.sin(ang) * ln * tt))
            sd.line(pts, fill=(*c, int(rng.uniform(18, 46))), width=int(rng.uniform(1.5, 5.0)), joint="curve")
    strokes = strokes.filter(ImageFilter.GaussianBlur(0.35))
    strokes = mask_layer(strokes, al * 0.95)
    base = Image.fromarray(np.dstack([rgb.astype(np.uint8), (al * 255).astype(np.uint8)]), "RGBA")
    base = Image.alpha_composite(base, strokes)
    return base


# ------------------------------------------------------------------ assemble
def main():
    img = paint_sky()
    img = paint_cloud(img, BIG_BLOBS, 100, BIG_OPTS, BIG_SWIRLS)

    # soft horizon cloud wisps behind the mountains
    hc = new_layer()
    dhc = ImageDraw.Draw(hc)
    for (cx, cy, rx, ry, aa) in (
        (150, 545, 220, 30, 105), (360, 566, 170, 22, 85),
        (1480, 550, 160, 24, 95), (860, 552, 230, 24, 80),
    ):
        dhc.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=(226, 239, 249, aa))
    hc = hc.filter(ImageFilter.GaussianBlur(6.0))
    img = overlay_arr(img, hc)

    img = paint_cloud(img, SMALL_BLOBS, 700, SMALL_OPTS, SMALL_SWIRLS)

    land = load_landscape()
    img = overlay_arr(img, land)

    # final grade, grain and vignette
    out_arr = img.astype(np.float32)
    lum = out_arr.mean(axis=2, keepdims=True)
    out_arr = lum + (out_arr - lum) * 1.05
    out_arr = (out_arr - 128.0) * 1.03 + 128.0
    rng = np.random.default_rng(901)
    fine = rng.normal(0, 4.2, (H, W, 1)).astype(np.float32)
    coarse = (fbm(902, 85, 85, 2)[..., None] - 0.5) * 10.0
    out_arr += fine + coarse * 0.5
    yy_n = (YY - H / 2) / (H / 2)
    xx_n = (XX - W / 2) / (W / 2)
    vig = np.clip(1.0 - 0.16 * (xx_n ** 2 + yy_n ** 2) ** 1.5, 0.7, 1.0)
    out_arr *= vig[..., None]
    out_arr = np.clip(out_arr, 0, 255).astype(np.uint8)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    Image.fromarray(out_arr, "RGB").save(OUT, "JPEG", quality=90, optimize=True)
    print("saved", OUT)


if __name__ == "__main__":
    main()

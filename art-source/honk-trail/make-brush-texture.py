"""Seamless gouache-brush detail map used by the 3D toon shader."""
from pathlib import Path
import math
import random

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

SIZE = 512
SS = 2
WORK = SIZE * SS
OUT = Path(__file__).resolve().parents[2] / "games" / "honk-trail" / "art" / "brush-detail.png"


def fft_noise(n, seed, beta):
    rng = np.random.default_rng(seed)
    white = rng.normal(0.0, 1.0, (n, n)).astype(np.float32)
    spec = np.fft.fft2(white)
    fy = np.fft.fftfreq(n)[:, None] * n
    fx = np.fft.fftfreq(n)[None, :] * n
    rad = np.sqrt(fx * fx + fy * fy)
    rad[0, 0] = 1.0
    spec /= np.power(rad, beta)
    spec[0, 0] = 0.0
    out = np.real(np.fft.ifft2(spec)).astype(np.float32)
    out -= out.min()
    out /= max(1e-6, out.max())
    return out


def tileable_mask(n):
    yy, xx = np.mgrid[0:n, 0:n].astype(np.float32)
    dist = np.sqrt((xx - n / 2) ** 2 + (yy - n / 2) ** 2) / (n / 2)
    return np.clip(1.0 - dist, 0.0, 1.0)


def main():
    rng = random.Random(20261215)
    coarse = fft_noise(WORK, 11, 2.0)
    mid = fft_noise(WORK, 23, 1.35)
    fine = fft_noise(WORK, 37, 0.9)
    base = 0.52 + (coarse - 0.5) * 0.24 + (mid - 0.5) * 0.18 + (fine - 0.5) * 0.08

    strokes = Image.new("RGBA", (WORK, WORK), (0, 0, 0, 0))
    draw = ImageDraw.Draw(strokes, "RGBA")
    count = 300
    for i in range(count):
        length = rng.uniform(0.05, 0.34) * WORK
        width = rng.uniform(0.004, 0.022) * WORK
        angle = rng.choice([rng.uniform(-0.55, 0.55), rng.uniform(1.05, 1.75), rng.uniform(-1.2, -0.65)])
        x0 = rng.uniform(0, WORK)
        y0 = rng.uniform(0, WORK)
        curve = rng.uniform(-1.0, 1.0) * length * 0.22
        pts = []
        for k in range(9):
            t = k / 8.0
            bend = math.sin(t * math.pi) * curve
            pts.append((x0 + math.cos(angle) * (t - 0.5) * length - math.sin(angle) * bend,
                        y0 + math.sin(angle) * (t - 0.5) * length + math.cos(angle) * bend))
        px = 156 + rng.uniform(-56, 64)
        alpha = int(rng.uniform(22, 76))
        for ox in (-WORK, 0, WORK):
            for oy in (-WORK, 0, WORK):
                shifted = [(x + ox, y + oy) for (x, y) in pts]
                draw.line(shifted, fill=(int(px), int(px), int(px), alpha), width=max(1, int(round(width))), joint="curve")
    # bristle streaks inside broad strokes
    for i in range(180):
        length = rng.uniform(0.03, 0.2) * WORK
        angle = rng.uniform(-0.85, 0.4)
        x0 = rng.uniform(0, WORK)
        y0 = rng.uniform(0, WORK)
        px = 126 + rng.uniform(0, 70)
        for ox in (-WORK, 0, WORK):
            for oy in (-WORK, 0, WORK):
                draw.line(
                    [(x0 + ox, y0 + oy), (x0 + ox + math.cos(angle) * length, y0 + oy + math.sin(angle) * length)],
                    fill=(int(px), int(px), int(px), int(rng.uniform(18, 55))),
                    width=max(1, int(rng.uniform(1.0, 4.0) * SS)),
                )

    strokes = strokes.filter(ImageFilter.GaussianBlur(SS * 1.3))
    canvas = Image.fromarray(np.uint8(np.clip(base, 0, 1) * 255), "L").convert("RGBA")
    canvas.alpha_composite(strokes)
    arr = np.asarray(canvas.convert("L"), dtype=np.float32) / 255.0
    # subtle dry-brush breakup, fully periodic
    breakup = fft_noise(WORK, 51, 0.7)
    arr = arr * (0.94 + 0.12 * breakup)
    # normalize to a mid-gray paint value band
    lo, hi = np.percentile(arr, 4), np.percentile(arr, 96)
    arr = np.clip((arr - lo) / max(1e-6, hi - lo), 0.0, 1.0)
    arr = 0.42 + arr * 0.44
    img = Image.fromarray(np.uint8(np.clip(arr, 0, 1) * 255), "L")
    img = img.resize((SIZE, SIZE), Image.LANCZOS)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    img.save(OUT)
    print("saved", OUT, img.size)


if __name__ == "__main__":
    main()

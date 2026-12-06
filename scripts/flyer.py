"""Original black-and-white concert flyer for the three arenas.

The sheet is a made-up basement tape night: no real artist, label, or film marks.
The gym pastes up the whole sheet, the fence keeps a rain-wrinkled corner, and the
warehouse wall is a row of the same photocopy.
"""

from __future__ import annotations

import random

from PIL import Image, ImageDraw

# 5x7 block letters, plus a narrow colon. Drawn, not typeset, so the xerox stays crisp.
GLYPHS: dict[str, tuple[str, ...]] = {
    "N": ("10001", "11001", "10101", "10011", "10001", "10001", "10001"),
    "I": ("11111", "00100", "00100", "00100", "00100", "00100", "11111"),
    "T": ("11111", "00100", "00100", "00100", "00100", "00100", "00100"),
    "E": ("11111", "10000", "10000", "11110", "10000", "10000", "11111"),
    "R": ("11110", "10001", "10001", "11110", "10100", "10010", "10001"),
    "O": ("01110", "10001", "10001", "10001", "10001", "10001", "01110"),
    "M": ("10001", "11011", "10101", "10101", "10001", "10001", "10001"),
    "0": ("01110", "10001", "10011", "10101", "11001", "10001", "01110"),
    "2": ("11110", "00001", "00001", "01110", "10000", "10000", "11111"),
    "4": ("10001", "10001", "10001", "11111", "00001", "00001", "00001"),
    ":": ("00", "10", "10", "00", "10", "10", "00"),
    " ": ("000", "000", "000", "000", "000", "000", "000"),
}

FLYER_W = 62
FLYER_H = 78


def _paper(fade: float) -> tuple[int, int, int, int]:
    tone = int(236 - 64 * fade)
    return (tone, tone, tone - 2, 255)


def _ink() -> tuple[int, int, int, int]:
    return (14, 14, 14, 255)


def _text(px, x: int, y: int, text: str, color: tuple[int, int, int, int], gap: int = 1) -> None:
    cursor = x
    for ch in text:
        glyph = GLYPHS[ch]
        width = len(glyph[0])
        for gy, row in enumerate(glyph):
            for gx, bit in enumerate(row):
                if bit == "1":
                    px[cursor + gx, y + gy] = color
        cursor += width + gap


def _line_width(text: str, gap: int = 1) -> int:
    total = 0
    for ch in text:
        total += len(GLYPHS[ch][0]) + gap
    return max(0, total - gap)


def _reel(d: ImageDraw.ImageDraw, cx: int, cy: int, paper: tuple, ink: tuple) -> None:
    d.ellipse((cx - 7, cy - 7, cx + 7, cy + 7), fill=paper)
    d.rectangle((cx - 7, cy - 1, cx + 7, cy + 1), fill=ink)
    d.rectangle((cx - 1, cy - 7, cx + 1, cy + 7), fill=ink)
    d.ellipse((cx - 2, cy - 2, cx + 2, cy + 2), fill=paper)


def make_flyer(seed: int = 1, fade: float = 0.0) -> Image.Image:
    """One photocopy. `fade` pulls the toner toward gray for a weaker copy."""
    rng = random.Random(seed)
    paper = _paper(fade)
    ink = _ink()
    img = Image.new("RGBA", (FLYER_W, FLYER_H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    d.rectangle((1, 1, FLYER_W - 2, FLYER_H - 2), fill=ink)
    d.rectangle((3, 3, FLYER_W - 4, FLYER_H - 4), outline=paper)

    title = "NITE"
    _text(img.load(), (FLYER_W - _line_width(title)) // 2, 8, title, paper)
    _reel(d, 22, 28, paper, ink)
    _reel(d, 40, 28, paper, ink)
    d.line([(28, 27), (34, 27)], fill=paper)
    d.line([(28, 30), (34, 30)], fill=paper)

    clock = "02:00"
    _text(img.load(), (FLYER_W - _line_width(clock)) // 2, 40, clock, paper)
    room = "ROOM 4"
    _text(img.load(), (FLYER_W - _line_width(room)) // 2, 52, room, paper)

    # Toner bars, not a real code, so the bottom still reads as a pasted bill.
    bar_x = 8
    for width in (2, 1, 3, 1, 2, 4, 1, 2, 1, 3):
        d.rectangle((bar_x, 64, bar_x + width - 1, 70), fill=paper)
        bar_x += width + 1

    px = img.load()
    for _ in range(26):
        x, y = rng.randint(4, FLYER_W - 5), rng.randint(4, FLYER_H - 5)
        current = px[x, y]
        if current[0] < 40:
            px[x, y] = paper
        else:
            px[x, y] = ink
    # Broken xerox edge, so the border is not a perfect stamp.
    for _ in range(10):
        x = rng.choice((3, FLYER_W - 4))
        y = rng.randint(4, FLYER_H - 5)
        px[x, y] = ink
        px[x, y + (1 if y < FLYER_H - 6 else -1)] = ink
    return img


def shear_rows(img: Image.Image, slope: float) -> Image.Image:
    w, h = img.size
    extra = abs(int(slope * h)) + 2
    out = Image.new("RGBA", (w + extra, h), (0, 0, 0, 0))
    src = img.load()
    dst = out.load()
    for y in range(h):
        shift = int(round(slope * (y - h / 2))) + extra // 2
        for x in range(w):
            pixel = src[x, y]
            nx = x + shift
            if pixel[3] and 0 <= nx < out.size[0]:
                dst[nx, y] = pixel
    return out


def tear_corner(img: Image.Image, seed: int) -> Image.Image:
    """Keep the sheet readable and tear the lower-right, as if rain got to the fence."""
    rng = random.Random(seed + 17)
    w, h = img.size
    out = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    src = img.load()
    dst = out.load()
    edge = int(w * 0.8)
    for y in range(h):
        edge += rng.choice((-1, 0, 0, 1))
        edge = max(int(w * 0.62), min(w - 1, edge))
        cut = edge
        if y > int(h * 0.7):
            cut = min(cut, int(w * (1.05 - y / h)))
        wave = (y // 6) % 2
        for x in range(max(0, cut)):
            sx = min(w - 1, x + wave)
            pixel = src[sx, y]
            if pixel[3] == 0:
                continue
            if y % 13 == 0 and pixel[0] > 40:
                dst[x, y] = tuple(min(255, channel + 22) for channel in pixel[:3]) + (pixel[3],)
            else:
                dst[x, y] = pixel
    return out


def paste_flyer(
    base: Image.Image,
    x: int,
    y: int,
    seed: int = 1,
    fade: float = 0.0,
    shear: float = 0.0,
) -> None:
    sprite = make_flyer(seed, fade)
    if shear:
        sprite = shear_rows(sprite, shear)
    base.paste(sprite, (x, y), sprite)


def paste_flyer_corner(base: Image.Image, x: int, y: int, seed: int = 4) -> None:
    sprite = shear_rows(tear_corner(make_flyer(seed, 0.04), seed), 0.035)
    base.paste(sprite, (x, y), sprite)

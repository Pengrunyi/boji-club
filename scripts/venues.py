"""Pixel arenas for 搏击俱乐部.

Painted at 1080×608 and nearest-doubled so the phone view stays crisp. The fight
camera sits on about y 230–590, so ropes, the open floor, and each copy of the
flyer live in that band. The top third is what the map thumbnail shows.

The floor band is quieter and a step lighter than the edges. Detail, specular
hits, and the flyer stay on the walls and the rim.
"""

from __future__ import annotations

import random

from PIL import Image, ImageDraw

from flyer import paste_flyer, paste_flyer_corner


def _out(img: Image.Image) -> Image.Image:
    return img.resize((2160, 1216), Image.Resampling.NEAREST)


def _sag(draw: ImageDraw.ImageDraw, x0: int, x1: int, y: int, drop: int, color: tuple, width: int) -> None:
    pts = []
    steps = 28
    for i in range(steps + 1):
        t = i / steps
        pts.append((x0 + (x1 - x0) * t, y + drop * (4 * t * (1 - t))))
    draw.line(pts, fill=color, width=width)


def _rope(draw: ImageDraw.ImageDraw, x0: int, x1: int, y: int, drop: int, base: tuple, hi: tuple) -> None:
    _sag(draw, x0, x1, y + 2, drop, (8, 8, 10, 200), 4)
    _sag(draw, x0, x1, y, drop, base, 3)
    steps = 16
    for i in range(0, steps, 2):
        t0 = i / steps
        t1 = (i + 0.38) / steps

        def pt(t: float, y0: int = y) -> tuple[float, float]:
            return (x0 + (x1 - x0) * t, y0 - 1 + drop * (4 * t * (1 - t)))

        draw.line([pt(t0), pt(t1)], fill=hi, width=1)


def _lamp(draw: ImageDraw.ImageDraw, x: int, y: int) -> None:
    draw.line([(x, y - 18), (x, y)], fill=(36, 32, 30, 255), width=2)
    draw.polygon([(x, y), (x - 11, y + 9), (x + 11, y + 9)], fill=(42, 34, 28, 255))
    draw.rectangle((x - 7, y + 7, x + 7, y + 11), fill=(58, 46, 34, 255))
    draw.ellipse((x - 4, y + 4, x + 4, y + 12), fill=(186, 150, 96, 255))
    draw.point((x, y + 7), fill=(236, 214, 176, 255))
    draw.point((x - 1, y + 8), fill=(214, 186, 140, 255))


def _iron_door(draw: ImageDraw.ImageDraw, x: int, y: int, w: int, h: int) -> None:
    draw.rectangle((x - 4, y - 4, x + w + 4, y + h), fill=(18, 18, 20, 255))
    draw.rectangle((x, y, x + w, y + h), fill=(28, 30, 34, 255))
    draw.rectangle((x, y, x + w, y + 3), fill=(78, 80, 86, 255))
    draw.rectangle((x, y, x + 2, y + h), fill=(96, 98, 104, 255))
    draw.line([(x + 2, y + 3), (x + 2, y + h)], fill=(150, 152, 158, 255))
    for ry in range(y + 10, y + h - 6, 16):
        draw.point((x + 6, ry), fill=(176, 178, 184, 255))
        draw.point((x + w - 6, ry), fill=(120, 122, 128, 255))
    hy = y + h // 2
    draw.rectangle((x + w - 14, hy, x + w - 8, hy + 18), fill=(132, 134, 140, 255))
    draw.point((x + w - 12, hy + 2), fill=(228, 230, 234, 255))
    draw.rectangle((x + 16, y + 18, x + w - 18, y + h - 10), outline=(48, 50, 56, 255))


def _vignette(img: Image.Image, top: int = 28) -> Image.Image:
    w, h = img.size
    veil = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(veil)
    d.rectangle((0, 0, 64, h), fill=(0, 0, 0, 80))
    d.rectangle((w - 64, 0, w, h), fill=(0, 0, 0, 80))
    d.rectangle((0, 0, w, top), fill=(0, 0, 0, 56))
    return Image.alpha_composite(img, veil)


def paint_ring() -> Image.Image:
    """Closed gym. Gray canvas, a few tired lamps, ropes, and one flyer on the iron door."""
    rng = random.Random(11)
    w, h = 1080, 608
    img = Image.new("RGBA", (w, h), (10, 9, 10, 255))
    d = ImageDraw.Draw(img)

    d.rectangle((0, 0, w, 36), fill=(8, 7, 8, 255))
    for x in range(0, w, 42):
        d.line([(x, 6), (x + 21, 22), (x + 42, 6)], fill=(32, 30, 32, 255))
    for x in (150, 390, 690, 930):
        _lamp(d, x, 14)

    # Brick stays in the values, but the room is mostly unlit.
    for y in range(36, 168, 8):
        offset = 10 if ((y // 8) % 2) else 0
        for x in range(-16, w, 22):
            shade = 34 + ((x + y) % 14)
            if abs(x - 390) < 70 or abs(x - 690) < 60:
                shade += 16
            brick = (shade, int(shade * 0.72), int(shade * 0.66), 255)
            d.rectangle((x + offset, y, x + offset + 20, y + 7), fill=brick)

    # Stands fall off into the dark. The door breaks the row on the right.
    d.rectangle((0, 168, 540, 236), fill=(12, 11, 12, 255))
    d.rectangle((700, 168, w, 236), fill=(12, 11, 12, 255))
    for i, x in enumerate(range(8, 530, 12)):
        if rng.random() < 0.18:
            continue
        tone = 22 + (i % 4) * 6
        d.rectangle((x, 196, x + 9, 232), fill=(tone, tone - 2, tone - 1, 255))
        d.rectangle((x + 1, 186, x + 8, 196), fill=(tone + 14, tone + 8, tone + 6, 255))
    d.rectangle((0, 230, 540, 242), fill=(28, 24, 22, 255))
    d.rectangle((700, 230, w, 242), fill=(28, 24, 22, 255))
    for x in range(0, 540, 18):
        d.line([(x, 230), (x, 242)], fill=(16, 14, 14, 255))

    # A tired lamp just close enough to catch the door frame, not the canvas.
    _lamp(d, 280, 190)
    _lamp(d, 430, 186)
    _lamp(d, 760, 192)

    d.rectangle((0, 300, w, 352), fill=(36, 28, 24, 255))
    for y in range(304, 352, 4):
        tone = 42 + (y % 8)
        d.line([(0, y), (w, y)], fill=(tone, int(tone * 0.72), int(tone * 0.58), 255))
    # Door sits in the band the fight camera keeps once the boxers close.
    _iron_door(d, 548, 196, 96, 150)
    paste_flyer(img, 566, 268, seed=2, shear=-0.04)

    # Gray canvas. The lane the fighters use is a quieter, lighter weave.
    d.rectangle((86, 348, 994, 568), fill=(92, 90, 86, 255))
    for y in range(348, 568):
        edge = (86, 88, 84, 255) if (y // 3) % 2 == 0 else (104, 102, 98, 255)
        d.line([(90, y), (990, y)], fill=edge)
    for y in range(400, 548):
        mid = (124, 122, 116, 255) if (y // 3) % 2 == 0 else (136, 134, 128, 255)
        d.line([(230, y), (860, y)], fill=mid)
    for _ in range(10):
        x, y = rng.randint(120, 250), rng.randint(370, 540)
        d.line([(x, y), (x + rng.randint(12, 26), y + rng.randint(-1, 1))], fill=(78, 76, 72, 255))
    for _ in range(6):
        x, y = rng.randint(860, 960), rng.randint(380, 530)
        d.line([(x, y), (x + rng.randint(8, 18), y)], fill=(78, 76, 72, 255))
    d.ellipse((430, 430, 660, 520), outline=(108, 106, 100, 255))

    rope_sets = (
        ((72, 34, 32, 255), (168, 148, 136, 255)),
        ((118, 116, 112, 255), (214, 210, 202, 255)),
        ((46, 52, 60, 255), (154, 160, 168, 255)),
    )
    for i, (base, hi) in enumerate(rope_sets):
        _rope(d, 112, 968, 332 + i * 16, 12, base, hi)

    for x, pad in ((96, (62, 40, 36, 255)), (966, (48, 42, 40, 255))):
        d.rectangle((x, 300, x + 16, 574), fill=(32, 32, 36, 255))
        d.rectangle((x + 3, 300, x + 8, 574), fill=(86, 88, 94, 255))
        d.rectangle((x + 5, 300, x + 7, 574), fill=(156, 158, 164, 255))
        d.rectangle((x - 8, 512, x + 26, 566), fill=pad)
        d.rectangle((x - 6, 514, x + 8, 522), fill=(168, 156, 140, 255))
        d.point((x - 4, 516), fill=(220, 214, 204, 255))
        for yy in (338, 370, 402):
            d.ellipse((x - 3, yy, x + 19, yy + 10), fill=(150, 138, 96, 255))
            d.point((x + 2, yy + 3), fill=(220, 210, 170, 255))

    # Bucket and stool, left in the dark, one hard hit on the rim.
    d.rectangle((28, 430, 62, 478), fill=(48, 22, 22, 255))
    d.rectangle((32, 422, 58, 434), fill=(70, 32, 30, 255))
    d.ellipse((30, 468, 60, 484), fill=(28, 28, 32, 255))
    d.rectangle((18, 500, 34, 540), fill=(54, 58, 62, 255))
    d.ellipse((14, 492, 38, 508), fill=(92, 96, 102, 255))
    d.point((20, 496), fill=(210, 212, 216, 255))

    light = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(light)
    for x, y in ((280, 198), (430, 194), (760, 200)):
        ld.polygon([(x, y + 12), (x - 46, y + 120), (x + 46, y + 120)], fill=(186, 140, 80, 22))
        ld.ellipse((x - 18, y + 8, x + 18, y + 28), fill=(210, 170, 110, 28))
    img = Image.alpha_composite(img, light)
    d = ImageDraw.Draw(img)
    d.rectangle((0, 568, w, h), fill=(16, 12, 12, 255))
    return _out(_vignette(img, 24))


def _trunk(draw: ImageDraw.ImageDraw, x: int, top: int, bottom: int, girth: int = 18) -> None:
    draw.rectangle((x, top, x + girth, bottom), fill=(16, 12, 11, 255))
    draw.rectangle((x + 4, top, x + 9, bottom), fill=(28, 20, 16, 255))
    for k in range(0, bottom - top, 18):
        draw.line([(x, top + k), (x + girth, top + k - 3)], fill=(10, 8, 8, 255))


def _canopy(draw: ImageDraw.ImageDraw, x: int, y: int, rw: int, rh: int, tone: int) -> None:
    fill = (tone, tone + 2, tone, 255)
    draw.ellipse((x - rw, y - rh, x + rw, y + rh), fill=fill)
    draw.ellipse((x - rw // 2, y - rh - 6, x + rw // 3, y + 4), fill=(tone + 6, tone + 7, tone + 4, 255))


def paint_forest() -> Image.Image:
    """Trees at the edge of the city. One cold headlight, a rusty fence, a torn flyer."""
    rng = random.Random(19)
    w, h = 1080, 608
    img = Image.new("RGBA", (w, h), (5, 6, 8, 255))
    d = ImageDraw.Draw(img)
    for y in range(210):
        t = y / 210
        col = (int(5 + 8 * t), int(6 + 8 * t), int(8 + 12 * t), 255)
        d.line([(0, y), (w, y)], fill=col)

    # A low block of buildings, not a skyline. A few cold windows.
    d.rectangle((0, 150, 210, 230), fill=(10, 12, 14, 255))
    d.rectangle((36, 132, 98, 230), fill=(8, 10, 12, 255))
    d.rectangle((120, 146, 188, 230), fill=(12, 13, 16, 255))
    for wx, wy in ((52, 150), (70, 168), (138, 160), (160, 184), (48, 196)):
        d.point((wx, wy), fill=(186, 196, 204, 255))
        d.point((wx + 1, wy), fill=(120, 128, 136, 255))

    d.polygon(
        [(0, 228), (70, 176), (150, 210), (250, 160), (360, 204), (500, 150), (640, 198), (790, 158), (930, 190), (1080, 150), (1080, 250), (0, 250)],
        fill=(8, 10, 10, 255),
    )
    for x in range(-8, w + 16, 26):
        th = 36 + (x * 5) % 28
        d.polygon([(x, 246), (x + 12, 246 - th), (x + 24, 246)], fill=(7, 12, 10, 255))

    # Fence first, then trunks cross it so the mesh sits deeper in the trees.
    for x in range(560, 980, 22):
        d.line([(x, 214), (x, 318)], fill=(72, 44, 30, 255))
        d.line([(x + 1, 214), (x + 1, 250)], fill=(120, 96, 78, 255))
    for y, sag in ((230, 4), (252, 6), (276, 5), (300, 3)):
        _sag(d, 548, 990, y, sag, (92, 52, 34, 255), 2)
        _sag(d, 548, 990, y - 1, sag, (48, 30, 22, 255), 1)
    for x in range(560, 980, 22):
        d.line([(x, 226), (x + 22, 304)], fill=(64, 38, 26, 255))
    d.point((640, 232), fill=(168, 150, 132, 255))
    d.point((860, 248), fill=(176, 158, 140, 255))
    d.point((760, 274), fill=(150, 132, 116, 255))

    trunks = [36, 128, 230, 340, 470, 600, 760, 900, 1010]
    for i, x in enumerate(trunks):
        _trunk(d, x, 150 + (i % 3) * 8, 360, 16 + (i % 3) * 4)
        _canopy(d, x + 10, 128, 46, 36, 8 + (i % 3) * 3)
    for x in range(16, w, 34):
        if 640 < x < 760:
            continue
        d.polygon([(x, 268), (x + 8, 214), (x + 18, 268)], fill=(8, 14, 12, 255))

    d.rectangle((0, 300, w, h), fill=(12, 14, 13, 255))
    for y in range(300, h, 3):
        tone = 16 + (y % 6)
        d.line([(0, y), (w, y)], fill=(tone, tone + 1, tone, 255))
    # Open lane. Slightly lighter, almost no texture under the fighters.
    d.polygon([(70, h), (200, 360), (880, 348), (1030, h)], fill=(42, 41, 40, 255))
    for y in range(400, 560):
        tone = 78 + (y % 5)
        d.line([(240, y), (840, y)], fill=(tone, tone - 1, tone - 3, 255))
    for y in range(430, 545, 5):
        d.line([(280, y), (800, y)], fill=(96, 94, 90, 255))
    # Between two trunks, in the fight camera, the same sheet with the corner torn off.
    paste_flyer_corner(img, 648, 246, seed=5)
    # A couple of rain streaks beside the paper, not across the type.
    d.line([(732, 250), (726, 318)], fill=(170, 178, 184, 140))
    d.line([(744, 258), (736, 330)], fill=(150, 158, 164, 100))

    # Wet ground behind the lane, where the headlight lives.
    for x, y, ww in ((140, 390, 36), (260, 360, 28), (820, 370, 40), (940, 410, 26)):
        d.ellipse((x, y, x + ww, y + 10), fill=(24, 28, 30, 255))
    specks = [
        (180, 378), (210, 390), (250, 366), (310, 384), (360, 358),
        (470, 372), (540, 350), (690, 368), (780, 356), (860, 388),
        (150, 410), (430, 348), (640, 342),
    ]
    for x, y in specks:
        d.point((x, y), fill=(196, 204, 210, 255))
        d.point((x + 1, y), fill=(150, 158, 166, 255))

    for x in (40, 120, 960, 1020):
        d.ellipse((x, 470, x + 34, 492), fill=(18, 20, 20, 255))
        d.ellipse((x + 6, 474, x + 22, 484), fill=(40, 40, 42, 255))
        d.point((x + 10, 476), fill=(170, 174, 178, 255))

    # Dark brush along both sides of the lane, leaving the middle open.
    for x in range(150, 280, 18):
        d.polygon([(x, 530), (x + 8, 450), (x + 22, 548)], fill=(8, 12, 10, 255))
    for x in range(860, 1000, 18):
        d.polygon([(x, 536), (x + 8, 460), (x + 22, 552)], fill=(8, 12, 10, 255))
    light = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(light)
    ld.polygon([(-20, 292), (520, 330), (460, 390), (-20, 360)], fill=(196, 206, 214, 36))
    ld.polygon([(-20, 310), (360, 334), (300, 368), (-20, 348)], fill=(232, 236, 240, 48))
    ld.polygon([(-28, 322), (180, 332), (40, 352)], fill=(248, 250, 252, 70))
    img = Image.alpha_composite(img, light)

    mist = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    md = ImageDraw.Draw(mist)
    md.rectangle((0, 250, w, 300), fill=(150, 158, 166, 28))
    md.ellipse((-40, 280, 360, 340), fill=(170, 178, 186, 22))
    md.ellipse((700, 270, 1120, 330), fill=(160, 168, 176, 18))
    img = Image.alpha_composite(img, mist)

    d = ImageDraw.Draw(img)
    for x in range(0, 90, 7):
        d.line([(x, h), (x + 3, h - 16 - (x % 12))], fill=(6, 10, 8, 255), width=3)
    for x in range(990, w, 7):
        d.line([(x, h), (x - 3, h - 14 - (x % 10))], fill=(6, 10, 8, 255), width=3)
    return _out(_vignette(img, 16))


def _duct(draw: ImageDraw.ImageDraw, x0: int, x1: int, y: int, girth: int) -> None:
    draw.rectangle((x0, y, x1, y + girth), fill=(34, 36, 40, 255))
    draw.rectangle((x0, y, x1, y + 3), fill=(92, 96, 102, 255))
    draw.rectangle((x0, y + girth - 3, x1, y + girth), fill=(18, 18, 20, 255))
    for x in range(x0 + 18, x1, 36):
        draw.rectangle((x, y, x + 4, y + girth), fill=(22, 24, 28, 255))
        draw.point((x + 1, y + 2), fill=(186, 190, 196, 255))


def _speaker(draw: ImageDraw.ImageDraw, x: int, y: int) -> None:
    draw.rectangle((x, y, x + 54, y + 44), fill=(12, 12, 14, 255))
    draw.rectangle((x, y, x + 54, y + 3), fill=(48, 50, 54, 255))
    draw.point((x + 4, y + 2), fill=(200, 204, 210, 255))
    draw.ellipse((x + 10, y + 8, x + 44, y + 38), outline=(58, 60, 64, 255))
    draw.ellipse((x + 18, y + 15, x + 36, y + 31), fill=(24, 24, 28, 255))
    draw.ellipse((x + 24, y + 20, x + 30, y + 26), fill=(40, 40, 44, 255))


def _silhouette(draw: ImageDraw.ImageDraw, x: int, y: int, tall: int) -> None:
    draw.rectangle((x, y + 8, x + 10, y + tall), fill=(8, 8, 10, 255))
    draw.ellipse((x, y, x + 10, y + 10), fill=(12, 12, 14, 255))
    draw.rectangle((x - 4, y + 12, x, y + 22), fill=(10, 10, 12, 255))
    draw.line([(x + 1, y + 1), (x + 6, y + 2)], fill=(28, 28, 32, 255))


def paint_gate() -> Image.Image:
    """Underground room. Ducts, a speaker wall, silver ropes, one cold light, a row of flyers."""
    rng = random.Random(27)
    w, h = 1080, 608
    img = Image.new("RGBA", (w, h), (8, 8, 10, 255))
    d = ImageDraw.Draw(img)

    d.rectangle((0, 0, w, 78), fill=(7, 7, 8, 255))
    _duct(d, 20, 1060, 16, 18)
    _duct(d, 80, 1000, 42, 14)
    for x in (180, 540, 860):
        d.rectangle((x, 34, x + 8, 78), fill=(28, 30, 34, 255))
        d.line([(x, 34), (x, 78)], fill=(120, 124, 130, 255))

    d.rectangle((0, 78, w, 348), fill=(18, 18, 20, 255))
    for y in range(86, 340, 10):
        d.line([(0, y), (w, y)], fill=(24, 24, 26, 255))

    # The old gate's opening, now a dark bay. Speakers and the flyer row flank it.
    d.rectangle((468, 36, 640, 348), fill=(6, 6, 8, 255))
    d.rectangle((456, 28, 652, 48), fill=(40, 42, 46, 255))
    d.rectangle((460, 32, 648, 44), fill=(16, 16, 18, 255))
    d.rectangle((468, 48, 484, 348), fill=(32, 34, 38, 255))
    d.rectangle((624, 48, 640, 348), fill=(32, 34, 38, 255))
    d.line([(470, 48), (470, 348)], fill=(150, 154, 160, 255))
    for y in range(80, 330, 28):
        d.point((476, y), fill=(190, 194, 200, 255))
        d.point((632, y), fill=(140, 144, 150, 255))

    for yy in (200, 248):
        _speaker(d, 256, yy)
    _speaker(d, 188, 260)
    _speaker(d, 842, 236)
    _speaker(d, 842, 282)
    _speaker(d, 960, 250)

    # Same sheet, photocopied across the wall that the fight camera actually shows.
    for i, x in enumerate((322, 378, 656, 712, 768)):
        paste_flyer(img, x, 276, seed=10 + i, fade=0.06 * (i % 3), shear=(-0.045 if i % 2 else 0.04))

    # Worn concrete. Center lane is lighter and carries less stain.
    d.rectangle((0, 356, w, h), fill=(40, 39, 38, 255))
    for y in range(356, 575, 22):
        for x in range(-8, w, 46):
            shift = 23 if ((y // 22) % 2) else 0
            shade = 48 + ((x + y) % 10)
            if 240 < x < 860 and 390 < y < 545:
                continue
            tile = (shade, shade - 1, shade - 2, 255)
            d.rectangle((x + shift, y, x + shift + 44, y + 20), fill=tile)
            d.line([(x + shift, y + 20), (x + shift + 44, y + 20)], fill=(30, 29, 28, 255))
    for y in range(392, 548):
        tone = 102 + (y % 4)
        d.line([(250, y), (830, y)], fill=(tone, tone - 1, tone - 3, 255))
    for y in range(408, 536, 16):
        d.line([(270, y), (810, y)], fill=(88, 86, 82, 255))
    for _ in range(8):
        x, y = rng.randint(80, 220), rng.randint(360, 540)
        d.line([(x, y), (x + rng.randint(16, 36), y + rng.randint(-2, 2))], fill=(32, 31, 30, 255), width=2)
    for _ in range(5):
        x, y = rng.randint(860, 1000), rng.randint(370, 530)
        d.line([(x, y), (x + rng.randint(12, 28), y)], fill=(32, 31, 30, 255))
    for x, tall in ((24, 50), (68, 62), (108, 44), (214, 48), (868, 44), (968, 54), (1020, 42)):
        _silhouette(d, x, 400, tall)

    for i, (base, hi) in enumerate(
        (
            ((112, 116, 122, 255), (220, 224, 230, 255)),
            ((96, 100, 106, 255), (196, 200, 206, 255)),
            ((128, 132, 138, 255), (232, 234, 238, 255)),
        )
    ):
        _rope(d, 150, 930, 352 + i * 16, 8, base, hi)

    # One cold practical. The pool lifts the concrete; it does not white out the lane.
    d.rectangle((524, 228, 556, 240), fill=(70, 74, 80, 255))
    d.rectangle((530, 234, 550, 250), fill=(150, 156, 164, 255))
    d.ellipse((534, 242, 546, 254), fill=(236, 240, 244, 255))
    d.point((539, 246), fill=(255, 255, 255, 255))

    light = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(light)
    ld.polygon([(540, 250), (470, 400), (610, 400)], fill=(214, 220, 228, 18))
    ld.polygon([(540, 252), (500, 370), (580, 370)], fill=(236, 240, 244, 16))
    img = Image.alpha_composite(img, light)

    d = ImageDraw.Draw(img)
    # Extra hard hits on the ropes directly under the bulb.
    for y in (350, 366, 382):
        d.line([(500, y), (528, y)], fill=(240, 242, 246, 255))
        d.point((560, y - 1), fill=(248, 248, 250, 255))
    d.rectangle((0, 572, w, h), fill=(12, 12, 12, 255))
    return _out(_vignette(img, 12))

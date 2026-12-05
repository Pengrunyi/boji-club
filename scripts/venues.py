"""Original pixel-art arenas for 搏击俱乐部. Drawn to sit with the fighter sheets."""

from __future__ import annotations

import random

from PIL import Image, ImageDraw


def _out(img: Image.Image) -> Image.Image:
    return img.resize((2160, 1216), Image.Resampling.NEAREST)


def _sag(draw: ImageDraw.ImageDraw, x0: int, x1: int, y: int, drop: int, color: tuple, width: int) -> None:
    pts = []
    steps = 28
    for i in range(steps + 1):
        t = i / steps
        pts.append((x0 + (x1 - x0) * t, y + drop * (4 * t * (1 - t))))
    draw.line(pts, fill=color, width=width)


def paint_ring() -> Image.Image:
    rng = random.Random(11)
    w, h = 1080, 608
    img = Image.new("RGBA", (w, h), (28, 16, 14, 255))
    d = ImageDraw.Draw(img)

    # Ceiling and steel truss
    d.rectangle((0, 0, w, 54), fill=(22, 14, 16, 255))
    for x in range(0, w, 36):
        d.line([(x, 8), (x + 18, 28), (x + 36, 8)], fill=(58, 48, 46, 255), width=2)
        d.line([(x, 28), (x + 36, 28)], fill=(42, 34, 32, 255), width=1)
    # Warm lamps and housings
    lamps = list(range(54, w - 20, 84))
    for x in lamps:
        d.polygon([(x, 6), (x - 16, 30), (x + 16, 30)], fill=(72, 42, 24, 255))
        d.rectangle((x - 10, 26, x + 10, 34), fill=(48, 32, 24, 255))
        d.ellipse((x - 9, 18, x + 9, 36), fill=(255, 214, 150, 255))
        d.ellipse((x - 4, 22, x + 4, 30), fill=(255, 244, 220, 255))

    # Brick wall with mortar, wear, and a few missing chips
    for y in range(48, 214, 10):
        offset = 12 if ((y // 10) % 2) else 0
        for x in range(-20, w, 26):
            shade = 92 + ((x * 3 + y) % 28) - 10
            brick = (shade, int(shade * 0.42) + 8, int(shade * 0.28) + 6, 255)
            if rng.random() < 0.04:
                brick = (shade - 18, 40, 32, 255)
            d.rectangle((x + offset, y, x + offset + 24, y + 8), fill=brick)
            d.line([(x + offset, y + 8), (x + offset + 24, y + 8)], fill=(48, 24, 22, 255))
    # High windows
    for x in (70, 250, 820, 980):
        d.rectangle((x, 62, x + 70, 118), fill=(18, 22, 32, 255))
        d.rectangle((x + 4, 66, x + 66, 114), fill=(48, 64, 88, 255))
        d.line([(x + 35, 66), (x + 35, 114)], fill=(180, 150, 90, 255), width=2)
        d.line([(x + 4, 90), (x + 66, 90)], fill=(180, 150, 90, 255), width=2)
        d.rectangle((x + 8, 70, x + 30, 86), fill=(120, 150, 170, 90))

    # Banners and original geometric posters (no lettering)
    d.rectangle((360, 70, 720, 132), fill=(64, 16, 22, 255))
    d.rectangle((368, 78, 712, 124), fill=(128, 32, 40, 255))
    d.polygon([(540, 84), (562, 106), (540, 128), (518, 106)], fill=(214, 170, 92, 255))
    d.polygon([(540, 92), (552, 106), (540, 120), (528, 106)], fill=(92, 18, 24, 255))
    for x, base in ((120, (32, 52, 86)), (900, (86, 42, 28))):
        d.rectangle((x, 78, x + 92, 168), fill=(20, 14, 16, 255))
        d.rectangle((x + 6, 86, x + 86, 160), fill=base + (255,))
        d.ellipse((x + 24, 100, x + 68, 144), outline=(230, 200, 130, 255), width=3)
        d.polygon([(x + 46, 108), (x + 58, 128), (x + 46, 148), (x + 34, 128)], fill=(230, 196, 120, 255))

    # Crowd, two tiers, in the dark under the wall
    for tier, top in ((0, 168), (1, 196)):
        for i, x in enumerate(range(4, w, 14)):
            skin = rng.choice([(214, 166, 136), (168, 110, 82), (232, 196, 168), (120, 78, 58), (186, 140, 110)])
            shirt = rng.choice(
                [(36, 44, 78), (120, 36, 42), (28, 72, 58), (70, 48, 30), (150, 120, 60), (48, 48, 56), (90, 30, 40)]
            )
            hair = rng.choice([(20, 16, 16), (48, 32, 20), (90, 70, 40), (30, 30, 36)])
            y = top + (i % 3)
            d.rectangle((x, y + 10, x + 12, y + 28), fill=shirt + (255,))
            d.ellipse((x, y, x + 12, y + 13), fill=skin + (255,))
            d.rectangle((x + 1, y, x + 11, y + 4), fill=hair + (255,))
            d.point((x + 3, y + 6), fill=(20, 12, 12, 255))
            d.point((x + 8, y + 6), fill=(20, 12, 12, 255))
            if i % 7 == 0:
                d.rectangle((x + 2, y - 6, x + 5, y), fill=skin + (255,))
    d.rectangle((0, 228, w, 242), fill=(62, 40, 28, 255))
    for x in range(0, w, 18):
        d.line([(x, 228), (x, 242)], fill=(40, 26, 18, 255))

    # Ringside wood
    d.rectangle((0, 242, w, 318), fill=(96, 60, 34, 255))
    for y in range(246, 318, 5):
        tone = 118 + (y % 11)
        d.line([(0, y), (w, y)], fill=(tone, int(tone * 0.62), int(tone * 0.32), 255))
    for x in range(40, w, 90):
        d.ellipse((x, 268, x + 8, 276), fill=(70, 42, 24, 255))

    # Canvas
    d.rectangle((70, 312, 1010, 572), fill=(214, 198, 168, 255))
    for y in range(316, 572, 4):
        col = (204, 186, 154, 255) if (y // 4) % 2 == 0 else (222, 208, 180, 255)
        d.line([(74, y), (1006, y)], fill=col)
    # scuffs and tape
    rng2 = random.Random(21)
    for _ in range(18):
        x, y = rng2.randint(120, 960), rng2.randint(340, 540)
        d.line([(x, y), (x + rng2.randint(10, 28), y + rng2.randint(-2, 2))], fill=(168, 140, 110, 255), width=1)
    d.rectangle((78, 320, 130, 336), fill=(186, 170, 140, 255))
    d.rectangle((950, 530, 1002, 548), fill=(186, 170, 140, 255))
    # center mark
    d.ellipse((430, 390, 650, 500), outline=(150, 36, 42, 255), width=4)
    d.ellipse((470, 414, 610, 476), outline=(90, 28, 32, 180), width=2)
    d.polygon([(540, 428), (562, 452), (540, 476), (518, 452)], fill=(168, 40, 46, 255))
    # corner squares
    d.rectangle((70, 312, 150, 360), fill=(36, 64, 122, 255))
    d.rectangle((930, 312, 1010, 360), fill=(156, 32, 38, 255))
    d.rectangle((70, 524, 150, 572), fill=(156, 32, 38, 255))
    d.rectangle((930, 524, 1010, 572), fill=(36, 64, 122, 255))
    d.rectangle((78, 320, 142, 352), fill=(214, 198, 168, 255))
    d.rectangle((938, 528, 1002, 564), fill=(214, 198, 168, 255))

    # Ropes with sag, highlight, and shadow
    rope_colors = (
        ((120, 24, 30, 255), (210, 70, 70, 255)),
        ((210, 206, 196, 255), (255, 250, 240, 255)),
        ((28, 52, 110, 255), (70, 110, 180, 255)),
    )
    for i, (base, hi) in enumerate(rope_colors):
        y = 300 + i * 14
        _sag(d, 96, 984, y + 2, 10, (20, 10, 10, 180), 5)
        _sag(d, 96, 984, y, 10, base, 4)
        _sag(d, 96, 984, y - 1, 8, hi, 1)

    # Posts and turnbuckles
    for x in (78, 986):
        d.rectangle((x, 286, x + 18, 586), fill=(36, 36, 42, 255))
        d.rectangle((x + 4, 286, x + 12, 586), fill=(88, 90, 98, 255))
        d.rectangle((x + 6, 286, x + 9, 586), fill=(150, 152, 160, 255))
        for yy in (304, 332, 360):
            d.ellipse((x - 4, yy, x + 22, yy + 12), fill=(196, 160, 78, 255))
            d.ellipse((x + 2, yy + 3, x + 14, yy + 9), fill=(230, 200, 120, 255))
        # corner pads
        pad = (156, 32, 38, 255) if x < 200 else (36, 64, 122, 255)
        d.rectangle((x - 8, 520, x + 26, 572), fill=pad)

    # Stools, bucket, towel
    d.rectangle((18, 400, 58, 456), fill=(120, 24, 30, 255))
    d.rectangle((22, 392, 54, 406), fill=(150, 36, 40, 255))
    d.ellipse((24, 448, 52, 462), fill=(40, 40, 44, 255))
    d.rectangle((1024, 390, 1064, 448), fill=(120, 24, 30, 255))
    d.rectangle((20, 470, 36, 508), fill=(70, 76, 84, 255))
    d.ellipse((16, 462, 40, 478), fill=(110, 116, 124, 255))
    d.polygon([(40, 500), (58, 492), (62, 508), (44, 516)], fill=(230, 230, 226, 255))
    d.rectangle((1030, 470, 1052, 500), fill=(36, 70, 120, 255))

    # Spotlight pools
    light = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(light)
    for x in lamps:
        ld.polygon([(x, 34), (x - 70, 340), (x + 70, 340)], fill=(255, 196, 120, 18))
    ld.ellipse((180, 360, 480, 520), fill=(255, 214, 160, 28))
    ld.ellipse((600, 370, 920, 530), fill=(255, 214, 160, 26))
    ld.ellipse((360, 400, 740, 540), fill=(255, 230, 190, 22))
    img = Image.alpha_composite(img, light)

    # Foreground apron and haze
    d = ImageDraw.Draw(img)
    d.rectangle((0, 572, w, h), fill=(32, 18, 14, 255))
    for y in range(574, h, 4):
        d.line([(0, y), (w, y)], fill=(48, 28, 20, 255))
    haze = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    hd = ImageDraw.Draw(haze)
    hd.rectangle((0, 250, w, 330), fill=(90, 50, 30, 28))
    hd.rectangle((0, 0, w, 40), fill=(0, 0, 0, 40))
    img = Image.alpha_composite(img, haze)
    return _out(img)


def paint_forest() -> Image.Image:
    rng = random.Random(19)
    w, h = 1080, 608
    img = Image.new("RGBA", (w, h), (6, 8, 16, 255))
    d = ImageDraw.Draw(img)
    for y in range(230):
        t = y / 230
        col = (int(6 + 16 * t), int(8 + 10 * t), int(18 + 26 * t), 255)
        d.line([(0, y), (w, y)], fill=col)
    # Moon and glow
    d.ellipse((760, 28, 860, 128), fill=(40, 46, 70, 255))
    d.ellipse((748, 16, 872, 140), fill=(220, 210, 170, 40))
    d.ellipse((768, 36, 852, 120), fill=(236, 228, 196, 255))
    d.ellipse((792, 28, 868, 108), fill=(8, 10, 22, 255))
    for _ in range(70):
        d.point((rng.randint(0, w - 1), rng.randint(4, 160)), fill=(230, 230, 214, 255))
    # Distant ridge and tree wall
    d.polygon([(0, 210), (80, 150), (160, 188), (260, 130), (360, 180), (480, 120), (600, 176), (760, 128), (900, 170), (1080, 140), (1080, 230), (0, 230)], fill=(14, 18, 28, 255))
    for x in range(-10, w + 20, 22):
        th = 50 + (x * 5) % 40
        d.polygon([(x, 228), (x + 14, 228 - th), (x + 28, 228)], fill=(12, 22, 20, 255))

    # Mid trees: trunks, bark, layered canopies, vines
    trunks = [40, 130, 240, 360, 520, 680, 820, 960]
    for i, x in enumerate(trunks):
        d.rectangle((x, 150, x + 22, 360), fill=(48, 32, 26, 255))
        d.rectangle((x + 6, 150, x + 12, 360), fill=(72, 48, 34, 255))
        for k in range(6):
            d.line([(x, 170 + k * 28), (x + 22, 164 + k * 28)], fill=(32, 22, 18, 255))
        canopy = (18 + (i % 3) * 8, 48 + (i % 4) * 10, 28, 255)
        canopy2 = (canopy[0] + 16, canopy[1] + 24, canopy[2] + 8, 255)
        d.ellipse((x - 48, 70, x + 70, 190), fill=canopy)
        d.ellipse((x - 20, 40, x + 48, 150), fill=canopy2)
        d.ellipse((x - 8, 86, x + 28, 130), fill=(canopy2[0] + 20, canopy2[1] + 20, canopy2[2], 255))
        # vines
        d.line([(x + 10, 120), (x - 6, 200), (x + 4, 250)], fill=(24, 60, 32, 255), width=2)
    # Smaller fillers
    for x in range(20, w, 36):
        d.polygon([(x, 250), (x + 10, 190), (x + 22, 250)], fill=(16, 40, 24, 255))
        d.rectangle((x + 8, 230, x + 14, 280), fill=(36, 26, 22, 255))

    # Ground
    d.rectangle((0, 300, w, h), fill=(18, 28, 18, 255))
    for y in range(300, h, 3):
        tone = 28 + (y % 7)
        d.line([(0, y), (w, y)], fill=(tone, tone + 6, 16, 255))
    # clear fight path
    d.polygon([(80, h), (220, 340), (860, 332), (1020, h)], fill=(62, 48, 32, 255))
    for i in range(14):
        y = 360 + i * 16
        d.line([(200 + i * 4, y), (900 - i * 6, y)], fill=(78, 60, 40, 255))
    # moss edges
    for x in range(0, w, 8):
        if 200 < x < 900 and rng.random() < 0.4:
            continue
        hh = 6 + (x * 3) % 14
        d.polygon([(x, 340), (x + 3, 340 - hh), (x + 8, 340)], fill=(22, 70, 32, 255))

    # Rocks, roots, ferns, mushrooms, log
    for x, y, rw in ((120, 420, 28), (180, 500, 18), (940, 430, 34), (990, 510, 22)):
        d.ellipse((x, y, x + rw, y + rw // 2), fill=(70, 68, 64, 255))
        d.ellipse((x + 4, y + 2, x + rw - 6, y + rw // 3), fill=(110, 106, 96, 255))
    d.polygon([(40, 480), (160, 500), (150, 512), (30, 496)], fill=(54, 36, 28, 255))
    d.polygon([(900, 470), (1040, 500), (1030, 514), (890, 488)], fill=(54, 36, 28, 255))
    d.rectangle((70, 520, 210, 548), fill=(62, 40, 28, 255))
    d.ellipse((60, 512, 100, 540), fill=(48, 70, 36, 255))
    d.ellipse((180, 508, 230, 544), fill=(36, 58, 30, 255))
    for x, y, cap in (
        (150, 390, (190, 64, 84, 255)),
        (260, 360, (90, 200, 80, 255)),
        (430, 348, (170, 90, 210, 255)),
        (700, 352, (230, 180, 70, 255)),
        (860, 380, (80, 190, 160, 255)),
        (980, 400, (200, 80, 70, 255)),
    ):
        d.rectangle((x + 4, y, x + 8, y + 12), fill=(230, 220, 200, 255))
        d.ellipse((x, y - 10, x + 16, y + 4), fill=cap)
        d.point((x + 4, y - 4), fill=(255, 244, 220, 255))
    for x in range(40, 1040, 28):
        if 240 < x < 860:
            continue
        d.line([(x, 460), (x - 6, 436), (x + 2, 420)], fill=(20, 64, 30, 255), width=2)
        d.line([(x, 460), (x + 8, 438)], fill=(28, 80, 36, 255), width=2)

    # Dappled light and shafts
    light = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(light)
    ld.polygon([(790, 40), (640, 520), (860, 540)], fill=(180, 200, 160, 22))
    ld.polygon([(820, 50), (760, 500), (980, 520)], fill=(200, 210, 170, 16))
    for x, y in ((300, 430), (520, 400), (740, 450), (180, 470)):
        ld.ellipse((x, y, x + 70, y + 28), fill=(190, 210, 140, 30))
    img = Image.alpha_composite(img, light)

    fog = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fog)
    fd.rectangle((0, 250, w, 300), fill=(90, 80, 120, 40))
    fd.ellipse((-40, 300, 400, 420), fill=(70, 80, 90, 36))
    fd.ellipse((700, 280, 1140, 400), fill=(60, 70, 90, 32))
    img = Image.alpha_composite(img, fog)

    # Foreground frame, kept off the fight path
    d = ImageDraw.Draw(img)
    for x in range(0, 160, 8):
        hh = 20 + (x % 18)
        d.line([(x, h), (x + 4, h - hh)], fill=(8, 24, 14, 255), width=3)
    for x in range(940, w, 8):
        hh = 18 + (x % 16)
        d.line([(x, h), (x - 3, h - hh)], fill=(8, 24, 14, 255), width=3)
    d.ellipse((-30, 520, 90, 640), fill=(10, 28, 16, 255))
    d.ellipse((1000, 530, 1140, 660), fill=(10, 28, 16, 255))
    return _out(img)

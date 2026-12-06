#!/usr/bin/env python3
"""Original pixel art for map 3, its roster, the heavy-hit burst, and the WUTOPIA ending.

Does not touch the player's sprite sheet or the five existing enemy poses.
"""

from __future__ import annotations

import random
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "assets"
OUT.mkdir(parents=True, exist_ok=True)

OUTLINE = (14, 10, 16, 255)


class Pix:
    def __init__(self, cols: int, rows: int, scale: int = 4):
        self.cols = cols
        self.rows = rows
        self.scale = scale
        self.grid: list[list[tuple | None]] = [[None] * cols for _ in range(rows)]

    def p(self, x: int, y: int, color: tuple) -> None:
        if 0 <= x < self.cols and 0 <= y < self.rows:
            self.grid[y][x] = color

    def rect(self, x: int, y: int, w: int, h: int, color: tuple) -> None:
        for yy in range(y, y + h):
            for xx in range(x, x + w):
                self.p(xx, yy, color)

    def ellipse(self, cx: float, cy: float, rx: float, ry: float, color: tuple) -> None:
        if rx <= 0 or ry <= 0:
            return
        for y in range(int(cy - ry) - 1, int(cy + ry) + 2):
            for x in range(int(cx - rx) - 1, int(cx + rx) + 2):
                if ((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1:
                    self.p(x, y, color)

    def poly(self, pts: list[tuple[int, int]], color: tuple) -> None:
        mask = Image.new("L", (self.cols, self.rows), 0)
        ImageDraw.Draw(mask).polygon(pts, fill=255)
        pix = mask.load()
        for y in range(self.rows):
            for x in range(self.cols):
                if pix[x, y]:
                    self.grid[y][x] = color

    def outline(self, color: tuple = OUTLINE) -> None:
        add: list[tuple[int, int]] = []
        for y in range(self.rows):
            for x in range(self.cols):
                if self.grid[y][x] is not None:
                    continue
                for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                    nx, ny = x + dx, y + dy
                    if 0 <= nx < self.cols and 0 <= ny < self.rows and self.grid[ny][nx] is not None:
                        add.append((x, y))
                        break
        for x, y in add:
            self.grid[y][x] = color

    def render(self) -> Image.Image:
        self.outline()
        img = Image.new("RGBA", (self.cols * self.scale, self.rows * self.scale), (0, 0, 0, 0))
        pix = img.load()
        s = self.scale
        for y in range(self.rows):
            for x in range(self.cols):
                color = self.grid[y][x]
                if color is None:
                    continue
                for dy in range(s):
                    for dx in range(s):
                        pix[x * s + dx, y * s + dy] = color
        return _center_crop(img)


def _center_crop(img: Image.Image) -> Image.Image:
    bbox = img.getbbox()
    if not bbox:
        return img
    left, top, right, bottom = bbox
    width, _height = img.size
    center = width / 2
    extent = max(center - left, right - center)
    crop_l = max(0, int(center - extent))
    crop_r = min(width, int(center + extent))
    return img.crop((crop_l, top, crop_r, bottom))


def _limb(p: Pix, x0: int, y0: int, x1: int, y1: int, radius: int, color: tuple) -> None:
    steps = max(int(((x1 - x0) ** 2 + (y1 - y0) ** 2) ** 0.5), 1)
    for i in range(steps + 1):
        t = i / steps
        p.ellipse(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, radius, radius, color)


def paint_lantern() -> Image.Image:
    """灯使 — tall acolyte, hood, and a caged pole-lantern. Faces right."""
    p = Pix(96, 120, 3)
    c = 40
    hood = (14, 22, 28, 255)
    robe_d = (16, 44, 50, 255)
    robe = (30, 82, 84, 255)
    robe_l = (86, 150, 136, 255)
    skin = (228, 180, 146, 255)
    skin_d = (160, 108, 82, 255)
    eye = (255, 196, 90, 255)
    pole_d = (54, 38, 24, 255)
    pole = (128, 92, 52, 255)
    brass_d = (96, 60, 26, 255)
    brass = (190, 132, 54, 255)
    brass_l = (236, 196, 110, 255)
    core = (255, 226, 156, 255)
    hot = (255, 248, 220, 255)
    sash = (168, 52, 48, 255)
    shoe = (28, 22, 26, 255)

    _limb(p, c + 16, 28, c + 16, 78, 2, pole_d)
    p.rect(c + 16, 28, 2, 52, pole)
    p.rect(c + 8, 10, 18, 4, brass_d)
    p.rect(c + 12, 6, 8, 4, brass)
    p.rect(c + 14, 4, 4, 3, brass_l)
    p.poly([(c + 7, 14), (c + 27, 14), (c + 24, 36), (c + 10, 36)], brass_d)
    p.poly([(c + 9, 16), (c + 25, 16), (c + 22, 34), (c + 12, 34)], brass)
    p.rect(c + 13, 18, 8, 14, core)
    p.rect(c + 15, 20, 4, 10, hot)
    p.rect(c + 13, 18, 1, 14, brass_d)
    p.rect(c + 20, 18, 1, 14, brass_d)
    p.rect(c + 13, 24, 8, 1, brass_d)
    p.rect(c + 8, 36, 18, 4, brass_d)
    p.rect(c + 11, 37, 12, 1, brass_l)

    p.poly([(c - 14, 30), (c - 8, 12), (c - 2, 8), (c + 6, 14), (c + 8, 32), (c - 12, 36)], hood)
    p.ellipse(c - 2, 24, 9, 10, hood)
    p.ellipse(c - 1, 26, 6, 7, skin_d)
    p.ellipse(c, 26, 5, 6, skin)
    p.rect(c - 2, 24, 2, 2, eye)
    p.rect(c + 2, 24, 2, 2, eye)
    p.rect(c - 1, 29, 4, 1, skin_d)
    p.rect(c - 6, 18, 3, 8, hood)

    p.poly([(c - 18, 40), (c + 12, 36), (c + 16, 96), (c - 20, 100)], robe_d)
    p.poly([(c - 15, 42), (c + 9, 38), (c + 12, 94), (c - 16, 98)], robe)
    p.rect(c - 12, 46, 3, 42, robe_l)
    p.rect(c - 2, 44, 2, 48, robe_d)
    p.rect(c - 14, 70, 22, 4, sash)
    p.rect(c - 14, 71, 22, 1, (236, 196, 120, 255))
    for y in (52, 60, 84):
        p.rect(c - 10, y, 14, 1, robe_d)

    _limb(p, c - 14, 46, c - 24, 70, 3, robe_d)
    _limb(p, c - 22, 70, c - 18, 86, 2, skin_d)
    p.ellipse(c - 18, 88, 3, 3, skin)
    _limb(p, c + 8, 44, c + 16, 58, 3, robe)
    p.ellipse(c + 16, 60, 3, 3, skin)
    p.rect(c + 14, 58, 4, 3, (232, 214, 186, 255))

    p.rect(c - 10, 96, 5, 12, robe_d)
    p.rect(c + 2, 96, 5, 12, robe_d)
    p.rect(c - 12, 106, 8, 4, shoe)
    p.rect(c + 1, 106, 8, 4, shoe)
    p.rect(c - 12, 109, 8, 1, brass)
    return p.render()


def paint_chain() -> Image.Image:
    """裂枷 — broad stone brawler, sunken head, fists linked by a sagging chain."""
    p = Pix(120, 112, 3)
    c = 58
    stone_d = (36, 40, 44, 255)
    stone = (74, 80, 76, 255)
    stone_l = (156, 152, 136, 255)
    crack = (228, 162, 58, 255)
    hot = (255, 214, 130, 255)
    chain = (210, 198, 170, 255)
    chain_d = (84, 76, 64, 255)
    eye = (255, 196, 96, 255)
    wrap = (116, 32, 38, 255)
    mouth = (42, 24, 28, 255)

    p.ellipse(c - 22, 36, 12, 10, stone_d)
    p.ellipse(c + 20, 34, 13, 11, stone)
    p.ellipse(c - 22, 34, 7, 6, stone_l)
    p.ellipse(c + 20, 32, 8, 6, stone_l)
    p.poly([(c - 28, 28), (c + 26, 24), (c + 22, 70), (c - 24, 74)], stone_d)
    p.poly([(c - 22, 32), (c + 20, 28), (c + 16, 66), (c - 18, 70)], stone)
    p.rect(c - 16, 34, 8, 16, stone_l)
    p.rect(c - 4, 36, 2, 22, crack)
    p.rect(c - 8, 44, 10, 2, crack)
    p.rect(c + 2, 40, 2, 2, hot)
    p.rect(c + 6, 50, 6, 2, crack)
    p.rect(c - 10, 58, 2, 8, crack)
    p.rect(c - 18, 60, 28, 4, wrap)
    p.rect(c - 18, 61, 28, 1, (168, 54, 52, 255))

    p.ellipse(c - 2, 22, 8, 7, stone_d)
    p.ellipse(c - 1, 22, 6, 5, stone)
    p.rect(c - 4, 18, 6, 3, stone_l)
    p.rect(c - 5, 22, 2, 2, eye)
    p.rect(c + 2, 22, 2, 2, eye)
    p.rect(c - 3, 26, 5, 2, mouth)
    p.rect(c - 1, 20, 1, 6, crack)

    _limb(p, c - 24, 40, c - 36, 72, 5, stone_d)
    _limb(p, c - 34, 72, c - 30, 90, 4, stone)
    p.ellipse(c - 30, 92, 5, 4, stone_d)
    p.rect(c - 28, 78, 3, 6, crack)
    _limb(p, c + 22, 38, c + 36, 70, 5, stone)
    _limb(p, c + 34, 70, c + 28, 88, 4, stone_l)
    p.ellipse(c + 28, 90, 5, 4, stone)
    p.rect(c + 24, 86, 8, 3, wrap)

    for i in range(7):
        t = i / 6
        x = (c - 26) + t * 54
        y = 94 + int(12 * (4 * t * (1 - t)))
        col = chain if i % 2 == 0 else chain_d
        p.ellipse(x, y, 3, 2, col)
        p.ellipse(x, y, 1, 1, stone_d)
    p.rect(c - 32, 90, 4, 3, chain_d)
    p.rect(c + 24, 88, 4, 3, chain)

    p.rect(c - 14, 72, 8, 18, stone_d)
    p.rect(c + 4, 72, 8, 18, stone)
    p.rect(c - 16, 88, 12, 6, stone_d)
    p.rect(c + 3, 88, 12, 6, stone_d)
    p.rect(c - 6, 76, 2, 10, crack)
    p.rect(c + 8, 80, 4, 2, hot)
    return p.render()


def paint_warden() -> Image.Image:
    """阙守 — tall human gate warden with a brass visor and a lantern-mace."""
    p = Pix(120, 140, 3)
    c = 52
    coat_d = (12, 32, 36, 255)
    coat = (26, 78, 76, 255)
    coat_l = (72, 142, 126, 255)
    gold = (216, 164, 72, 255)
    gold_l = (248, 224, 160, 255)
    brass = (176, 118, 48, 255)
    brass_d = (102, 66, 28, 255)
    brass_l = (236, 196, 112, 255)
    skin = (222, 170, 132, 255)
    skin_d = (156, 102, 76, 255)
    visor = (20, 14, 18, 255)
    eye = (255, 210, 110, 255)
    boot = (26, 20, 28, 255)
    lining = (132, 36, 44, 255)
    core = (255, 232, 170, 255)
    hot = (255, 250, 226, 255)
    glove = (110, 32, 38, 255)

    _limb(p, c + 16, 62, c + 28, 40, 3, brass_d)
    p.rect(c + 27, 36, 2, 16, brass)
    p.ellipse(c + 36, 30, 12, 12, brass_d)
    p.ellipse(c + 36, 30, 9, 9, brass)
    p.ellipse(c + 36, 29, 5, 5, core)
    p.ellipse(c + 36, 29, 2, 2, hot)
    p.rect(c + 36, 20, 1, 20, brass_d)
    p.rect(c + 26, 30, 20, 1, brass_l)
    p.rect(c + 30, 24, 1, 12, brass_d)

    p.ellipse(c, 28, 10, 11, coat_d)
    p.ellipse(c + 1, 30, 7, 8, skin_d)
    p.ellipse(c + 2, 30, 6, 7, skin)
    p.rect(c - 8, 16, 6, 10, coat_d)
    p.rect(c - 6, 14, 4, 6, coat)
    p.rect(c - 7, 27, 14, 5, brass_d)
    p.rect(c - 6, 28, 12, 3, brass)
    p.rect(c - 5, 29, 10, 1, visor)
    p.rect(c + 2, 29, 3, 1, eye)
    p.rect(c - 4, 28, 1, 3, brass_l)
    p.rect(c - 2, 34, 8, 3, skin_d)
    p.rect(c + 1, 34, 3, 1, (120, 64, 64, 255))

    p.ellipse(c - 20, 52, 10, 8, coat_d)
    p.ellipse(c + 16, 50, 10, 8, coat)
    p.ellipse(c - 20, 50, 6, 5, coat_l)
    p.ellipse(c + 16, 48, 6, 5, gold)

    p.poly([(c - 24, 48), (c + 20, 44), (c + 22, 108), (c - 28, 114)], coat_d)
    p.poly([(c - 20, 50), (c + 16, 48), (c + 16, 104), (c - 22, 110)], coat)
    p.rect(c - 14, 54, 4, 46, coat_l)
    p.rect(c - 2, 52, 3, 52, lining)
    p.rect(c + 1, 52, 2, 52, gold)
    for y in (64, 76, 88):
        p.rect(c + 2, y, 3, 2, gold_l)
    p.rect(c - 22, 100, 40, 3, gold)
    p.rect(c - 22, 103, 40, 2, gold_l)
    p.rect(c - 24, 108, 6, 4, coat_d)
    p.rect(c + 14, 106, 5, 3, coat_d)

    p.ellipse(c - 4, 82, 5, 6, gold)
    p.ellipse(c - 4, 82, 2, 3, coat_d)
    p.rect(c - 4, 74, 1, 4, gold_l)

    _limb(p, c - 20, 56, c - 30, 82, 4, coat_d)
    _limb(p, c - 30, 82, c - 24, 98, 3, coat)
    p.ellipse(c - 24, 100, 4, 3, glove)
    _limb(p, c + 14, 54, c + 24, 46, 4, coat_l)
    p.ellipse(c + 26, 44, 4, 3, glove)

    p.rect(c - 14, 108, 7, 16, coat_d)
    p.rect(c + 4, 108, 7, 16, coat)
    p.rect(c - 16, 122, 11, 6, boot)
    p.rect(c + 2, 122, 11, 6, boot)
    p.rect(c - 16, 126, 11, 2, gold)
    p.rect(c + 2, 126, 11, 2, gold)
    p.rect(c - 8, 112, 2, 8, gold)
    return p.render()


def _sag(draw: ImageDraw.ImageDraw, x0: int, x1: int, y: int, drop: int, color: tuple, width: int) -> None:
    pts = []
    steps = 24
    for i in range(steps + 1):
        t = i / steps
        pts.append((x0 + (x1 - x0) * t, y + drop * (4 * t * (1 - t))))
    draw.line(pts, fill=color, width=width)


def _lantern(d: ImageDraw.ImageDraw, x: int, y: int, scale: int = 1) -> None:
    s = scale
    d.rectangle((x - 7 * s, y, x + 7 * s, y + 4 * s), fill=(120, 78, 36, 255))
    d.polygon(
        [(x - 8 * s, y + 4 * s), (x + 8 * s, y + 4 * s), (x + 5 * s, y + 16 * s), (x - 5 * s, y + 16 * s)],
        fill=(186, 124, 48, 255),
    )
    d.rectangle((x - 3 * s, y + 6 * s, x + 3 * s, y + 13 * s), fill=(255, 228, 160, 255))
    d.rectangle((x - 1 * s, y + 8 * s, x + 1 * s, y + 11 * s), fill=(255, 248, 220, 255))
    d.rectangle((x - 6 * s, y + 16 * s, x + 6 * s, y + 19 * s), fill=(90, 58, 28, 255))


def paint_gate() -> Image.Image:
    """灯阙 — cracked night courtyard, lanterns, a huge gate with a warm slit."""
    rng = random.Random(27)
    w, h = 1080, 608
    img = Image.new("RGBA", (w, h), (8, 16, 22, 255))
    d = ImageDraw.Draw(img)

    for y in range(340):
        t = y / 340
        r = int(8 + 28 * t + 40 * (t**2))
        g = int(18 + 30 * t)
        b = int(28 + 18 * t - 8 * t)
        d.line([(0, y), (w, y)], fill=(r, g, b, 255))
    for _ in range(80):
        x, y = rng.randint(0, w - 1), rng.randint(4, 180)
        d.point((x, y), fill=(230, 220, 190, 255))
        if rng.random() < 0.2:
            d.point((x + 1, y), fill=(230, 220, 190, 255))

    d.ellipse((250, -40, 830, 280), outline=(214, 170, 90, 40), width=8)
    d.polygon(
        [(0, 300), (80, 250), (180, 280), (300, 230), (460, 270), (620, 220), (800, 268), (960, 240), (1080, 286), (1080, 340), (0, 340)],
        fill=(16, 36, 40, 255),
    )
    d.polygon(
        [(0, 320), (120, 286), (240, 310), (400, 276), (1080, 320), (1080, 350), (0, 350)],
        fill=(22, 48, 50, 255),
    )

    def pillar(x0: int) -> None:
        d.rectangle((x0, 48, x0 + 86, 318), fill=(28, 40, 46, 255))
        d.rectangle((x0 + 8, 48, x0 + 28, 318), fill=(48, 66, 70, 255))
        d.rectangle((x0 + 64, 56, x0 + 78, 318), fill=(18, 28, 32, 255))
        for y in range(70, 300, 28):
            d.rectangle((x0 + 6, y, x0 + 80, y + 8), fill=(58, 48, 36, 255))
            d.rectangle((x0 + 10, y + 2, x0 + 76, y + 6), fill=(186, 142, 70, 255))
        d.rectangle((x0 - 8, 36, x0 + 94, 64), fill=(36, 32, 34, 255))
        d.rectangle((x0 - 4, 40, x0 + 90, 58), fill=(214, 168, 82, 255))
        d.rectangle((x0 + 8, 46, x0 + 78, 54), fill=(92, 64, 36, 255))

    pillar(360)
    pillar(634)
    d.rectangle((348, 28, 732, 78), fill=(32, 30, 34, 255))
    d.rectangle((360, 36, 720, 70), fill=(48, 44, 42, 255))
    d.rectangle((372, 44, 708, 62), fill=(214, 168, 82, 255))
    d.rectangle((470, 78, 610, 300), fill=(6, 10, 16, 255))
    d.rectangle((528, 86, 552, 292), fill=(255, 214, 140, 255))
    d.rectangle((534, 92, 546, 286), fill=(255, 244, 214, 255))
    d.polygon([(528, 292), (552, 292), (560, 318), (520, 318)], fill=(255, 196, 110, 90))
    for y in (96, 150, 210, 262):
        d.rectangle((478, y, 602, y + 6), fill=(186, 142, 70, 255))

    for x, top in ((470, 300), (560, 292)):
        pass
    d.polygon([(430, 318), (650, 318), (760, 392), (320, 392)], fill=(62, 58, 56, 255))
    d.polygon([(450, 330), (630, 330), (720, 384), (360, 384)], fill=(108, 100, 92, 255))
    for i in range(5):
        y = 332 + i * 12
        d.line([(440 + i * 8, y), (640 - i * 6, y)], fill=(150, 138, 120, 255))

    def ruin(x: int, mirror: int) -> None:
        d.rectangle((x, 168, x + 28, 360), fill=(36, 44, 48, 255))
        d.rectangle((x + 6, 168, x + 14, 360), fill=(58, 70, 72, 255))
        d.rectangle((x + 70, 190, x + 96, 360), fill=(30, 38, 42, 255))
        d.arc((x - 10, 150, x + 110, 250), 200, 340, fill=(186, 150, 86, 255), width=4)
        d.rectangle((x + 8, 210, x + 22, 228), fill=(8, 16, 22, 255))
        d.rectangle((x + 74, 230, x + 90, 250), fill=(8, 16, 22, 255))
        d.rectangle((x + mirror, 300, x + mirror + 40, 348), fill=(42, 40, 40, 255))

    ruin(28, 20)
    ruin(930, 10)
    d.polygon([(40, 360), (90, 330), (130, 360)], fill=(28, 32, 34, 255))
    d.rectangle((980, 250, 1004, 360), fill=(24, 36, 40, 255))
    d.ellipse((972, 228, 1012, 262), fill=(18, 28, 32, 255))
    d.ellipse((980, 236, 1004, 256), fill=(90, 210, 196, 255))
    d.ellipse((988, 242, 996, 250), fill=(210, 255, 244, 255))

    d.rectangle((0, 360, w, h), fill=(150, 140, 124, 255))
    for y in range(360, 560, 22):
        for x in range(-10, w, 36):
            shift = 18 if ((y // 22) % 2) else 0
            shade = 158 + ((x + y) % 18) - 8
            if 220 < x < 860 and 430 < y < 545:
                shade += 16
            tile = (shade, shade - 8, shade - 22, 255)
            d.rectangle((x + shift, y, x + shift + 34, y + 20), fill=tile)
            d.line([(x + shift, y + 20), (x + shift + 34, y + 20)], fill=(110, 100, 88, 255))
    cracks = [
        [(180, 470), (260, 500), (300, 490)],
        [(760, 500), (820, 530), (900, 520)],
        [(140, 400), (200, 430)],
        [(860, 410), (940, 450)],
        [(500, 455), (540, 470), (520, 500)],
    ]
    for line in cracks:
        d.line(line, fill=(42, 36, 32, 255), width=2)
        if line[0][0] > 400:
            d.line(line, fill=(214, 160, 70, 180), width=1)

    d.ellipse((470, 455, 610, 530), outline=(120, 96, 64, 255), width=3)
    d.arc((488, 468, 592, 518), 200, 20, fill=(214, 168, 82, 255), width=3)
    d.rectangle((532, 486, 548, 508), fill=(214, 168, 82, 255))

    for x in (150, 250, 800, 910):
        d.rectangle((x, 300, x + 6, 390), fill=(42, 36, 32, 255))
        d.ellipse((x - 10, 276, x + 16, 302), fill=(16, 28, 32, 255))
        d.ellipse((x - 6, 280, x + 12, 298), fill=(72, 196, 184, 255))
        d.ellipse((x - 1, 285, x + 7, 294), fill=(210, 255, 240, 255))

    _sag(d, 120, 390, 150, 28, (48, 36, 28, 255), 2)
    _sag(d, 700, 980, 146, 26, (48, 36, 28, 255), 2)
    _sag(d, 430, 660, 118, 18, (48, 36, 28, 255), 2)
    for x, y in ((170, 168), (250, 186), (330, 170), (470, 132), (560, 140), (750, 164), (840, 182), (930, 160)):
        _lantern(d, x, y)

    d.rectangle((0, 560, w, h), fill=(28, 24, 26, 255))
    for x in range(0, w, 16):
        d.line([(x, 560), (x, h)], fill=(42, 34, 32, 255))
    d.ellipse((-20, 500, 80, 620), fill=(18, 22, 26, 255))
    d.ellipse((1000, 500, 1120, 630), fill=(18, 22, 26, 255))
    d.polygon([(8, 560), (36, 520), (64, 560)], fill=(32, 30, 32, 255))
    _lantern(d, 48, 524)

    light = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    ld = ImageDraw.Draw(light)
    ld.polygon([(540, 90), (430, 470), (650, 470)], fill=(255, 196, 120, 36))
    ld.polygon([(540, 100), (500, 460), (580, 460)], fill=(255, 230, 180, 40))
    for x, y in ((170, 190), (250, 208), (330, 192), (470, 154), (560, 162), (750, 186), (840, 204), (930, 182)):
        ld.ellipse((x - 36, y + 20, x + 36, y + 70), fill=(255, 186, 90, 28))
        ld.ellipse((x - 10, y, x + 10, y + 18), fill=(255, 220, 150, 50))
    for x in (150, 250, 800, 910):
        ld.ellipse((x - 28, 330, x + 34, 400), fill=(80, 210, 200, 26))
    img = Image.alpha_composite(img, light)

    fog = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fog)
    fd.rectangle((0, 300, w, 360), fill=(120, 150, 150, 28))
    fd.ellipse((380, 280, 720, 380), fill=(255, 210, 160, 24))
    fd.ellipse((-40, 430, 280, 520), fill=(40, 60, 70, 30))
    fd.ellipse((820, 420, 1140, 520), fill=(40, 60, 70, 30))
    img = Image.alpha_composite(img, fog)
    return img.resize((2160, 1216), Image.Resampling.NEAREST)


def paint_wutopia() -> Image.Image:
    """A handmade harbor on a hill — the place past the gate. Wide, so the scene can pan."""
    rng = random.Random(8)
    w, h = 960, 540
    img = Image.new("RGBA", (w, h), (0, 0, 0, 255))
    d = ImageDraw.Draw(img)
    for y in range(300):
        t = y / 300
        r = int(150 + 90 * t)
        g = int(196 + 20 * t)
        b = int(214 - 40 * t)
        d.line([(0, y), (w, y)], fill=(r, g, b, 255))
    d.ellipse((760, 150, 860, 250), fill=(255, 214, 150, 255))
    d.ellipse((748, 138, 872, 262), fill=(255, 220, 160, 40))
    for cx, cy, rw, rh in ((120, 70, 70, 22), (280, 48, 90, 26), (520, 80, 80, 20), (680, 40, 60, 18)):
        d.ellipse((cx, cy, cx + rw, cy + rh), fill=(255, 246, 230, 255))
        d.ellipse((cx + 10, cy + 6, cx + rw - 8, cy + rh + 6), fill=(244, 228, 206, 255))
    for _ in range(18):
        x, y = rng.randint(40, 900), rng.randint(20, 120)
        d.line([(x, y), (x + 6, y - 3), (x + 12, y)], fill=(90, 110, 130, 255))

    d.polygon([(0, 250), (80, 210), (180, 236), (300, 200), (460, 228), (640, 190), (820, 230), (960, 200), (960, 300), (0, 300)], fill=(88, 140, 120, 255))
    d.polygon([(0, 270), (140, 246), (300, 268), (520, 240), (760, 266), (960, 248), (960, 320), (0, 320)], fill=(118, 168, 112, 255))
    for x in range(0, w, 14):
        hh = 6 + (x * 3) % 10
        d.polygon([(x, 300), (x + 4, 300 - hh), (x + 10, 300)], fill=(70, 130, 78, 255))

    houses = [
        (200, 250, 40, 32, (240, 224, 196), (122, 52, 48)),
        (246, 262, 30, 24, (206, 122, 86), (46, 92, 90)),
        (282, 244, 48, 38, (236, 214, 180), (110, 68, 42)),
        (338, 266, 28, 22, (168, 108, 72), (122, 52, 48)),
        (372, 248, 44, 34, (232, 206, 170), (90, 58, 40)),
        (424, 270, 26, 20, (244, 228, 200), (46, 92, 90)),
        (470, 256, 36, 28, (196, 112, 78), (122, 62, 48)),
    ]
    for x, y, bw, bh, wall, roof in houses:
        d.rectangle((x, y - bh, x + bw, y), fill=wall + (255,))
        d.polygon([(x - 4, y - bh + 4), (x + bw // 2, y - bh - 12), (x + bw + 4, y - bh + 4)], fill=roof + (255,))
        d.rectangle((x + 6, y - 16, x + 12, y - 8), fill=(255, 210, 120, 255))
        d.rectangle((x + bw - 14, y - 16, x + bw - 8, y - 8), fill=(255, 210, 120, 255))
        d.rectangle((x + bw // 2 - 3, y - 8, x + bw // 2 + 3, y), fill=(92, 58, 40, 255))
    d.rectangle((300, 214, 308, 232), fill=(90, 60, 40, 255))
    d.ellipse((268, 196, 330, 250), fill=(54, 120, 72, 255))
    d.ellipse((286, 188, 318, 230), fill=(86, 156, 90, 255))
    d.rectangle((292, 230, 304, 262), fill=(110, 72, 46, 255))

    _sag(d, 210, 500, 214, 16, (90, 60, 40, 255), 2)
    for x in (230, 280, 330, 390, 450):
        _lantern(d, x, 224, 1)

    d.rectangle((0, 300, w, 430), fill=(92, 158, 176, 255))
    for y in range(304, 428, 6):
        tone = 110 + (y % 12)
        d.line([(0, y), (w, y)], fill=(tone, tone + 40, tone + 50, 255))
    for x in range(40, w, 28):
        d.line([(x, 318), (x + 16, 318)], fill=(210, 230, 220, 180))
    for x, y in ((240, 330), (300, 360), (420, 340), (560, 370), (700, 334)):
        d.line([(x, y), (x, y + 18)], fill=(255, 200, 110, 140))
        d.line([(x, y + 6), (x + 2, y + 6)], fill=(255, 220, 150, 120))

    d.polygon([(520, 348), (620, 340), (630, 360), (510, 368)], fill=(150, 96, 58, 255))
    d.rectangle((560, 332, 566, 348), fill=(90, 60, 40, 255))
    _lantern(d, 590, 318)
    d.polygon([(700, 360), (790, 352), (800, 374), (690, 380)], fill=(120, 78, 48, 255))
    d.polygon([(730, 352), (770, 330), (774, 352)], fill=(236, 228, 210, 255))

    for x in range(300, 620, 16):
        d.rectangle((x, 318, x + 14, 336), fill=(150, 104, 64, 255))
        d.line([(x, 322), (x + 14, 322)], fill=(196, 150, 96, 255))
    for x in (300, 460, 600):
        d.rectangle((x, 336, x + 6, 360), fill=(90, 64, 40, 255))

    d.rectangle((0, 250, 36, 540), fill=(32, 44, 48, 255))
    d.rectangle((112, 250, 156, 540), fill=(32, 44, 48, 255))
    d.rectangle((8, 250, 28, 540), fill=(58, 72, 74, 255))
    d.rectangle((120, 250, 140, 540), fill=(58, 72, 74, 255))
    d.pieslice((8, 168, 148, 320), 180, 360, fill=(36, 40, 42, 255))
    d.pieslice((20, 184, 136, 308), 180, 360, fill=(214, 168, 82, 255))
    d.pieslice((32, 198, 124, 296), 180, 360, fill=(186, 214, 196, 255))
    d.rectangle((70, 230, 86, 470), fill=(255, 220, 160, 255))
    for y in range(260, 520, 28):
        d.rectangle((0, y, 36, y + 6), fill=(214, 168, 82, 255))
        d.rectangle((112, y, 156, y + 6), fill=(214, 168, 82, 255))
    _lantern(d, 76, 206)

    d.rectangle((0, 430, w, h), fill=(168, 148, 112, 255))
    for y in range(434, h, 8):
        d.line([(150, y), (w, y)], fill=(186, 166, 128, 255))
    d.polygon([(150, 470), (260, 450), (520, 468), (700, 450), (960, 470), (960, 520), (140, 530)], fill=(196, 176, 140, 255))
    for x in range(180, 560, 22):
        d.ellipse((x, 478, x + 16, 488), fill=(214, 196, 160, 255))

    d.rectangle((240, 470, 310, 492), fill=(120, 72, 44, 255))
    d.rectangle((248, 464, 302, 474), fill=(150, 92, 56, 255))
    d.rectangle((252, 474, 276, 486), fill=(168, 40, 46, 255))
    d.ellipse((188, 492, 206, 500), fill=(196, 86, 64, 255))
    d.ellipse((210, 488, 222, 498), fill=(230, 200, 80, 255))
    d.ellipse((600, 500, 612, 508), fill=(120, 90, 190, 255))

    d.rectangle((0, 500, 170, 540), fill=(24, 40, 42, 255))
    return img.resize((1920, 1080), Image.Resampling.NEAREST)


GLYPHS = {
    "W": [
        "1.......1",
        "1.......1",
        "1.......1",
        "1...1...1",
        "1..1.1..1",
        "1..1.1..1",
        "1.1...1.1",
        "1.1...1.1",
        "11.....11",
        ".1.....1.",
    ],
    "U": [
        "1.......1",
        "1.......1",
        "1.......1",
        "1.......1",
        "1.......1",
        "1.......1",
        "1.......1",
        ".1.....1.",
        "..1...1..",
        "...111...",
    ],
    "T": [
        "111111111",
        "111111111",
        "....1....",
        "....1....",
        "....1....",
        "....1....",
        "....1....",
        "....1....",
        "...111...",
        "...111...",
    ],
    "O": [
        ".111111.",
        "11....11",
        "1......1",
        "1..11..1",
        "1..11..1",
        "1......1",
        "1......1",
        "11....11",
        ".111111.",
    ],
    "P": [
        "1111111.",
        "11....11",
        "11.....1",
        "11....11",
        "1111111.",
        "11......",
        "11......",
        "11......",
        "11......",
        "11......",
    ],
    "I": [
        "1111111",
        ".11111.",
        "...1...",
        "...1...",
        "...1...",
        "...1...",
        "...1...",
        "...1...",
        ".11111.",
        "1111111",
    ],
    "A": [
        "..1111..",
        ".11..11.",
        "11....11",
        "11....11",
        "11111111",
        "11....11",
        "11....11",
        "11....11",
        "11....11",
        "11....11",
    ],
}


def paint_word() -> Image.Image:
    gold = (243, 214, 150, 255)
    hi = (255, 248, 230, 255)
    rows = 12
    gap = 3
    widths = [max(len(line) for line in GLYPHS[ch]) for ch in "WUTOPIA"]
    total = sum(widths) + gap * 6
    p = Pix(total + 4, rows + 4, 6)
    x = 2
    for index, ch in enumerate("WUTOPIA"):
        glyph = GLYPHS[ch]
        drop = 1 if ch in ("W", "P") else 0
        width = widths[index]
        for gy, line in enumerate(glyph):
            for gx, bit in enumerate(line):
                if bit != "1":
                    continue
                color = hi if gy == 0 else gold
                p.p(x + gx, 2 + gy + drop, color)
        if ch == "T":
            p.rect(x + 3, 5, 3, 2, (255, 186, 90, 255))
            p.p(x + 4, 6, (255, 244, 210, 255))
        x += width + gap
    return p.render()


def _arc(p: Pix, cx: int, cy: int, rx: int, ry: int, color: tuple) -> None:
    for y in range(cy - ry - 1, cy + ry + 2):
        for x in range(cx, cx + rx + 2):
            outer = ((x - cx) / rx) ** 2 + ((y - cy) / max(ry, 1)) ** 2
            inner = ((x - cx) / max(rx - 2, 1)) ** 2 + ((y - cy) / max(ry - 2, 1)) ** 2
            if outer <= 1 and inner >= 1:
                p.p(x, y, color)


def paint_shock() -> Image.Image:
    p = Pix(64, 36, 4)
    leather = (154, 36, 40, 255)
    gold = (230, 176, 78, 255)
    hi = (255, 236, 190, 255)
    hot = (255, 250, 230, 255)
    p.ellipse(14, 18, 7, 8, leather)
    p.ellipse(15, 18, 4, 5, gold)
    p.ellipse(16, 18, 2, 2, hot)
    _arc(p, 14, 18, 16, 12, leather)
    _arc(p, 14, 18, 24, 10, gold)
    _arc(p, 14, 18, 32, 7, hi)
    p.rect(36, 17, 22, 2, gold)
    p.rect(42, 13, 14, 1, hi)
    p.rect(42, 22, 14, 1, hi)
    p.rect(48, 17, 8, 2, hot)
    return p.render()


def paint_flash() -> Image.Image:
    p = Pix(28, 28, 4)
    gold = (236, 186, 90, 255)
    hi = (255, 246, 214, 255)
    hot = (255, 252, 240, 255)
    leather = (160, 40, 44, 255)
    c = 14
    p.rect(c - 1, 2, 2, 24, gold)
    p.rect(2, c - 1, 24, 2, gold)
    p.poly([(c, 4), (c + 3, c), (c, 24), (c - 3, c)], hi)
    for dx, dy in ((8, 8), (-8, 8), (8, -8), (-8, -8)):
        p.rect(c + dx - 1, c + dy - 1, 3, 3, leather)
        p.p(c + dx, c + dy, gold)
    p.ellipse(c, c, 3, 3, hot)
    p.ellipse(c, c, 1, 1, hi)
    return p.render()


def main() -> None:
    gate = paint_gate()
    gate.save(OUT / "bg-gate.png")
    thumb = gate.resize((540, 304), Image.Resampling.BOX)
    plate = Image.new("RGBA", (560, 315), (16, 14, 16, 255))
    plate.paste(thumb, (10, 5))
    plate.save(OUT / "thumb-gate.png")
    paint_wutopia().save(OUT / "bg-wutopia.png")
    paint_word().save(OUT / "wutopia-word.png")
    paint_lantern().save(OUT / "enemy-lantern.png")
    paint_chain().save(OUT / "enemy-chain.png")
    paint_warden().save(OUT / "enemy-warden.png")
    paint_shock().save(OUT / "vfx-shock.png")
    paint_flash().save(OUT / "vfx-flash.png")
    for name in (
        "bg-gate.png",
        "thumb-gate.png",
        "bg-wutopia.png",
        "wutopia-word.png",
        "enemy-lantern.png",
        "enemy-chain.png",
        "enemy-warden.png",
        "vfx-shock.png",
        "vfx-flash.png",
    ):
        im = Image.open(OUT / name)
        print(f"{name} {im.size}")


if __name__ == "__main__":
    main()

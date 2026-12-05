#!/usr/bin/env python3
"""Build pixel-art atlases and arena backgrounds for 搏击俱乐部.

If the original user sheets are present, they are sliced (black matte removed,
frames measured from the grid) and used as-is. Otherwise this script draws
original pixel fighters in the same poses and palette: black hair, red gloves,
red shorts, white shoes, plus the five enemy silhouettes.
"""

from __future__ import annotations

import json
import math
import random
from collections import deque
from pathlib import Path

from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "public" / "assets"
OUT.mkdir(parents=True, exist_ok=True)

SCALE = 2
DW, DH = 96, 86

OUTLINE = (16, 12, 14, 255)
SKIN = (242, 178, 150, 255)
SKIN_S = (204, 128, 104, 255)
HAIR = (24, 22, 28, 255)
GLOVE = (220, 42, 48, 255)
GLOVE_S = (154, 24, 34, 255)
GLOVE_H = (255, 146, 132, 255)
SHORTS = (196, 28, 42, 255)
SHORTS_S = (132, 16, 30, 255)
WHITE = (242, 238, 230, 255)
SHOE = (236, 236, 240, 255)
SOLE = (40, 36, 40, 255)
EYE = (22, 16, 18, 255)
BROW = (48, 28, 28, 255)
MOUTH = (168, 64, 68, 255)
STAR = (255, 236, 210, 255)

BOXER_CANDIDATES = [
    ROOT / "raw" / "boxer-spritesheet.png",
    Path("/agent/uploads/boxer-spritesheet_a8c8.png"),
    Path("/agent/assets/boxer-spritesheet.png"),
    Path("/agent/uploads/boxer-spritesheet.png"),
]
ENEMY_CANDIDATES = [
    ROOT / "raw" / "enemies.png",
    Path("/agent/uploads/enemies_01ec.png"),
    Path("/agent/assets/enemies.png"),
    Path("/agent/uploads/enemies.png"),
]

ROW_NAMES = ["idle", "walk", "jab", "hook", "upper", "dodge", "block", "hurt", "down", "win"]
ENEMY_KEYS = ["boxer", "hood", "knight", "spike", "tentacle"]


def find_sheet(paths: list[Path]) -> Path | None:
    for path in paths:
        if path.is_file() and path.stat().st_size > 1000:
            return path
    return None


class Canvas:
    def __init__(self, w: int, h: int):
        self.im = Image.new("RGBA", (w, h), (0, 0, 0, 0))
        self.d = ImageDraw.Draw(self.im)

    def ell(self, cx: float, cy: float, rx: float, ry: float, color: tuple, outline: bool = True) -> None:
        cx, cy, rx, ry = int(cx), int(cy), int(rx), int(ry)
        if rx < 1 or ry < 1:
            return
        if outline:
            self.d.ellipse((cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1), fill=OUTLINE)
        self.d.ellipse((cx - rx, cy - ry, cx + rx, cy + ry), fill=color)

    def rect(self, x: float, y: float, w: float, h: float, color: tuple, outline: bool = True) -> None:
        x, y, w, h = int(x), int(y), int(w), int(h)
        if w <= 0 or h <= 0:
            return
        if outline:
            self.d.rectangle((x - 1, y - 1, x + w, y + h), fill=OUTLINE)
        self.d.rectangle((x, y, x + w - 1, y + h - 1), fill=color)

    def poly(self, pts: list[tuple[float, float]], color: tuple, outline: bool = True) -> None:
        ip = [(int(x), int(y)) for x, y in pts]
        if outline:
            for ox, oy in ((1, 0), (-1, 0), (0, 1), (0, -1)):
                self.d.polygon([(x + ox, y + oy) for x, y in ip], fill=OUTLINE)
        self.d.polygon(ip, fill=color)

    def limb(self, x0: float, y0: float, x1: float, y1: float, r: int, color: tuple) -> None:
        n = max(int(math.hypot(x1 - x0, y1 - y0)), 1)
        pts = [(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n) for i in range(n + 1)]
        for x, y in pts:
            self.ell(x, y, r + 1, r + 1, OUTLINE, outline=False)
        for x, y in pts:
            self.ell(x, y, r, r, color, outline=False)

    def up(self) -> Image.Image:
        return self.im.resize((self.im.width * SCALE, self.im.height * SCALE), Image.Resampling.NEAREST)


def base_pose(**kw: object) -> dict:
    pose = {
        "duck": 0,
        "lean": 0,
        "bob": 0,
        "hx": 0,
        "hy": 0,
        "fg": (16, 4),
        "bg": (-14, 2),
        "ffx": 8,
        "bfx": -8,
        "flift": 0,
        "blift": 0,
        "expr": "mad",
        "spark": False,
        "special": None,
    }
    pose.update(kw)
    return pose


def draw_face(c: Canvas, hx: int, hy: int, expr: str) -> None:
    if expr == "hurt":
        c.rect(hx + 2, hy - 1, 3, 2, EYE, outline=False)
        c.rect(hx + 7, hy - 1, 3, 2, EYE, outline=False)
        c.rect(hx + 4, hy + 5, 4, 3, MOUTH, outline=False)
    elif expr == "ko":
        c.rect(hx + 2, hy, 4, 2, EYE, outline=False)
        c.rect(hx + 8, hy, 4, 2, EYE, outline=False)
        c.ell(hx + 6, hy + 6, 2, 2, MOUTH, outline=False)
    elif expr == "happy":
        c.poly([(hx + 2, hy), (hx + 5, hy + 2), (hx + 2, hy + 2)], EYE, outline=False)
        c.poly([(hx + 8, hy), (hx + 11, hy + 2), (hx + 8, hy + 2)], EYE, outline=False)
        c.rect(hx + 4, hy + 5, 5, 2, (180, 70, 70, 255), outline=False)
    else:
        c.rect(hx + 3, hy - 1, 2, 3, EYE, outline=False)
        c.rect(hx + 8, hy - 1, 2, 3, EYE, outline=False)
        c.rect(hx + 2, hy - 3, 4, 1, BROW, outline=False)
        c.rect(hx + 7, hy - 4, 4, 1, BROW, outline=False)
        c.rect(hx + 5, hy + 5, 3, 1, MOUTH, outline=False)
    # nose
    c.rect(hx + 6, hy + 2, 2, 2, SKIN_S, outline=False)


def draw_hair(c: Canvas, hx: int, hy: int) -> None:
    c.ell(hx, hy - 4, 11, 8, HAIR)
    c.poly([(hx - 10, hy - 2), (hx - 16, hy - 10), (hx - 6, hy - 4)], HAIR)
    c.poly([(hx - 2, hy - 12), (hx + 2, hy - 18), (hx + 6, hy - 11)], HAIR)
    c.poly([(hx + 8, hy - 10), (hx + 16, hy - 16), (hx + 12, hy - 6)], HAIR)
    c.rect(hx - 11, hy - 2, 5, 6, HAIR, outline=False)


def draw_glove(c: Canvas, x: float, y: float) -> None:
    c.ell(x, y, 7, 6, GLOVE)
    c.ell(x - 2, y + 2, 5, 4, GLOVE_S, outline=False)
    c.ell(x - 3, y - 2, 2, 2, GLOVE_H, outline=False)
    c.rect(x - 3, y + 4, 6, 3, WHITE, outline=False)


def draw_fighter(pose: dict) -> Image.Image:
    special = pose["special"]
    if special == "sit":
        return draw_sit(pose)
    if isinstance(special, tuple) and special[0] == "lie":
        return draw_lie(float(special[1]), pose["expr"])
    c = Canvas(DW, DH)
    duck = int(pose["duck"])
    lean = int(pose["lean"])
    bob = int(pose["bob"])
    cx = 48 + lean
    sy = 40 + duck - bob
    hy = 58 + duck - bob
    hx = cx + int(pose["hx"])
    head_y = 24 + duck - bob + int(pose["hy"])
    ground = DH - 4
    fsx, fsy = 48 + int(pose["ffx"]), ground - int(pose["flift"])
    bsx, bsy = 48 + int(pose["bfx"]), ground - int(pose["blift"])
    back_shoulder = (cx - 7, sy)
    front_shoulder = (cx + 6, sy)
    bgx = back_shoulder[0] + int(pose["bg"][0])
    bgy = back_shoulder[1] + int(pose["bg"][1])
    fgx = front_shoulder[0] + int(pose["fg"][0])
    fgy = front_shoulder[1] + int(pose["fg"][1])

    # back leg + shoe
    c.limb(cx - 2, hy, bsx, bsy - 4, 4, SKIN_S)
    c.ell(bsx, bsy - 3, 5, 3, SHOE)
    c.rect(bsx - 5, bsy - 1, 10, 3, SOLE, outline=False)
    # back arm
    c.limb(back_shoulder[0], back_shoulder[1], bgx, bgy, 3, SKIN_S)
    draw_glove(c, bgx, bgy)
    # torso
    c.ell(cx, (sy + hy) // 2, 11, 12, SKIN)
    c.rect(cx - 6, sy + 6, 4, 6, SKIN_S, outline=False)
    # shorts
    c.rect(cx - 12, hy - 4, 24, 12, SHORTS)
    c.rect(cx - 12, hy - 4, 24, 3, WHITE, outline=False)
    c.rect(cx + 4, hy - 1, 3, 8, WHITE, outline=False)
    c.rect(cx - 10, hy + 2, 8, 5, SHORTS_S, outline=False)
    # front leg
    c.limb(cx + 2, hy + 2, fsx, fsy - 4, 4, SKIN)
    c.ell(fsx, fsy - 3, 5, 3, SHOE)
    c.rect(fsx - 5, fsy - 1, 10, 3, SOLE, outline=False)
    # head
    c.ell(hx, head_y, 11, 12, SKIN)
    c.ell(hx - 2, head_y + 4, 8, 7, SKIN_S, outline=False)
    draw_hair(c, hx, head_y)
    c.ell(hx, head_y + 2, 9, 8, SKIN, outline=False)
    draw_face(c, hx - 4, head_y + 1, str(pose["expr"]))
    # front arm + glove
    c.limb(front_shoulder[0], front_shoulder[1], fgx, fgy, 3, SKIN)
    draw_glove(c, fgx, fgy)
    if pose["spark"]:
        sx, syy = hx + 16, head_y - 4
        c.poly([(sx, syy - 8), (sx + 3, syy - 2), (sx + 9, syy), (sx + 3, syy + 2), (sx, syy + 8), (sx - 3, syy + 2), (sx - 8, syy), (sx - 3, syy - 2)], STAR)
    return c.up()


def draw_sit(pose: dict) -> Image.Image:
    c = Canvas(DW, DH)
    c.ell(58, 70, 16, 7, SKIN)
    c.rect(46, 64, 22, 10, SHORTS)
    c.rect(46, 64, 22, 3, WHITE, outline=False)
    c.ell(30, 62, 10, 11, SKIN)
    draw_hair(c, 30, 58)
    c.ell(30, 64, 8, 7, SKIN, outline=False)
    draw_face(c, 26, 62, "hurt")
    c.limb(40, 66, 70, 74, 4, SKIN)
    c.ell(74, 76, 6, 3, SHOE)
    draw_glove(c, 48, 74)
    draw_glove(c, 22, 70)
    return c.up()


def draw_lie(flatten: float, expr: str) -> Image.Image:
    c = Canvas(DW, DH)
    y = 74
    head_x = int(22 + 6 * (1 - flatten))
    c.ell(head_x, y - 6, 10, 8, SKIN)
    draw_hair(c, head_x, y - 10)
    c.ell(head_x, y - 4, 8, 6, SKIN, outline=False)
    draw_face(c, head_x - 4, y - 6, "ko" if flatten > 0.6 else expr)
    c.ell(head_x + 22, y - 2, 16, 7, SKIN)
    c.rect(head_x + 10, y - 8, 26, 10, SHORTS)
    c.rect(head_x + 10, y - 8, 26, 3, WHITE, outline=False)
    c.limb(head_x + 36, y - 2, 84, y, 4, SKIN)
    c.ell(86, y, 6, 3, SHOE)
    c.rect(80, y + 1, 12, 2, SOLE, outline=False)
    draw_glove(c, head_x + 8, y - 8)
    draw_glove(c, head_x + 20, y + 2)
    return c.up()


def fighter_frames() -> list[tuple[str, list[Image.Image]]]:
    idle = []
    for i, bob in enumerate((0, 1, 2, 1, 0, 0)):
        idle.append(draw_fighter(base_pose(bob=bob, fg=(16, 4 + (i % 2)), bg=(-14, 2))))
    walk = []
    cycle = [
        (10, 0, -6, 0, 0),
        (8, 2, -4, 0, 1),
        (2, 5, -2, 0, 2),
        (-2, 2, 2, 2, 1),
        (-8, 0, 8, 0, 0),
        (-4, 0, 6, 3, 1),
        (2, 2, 2, 5, 2),
        (8, 0, -2, 2, 1),
    ]
    for ffx, fl, bfx, bl, bob in cycle:
        walk.append(
            draw_fighter(
                base_pose(
                    ffx=ffx,
                    flift=fl,
                    bfx=bfx,
                    blift=bl,
                    bob=bob,
                    fg=(14, 6 - bob),
                    bg=(-12, 4),
                )
            )
        )
    jab_fg = [(14, 4), (10, 2), (20, 2), (30, 1), (34, 2), (18, 3)]
    jab = [draw_fighter(base_pose(fg=fg, lean=2 if i in (3, 4) else 0, expr="mad")) for i, fg in enumerate(jab_fg)]
    hook_fg = [(12, 2), (4, -2), (10, -10), (24, -8), (30, -2), (16, 2)]
    hook = [
        draw_fighter(base_pose(fg=fg, lean=4 if i in (3, 4) else 1, bob=1 if i == 3 else 0))
        for i, fg in enumerate(hook_fg)
    ]
    upper_fg = [(12, 8), (8, 10), (8, -2), (10, -16), (12, -22), (14, -6)]
    upper = [
        draw_fighter(base_pose(fg=fg, duck=4 if i < 2 else 0, bob=3 if i in (3, 4) else 0, lean=2))
        for i, fg in enumerate(upper_fg)
    ]
    dodge = []
    for duck, lean in ((2, -2), (6, -6), (12, -10), (12, -8), (6, -4), (1, 0)):
        dodge.append(draw_fighter(base_pose(duck=duck, lean=lean, fg=(8, 2), bg=(-8, 4), expr="mad")))
    block = []
    for i, (fg, bg) in enumerate(
        (
            ((12, 0), (-10, 0)),
            ((8, -4), (-6, -4)),
            ((4, -8), (-2, -8)),
            ((2, -10), (0, -10)),
            ((1, -11), (1, -11)),
            ((1, -11), (1, -11)),
        )
    ):
        block.append(draw_fighter(base_pose(fg=fg, bg=bg, duck=2 if i else 0)))
    hurt = []
    for i, (lean, duck, spark) in enumerate(((-4, 0, False), (-8, 1, False), (-12, 2, True), (-8, 1, False), (-3, 0, False))):
        hurt.append(draw_fighter(base_pose(lean=lean, duck=duck, spark=spark, expr="hurt", fg=(10, 6), bg=(-16, 4))))
    down = [
        draw_fighter(base_pose(lean=-8, duck=2, expr="hurt", fg=(8, 6))),
        draw_fighter(base_pose(lean=-12, duck=8, expr="hurt", fg=(4, 8), flift=2)),
        draw_fighter(base_pose(lean=-4, duck=16, expr="hurt", ffx=14, bfx=-2, fg=(2, 8))),
        draw_sit({"expr": "hurt"}),
        draw_lie(0.45, "hurt"),
        draw_lie(0.8, "ko"),
        draw_lie(1.0, "ko"),
    ]
    win_fg = [(14, 2), (8, -10), (2, -20), (0, -26), (2, -24)]
    win_bg = [(-12, 2), (-8, -12), (-4, -20), (-2, -26), (0, -24)]
    win = [
        draw_fighter(base_pose(fg=win_fg[i], bg=win_bg[i], bob=4 if i == 3 else (2 if i == 4 else 0), expr="happy"))
        for i in range(5)
    ]
    return [
        ("idle", idle),
        ("walk", walk),
        ("jab", jab),
        ("hook", hook),
        ("upper", upper),
        ("dodge", dodge),
        ("block", block),
        ("hurt", hurt),
        ("down", down),
        ("win", win),
    ]


def build_atlas(rows: list[tuple[str, list[Image.Image]]]) -> None:
    gap = 2
    cell_w = DW * SCALE
    cell_h = DH * SCALE
    width = 8 * (cell_w + gap)
    height = len(rows) * (cell_h + gap)
    sheet = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    frames: dict[str, object] = {}
    for ry, (name, images) in enumerate(rows):
        for rx, frame in enumerate(images):
            x = rx * (cell_w + gap)
            y = ry * (cell_h + gap)
            sheet.paste(frame, (x, y))
            frames[f"{name}_{rx}"] = {
                "frame": {"x": x, "y": y, "w": cell_w, "h": cell_h},
                "rotated": False,
                "trimmed": False,
                "spriteSourceSize": {"x": 0, "y": 0, "w": cell_w, "h": cell_h},
                "sourceSize": {"w": cell_w, "h": cell_h},
            }
    sheet.save(OUT / "boxer.png")
    meta = {
        "frames": frames,
        "meta": {
            "app": "boji-club",
            "image": "boxer.png",
            "format": "RGBA8888",
            "size": {"w": width, "h": height},
            "scale": "1",
        },
    }
    (OUT / "boxer.json").write_text(json.dumps(meta), encoding="utf-8")
    # portrait from first idle frame, head region
    idle0 = rows[0][1][0]
    crop = idle0.crop((70, 8, 150, 88))
    portrait = crop.resize((96, 96), Image.Resampling.NEAREST)
    mask = Image.new("L", (96, 96), 0)
    ImageDraw.Draw(mask).ellipse((2, 2, 93, 93), fill=255)
    portrait.putalpha(mask)
    portrait.save(OUT / "portrait.png")


def draw_burly() -> Image.Image:
    c = Canvas(86, 100)
    # wide stance
    c.limb(34, 62, 18, 90, 7, SKIN_S)
    c.limb(52, 62, 70, 90, 7, SKIN)
    c.ell(18, 92, 8, 4, (70, 74, 82, 255))
    c.ell(70, 92, 8, 4, (90, 94, 102, 255))
    c.rect(14, 94, 16, 3, SOLE, outline=False)
    c.rect(62, 94, 16, 3, SOLE, outline=False)
    c.limb(28, 40, 8, 58, 5, SKIN_S)
    draw_glove_big(c, 8, 64)
    # torso mass
    c.ell(44, 50, 20, 18, SKIN)
    c.ell(44, 56, 14, 10, SKIN_S, outline=False)
    c.rect(28, 58, 32, 14, SHORTS)
    c.rect(28, 58, 32, 4, WHITE, outline=False)
    c.rect(46, 62, 4, 10, WHITE, outline=False)
    c.limb(58, 40, 78, 56, 5, SKIN)
    draw_glove_big(c, 80, 60)
    # bald head
    c.ell(46, 26, 14, 13, SKIN)
    c.ell(40, 22, 8, 5, (255, 214, 196, 255), outline=False)
    c.rect(36, 20, 8, 2, BROW, outline=False)
    c.rect(46, 18, 8, 2, BROW, outline=False)
    c.rect(38, 24, 3, 3, EYE, outline=False)
    c.rect(50, 24, 3, 3, EYE, outline=False)
    c.rect(46, 30, 4, 2, MOUTH, outline=False)
    c.rect(44, 28, 3, 3, SKIN_S, outline=False)
    # ear
    c.ell(32, 28, 3, 4, SKIN_S)
    return c.up()


def draw_glove_big(c: Canvas, x: float, y: float) -> None:
    c.ell(x, y, 9, 8, GLOVE)
    c.ell(x - 2, y + 2, 6, 5, GLOVE_S, outline=False)
    c.ell(x - 4, y - 3, 3, 2, GLOVE_H, outline=False)


def draw_hood() -> Image.Image:
    c = Canvas(80, 100)
    cloak = (62, 44, 96, 255)
    cloak_d = (36, 24, 58, 255)
    c.poly([(40, 18), (8, 92), (72, 92)], cloak_d)
    c.poly([(40, 22), (16, 88), (64, 88)], cloak)
    c.ell(40, 24, 16, 14, (28, 18, 46, 255))
    c.poly([(40, 4), (22, 26), (58, 26)], (24, 16, 40, 255))
    # eyes
    c.ell(32, 26, 3, 2, (255, 36, 48, 255), outline=False)
    c.ell(48, 26, 3, 2, (255, 36, 48, 255), outline=False)
    c.rect(31, 26, 2, 2, (80, 0, 0, 255), outline=False)
    c.rect(47, 26, 2, 2, (80, 0, 0, 255), outline=False)
    # claws
    for base in (14, 60):
        c.limb(40, 48, base, 70, 3, (90, 80, 120, 255))
        for i in range(3):
            c.poly(
                [(base - 4 + i * 4, 70), (base - 6 + i * 5, 84), (base - 1 + i * 4, 72)],
                (210, 210, 220, 255),
            )
    c.ell(22, 94, 8, 3, (30, 20, 40, 255), outline=False)
    c.ell(58, 94, 8, 3, (30, 20, 40, 255), outline=False)
    return c.up()


def draw_knight() -> Image.Image:
    c = Canvas(96, 108)
    steel = (150, 156, 166, 255)
    steel_d = (86, 90, 100, 255)
    steel_h = (214, 220, 228, 255)
    # legs
    c.rect(34, 70, 12, 26, steel_d)
    c.rect(54, 70, 12, 26, steel)
    c.rect(30, 92, 18, 6, (60, 62, 70, 255))
    c.rect(52, 92, 18, 6, (60, 62, 70, 255))
    # torso
    c.rect(32, 40, 36, 34, steel)
    c.rect(36, 44, 10, 22, steel_h, outline=False)
    c.rect(30, 66, 40, 8, (164, 28, 36, 255))  # sash
    c.ell(30, 42, 10, 8, steel_d)
    c.ell(70, 42, 10, 8, steel)
    # shield on the forward side
    c.ell(82, 58, 14, 16, (120, 126, 136, 255))
    c.ell(82, 58, 8, 10, steel_d, outline=False)
    c.rect(78, 50, 8, 16, (140, 36, 40, 255), outline=False)
    # helmet
    c.rect(36, 16, 28, 26, steel)
    c.rect(34, 20, 32, 8, steel_d, outline=False)
    c.rect(40, 28, 20, 5, (40, 8, 10, 255), outline=False)
    c.rect(46, 29, 4, 3, (255, 48, 48, 255), outline=False)
    c.rect(56, 29, 4, 3, (255, 48, 48, 255), outline=False)
    c.rect(46, 12, 8, 8, steel_h, outline=False)
    # arm
    c.limb(70, 48, 78, 62, 4, steel_d)
    return c.up()


def draw_spike() -> Image.Image:
    c = Canvas(90, 100)
    body = (58, 150, 52, 255)
    belly = (150, 210, 70, 255)
    dark = (24, 70, 32, 255)
    c.limb(30, 62, 16, 90, 5, dark)
    c.limb(52, 62, 70, 90, 5, body)
    c.ell(16, 92, 7, 3, dark, outline=False)
    c.ell(70, 92, 7, 3, dark, outline=False)
    c.ell(42, 58, 18, 16, body)
    c.ell(46, 62, 10, 9, belly, outline=False)
    # spikes
    for x, h in ((24, 18), (34, 26), (46, 22), (56, 16)):
        c.poly([(x, 48), (x + 4, 48 - h), (x + 10, 50)], (90, 110, 80, 255))
    c.limb(28, 50, 6, 68, 3, dark)
    c.limb(56, 50, 82, 64, 3, body)
    for base in (6, 80):
        for i in range(3):
            c.poly([(base + i * 3, 68), (base - 2 + i * 4, 80), (base + 2 + i * 3, 70)], (210, 230, 160, 255))
    c.ell(34, 40, 8, 7, dark)
    c.ell(30, 40, 2, 2, (230, 255, 80, 255), outline=False)
    c.ell(38, 40, 2, 2, (230, 255, 80, 255), outline=False)
    c.rect(32, 46, 6, 2, (20, 40, 20, 255), outline=False)
    # drip
    c.rect(50, 72, 2, 6, belly, outline=False)
    c.ell(51, 80, 2, 2, belly, outline=False)
    return c.up()


def draw_tentacle() -> Image.Image:
    c = Canvas(100, 112)
    body = (206, 92, 176, 255)
    shade = (140, 48, 120, 255)
    deep = (92, 28, 84, 255)
    c.limb(40, 78, 24, 104, 6, shade)
    c.limb(58, 78, 76, 104, 6, body)
    c.ell(24, 106, 8, 4, deep, outline=False)
    c.ell(76, 106, 8, 4, deep, outline=False)
    c.ell(50, 70, 22, 20, body)
    c.ell(46, 76, 12, 10, shade, outline=False)
    # tentacles
    curves = [
        [(30, 40), (16, 28), (18, 12), (30, 8)],
        [(40, 32), (36, 14), (48, 4)],
        [(58, 30), (70, 16), (66, 4), (78, 10)],
        [(64, 42), (82, 30), (90, 16)],
    ]
    for curve in curves:
        for i in range(len(curve) - 1):
            c.limb(curve[i][0], curve[i][1], curve[i + 1][0], curve[i + 1][1], 3, deep)
        c.ell(curve[-1][0], curve[-1][1], 3, 3, shade, outline=False)
    # eye
    c.ell(50, 48, 12, 10, (244, 220, 90, 255))
    c.ell(52, 48, 5, 6, (24, 16, 20, 255), outline=False)
    c.ell(50, 46, 2, 2, WHITE, outline=False)
    # mouth
    c.rect(44, 60, 12, 4, (90, 20, 60, 255), outline=False)
    c.rect(46, 60, 2, 3, WHITE, outline=False)
    c.rect(52, 60, 2, 3, WHITE, outline=False)
    # fist
    c.limb(68, 64, 90, 72, 5, body)
    c.ell(94, 74, 8, 7, shade)
    return c.up()


def write_enemies_procedural() -> None:
    makers = {
        "boxer": draw_burly,
        "hood": draw_hood,
        "knight": draw_knight,
        "spike": draw_spike,
        "tentacle": draw_tentacle,
    }
    for key, fn in makers.items():
        fn().save(OUT / f"enemy-{key}.png")


def punch_black(src: Image.Image) -> Image.Image:
    """Make the black matte transparent and keep a one-pixel original outline."""
    im = src.convert("RGBA")
    w, h = im.size
    pix = im.load()

    def is_matte(x: int, y: int) -> bool:
        r, g, b, a = pix[x, y]
        if a == 0:
            return True
        return max(r, g, b) <= 14 and (max(r, g, b) - min(r, g, b)) <= 10

    bg = bytearray(w * h)
    q: deque[tuple[int, int]] = deque()

    def push(x: int, y: int) -> None:
        i = y * w + x
        if bg[i] or not is_matte(x, y):
            return
        bg[i] = 1
        q.append((x, y))

    for x in range(w):
        push(x, 0)
        push(x, h - 1)
    for y in range(h):
        push(0, y)
        push(w - 1, y)
    while q:
        x, y = q.popleft()
        for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
            if 0 <= nx < w and 0 <= ny < h:
                push(nx, ny)
    restore = bytearray(w * h)
    for y in range(h):
        for x in range(w):
            i = y * w + x
            if not bg[i]:
                continue
            for nx, ny in ((x - 1, y), (x + 1, y), (x, y - 1), (x, y + 1)):
                if 0 <= nx < w and 0 <= ny < h and not bg[ny * w + nx] and not is_matte(nx, ny):
                    restore[i] = 1
                    break
    for y in range(h):
        for x in range(w):
            i = y * w + x
            if bg[i] and not restore[i]:
                r, g, b, _a = pix[x, y]
                # keep original rgb but transparent; restored outline stays opaque
                pix[x, y] = (r, g, b, 0)
    return im


def components_1d(mask: list[int], gap: int) -> list[tuple[int, int]]:
    spans: list[tuple[int, int]] = []
    start = None
    empty = 0
    for i, value in enumerate(mask + [0]):
        if value:
            if start is None:
                start = i
            empty = 0
        elif start is not None:
            empty += 1
            if empty >= gap:
                spans.append((start, i - empty + 1))
                start = None
                empty = 0
    return spans


def slice_boxer(path: Path) -> bool:
    im = punch_black(Image.open(path))
    w, h = im.size
    pix = im.load()
    row_mask = []
    for y in range(h):
        row_mask.append(1 if any(pix[x, y][3] > 20 for x in range(w)) else 0)
    rows = [(a, b) for a, b in components_1d(row_mask, 3) if b - a > 20]
    if len(rows) != 10:
        print(f"boxer sheet rows={len(rows)}, expected 10; using drawn fighter")
        return False
    frames_json: dict[str, object] = {}
    rendered: list[Image.Image] = []
    max_w = 0
    max_h = 0
    packed: list[list[Image.Image]] = []
    for y0, y1 in rows:
        col_mask = []
        for x in range(w):
            col_mask.append(1 if any(pix[x, y][3] > 20 for y in range(y0, y1)) else 0)
        spans = [(a, b) for a, b in components_1d(col_mask, 4) if b - a > 8]
        # drop the text label column on the left
        if spans and spans[0][1] - spans[0][0] < 90:
            spans = spans[1:]
        crops: list[Image.Image] = []
        for x0, x1 in spans:
            box = im.crop((x0, y0, x1, y1))
            bbox = box.getbbox()
            if not bbox:
                continue
            frame = box.crop(bbox)
            crops.append(frame)
            max_w = max(max_w, frame.width)
            max_h = max(max_h, frame.height)
        if not crops:
            print("empty animation row; using drawn fighter")
            return False
        packed.append(crops)
    cell_w = max_w + 4
    cell_h = max_h + 4
    gap = 2
    sheet = Image.new("RGBA", (8 * (cell_w + gap), 10 * (cell_h + gap)), (0, 0, 0, 0))
    for ry, (name, crops) in enumerate(zip(ROW_NAMES, packed)):
        for rx, frame in enumerate(crops):
            canvas = Image.new("RGBA", (cell_w, cell_h), (0, 0, 0, 0))
            ox = (cell_w - frame.width) // 2
            oy = cell_h - frame.height - 1
            canvas.paste(frame, (ox, oy), frame)
            x = rx * (cell_w + gap)
            y = ry * (cell_h + gap)
            sheet.paste(canvas, (x, y))
            frames_json[f"{name}_{rx}"] = {
                "frame": {"x": x, "y": y, "w": cell_w, "h": cell_h},
                "rotated": False,
                "trimmed": False,
                "spriteSourceSize": {"x": 0, "y": 0, "w": cell_w, "h": cell_h},
                "sourceSize": {"w": cell_w, "h": cell_h},
            }
            if name == "idle" and rx == 0:
                rendered.append(canvas)
    sheet.save(OUT / "boxer.png")
    (OUT / "boxer.json").write_text(
        json.dumps(
            {
                "frames": frames_json,
                "meta": {
                    "app": "boji-club",
                    "image": "boxer.png",
                    "format": "RGBA8888",
                    "size": {"w": sheet.width, "h": sheet.height},
                    "scale": "1",
                },
            }
        ),
        encoding="utf-8",
    )
    if rendered:
        crop = rendered[0].crop((0, 0, rendered[0].width, max(8, int(rendered[0].height * 0.46))))
        side = max(crop.width, crop.height)
        square = Image.new("RGBA", (side, side), (0, 0, 0, 0))
        square.paste(crop, ((side - crop.width) // 2, (side - crop.height) // 2), crop)
        portrait = square.resize((96, 96), Image.Resampling.NEAREST)
        mask = Image.new("L", (96, 96), 0)
        ImageDraw.Draw(mask).ellipse((2, 2, 93, 93), fill=255)
        portrait.putalpha(mask)
        portrait.save(OUT / "portrait.png")
    counts = {name: len(crops) for name, crops in zip(ROW_NAMES, packed)}
    (OUT / "frame-counts.json").write_text(json.dumps(counts), encoding="utf-8")
    print("sliced boxer", counts)
    return True


def slice_enemies(path: Path) -> bool:
    im = punch_black(Image.open(path))
    w, h = im.size
    pix = im.load()
    col_mask = [1 if any(pix[x, y][3] > 20 for y in range(h)) else 0 for x in range(w)]
    spans = [(a, b) for a, b in components_1d(col_mask, 8) if b - a > 20]
    if len(spans) != 5:
        print(f"enemy blobs={len(spans)}, expected 5; using drawn enemies")
        return False
    for key, (x0, x1) in zip(ENEMY_KEYS, spans):
        crop = im.crop((x0, 0, x1, h))
        bbox = crop.getbbox()
        if not bbox:
            return False
        crop.crop(bbox).save(OUT / f"enemy-{key}.png")
    print("sliced enemies", [b - a for a, b in spans])
    return True


def paint_ring() -> Image.Image:
    rng = random.Random(11)
    w, h = 540, 304
    img = Image.new("RGBA", (w, h), (42, 24, 20, 255))
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, w, 26), fill=(28, 16, 14, 255))
    for x in range(30, 520, 52):
        d.polygon([(x, 4), (x - 12, 26), (x + 12, 26)], fill=(70, 40, 22, 255))
        d.ellipse((x - 8, 14, x + 8, 30), fill=(255, 206, 140, 255))
        d.ellipse((x - 3, 18, x + 3, 25), fill=(255, 244, 214, 255))
    for y in range(28, 116, 8):
        offset = 8 if ((y // 8) % 2) else 0
        for x in range(-16, w, 18):
            shade = 96 + rng.randint(-12, 10)
            d.rectangle((x + offset, y, x + offset + 16, y + 7), fill=(shade, int(shade * 0.46), int(shade * 0.34), 255))
            d.rectangle((x + offset, y + 6, x + offset + 16, y + 7), fill=(50, 24, 20, 255))
    d.rectangle((150, 40, 390, 82), fill=(70, 16, 22, 255))
    d.rectangle((156, 46, 384, 76), fill=(128, 32, 40, 255))
    d.polygon([(270, 48), (286, 64), (270, 80), (254, 64)], fill=(214, 170, 92, 255))
    d.polygon([(270, 54), (280, 64), (270, 74), (260, 64)], fill=(128, 32, 40, 255))
    # side posters, original geometric marks
    d.rectangle((18, 40, 78, 104), fill=(28, 48, 78, 255))
    d.rectangle((24, 48, 72, 96), fill=(48, 78, 120, 255))
    d.polygon([(48, 54), (64, 72), (48, 90), (32, 72)], fill=(230, 200, 120, 255))
    d.rectangle((430, 38, 512, 106), fill=(78, 36, 24, 255))
    d.rectangle((436, 44, 506, 100), fill=(120, 64, 36, 255))
    d.ellipse((454, 56, 490, 90), outline=(240, 210, 150, 255), width=2)
    # crowd
    for i, x in enumerate(range(6, 530, 13)):
        skin = rng.choice([(214, 166, 136), (168, 112, 84), (232, 196, 170), (120, 78, 58)])
        shirt = rng.choice([(36, 42, 72), (120, 36, 40), (28, 72, 58), (72, 48, 28), (170, 140, 70), (48, 48, 52)])
        top = 96 + (i % 4) * 2
        d.rectangle((x, top + 8, x + 11, 126), fill=shirt + (255,))
        d.ellipse((x, top, x + 11, top + 12), fill=skin + (255,))
        d.point((x + 3, top + 5), fill=(20, 14, 14, 255))
        d.point((x + 7, top + 5), fill=(20, 14, 14, 255))
    d.rectangle((0, 124, w, 168), fill=(104, 66, 36, 255))
    for y in range(126, 168, 3):
        tone = 120 + (y % 9)
        d.line((0, y, w, y), fill=(tone, int(tone * 0.62), int(tone * 0.32), 255))
    d.rectangle((28, 166, 512, 292), fill=(214, 198, 170, 255))
    for y in range(170, 292, 5):
        col = (200, 184, 156, 255) if (y // 5) % 2 == 0 else (224, 210, 184, 255)
        d.line((32, y, 508, y), fill=col)
    d.ellipse((200, 198, 340, 262), outline=(150, 36, 40, 255), width=3)
    d.polygon([(270, 208), (286, 230), (270, 252), (254, 230)], fill=(176, 42, 46, 255))
    d.rectangle((28, 166, 70, 196), fill=(36, 64, 122, 255))
    d.rectangle((470, 166, 512, 196), fill=(156, 32, 38, 255))
    d.rectangle((28, 262, 70, 292), fill=(156, 32, 38, 255))
    d.rectangle((470, 262, 512, 292), fill=(36, 64, 122, 255))
    for i, col in enumerate(((176, 36, 42, 255), (232, 226, 214, 255), (36, 70, 140, 255))):
        y = 158 + i * 7
        d.line((46, y, 494, y), fill=col, width=3)
    for x in (40, 494):
        d.rectangle((x, 146, x + 12, 296), fill=(52, 52, 60, 255))
        d.rectangle((x + 3, 146, x + 9, 296), fill=(96, 98, 108, 255))
        for yy in (158, 172, 186):
            d.ellipse((x - 2, yy, x + 14, yy + 6), fill=(206, 170, 84, 255))
    d.rectangle((6, 196, 26, 228), fill=(132, 28, 34, 255))
    d.rectangle((514, 188, 534, 220), fill=(132, 28, 34, 255))
    d.rectangle((8, 230, 20, 250), fill=(72, 78, 86, 255))
    d.ellipse((6, 226, 22, 236), fill=(110, 116, 124, 255))
    d.rectangle((518, 230, 532, 246), fill=(40, 70, 120, 255))
    d.rectangle((0, 292, w, 304), fill=(36, 20, 16, 255))
    return img.resize((2160, 1216), Image.Resampling.NEAREST)


def paint_forest() -> Image.Image:
    rng = random.Random(19)
    w, h = 540, 304
    img = Image.new("RGBA", (w, h), (8, 8, 16, 255))
    d = ImageDraw.Draw(img)
    for y in range(150):
        t = y / 150
        col = (int(8 + 18 * t), int(8 + 8 * t), int(18 + 28 * t), 255)
        d.line((0, y, w, y), fill=col)
    d.ellipse((400, 18, 458, 76), fill=(236, 226, 196, 255))
    d.ellipse((418, 14, 470, 70), fill=(12, 14, 28, 255))
    for _ in range(40):
        x, y = rng.randint(0, w), rng.randint(0, 120)
        d.point((x, y), fill=(230, 230, 210, 255))
    # far trees
    for x in range(-20, w + 20, 28):
        trunk_h = 70 + (x * 3) % 30
        d.polygon([(x, 168), (x + 18, 168 - trunk_h), (x + 36, 168)], fill=(16, 14, 28, 255))
    for x in range(10, w, 46):
        d.rectangle((x + 16, 150, x + 22, 188), fill=(28, 22, 24, 255))
        d.polygon([(x, 156), (x + 19, 96), (x + 38, 156)], fill=(18, 32, 28, 255))
        d.polygon([(x + 6, 140), (x + 19, 108), (x + 32, 140)], fill=(28, 52, 40, 255))
    # mid trunks and roots
    for x in (40, 120, 250, 360, 470):
        d.rectangle((x, 120, x + 16, 230), fill=(42, 30, 28, 255))
        d.polygon([(x - 30, 150), (x + 8, 78), (x + 46, 150)], fill=(20, 48, 32, 255))
        d.polygon([(x - 10, 130), (x + 8, 96), (x + 28, 130)], fill=(36, 78, 48, 255))
        d.polygon([(x, 214), (x - 24, 236), (x + 4, 220)], fill=(36, 26, 22, 255))
    # ground
    d.rectangle((0, 188, w, h), fill=(22, 28, 20, 255))
    d.polygon([(0, 210), (80, 188), (180, 206), (300, 184), (420, 208), (540, 190), (540, 304), (0, 304)], fill=(32, 26, 20, 255))
    for y in range(214, 300, 4):
        d.line((0, y, w, y), fill=(40 + (y % 5), 30, 22, 255))
    # path
    d.polygon([(40, 304), (120, 220), (400, 214), (520, 304)], fill=(58, 46, 34, 255))
    for i in range(8):
        y = 230 + i * 8
        d.line((140 + i * 6, y, 430 - i * 4, y), fill=(72, 58, 42, 255))
    # mushrooms and tufts
    for x in range(16, 520, 22):
        d.polygon([(x, 250), (x + 4, 242), (x + 8, 250)], fill=(24, 70, 36, 255))
    for x, y, cap in (
        (70, 236, (186, 70, 90, 255)),
        (150, 228, (90, 210, 80, 255)),
        (300, 224, (170, 90, 210, 255)),
        (430, 232, (240, 180, 70, 255)),
        (500, 240, (80, 200, 160, 255)),
    ):
        d.rectangle((x + 3, y, x + 6, y + 10), fill=(230, 220, 200, 255))
        d.ellipse((x, y - 8, x + 12, y + 4), fill=cap)
        d.point((x + 3, y - 3), fill=(255, 244, 220, 255))
    # eyes in the dark
    for x, y in ((88, 132), (200, 118), (330, 140), (455, 124)):
        d.point((x, y), fill=(255, 40, 48, 255))
        d.point((x + 4, y), fill=(255, 40, 48, 255))
    # fog bands
    fog = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    fd = ImageDraw.Draw(fog)
    for y, alpha in ((150, 50), (176, 70), (250, 40)):
        fd.rectangle((0, y, w, y + 18), fill=(120, 110, 160, alpha))
    img = Image.alpha_composite(img, fog)
    # foreground weeds
    d = ImageDraw.Draw(img)
    for x in range(0, w, 10):
        hh = 8 + (x % 12)
        d.line([(x, h), (x + 2, h - hh)], fill=(16, 36, 22, 255), width=2)
    return img.resize((2160, 1216), Image.Resampling.NEAREST)


def paint_glow() -> Image.Image:
    im = Image.new("RGBA", (48, 48), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((4, 4, 44, 44), fill=(255, 200, 120, 40))
    d.ellipse((14, 14, 34, 34), fill=(255, 220, 160, 90))
    d.ellipse((20, 20, 28, 28), fill=(255, 244, 220, 160))
    return im.resize((96, 96), Image.Resampling.NEAREST)


def paint_fog() -> Image.Image:
    im = Image.new("RGBA", (180, 64), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.ellipse((0, 16, 90, 56), fill=(150, 140, 190, 50))
    d.ellipse((50, 4, 170, 48), fill=(120, 140, 120, 40))
    return im.resize((360, 128), Image.Resampling.NEAREST)


def paint_shadow() -> Image.Image:
    im = Image.new("RGBA", (32, 12), (0, 0, 0, 0))
    ImageDraw.Draw(im).ellipse((0, 0, 31, 11), fill=(0, 0, 0, 110))
    return im.resize((96, 36), Image.Resampling.NEAREST)


def thumbs(ring: Image.Image, forest: Image.Image) -> None:
    ring.resize((560, 315), Image.Resampling.BOX).save(OUT / "thumb-ring.png")
    forest.resize((560, 315), Image.Resampling.BOX).save(OUT / "thumb-forest.png")


def contact_sheet() -> None:
    rows = fighter_frames()
    enemies = [Image.open(OUT / f"enemy-{key}.png") for key in ENEMY_KEYS]
    cell_w, cell_h = DW * SCALE, DH * SCALE
    width = max(8 * (cell_w + 4) + 80, sum(e.width + 12 for e in enemies) + 40)
    height = 10 * (cell_h + 8) + 40 + max(e.height for e in enemies) + 40
    sheet = Image.new("RGBA", (width, height), (12, 10, 14, 255))
    draw = ImageDraw.Draw(sheet)
    for ry, (name, frames) in enumerate(rows):
        draw.text((8, 16 + ry * (cell_h + 8)), name, fill=(230, 210, 170, 255))
        for rx, frame in enumerate(frames):
            sheet.paste(frame, (80 + rx * (cell_w + 4), 8 + ry * (cell_h + 8)), frame)
    y = 10 * (cell_h + 8) + 20
    x = 20
    for enemy in enemies:
        sheet.paste(enemy, (x, y), enemy)
        x += enemy.width + 16
    sheet.save("/tmp/art-preview.png")


def main() -> None:
    boxer_path = find_sheet(BOXER_CANDIDATES)
    enemy_path = find_sheet(ENEMY_CANDIDATES)
    used_boxer = False
    used_enemy = False
    if boxer_path:
        print("found boxer sheet", boxer_path)
        used_boxer = slice_boxer(boxer_path)
    if not used_boxer:
        rows = fighter_frames()
        build_atlas(rows)
        counts = {name: len(frames) for name, frames in rows}
        (OUT / "frame-counts.json").write_text(json.dumps(counts), encoding="utf-8")
        print("drew boxer", counts)
    if enemy_path:
        print("found enemy sheet", enemy_path)
        used_enemy = slice_enemies(enemy_path)
    if not used_enemy:
        write_enemies_procedural()
        print("drew enemies")
    ring = paint_ring()
    forest = paint_forest()
    ring.save(OUT / "bg-ring.png")
    forest.save(OUT / "bg-forest.png")
    thumbs(ring, forest)
    paint_glow().save(OUT / "glow.png")
    paint_fog().save(OUT / "fog.png")
    paint_shadow().save(OUT / "shadow.png")
    contact_sheet()
    print("assets written to", OUT)


if __name__ == "__main__":
    main()

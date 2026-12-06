#!/usr/bin/env python3
"""Slice the owner's enemy action sheet.

Punches the near-black backdrop out to transparency by flood-filling from the
edges. Interior blacks (eyes, mouths, outlines sealed inside the silhouette)
stay. Does not redraw or resample the characters.

The sheet is 1312×1199 and the cells are not a perfect even grid. Cuts follow
the empty gutters measured between the five rows and four poses.
"""

from __future__ import annotations

import json
from collections import deque
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "raw" / "enemy-actions.png"
OUT_PNG = ROOT / "public" / "assets" / "enemy-actions.png"
OUT_JSON = ROOT / "public" / "assets" / "enemy-actions.json"

# Gutter midpoints measured from the content bands. Each sprite's pixels sit
# strictly inside these cells.
COLS = [0, 330, 644, 1017, 1312]
ROWS = [0, 229, 460, 704, 929, 1199]
NAMES = ["boxer", "hood", "knight", "spike", "tentacle"]
POSES = ["idle", "windup", "attack", "hurt"]
# Pixels this dark are background when they connect to the image edge.
# Character outlines sit just above this and block the fill.
THRESHOLD = 12


def knock_out_background(img: Image.Image) -> Image.Image:
    img = img.convert("RGBA")
    width, height = img.size
    pix = img.load()
    seen = [bytearray(width) for _ in range(height)]
    queue: deque[tuple[int, int]] = deque()

    def push(x: int, y: int) -> None:
        if x < 0 or y < 0 or x >= width or y >= height or seen[y][x]:
            return
        red, green, blue, _alpha = pix[x, y]
        if max(red, green, blue) > THRESHOLD:
            return
        seen[y][x] = 1
        queue.append((x, y))

    for x in range(width):
        push(x, 0)
        push(x, height - 1)
    for y in range(height):
        push(0, y)
        push(width - 1, y)
    while queue:
        x, y = queue.popleft()
        pix[x, y] = (0, 0, 0, 0)
        push(x + 1, y)
        push(x - 1, y)
        push(x, y + 1)
        push(x, y - 1)
    return img


def content_span(band: Image.Image) -> tuple[int, int]:
    pix = band.load()
    width, height = band.size
    top, bottom = height, 0
    for y in range(height):
        for x in range(width):
            _r, _g, _b, alpha = pix[x, y]
            if alpha > 10:
                top = min(top, y)
                bottom = max(bottom, y)
    if bottom < top:
        return 0, height
    return max(0, top - 2), min(height, bottom + 3)


def main() -> None:
    if not SOURCE.is_file():
        raise SystemExit(f"missing owner sheet: {SOURCE}")
    sheet = knock_out_background(Image.open(SOURCE))
    frames: list[tuple[str, Image.Image]] = []
    for row, name in enumerate(NAMES):
        band = sheet.crop((0, ROWS[row], sheet.width, ROWS[row + 1]))
        top, bottom = content_span(band)
        for col, pose in enumerate(POSES):
            cell = band.crop((COLS[col], top, COLS[col + 1], bottom))
            frames.append((f"{name}_{pose}", cell))

    pad = 2
    placed: list[tuple[str, int, int, int, int]] = []
    cursor_x = pad
    cursor_y = pad
    row_bottom = pad
    max_x = 0
    # one row per character (4 frames)
    for index, (key, frame) in enumerate(frames):
        if index % 4 == 0 and index:
            cursor_x = pad
            cursor_y = row_bottom + pad
        placed.append((key, cursor_x, cursor_y, frame.width, frame.height))
        cursor_x += frame.width + pad
        row_bottom = max(row_bottom, cursor_y + frame.height)
        max_x = max(max_x, cursor_x)
    atlas = Image.new("RGBA", (max_x, row_bottom + pad), (0, 0, 0, 0))
    lookup = {key: frame for key, frame in frames}
    data_frames = {}
    for key, left, top, width, height in placed:
        atlas.paste(lookup[key], (left, top))
        data_frames[key] = {
            "frame": {"x": left, "y": top, "w": width, "h": height},
            "rotated": False,
            "trimmed": False,
            "spriteSourceSize": {"x": 0, "y": 0, "w": width, "h": height},
            "sourceSize": {"w": width, "h": height},
        }
    OUT_PNG.parent.mkdir(parents=True, exist_ok=True)
    atlas.save(OUT_PNG)
    payload = {
        "frames": data_frames,
        "meta": {
            "app": "slice_enemy_actions",
            "image": "enemy-actions.png",
            "size": {"w": atlas.width, "h": atlas.height},
            "scale": "1",
        },
    }
    OUT_JSON.write_text(json.dumps(payload, indent=2), encoding="utf-8")
    print(f"wrote {OUT_PNG.name} {atlas.size} frames {len(data_frames)}")


if __name__ == "__main__":
    main()

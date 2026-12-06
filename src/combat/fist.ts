import type { Facing, SwingId } from "../config/balance";
import type { Rect } from "./rules";

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

interface FrameSize {
  w: number;
  h: number;
}

/** Glove pixels on the owner's sheet. Startup and recovery frames are absent on purpose. */
const JAB: Record<string, Box> = {
  jab_1: { x: 100, y: 24, w: 28, h: 16 },
  jab_2: { x: 102, y: 24, w: 28, h: 16 },
  jab_3: { x: 98, y: 24, w: 28, h: 16 },
};

const HOOK: Record<string, Box> = {
  hook_1: { x: 108, y: 20, w: 28, h: 28 },
  hook_2: { x: 100, y: 28, w: 26, h: 16 },
  hook_3: { x: 100, y: 28, w: 26, h: 16 },
};

const UPPER: Record<string, Box> = {
  upper_1: { x: 54, y: 2, w: 16, h: 16 },
  upper_2: { x: 54, y: 2, w: 16, h: 16 },
  upper_3: { x: 54, y: 2, w: 16, h: 16 },
};

const JAB_SIZE: FrameSize = { w: 133, h: 90 };
const HOOK_SIZE: FrameSize = { w: 139, h: 88 };
const UPPER_SIZE: FrameSize = { w: 83, h: 89 };

function inflate(box: Box, amount: number): Box {
  return { x: box.x - amount, y: box.y - amount, w: box.w + amount * 2, h: box.h + amount * 2 };
}

function project(x: number, feetY: number, facing: Facing, scale: number, size: FrameSize, box: Box): Rect {
  let left = x + (box.x - size.w / 2) * scale;
  const top = feetY - (size.h - box.y) * scale;
  const w = box.w * scale;
  const h = box.h * scale;
  if (facing < 0) left = x - (left + w - x);
  return { x: left, y: top, w, h };
}

/** Tight glove box for an active fist frame. Null during startup, recovery, and 劲风拳. */
export function meleeRect(
  skill: SwingId,
  frame: string,
  x: number,
  feetY: number,
  facing: Facing,
  scale: number,
): Rect | null {
  if (skill === "gust") return null;
  const table = skill === "uppercut" ? UPPER : skill === "jab" ? JAB : HOOK;
  const size = skill === "uppercut" ? UPPER_SIZE : skill === "jab" ? JAB_SIZE : HOOK_SIZE;
  const found = table[frame];
  if (!found) return null;
  const box = skill === "heavy" ? inflate(found, 2) : found;
  return project(x, feetY, facing, scale, size, box);
}

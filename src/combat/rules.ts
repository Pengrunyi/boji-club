import type { BlockMode, Facing } from "../config/balance";

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StrikeInput {
  damage: number;
  knockback: number;
  stun: number;
  attackerX: number;
  targetX: number;
  targetFacing: Facing;
  targetBlocking: boolean;
  targetIFrame: boolean;
  guardChance: number;
  guardRoll: number;
  guardMultiplier: number;
  blockMultiplier: number;
  blockMode?: BlockMode;
  chip?: number;
}

export interface StrikeResult {
  damage: number;
  knockback: number;
  stun: number;
  kind: "hit" | "block" | "dodge" | "guard";
  knockDir: Facing;
}

export interface DodgePool {
  charges: number;
  refill: number[];
}

export function overlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function bodyRect(x: number, feetY: number, w: number, h: number): Rect {
  return { x: x - w / 2, y: feetY - h, w, h };
}

export function attackRect(
  x: number,
  feetY: number,
  facing: Facing,
  hitW: number,
  hitH: number,
  hitOx: number,
  hitOy: number,
): Rect {
  const left = x + facing * hitOx - hitW / 2;
  return { x: left, y: feetY + hitOy, w: hitW, h: hitH };
}

export function isFacingAttacker(facing: Facing, selfX: number, attackerX: number): boolean {
  if (attackerX < selfX) return facing === -1;
  if (attackerX > selfX) return facing === 1;
  return true;
}

export function resolveStrike(input: StrikeInput): StrikeResult {
  const knockDir: Facing = input.targetX >= input.attackerX ? 1 : -1;
  if (input.targetIFrame) {
    return { damage: 0, knockback: 0, stun: 0, kind: "dodge", knockDir };
  }
  const facing = isFacingAttacker(input.targetFacing, input.targetX, input.attackerX);
  if (input.blockMode && input.targetBlocking && facing) {
    if (input.blockMode === "pierce") {
      return { damage: input.damage, knockback: input.knockback, stun: input.stun, kind: "hit", knockDir };
    }
    if (input.blockMode === "chip") {
      const chip = input.chip ?? 0.45;
      return {
        damage: Math.max(1, Math.floor(input.damage * chip)),
        knockback: input.knockback * 0.25,
        stun: 0,
        kind: "block",
        knockDir,
      };
    }
    return { damage: 0, knockback: input.knockback * 0.2, stun: 0, kind: "block", knockDir };
  }
  if (input.targetBlocking && facing) {
    return {
      damage: Math.floor(input.damage * input.blockMultiplier),
      knockback: input.knockback * 0.2,
      stun: 0,
      kind: "block",
      knockDir,
    };
  }
  if (facing && input.guardRoll < input.guardChance) {
    return {
      damage: Math.max(1, Math.floor(input.damage * input.guardMultiplier)),
      knockback: input.knockback * 0.35,
      stun: input.stun * 0.25,
      kind: "guard",
      knockDir,
    };
  }
  return {
    damage: input.damage,
    knockback: input.knockback,
    stun: input.stun,
    kind: "hit",
    knockDir,
  };
}

export function addComboHit(combo: number, elapsed: number, windowSec: number): { combo: number; elapsed: number } {
  const next = combo > 0 && elapsed <= windowSec ? combo + 1 : 1;
  return { combo: next, elapsed: 0 };
}

export function decayCombo(combo: number, elapsed: number, windowSec: number): { combo: number; elapsed: number } {
  if (combo > 0 && elapsed > windowSec) return { combo: 0, elapsed: 0 };
  return { combo, elapsed };
}

export function tickDodge(pool: DodgePool, dt: number, max: number): DodgePool {
  let charges = pool.charges;
  const refill: number[] = [];
  for (const timer of pool.refill) {
    const next = timer - dt;
    if (next <= 0 && charges < max) charges += 1;
    else if (next > 0) refill.push(next);
  }
  return { charges, refill };
}

export function spendDodge(pool: DodgePool, refillTime: number): DodgePool | null {
  if (pool.charges <= 0) return null;
  return { charges: pool.charges - 1, refill: [...pool.refill, refillTime] };
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function separate(a: Rect, b: Rect): { ax: number; ay: number } | null {
  const overlapX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  const overlapY = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
  if (overlapX <= 0 || overlapY <= 0) return null;
  if (overlapX < overlapY) {
    const dir: Facing = a.x + a.w / 2 < b.x + b.w / 2 ? -1 : 1;
    return { ax: dir * overlapX, ay: 0 };
  }
  const dir: Facing = a.y + a.h / 2 < b.y + b.h / 2 ? -1 : 1;
  return { ax: 0, ay: dir * overlapY };
}

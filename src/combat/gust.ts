import type { Facing } from "../config/balance";
import type { Rect } from "./rules";

export interface GustFly {
  x: number;
  y: number;
  facing: Facing;
  traveled: number;
  alive: boolean;
}

export function launchGust(x: number, y: number, facing: Facing): GustFly {
  return { x, y, facing, traveled: 0, alive: true };
}

export function advanceGust(body: GustFly, dt: number, speed: number, range: number): void {
  if (!body.alive) return;
  const room = Math.max(0, range - body.traveled);
  const step = Math.min(speed * dt, room);
  body.x += body.facing * step;
  body.traveled += step;
  if (body.traveled >= range - 0.001) body.alive = false;
}

/** The solid 拳风 body. Damage only happens when this rect overlaps a hurtbox. */
export function gustRect(body: GustFly, w: number, h: number): Rect {
  return { x: body.x - w / 2, y: body.y - h / 2, w, h };
}

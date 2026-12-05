import { balance, type SwingId } from "../config/balance";

/** Move ids the player can trigger. Movement and reactions live beside these. */
export const MOVE_ORDER = ["jab", "hook", "uppercut", "block", "dodge"] as const;
export type MoveId = (typeof MOVE_ORDER)[number];

export function swingList(): SwingId[] {
  return ["jab", "hook", "uppercut"];
}

export function swingAnim(id: SwingId): string {
  return balance.swings[id].anim;
}

export function canAfford(id: SwingId, energy: number): boolean {
  return energy >= balance.swings[id].energy;
}

export function cooldownReady(remaining: number): boolean {
  return remaining <= 0;
}

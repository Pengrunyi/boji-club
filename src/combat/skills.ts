import { balance, type SwingId } from "../config/balance";
import { heavyReady } from "./kit";

/** Move ids the player can trigger. Movement and reactions live beside these. */
export const MOVE_ORDER = ["jab", "hook", "uppercut", "heavy", "block", "dodge"] as const;
export type MoveId = (typeof MOVE_ORDER)[number];

export function swingList(): SwingId[] {
  return ["jab", "hook", "uppercut", "heavy"];
}

export function swingAnim(id: SwingId): string {
  return balance.swings[id].anim;
}

export function canAfford(id: SwingId, energy: number): boolean {
  return energy >= balance.swings[id].energy;
}

/** 重击 spends the whole bar. 上勾拳 only asks for its own cost. */
export function canHeavy(energy: number, maxEnergy: number): boolean {
  return heavyReady(energy, maxEnergy);
}

export function cooldownReady(remaining: number): boolean {
  return remaining <= 0;
}

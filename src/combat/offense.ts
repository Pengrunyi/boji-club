import type { Facing } from "../config/balance";

export type Role = "pressure" | "punish" | "flank";

/** Quiet beat after an active hit so two enemies never strike on the same frame. */
export const ACTIVE_GAP = 0.16;

export interface OffenseGate {
  now: number;
  owner: number | null;
  queue: number | null;
  openAt: number;
}

export interface CombatBrief {
  role: Role;
  punish: boolean;
  side: Facing;
  allies: Array<{ x: number; y: number }>;
  gate: OffenseGate;
}

export function createGate(): OffenseGate {
  return { now: 0, owner: null, queue: null, openAt: 0 };
}

export function roleFor(index: number): Role {
  if (index <= 0) return "pressure";
  if (index === 1) return "punish";
  return "flank";
}

export function assignRoles(living: Array<{ id: number; slot: number }>): Map<number, Role> {
  const ordered = [...living].sort((a, b) => a.slot - b.slot || a.id - b.id);
  const map = new Map<number, Role>();
  ordered.forEach((entry, index) => {
    map.set(entry.id, roleFor(index));
  });
  return map;
}

/** Take the telegraph. `force` queues a punish behind the enemy who is already swinging. */
export function beginTell(gate: OffenseGate, id: number, force: boolean): boolean {
  if (gate.owner === id || gate.queue === id) return true;
  if (!force) {
    if (gate.owner !== null || gate.queue !== null) return false;
    if (gate.now < gate.openAt) return false;
    gate.owner = id;
    return true;
  }
  if (gate.owner === null && gate.now >= gate.openAt) {
    gate.owner = id;
    return true;
  }
  if (gate.queue === null) {
    gate.queue = id;
    return true;
  }
  return false;
}

/** Enter active frames. Fails while another swing owns the gate or the gap has not elapsed. */
export function enterActive(gate: OffenseGate, id: number, activeDur: number): boolean {
  if (gate.owner !== null && gate.owner !== id) return false;
  if (gate.now < gate.openAt) return false;
  if (gate.queue === id) gate.queue = null;
  gate.owner = id;
  gate.openAt = gate.now + Math.max(activeDur, 0.08) + ACTIVE_GAP;
  return true;
}

export function endSwing(gate: OffenseGate, id: number): void {
  if (gate.queue === id) gate.queue = null;
  if (gate.owner === id) {
    gate.owner = gate.queue;
    gate.queue = null;
  }
}

import type { SkillDef } from "../config/balance";

/** Heavy hits during a marked punish window. */
export const PUNISH_BONUS = 1.42;

export function heavyReady(energy: number, maxEnergy: number): boolean {
  return energy >= maxEnergy - 0.5;
}

export function heavyDamage(base: number, scale: number, punish: boolean): number {
  const scaled = Math.max(1, Math.round(base * scale));
  return punish ? Math.max(scaled + 1, Math.round(scaled * PUNISH_BONUS)) : scaled;
}

export function mashDamage(base: number, mashPunish: number, swinging: boolean): number {
  if (!swinging || mashPunish <= 1) return base;
  return Math.max(base + 1, Math.round(base * mashPunish));
}

export function punishWindow(punish: boolean, phase: "none" | "windup" | "active" | "recover"): boolean {
  return punish && (phase === "windup" || phase === "recover");
}

/** Weighted pick. `roll` is in [0, 1). Avoids repeating lastId when another skill is legal. */
export function pickSkill(skills: SkillDef[], hpRatio: number, lastId: string | null, roll: number): SkillDef {
  const open = skills.filter((skill) => {
    if (skill.maxHp !== undefined && hpRatio > skill.maxHp) return false;
    if (skill.minHp !== undefined && hpRatio < skill.minHp) return false;
    return true;
  });
  const pool = open.length > 0 ? open : skills;
  const alternatives = lastId ? pool.filter((skill) => skill.id !== lastId) : pool;
  const usable = alternatives.length > 0 ? alternatives : pool;
  const total = usable.reduce((sum, skill) => sum + skill.weight, 0);
  let cursor = Math.min(Math.max(roll, 0), 0.999999) * total;
  for (const skill of usable) {
    cursor -= skill.weight;
    if (cursor <= 0) return skill;
  }
  return usable[usable.length - 1];
}

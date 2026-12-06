import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { balance, skills } from "../src/config/balance";
import { heavyDamage, mashDamage, pickSkill, punishWindow } from "../src/combat/kit";
import { resolveStrike } from "../src/combat/rules";
import {
  campaignDone,
  emptyCampaign,
  isUnlocked,
  markCleared,
  nextMap,
  parseCampaign,
} from "../src/storage/campaign";

describe("campaign unlocks", () => {
  it("keeps later maps locked until the previous one is cleared", () => {
    const fresh = emptyCampaign();
    expect(isUnlocked(fresh, "ring")).toBe(true);
    expect(isUnlocked(fresh, "forest")).toBe(false);
    expect(isUnlocked(fresh, "gate")).toBe(false);
    const afterRing = markCleared(fresh, "ring");
    expect(isUnlocked(afterRing, "forest")).toBe(true);
    expect(isUnlocked(afterRing, "gate")).toBe(false);
    const afterForest = markCleared(afterRing, "forest");
    expect(isUnlocked(afterForest, "gate")).toBe(true);
    expect(campaignDone(afterForest)).toBe(false);
    expect(campaignDone(markCleared(afterForest, "gate"))).toBe(true);
    expect(nextMap("ring")).toBe("forest");
    expect(nextMap("forest")).toBe("gate");
    expect(nextMap("gate")).toBeNull();
  });

  it("ignores a tampered save that skips ahead", () => {
    const tampered = parseCampaign(JSON.stringify({ cleared: ["gate"] }));
    expect(isUnlocked(tampered, "gate")).toBe(false);
    expect(campaignDone(tampered)).toBe(false);
    expect(parseCampaign("not-json").cleared).toEqual([]);
  });
});

describe("enemy tells and heavy", () => {
  it("answers a frontal block, a piercing tell, and a chip", () => {
    const blocked = resolveStrike({
      damage: 12,
      knockback: 80,
      stun: 0.2,
      attackerX: 0,
      targetX: 40,
      targetFacing: -1,
      targetBlocking: true,
      targetIFrame: false,
      guardChance: 0,
      guardRoll: 1,
      guardMultiplier: 1,
      blockMultiplier: 0,
      blockMode: "stop",
    });
    expect(blocked.kind).toBe("block");
    expect(blocked.damage).toBe(0);
    const pierced = resolveStrike({
      ...blocked,
      damage: 12,
      knockback: 80,
      stun: 0.2,
      attackerX: 0,
      targetX: 40,
      targetFacing: -1,
      targetBlocking: true,
      targetIFrame: false,
      guardChance: 0,
      guardRoll: 1,
      guardMultiplier: 1,
      blockMultiplier: 0,
      blockMode: "pierce",
    });
    expect(pierced.kind).toBe("hit");
    expect(pierced.damage).toBe(12);
    const chip = resolveStrike({
      damage: 10,
      knockback: 40,
      stun: 0.1,
      attackerX: 10,
      targetX: 0,
      targetFacing: 1,
      targetBlocking: true,
      targetIFrame: false,
      guardChance: 0,
      guardRoll: 1,
      guardMultiplier: 1,
      blockMultiplier: 0,
      blockMode: "chip",
      chip: 0.4,
    });
    expect(chip.kind).toBe("block");
    expect(chip.damage).toBe(4);
  });

  it("opens the warden on the readable hammer and saves 敞门 for low health", () => {
    const roster = balance.enemies.warden.skills.map((id) => skills[id]);
    const names = new Set(Array.from({ length: 12 }, (_, index) => pickSkill(roster, 1, null, index / 12).name));
    expect(names).toEqual(new Set(["阙锤"]));
    const late = pickSkill(roster, 0.2, "hammer", 0.99);
    expect(["灯环", "突闸", "敞门"]).toContain(late.name);
    expect(punishWindow(true, "windup")).toBe(true);
    expect(punishWindow(false, "windup")).toBe(false);
    expect(heavyDamage(36, balance.maps.gate.profile.heavyScale, true)).toBeGreaterThan(heavyDamage(36, 1, false));
    expect(mashDamage(10, 1.5, true)).toBe(15);
    expect(mashDamage(10, 1.5, false)).toBe(10);
  });

  it("keeps the owner attack poses for the original five", () => {
    const atlas = JSON.parse(readFileSync("public/assets/enemy-actions.json", "utf8")) as {
      frames: Record<string, { frame: { w: number; h: number } }>;
    };
    for (const id of ["boxer", "hood", "knight", "spike", "tentacle"]) {
      for (const pose of ["idle", "windup", "attack", "hurt"]) {
        expect(atlas.frames[`${id}_${pose}`]?.frame.w).toBeGreaterThan(40);
      }
    }
    expect(skills.bash.name).toBe("盾击");
    expect(skills.spore.name).toBe("毒扫");
    expect(skills.sweep.name).toBe("横扫");
    expect(balance.maps.gate.profile.maxHp).toBeGreaterThan(balance.maps.ring.profile.maxHp);
    expect(balance.maps.gate.profile.heavyScale).toBeGreaterThan(balance.maps.ring.profile.heavyScale);
    expect(balance.maps.gate.profile.dodgeCharges).toBe(3);
  });
});

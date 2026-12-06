import { describe, expect, it } from "vitest";
import { balance } from "../src/config/balance";
import { MOVE_ORDER, canAfford, canHeavy, swingAnim } from "../src/combat/skills";
import {
  addComboHit,
  attackRect,
  decayCombo,
  overlap,
  resolveStrike,
  spendDodge,
  tickDodge,
} from "../src/combat/rules";

describe("strikes", () => {
  it("negates frontal damage while blocking", () => {
    const result = resolveStrike({
      damage: 12,
      knockback: 100,
      stun: 0.2,
      attackerX: 0,
      targetX: 40,
      targetFacing: -1,
      targetBlocking: true,
      targetIFrame: false,
      guardChance: 0,
      guardRoll: 1,
      guardMultiplier: 1,
      blockMultiplier: balance.player.blockMultiplier,
    });
    expect(result.kind).toBe("block");
    expect(result.damage).toBe(0);
  });

  it("deals full damage when the block faces away", () => {
    const result = resolveStrike({
      damage: 12,
      knockback: 100,
      stun: 0.2,
      attackerX: 0,
      targetX: 40,
      targetFacing: 1,
      targetBlocking: true,
      targetIFrame: false,
      guardChance: 0,
      guardRoll: 1,
      guardMultiplier: 1,
      blockMultiplier: 0,
    });
    expect(result.kind).toBe("hit");
    expect(result.damage).toBe(12);
  });

  it("drops the hit during iframes", () => {
    const result = resolveStrike({
      damage: 20,
      knockback: 80,
      stun: 0.2,
      attackerX: 10,
      targetX: 0,
      targetFacing: 1,
      targetBlocking: false,
      targetIFrame: true,
      guardChance: 0,
      guardRoll: 1,
      guardMultiplier: 1,
      blockMultiplier: 0,
    });
    expect(result.kind).toBe("dodge");
    expect(result.damage).toBe(0);
  });

  it("lets the knight reduce a frontal hit", () => {
    const result = resolveStrike({
      damage: 30,
      knockback: 200,
      stun: 0.4,
      attackerX: 0,
      targetX: 50,
      targetFacing: -1,
      targetBlocking: false,
      targetIFrame: false,
      guardChance: 0.38,
      guardRoll: 0.1,
      guardMultiplier: 0.35,
      blockMultiplier: 0,
    });
    expect(result.kind).toBe("guard");
    expect(result.damage).toBe(10);
  });
});

describe("combo, dodge, and hitboxes", () => {
  it("builds and expires a combo", () => {
    const first = addComboHit(0, 5, balance.combo.window);
    const second = addComboHit(first.combo, 0.2, balance.combo.window);
    expect(second.combo).toBe(2);
    expect(decayCombo(2, 2, balance.combo.window).combo).toBe(0);
  });

  it("spends a dodge charge and refills it", () => {
    const spent = spendDodge({ charges: 2, refill: [] }, 2);
    expect(spent?.charges).toBe(1);
    const back = tickDodge(spent!, 2, 2);
    expect(back.charges).toBe(2);
    expect(spendDodge({ charges: 0, refill: [1] }, 2)).toBeNull();
  });

  it("overlaps a forward jab and misses a high uppercut beside the body", () => {
    const body = { x: 80, y: 20, w: 40, h: 80 };
    const jab = attackRect(40, 100, 1, 50, 24, 50, -50);
    expect(overlap(jab, body)).toBe(true);
    const upper = attackRect(40, 100, -1, 40, 70, 46, -100);
    expect(overlap(upper, body)).toBe(false);
  });

  it("covers the move list, including the full-bar heavy and the gust", () => {
    expect(MOVE_ORDER).toEqual(["jab", "hook", "uppercut", "heavy", "gust", "block", "dodge"]);
    expect(swingAnim("jab")).toBe("jab");
    expect(swingAnim("hook")).toBe("hook");
    expect(swingAnim("uppercut")).toBe("upper");
    expect(swingAnim("heavy")).toBe("hook");
    expect(swingAnim("gust")).toBe("jab");
    expect(canAfford("uppercut", balance.swings.uppercut.energy)).toBe(true);
    expect(canAfford("uppercut", balance.swings.uppercut.energy - 1)).toBe(false);
    expect(balance.swings.uppercut.energy).toBeLessThan(balance.maps.ring.profile.maxEnergy);
    expect(balance.swings.gust.energy).toBeGreaterThan(balance.maps.gate.profile.upperEnergy);
    expect(balance.swings.gust.energy).toBeLessThan(balance.maps.ring.profile.maxEnergy);
    expect(balance.swings.gust.cooldown).toBeGreaterThan(balance.swings.uppercut.cooldown);
    expect(canAfford("gust", balance.swings.gust.energy)).toBe(true);
    expect(canAfford("gust", balance.swings.gust.energy - 1)).toBe(false);
    expect(canHeavy(balance.maps.ring.profile.maxEnergy, balance.maps.ring.profile.maxEnergy)).toBe(true);
    expect(canHeavy(balance.maps.ring.profile.maxEnergy - 1, balance.maps.ring.profile.maxEnergy)).toBe(false);
    expect(balance.anims.idle.frames).toBe(6);
    expect(balance.anims.walk.frames).toBe(9);
    expect(balance.anims.down.frames).toBe(7);
    expect(balance.maps.ring.waves).toEqual([["boxer"], ["knight"], ["knight", "boxer"]]);
    expect(balance.maps.forest.waves).toEqual([
      ["hood", "spike"],
      ["tentacle", "spike"],
      ["tentacle", "hood", "spike"],
    ]);
    expect(balance.maps.gate.waves).toEqual([["chain", "lantern"], ["warden"]]);
  });
});

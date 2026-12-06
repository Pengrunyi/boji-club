import { describe, expect, it } from "vitest";
import { balance, HEAVY_HOOK_RATE, WARDEN_ADD_AT, WARDEN_ADD_ID, gustBolt } from "../src/config/balance";
import { meleeRect } from "../src/combat/fist";
import { advanceGust, gustRect, launchGust } from "../src/combat/gust";
import { assignRoles, beginTell, createGate, endSwing, enterActive } from "../src/combat/offense";
import { gustUnlocked } from "../src/combat/skills";
import { overlap } from "../src/combat/rules";

describe("tight melee hitboxes", () => {
  it("arms only the extended jab frames and misses a body that the glove does not reach", () => {
    expect(meleeRect("jab", "jab_0", 0, 0, 1, 2)).toBeNull();
    expect(meleeRect("jab", "jab_4", 0, 0, 1, 2)).toBeNull();
    expect(meleeRect("jab", "hook_2", 0, 0, 1, 2)).toBeNull();
    expect(meleeRect("gust", "jab_2", 0, 0, 1, 2)).toBeNull();
    const fist = meleeRect("jab", "jab_2", 0, 0, 1, 2);
    expect(fist).toEqual({ x: 71, y: -132, w: 56, h: 32 });
    expect(overlap(fist!, { x: fist!.x + 4, y: fist!.y + 4, w: 20, h: 16 })).toBe(true);
    expect(overlap(fist!, { x: fist!.x + fist!.w + 24, y: fist!.y, w: 80, h: 80 })).toBe(false);
    const mirrored = meleeRect("jab", "jab_2", 0, 0, -1, 2);
    expect(mirrored).toEqual({ x: -127, y: -132, w: 56, h: 32 });
  });

  it("keeps the heavy blow on the hook glove, not the gold wave", () => {
    expect(meleeRect("heavy", "hook_0", 100, 200, 1, 2)).toBeNull();
    const heavy = meleeRect("heavy", "hook_2", 100, 200, 1, 2);
    expect(heavy).not.toBeNull();
    expect(heavy!.w).toBeLessThan(80);
    expect(heavy!.h).toBeLessThan(70);
    const other = { x: heavy!.x + 180, y: heavy!.y, w: 40, h: 40 };
    expect(overlap(heavy!, other)).toBe(false);
  });

  it("puts the uppercut on the raised fist only", () => {
    expect(meleeRect("uppercut", "upper_0", 0, 0, 1, 2)).toBeNull();
    const upper = meleeRect("uppercut", "upper_2", 0, 0, 1, 2);
    expect(upper).not.toBeNull();
    expect(upper!.w).toBeLessThan(48);
    expect(upper!.y).toBeLessThan(-140);
  });
});

describe("劲风拳 projectile", () => {
  it("is locked on the ring and open after that map", () => {
    expect(gustUnlocked("ring")).toBe(false);
    expect(gustUnlocked("forest")).toBe(true);
    expect(gustUnlocked("gate")).toBe(true);
    expect(balance.swings.gust.key).toBe("L");
    expect(balance.swings.gust.label).toBe("劲风拳");
  });

  it("travels a finite distance and only hits what the body overlaps", () => {
    const body = launchGust(0, 0, 1);
    const rect = gustRect(body, gustBolt.hitW, gustBolt.hitH);
    expect(overlap(rect, { x: 300, y: -10, w: 40, h: 40 })).toBe(false);
    expect(overlap(rect, { x: -10, y: -8, w: 24, h: 16 })).toBe(true);
    advanceGust(body, 0.2, gustBolt.speed, gustBolt.range);
    expect(body.alive).toBe(true);
    expect(body.x).toBeGreaterThan(100);
    advanceGust(body, 2, gustBolt.speed, gustBolt.range);
    expect(body.alive).toBe(false);
    expect(body.traveled).toBeGreaterThanOrEqual(gustBolt.range);
    expect(body.x).toBeLessThan(gustBolt.range + 5);
  });
});

describe("snappier boxing playback", () => {
  it("keeps glove frames inside the swing and does not retune 劲风拳's cost", () => {
    expect(balance.anims.jab.rate).toBe(21);
    expect(balance.anims.hook.rate).toBe(16);
    expect(balance.anims.upper.rate).toBe(14);
    expect(balance.anims.dodge.rate).toBe(25);
    expect(balance.anims.block.rate).toBe(18);
    expect(balance.anims.idle.rate).toBe(8);
    expect(balance.anims.hurt.rate).toBe(12);
    expect(HEAVY_HOOK_RATE).toBe(14);
    expect(balance.dodge.duration).toBeCloseTo(0.22);

    const melee: Array<[keyof typeof balance.swings, number]> = [
      ["jab", balance.anims.jab.rate],
      ["hook", balance.anims.hook.rate],
      ["uppercut", balance.anims.upper.rate],
      ["heavy", HEAVY_HOOK_RATE],
    ];
    for (const [id, rate] of melee) {
      const swing = balance.swings[id];
      expect(swing.duration).toBeGreaterThan(4 / rate);
      expect(swing.activeEnd).toBeCloseTo(4 / rate);
      expect(swing.activeStart).toBeCloseTo(1 / rate);
    }
    expect(balance.swings.jab.selfStep * balance.swings.jab.duration).toBeCloseTo(32);
    expect(balance.swings.hook.selfStep * balance.swings.hook.duration).toBeCloseTo(64 * (6 / 14));
    expect(balance.swings.heavy.selfStep * balance.swings.heavy.duration).toBeCloseTo(86 * 0.58);

    const gust = balance.swings.gust;
    expect(gust.energy).toBe(62);
    expect(gust.cooldown).toBe(1.45);
    expect(gust.damage).toBe(18);
    const frame = 1 / balance.anims.jab.rate;
    expect(gust.activeStart).toBeGreaterThan(2 * frame);
    expect(gust.activeStart).toBeLessThan(3 * frame);
    expect(gust.duration).toBeGreaterThan(gust.activeStart);
  });
});

describe("staggered squads", () => {
  it("gives the ring a duo finale, the forest pairs plus one triple, and a warden add", () => {
    const ring = balance.maps.ring.waves;
    expect(ring[0]).toEqual(["boxer"]);
    expect(ring[1]).toEqual(["knight"]);
    expect(ring[2]).toHaveLength(2);
    expect(new Set(ring[2])).toEqual(new Set(["boxer", "knight"]));
    const forest = balance.maps.forest.waves;
    expect(forest.filter((wave) => wave.length === 2).length).toBeGreaterThan(forest.filter((wave) => wave.length === 3).length);
    expect(forest.some((wave) => wave.length === 3)).toBe(true);
    expect(balance.maps.gate.waves[0]?.slice().sort()).toEqual(["chain", "lantern"]);
    expect(balance.maps.gate.waves[1]).toEqual(["warden"]);
    expect(WARDEN_ADD_ID).toBe("lantern");
    expect(WARDEN_ADD_AT).toBeGreaterThan(0.4);
    expect(WARDEN_ADD_AT).toBeLessThan(0.7);
  });

  it("lets one enemy own the active frames and queues a punish behind them", () => {
    const gate = createGate();
    expect(beginTell(gate, 1, false)).toBe(true);
    expect(beginTell(gate, 2, false)).toBe(false);
    expect(beginTell(gate, 2, true)).toBe(true);
    expect(enterActive(gate, 2, 0.12)).toBe(false);
    expect(enterActive(gate, 1, 0.12)).toBe(true);
    endSwing(gate, 1);
    expect(gate.owner).toBe(2);
    expect(enterActive(gate, 2, 0.1)).toBe(false);
    gate.now = 0.12 + 0.16;
    expect(enterActive(gate, 2, 0.1)).toBe(true);
    const roles = assignRoles([
      { id: 8, slot: 1 },
      { id: 3, slot: 0 },
      { id: 9, slot: 2 },
    ]);
    expect(roles.get(3)).toBe("pressure");
    expect(roles.get(8)).toBe("punish");
    expect(roles.get(9)).toBe("flank");
  });
});

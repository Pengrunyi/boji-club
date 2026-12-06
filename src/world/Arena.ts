import Phaser from "phaser";
import type { MapId } from "../config/balance";

export interface Ambience {
  glows: Phaser.GameObjects.Image[];
  fogs: Phaser.GameObjects.Image[];
}

export function backdropKey(mapId: MapId): string {
  if (mapId === "ring") return "bg-ring";
  if (mapId === "forest") return "bg-forest";
  return "bg-gate";
}

export function addArena(scene: Phaser.Scene, mapId: MapId): Ambience {
  scene.add.image(0, 0, backdropKey(mapId)).setOrigin(0, 0).setDepth(0);
  const glows: Phaser.GameObjects.Image[] = [];
  const fogs: Phaser.GameObjects.Image[] = [];
  if (mapId === "ring") {
    for (let i = 0; i < 10; i += 1) {
      glows.push(
        scene.add
          .image(140 + i * 200, 96, "glow")
          .setDepth(1)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.45),
      );
    }
  } else if (mapId === "forest") {
    for (const spot of [
      { x: 180, y: 640 },
      { x: 860, y: 700 },
      { x: 1500, y: 620 },
    ]) {
      fogs.push(scene.add.image(spot.x, spot.y, "fog").setDepth(3).setAlpha(0.55));
    }
  } else {
    for (const x of [170, 250, 330, 470, 560, 750, 840, 930]) {
      glows.push(
        scene.add
          .image(x * 2, 340, "glow")
          .setDepth(2)
          .setBlendMode(Phaser.BlendModes.ADD)
          .setAlpha(0.55)
          .setScale(0.8),
      );
    }
    for (const spot of [
      { x: 240, y: 760 },
      { x: 1080, y: 800 },
      { x: 1760, y: 740 },
    ]) {
      fogs.push(scene.add.image(spot.x, spot.y, "fog").setDepth(3).setAlpha(0.4).setTint(0x9ad4c8));
    }
  }
  return { glows, fogs };
}

export function tickAmbience(ambience: Ambience, time: number, dt: number, worldW: number): void {
  ambience.glows.forEach((glow, index) => {
    glow.setAlpha(0.28 + Math.sin(time / 380 + index) * 0.16);
  });
  for (const fog of ambience.fogs) {
    fog.x -= 22 * dt;
    if (fog.x < -220) fog.x = worldW + 160;
  }
}

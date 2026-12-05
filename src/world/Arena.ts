import Phaser from "phaser";
import type { MapId } from "../config/balance";

export interface Ambience {
  glows: Phaser.GameObjects.Image[];
  fogs: Phaser.GameObjects.Image[];
}

export function addArena(scene: Phaser.Scene, mapId: MapId): Ambience {
  const key = mapId === "ring" ? "bg-ring" : "bg-forest";
  scene.add.image(0, 0, key).setOrigin(0, 0).setDepth(0);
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
  } else {
    for (const spot of [
      { x: 180, y: 640 },
      { x: 860, y: 700 },
      { x: 1500, y: 620 },
    ]) {
      fogs.push(scene.add.image(spot.x, spot.y, "fog").setDepth(3).setAlpha(0.55));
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

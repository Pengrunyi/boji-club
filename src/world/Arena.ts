import Phaser from "phaser";
import type { MapId } from "../config/balance";

export interface Ambience {
  glows: Phaser.GameObjects.Image[];
  fogs: Phaser.GameObjects.Image[];
  beam: Phaser.GameObjects.Graphics | null;
}

export function backdropKey(mapId: MapId): string {
  if (mapId === "ring") return "bg-ring";
  if (mapId === "forest") return "bg-forest";
  return "bg-gate";
}

function glow(
  scene: Phaser.Scene,
  x: number,
  y: number,
  alpha: number,
  amp: number,
  scale = 1,
  tint?: number,
): Phaser.GameObjects.Image {
  const image = scene.add.image(x, y, "glow").setDepth(1).setBlendMode(Phaser.BlendModes.ADD).setAlpha(alpha).setScale(scale);
  if (tint !== undefined) image.setTint(tint);
  image.setData("base", alpha);
  image.setData("amp", amp);
  return image;
}

export function addArena(scene: Phaser.Scene, mapId: MapId): Ambience {
  const backdrop = scene.add.image(0, 0, backdropKey(mapId)).setOrigin(0, 0).setDepth(0);
  backdrop.setData("map", mapId);
  const glows: Phaser.GameObjects.Image[] = [];
  const fogs: Phaser.GameObjects.Image[] = [];
  let beam: Phaser.GameObjects.Graphics | null = null;
  if (mapId === "ring") {
    // Three tired lamps over the back of the ring. They stay above the canvas.
    for (const spot of [
      { x: 560, y: 396 },
      { x: 860, y: 388 },
      { x: 1520, y: 400 },
    ]) {
      glows.push(glow(scene, spot.x, spot.y, 0.16, 0.03, 0.7));
    }
  } else if (mapId === "forest") {
    beam = scene.add.graphics().setDepth(1).setBlendMode(Phaser.BlendModes.ADD);
    for (const spot of [
      { x: 280, y: 560 },
      { x: 1680, y: 540 },
    ]) {
      const mist = scene.add.image(spot.x, spot.y, "fog").setDepth(1).setAlpha(0.16).setTint(0xc5ccd2);
      fogs.push(mist);
    }
  } else {
    glows.push(glow(scene, 1080, 500, 0.14, 0.025, 1.15, 0xd5dbe2));
  }
  return { glows, fogs, beam };
}

function rakeBeam(beam: Phaser.GameObjects.Graphics, time: number): void {
  beam.clear();
  const sweep = Math.sin(time / 1100);
  const originX = -60;
  const originY = 620 + sweep * 24;
  const reach = 1500;
  const aim = 0.22 + sweep * 0.1;
  const tip = (angle: number, dist: number) => ({
    x: Math.round(originX + Math.cos(angle) * dist),
    y: Math.round(originY + Math.sin(angle) * dist),
  });
  const wideL = tip(aim - 0.07, reach);
  const wideR = tip(aim + 0.06, reach * 0.94);
  beam.fillStyle(0xd7dee6, 0.05);
  beam.fillTriangle(originX, originY, wideL.x, wideL.y, wideR.x, wideR.y);
  const coreL = tip(aim - 0.02, reach * 0.72);
  const coreR = tip(aim + 0.015, reach * 0.68);
  beam.fillStyle(0xf4f7fa, 0.07);
  beam.fillTriangle(originX, originY, coreL.x, coreL.y, coreR.x, coreR.y);
}

export function tickAmbience(ambience: Ambience, time: number, dt: number, worldW: number): void {
  ambience.glows.forEach((lamp, index) => {
    const base = (lamp.getData("base") as number) ?? 0.16;
    const amp = (lamp.getData("amp") as number) ?? 0.03;
    lamp.setAlpha(base + Math.sin(time / 640 + index) * amp);
  });
  for (const fog of ambience.fogs) {
    fog.x -= 8 * dt;
    if (fog.x < -220) fog.x = worldW + 160;
  }
  if (ambience.beam) rakeBeam(ambience.beam, time);
}

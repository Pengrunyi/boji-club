import Phaser from "phaser";
import type { Facing } from "../config/balance";
import { sfx } from "../audio/sfx";

/** Charge rings, then a warm pressure wave. Not a round explosion. */
export class HeavyFx {
  private readonly aura: Phaser.GameObjects.Graphics;
  private spin = 0;
  private charged = false;

  constructor(private readonly scene: Phaser.Scene) {
    this.aura = scene.add.graphics().setDepth(20);
  }

  update(x: number, y: number, active: boolean, dt: number): void {
    this.spin += dt * 7;
    this.aura.clear();
    if (!active) {
      this.charged = false;
      return;
    }
    if (!this.charged) {
      this.charged = true;
      sfx.charge();
    }
    const bodyY = y - 86;
    this.aura.fillStyle(0xe2b15a, 0.12);
    this.aura.fillEllipse(x, bodyY, 78, 130);
    for (let i = 0; i < 3; i += 1) {
      const angle = this.spin + (i * Math.PI * 2) / 3;
      this.aura.lineStyle(4, i === 1 ? 0xfff1c9 : 0xe2b15a, 0.9);
      this.aura.beginPath();
      this.aura.arc(x, bodyY, 28 + i * 14, angle, angle + 1.15, false);
      this.aura.strokePath();
    }
  }

  impact(x: number, y: number, facing: Facing, frame: string): void {
    const cam = this.scene.cameras.main;
    const sx = x - cam.scrollX;
    const sy = y - 96 - cam.scrollY;
    const wave = this.scene.add.graphics().setScrollFactor(0).setDepth(1600);
    wave.fillStyle(0xfff8e8, 0.95);
    wave.fillEllipse(sx + facing * 36, sy, 54, 40);
    wave.lineStyle(12, 0xe2b15a, 1);
    wave.strokeEllipse(sx + facing * 88, sy, 150, 78);
    wave.lineStyle(7, 0xfff3cc, 1);
    wave.lineBetween(sx - facing * 10, sy, sx + facing * 250, sy);
    wave.lineStyle(5, 0xc4453c, 0.95);
    wave.lineBetween(sx + facing * 30, sy - 28, sx + facing * 220, sy - 40);
    wave.lineBetween(sx + facing * 30, sy + 28, sx + facing * 220, sy + 40);
    this.scene.tweens.add({
      targets: wave,
      x: facing * 80,
      alpha: 0,
      duration: 380,
      onComplete: () => wave.destroy(),
    });
    const shock = this.scene.add
      .image(x + facing * 90, y - 96, "vfx-shock")
      .setDepth(y + 5)
      .setFlipX(facing < 0)
      .setScale(2.1);
    this.scene.tweens.add({
      targets: shock,
      x: x + facing * 210,
      alpha: 0,
      scaleX: 3.1,
      scaleY: 2.2,
      duration: 320,
      onComplete: () => shock.destroy(),
    });
    const flash = this.scene.add.image(x + facing * 100, y - 100, "vfx-flash").setDepth(y + 7).setScale(1.8);
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 3.4,
      duration: 240,
      onComplete: () => flash.destroy(),
    });
    const wash = this.scene.add
      .rectangle(640, 360, 1280, 720, 0xffe1a8, 0.16)
      .setScrollFactor(0)
      .setDepth(1400);
    this.scene.tweens.add({ targets: wash, alpha: 0, duration: 140, onComplete: () => wash.destroy() });
    for (let i = 1; i <= 3; i += 1) {
      const ghost = this.scene.add
        .sprite(x - facing * i * 22, y, "boxer", frame)
        .setOrigin(0.5, 1)
        .setScale(2)
        .setFlipX(facing < 0)
        .setTint(0xffd78a)
        .setAlpha(0.55 - i * 0.12)
        .setDepth(y - i);
      this.scene.tweens.add({
        targets: ghost,
        alpha: 0,
        x: x - facing * (28 + i * 30),
        duration: 240 + i * 40,
        onComplete: () => ghost.destroy(),
      });
    }
    sfx.heavy();
  }
}

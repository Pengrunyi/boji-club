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
    const sy = y - 100;
    const wave = this.scene.add.graphics().setPosition(x + facing * 28, sy).setDepth(y);
    wave.fillStyle(0xfff6df, 0.92);
    wave.fillEllipse(0, 0, 32, 20);
    wave.lineStyle(6, 0xe2b15a, 0.95);
    wave.strokeEllipse(facing * 16, 0, 58, 32);
    wave.lineStyle(3, 0xfff3cc, 0.85);
    wave.lineBetween(-facing * 6, 0, facing * 72, 0);
    wave.lineStyle(3, 0xc4453c, 0.75);
    wave.lineBetween(facing * 6, -12, facing * 54, -16);
    wave.lineBetween(facing * 6, 12, facing * 54, 16);
    this.scene.tweens.add({
      targets: wave,
      x: x + facing * 64,
      alpha: 0,
      duration: 260,
      onComplete: () => wave.destroy(),
    });
    const shock = this.scene.add
      .image(x + facing * 46, sy, "vfx-shock")
      .setDepth(y)
      .setFlipX(facing < 0)
      .setScale(1.05);
    this.scene.tweens.add({
      targets: shock,
      x: x + facing * 96,
      alpha: 0,
      scaleX: 1.4,
      scaleY: 1.15,
      duration: 240,
      onComplete: () => shock.destroy(),
    });
    const flash = this.scene.add.image(x + facing * 40, sy, "vfx-flash").setDepth(y + 1).setScale(0.9);
    this.scene.tweens.add({
      targets: flash,
      alpha: 0,
      scale: 1.5,
      duration: 180,
      onComplete: () => flash.destroy(),
    });
    for (let i = 1; i <= 2; i += 1) {
      const ghost = this.scene.add
        .sprite(x - facing * i * 16, y, "boxer", frame)
        .setOrigin(0.5, 1)
        .setScale(2)
        .setFlipX(facing < 0)
        .setTint(0xffd78a)
        .setAlpha(0.4 - i * 0.12)
        .setDepth(y - i);
      this.scene.tweens.add({
        targets: ghost,
        alpha: 0,
        x: x - facing * (18 + i * 16),
        duration: 200 + i * 30,
        onComplete: () => ghost.destroy(),
      });
    }
    sfx.heavy();
  }
}

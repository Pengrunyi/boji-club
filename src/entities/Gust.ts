import Phaser from "phaser";
import { gustBolt, type Facing } from "../config/balance";
import { advanceGust, gustRect, launchGust, type GustFly } from "../combat/gust";
import { type Rect } from "../combat/rules";
import { sfx } from "../audio/sfx";

/** Amber 拳风. The drawn body is the hitbox; the ring sits on that same edge. */
export class Gust {
  alive = true;
  resolved = false;
  finished = false;
  private readonly fly: GustFly;
  private readonly gfx: Phaser.GameObjects.Graphics;
  private readonly trail: Array<{ x: number; y: number }> = [];

  constructor(
    private readonly scene: Phaser.Scene,
    x: number,
    y: number,
    facing: Facing,
  ) {
    this.fly = launchGust(x, y, facing);
    this.gfx = scene.add.graphics().setDepth(y + 160);
    sfx.gust();
    this.redraw();
  }

  rect(): Rect {
    return gustRect(this.fly, gustBolt.hitW, gustBolt.hitH);
  }

  advance(dt: number): void {
    if (!this.alive) return;
    this.trail.push({ x: this.fly.x, y: this.fly.y });
    if (this.trail.length > 4) this.trail.shift();
    advanceGust(this.fly, dt, gustBolt.speed, gustBolt.range);
    this.alive = this.fly.alive;
    if (this.alive) this.redraw();
  }

  connect(x: number, y: number): void {
    if (this.resolved) return;
    this.resolved = true;
    this.alive = false;
    this.fly.alive = false;
    this.gfx.destroy();
    this.crack(x, y);
  }

  fizzle(): void {
    if (this.resolved) return;
    this.resolved = true;
    this.alive = false;
    this.fly.alive = false;
    const x = this.fly.x;
    const y = this.fly.y;
    this.gfx.destroy();
    this.sparks(x, y);
  }

  private redraw(): void {
    this.gfx.clear();
    this.gfx.setDepth(this.fly.y + 180);
    this.trail.forEach((point, index) => {
      const fade = (index + 1) / (this.trail.length + 1);
      this.gfx.lineStyle(3, 0xf0c27a, 0.28 * fade);
      this.gfx.strokeCircle(point.x, point.y, 10 + fade * 6);
    });
    const dir = this.fly.facing;
    this.gfx.lineStyle(6, 0xe2b15a, 0.35);
    this.gfx.lineBetween(this.fly.x - dir * 28, this.fly.y, this.fly.x, this.fly.y);
    this.gfx.fillStyle(0xfff1c4, 0.96);
    this.gfx.fillEllipse(this.fly.x, this.fly.y, gustBolt.hitW, gustBolt.hitH);
    this.gfx.lineStyle(4, 0xfff6df, 1);
    this.gfx.strokeEllipse(this.fly.x, this.fly.y, gustBolt.hitW, gustBolt.hitH);
    this.gfx.lineStyle(3, 0xf0c27a, 0.85);
    this.gfx.strokeCircle(this.fly.x, this.fly.y, 16);
  }

  private crack(x: number, y: number): void {
    const g = this.scene.add.graphics().setDepth(y + 220);
    g.lineStyle(3, 0xfff3c4, 1);
    const rays: Array<[number, number]> = [
      [0, -22],
      [16, -10],
      [18, 8],
      [4, 20],
      [-16, 10],
      [-18, -8],
    ];
    for (const [dx, dy] of rays) g.lineBetween(x, y, x + dx, y + dy);
    g.fillStyle(0xffe1a8, 1);
    g.fillCircle(x, y, 6);
    g.lineStyle(2, 0xfff6df, 0.9);
    g.strokeCircle(x, y, 14);
    this.scene.tweens.add({
      targets: g,
      alpha: 0,
      duration: 180,
      onComplete: () => {
        g.destroy();
        this.finished = true;
      },
    });
  }

  private sparks(x: number, y: number): void {
    const sparks: Phaser.GameObjects.Arc[] = [];
    for (let i = 0; i < 8; i += 1) {
      const spark = this.scene.add.circle(x, y, i % 2 === 0 ? 5 : 3.5, i % 2 === 0 ? 0xfff6df : 0xe2b15a, 1);
      spark.setDepth(y + 220);
      sparks.push(spark);
      const ang = (Math.PI * 2 * i) / 8 + 0.2;
      this.scene.tweens.add({
        targets: spark,
        x: x + Math.cos(ang) * (22 + (i % 3) * 10),
        y: y + Math.sin(ang) * (16 + (i % 2) * 10),
        alpha: 0,
        duration: 420,
      });
    }
    this.scene.time.delayedCall(440, () => {
      for (const spark of sparks) spark.destroy();
      this.finished = true;
    });
  }
}

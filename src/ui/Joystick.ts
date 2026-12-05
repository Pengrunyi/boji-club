import Phaser from "phaser";
import { theme } from "../config/theme";

export class Joystick {
  private readonly base: Phaser.GameObjects.Arc;
  private readonly knob: Phaser.GameObjects.Arc;
  private readonly zone: Phaser.GameObjects.Zone;
  private pointerId: number | null = null;
  private cx: number;
  private cy: number;
  private readonly radius: number;
  vectorX = 0;
  vectorY = 0;

  constructor(scene: Phaser.Scene, x: number, y: number, radius = 72) {
    this.cx = x;
    this.cy = y;
    this.radius = radius;
    this.base = scene.add
      .circle(x, y, radius, theme.panel, 0.45)
      .setStrokeStyle(3, theme.gold, 0.85)
      .setScrollFactor(0)
      .setDepth(1400);
    this.knob = scene.add.circle(x, y, 26, theme.gold, 0.9).setScrollFactor(0).setDepth(1402);
    this.zone = scene.add.zone(x, y, radius * 2.5, radius * 2.5).setScrollFactor(0).setDepth(1401);
    this.zone.setInteractive();
    this.zone.on("pointerdown", (pointer: Phaser.Input.Pointer) => {
      this.pointerId = pointer.id;
      this.drag(pointer);
    });
    scene.input.on("pointermove", (pointer: Phaser.Input.Pointer) => {
      if (pointer.id !== this.pointerId) return;
      this.drag(pointer);
    });
    const release = (pointer: Phaser.Input.Pointer) => {
      if (pointer.id !== this.pointerId) return;
      this.pointerId = null;
      this.vectorX = 0;
      this.vectorY = 0;
      this.knob.setPosition(this.cx, this.cy);
    };
    scene.input.on("pointerup", release);
    scene.input.on("pointerupoutside", release);
  }

  setEnabled(on: boolean): void {
    if (on) this.zone.setInteractive();
    else {
      this.zone.disableInteractive();
      this.pointerId = null;
      this.vectorX = 0;
      this.vectorY = 0;
      this.knob.setPosition(this.cx, this.cy);
    }
    this.base.setAlpha(on ? 1 : 0.35);
    this.knob.setAlpha(on ? 1 : 0.35);
  }

  private drag(pointer: Phaser.Input.Pointer): void {
    let dx = pointer.x - this.cx;
    let dy = pointer.y - this.cy;
    const len = Math.hypot(dx, dy) || 1;
    const clamped = Math.min(len, this.radius);
    dx = (dx / len) * clamped;
    dy = (dy / len) * clamped;
    this.knob.setPosition(this.cx + dx, this.cy + dy);
    this.vectorX = dx / this.radius;
    this.vectorY = dy / this.radius;
  }
}

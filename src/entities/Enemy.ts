import Phaser from "phaser";
import { balance, type EnemyId, type Facing } from "../config/balance";
import { attackRect, bodyRect, type Rect } from "../combat/rules";
import { FONT } from "../config/theme";

type Phase = "none" | "windup" | "active" | "recover";

let serial = 1;

export class Enemy {
  readonly id: number;
  readonly kind: EnemyId;
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Image;
  readonly label: Phaser.GameObjects.Text;
  private readonly bar: Phaser.GameObjects.Graphics;
  x: number;
  y: number;
  facing: Facing = -1;
  hp: number;
  alive = true;
  stun = 0;
  private readonly scene: Phaser.Scene;
  private vx = 0;
  private phase: Phase = "none";
  private phaseT = 0;
  private cooldown = 0.4;
  private didHit = false;
  private visualX = 0;
  private bobT = Math.random() * Math.PI * 2;
  private readonly def;

  constructor(scene: Phaser.Scene, kind: EnemyId, x: number, y: number) {
    this.scene = scene;
    this.id = serial;
    serial += 1;
    this.kind = kind;
    this.def = balance.enemies[kind];
    this.hp = this.def.hp;
    this.x = x;
    this.y = y;
    this.shadow = scene.add.image(x, y, "shadow").setOrigin(0.5, 0.5).setScale(this.def.scale * 1.6);
    this.sprite = scene.add.sprite(x, y, `enemy-${kind}`).setOrigin(0.5, 1).setScale(this.def.scale);
    this.label = scene.add
      .text(x, y - this.sprite.displayHeight - 8, this.def.name, {
        fontFamily: FONT,
        fontSize: "16px",
        color: "#f4efe4",
      })
      .setOrigin(0.5, 1);
    this.bar = scene.add.graphics();
    this.sync();
  }

  get name(): string {
    return this.def.name;
  }

  get maxHp(): number {
    return this.def.hp;
  }

  body(): Rect {
    return bodyRect(this.x, this.y, this.def.bodyW, this.def.bodyH);
  }

  attackRect(): Rect | null {
    if (!this.alive || this.phase !== "active") return null;
    return attackRect(
      this.x + this.visualX,
      this.y,
      this.facing,
      this.def.hitW,
      this.def.hitH,
      this.def.hitOx,
      this.def.hitOy,
    );
  }

  consumeAttack(): boolean {
    if (this.phase !== "active" || this.didHit) return false;
    this.didHit = true;
    return true;
  }

  update(dt: number, targetX: number, targetY: number, targetAlive: boolean): void {
    if (!this.alive) return;
    this.bobT += dt * 5;
    this.cooldown = Math.max(0, this.cooldown - dt);
    this.x += this.vx * dt;
    this.vx += (0 - this.vx) * Math.min(1, dt * 7);
    if (this.stun > 0) {
      this.stun -= dt;
      this.phase = "none";
      this.visualX = 0;
      this.sync();
      return;
    }
    if (!targetAlive) {
      this.phase = "none";
      this.visualX = 0;
      this.sync();
      return;
    }
    if (this.phase !== "none") {
      this.stepAttack(dt);
      this.sync();
      return;
    }
    const dx = targetX - this.x;
    const dy = targetY - this.y;
    this.facing = dx >= 0 ? 1 : -1;
    if (Math.abs(dx) > this.def.range || Math.abs(dy) > this.def.depth) {
      const stepX = Math.sign(dx) * Math.min(Math.abs(dx), this.def.speed * dt);
      const stepY = Math.sign(dy) * Math.min(Math.abs(dy), this.def.speed * 0.85 * dt);
      this.x += stepX;
      this.y += stepY;
      this.visualX = 0;
    } else if (this.cooldown <= 0) {
      this.phase = "windup";
      this.phaseT = this.def.windup;
      this.didHit = false;
      this.visualX = 0;
    }
    this.sync();
  }

  applyHit(damage: number, knockDir: Facing, knockback: number, stun: number): void {
    if (!this.alive) return;
    this.hp -= damage;
    this.vx = knockDir * knockback * this.def.knockResist;
    this.stun = Math.max(this.stun, stun);
    if (stun > 0.15) this.phase = "none";
    this.sprite.setTintFill(0xffffff);
    this.scene.time.delayedCall(70, () => {
      if (this.sprite.active && this.alive) this.sprite.clearTint();
    });
    if (this.hp <= 0) this.die();
  }

  private die(): void {
    this.alive = false;
    this.hp = 0;
    this.phase = "none";
    this.label.setVisible(false);
    this.bar.setVisible(false);
    this.scene.tweens.add({
      targets: [this.sprite, this.shadow],
      alpha: 0,
      y: "+=28",
      duration: 680,
      onComplete: () => {
        this.sprite.setVisible(false);
        this.shadow.setVisible(false);
      },
    });
  }

  private stepAttack(dt: number): void {
    this.phaseT -= dt;
    if (this.phase === "windup") {
      const t = 1 - Math.max(this.phaseT, 0) / this.def.windup;
      this.visualX = -this.facing * 10 * t;
      if (this.phaseT <= 0) {
        this.phase = "active";
        this.phaseT = this.def.active;
        this.didHit = false;
      }
      return;
    }
    if (this.phase === "active") {
      this.visualX = this.facing * this.def.lunge;
      if (this.phaseT <= 0) {
        this.phase = "recover";
        this.phaseT = this.def.recover;
      }
      return;
    }
    const t = Math.max(this.phaseT, 0) / this.def.recover;
    this.visualX = this.facing * this.def.lunge * t;
    if (this.phaseT <= 0) {
      this.phase = "none";
      this.visualX = 0;
      this.cooldown = this.def.cooldown;
    }
  }

  layout(): void {
    if (!this.alive) return;
    this.sync();
  }

  private sync(): void {
    const bob = Math.sin(this.bobT) * this.def.bob;
    this.sprite.setPosition(this.x + this.visualX, this.y + bob);
    this.sprite.setFlipX(this.facing < 0);
    this.sprite.setDepth(this.y);
    this.shadow.setPosition(this.x, this.y - 2);
    this.shadow.setDepth(this.y - 1);
    const head = this.sprite.y - this.sprite.displayHeight;
    this.label.setPosition(this.x, head - 8);
    this.label.setDepth(this.y + 1);
    const ratio = Phaser.Math.Clamp(this.hp / this.def.hp, 0, 1);
    this.bar.clear();
    this.bar.fillStyle(0x2a1414, 0.85);
    this.bar.fillRect(this.x - 30, head + 2, 60, 6);
    this.bar.fillStyle(0xd64545, 1);
    this.bar.fillRect(this.x - 30, head + 2, 60 * ratio, 6);
    this.bar.setDepth(this.y + 1);
  }
}

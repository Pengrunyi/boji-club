import Phaser from "phaser";
import type { BlockMode, Facing, SkillDef } from "../config/balance";
import type { Rect } from "../combat/rules";

export class Bolt {
  x: number;
  y: number;
  alive = true;
  readonly damage: number;
  readonly knockback: number;
  readonly stun: number;
  readonly block: BlockMode;
  readonly chip: number;
  readonly poison: number;
  readonly poisonOnBlock: number;
  readonly mashPunish: number;
  private vx: number;
  private life = 1.4;
  private spent = false;
  private readonly orb: Phaser.GameObjects.Arc;
  private readonly glow: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, x: number, y: number, facing: Facing, skill: SkillDef) {
    this.x = x;
    this.y = y;
    this.vx = facing * skill.shotSpeed;
    this.damage = skill.damage;
    this.knockback = skill.knockback;
    this.stun = skill.stun;
    this.block = skill.block;
    this.chip = skill.chip;
    this.poison = skill.poison;
    this.poisonOnBlock = skill.poisonOnBlock;
    this.mashPunish = skill.mashPunish;
    this.glow = scene.add.image(x, y, "glow").setBlendMode(Phaser.BlendModes.ADD).setScale(0.45).setAlpha(0.8);
    this.orb = scene.add.circle(x, y, 16, 0xffe1a8, 1).setStrokeStyle(3, 0xe2b15a, 1);
  }

  rect(): Rect {
    return { x: this.x - 18, y: this.y - 18, w: 36, h: 36 };
  }

  consume(): boolean {
    if (!this.alive || this.spent) return false;
    this.spent = true;
    this.destroy();
    return true;
  }

  update(dt: number): void {
    if (!this.alive) return;
    this.life -= dt;
    this.x += this.vx * dt;
    this.orb.setPosition(this.x, this.y);
    this.glow.setPosition(this.x, this.y);
    this.orb.setDepth(this.y);
    this.glow.setDepth(this.y - 1);
    if (this.life <= 0) this.destroy();
  }

  destroy(): void {
    this.alive = false;
    this.orb.destroy();
    this.glow.destroy();
  }
}

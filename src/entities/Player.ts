import Phaser from "phaser";
import { balance, type Facing, type FighterProfile, type SwingId } from "../config/balance";
import { heavyReady } from "../combat/kit";
import { attackRect, bodyRect, spendDodge, tickDodge, type Rect } from "../combat/rules";

export type PlayerState =
  | "idle"
  | "walk"
  | "jab"
  | "hook"
  | "uppercut"
  | "heavy"
  | "block"
  | "dodge"
  | "hurt"
  | "knockdown"
  | "victory";

export interface FrameInput {
  moveX: number;
  moveY: number;
  jab: boolean;
  hook: boolean;
  upper: boolean;
  heavy: boolean;
  block: boolean;
  dodge: boolean;
}

export interface ActiveSwing {
  id: number;
  skill: SwingId;
  rect: Rect;
}

export class Player {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly shadow: Phaser.GameObjects.Image;
  readonly profile: FighterProfile;
  x: number;
  y: number;
  facing: Facing = 1;
  hp: number;
  energy: number;
  state: PlayerState = "idle";
  iframeT = 0;
  dodgeCharges: number;
  activeSwing: ActiveSwing | null = null;
  private vx = 0;
  private actionT = 0;
  private swingSerial = 1;
  private readonly hitThisSwing = new Set<number>();
  private cooldowns: Record<SwingId, number> = { jab: 0, hook: 0, uppercut: 0, heavy: 0 };
  private dodgeRefill: number[] = [];
  private dashX = 1;
  private dashY = 0;
  private buffer: "hook" | "upper" | "heavy" | null = null;
  private bufferT = 0;
  private denyMessage: string | null = null;
  private readonly maxDodge: number;
  private readonly dodgeRefillTime: number;

  constructor(scene: Phaser.Scene, x: number, y: number, profile: FighterProfile) {
    this.profile = profile;
    this.x = x;
    this.y = y;
    this.hp = profile.maxHp;
    this.energy = profile.startEnergy;
    this.maxDodge = profile.dodgeCharges;
    this.dodgeRefillTime = profile.dodgeRefill;
    this.dodgeCharges = profile.dodgeCharges;
    this.shadow = scene.add.image(x, y, "shadow").setOrigin(0.5, 0.5).setDepth(2).setScale(1.8);
    this.sprite = scene.add.sprite(x, y, "boxer", "idle_0").setOrigin(0.5, 1).setScale(balance.player.scale);
    this.sprite.play("idle");
    this.syncSprite();
  }

  get alive(): boolean {
    return this.hp > 0 && this.state !== "knockdown" && this.state !== "victory";
  }

  get maxHp(): number {
    return this.profile.maxHp;
  }

  get maxEnergy(): number {
    return this.profile.maxEnergy;
  }

  get swinging(): boolean {
    return this.state === "jab" || this.state === "hook" || this.state === "uppercut" || this.state === "heavy";
  }

  get actionTime(): number {
    return this.actionT;
  }

  get frameName(): string {
    return this.sprite.frame.name;
  }

  body(): Rect {
    return bodyRect(this.x, this.y, balance.player.bodyW, balance.player.bodyH);
  }

  cooldownLeft(id: SwingId): number {
    return this.cooldowns[id];
  }

  consumeDeny(): string | null {
    const message = this.denyMessage;
    this.denyMessage = null;
    return message;
  }

  update(dt: number, input: FrameInput, nearestX: number | null): void {
    this.iframeT = Math.max(0, this.iframeT - dt);
    (Object.keys(this.cooldowns) as SwingId[]).forEach((id) => {
      this.cooldowns[id] = Math.max(0, this.cooldowns[id] - dt);
    });
    if (this.state !== "knockdown" && this.state !== "victory") {
      this.energy = Math.min(this.maxEnergy, this.energy + this.profile.energyRegen * dt);
    }
    const pool = tickDodge({ charges: this.dodgeCharges, refill: this.dodgeRefill }, dt, this.maxDodge);
    this.dodgeCharges = pool.charges;
    this.dodgeRefill = pool.refill;
    this.x += this.vx * dt;
    this.vx += (0 - this.vx) * Math.min(1, dt * 8);
    if (input.heavy) {
      if (!heavyReady(this.energy, this.maxEnergy)) this.denyMessage = "气不足";
      else {
        this.buffer = "heavy";
        this.bufferT = 0.32;
      }
    } else if (input.hook) {
      this.buffer = "hook";
      this.bufferT = 0.28;
    } else if (input.upper) {
      this.buffer = "upper";
      this.bufferT = 0.28;
    }
    const freezeBuffer =
      this.swinging || this.state === "hurt" || this.state === "knockdown" || this.state === "victory";
    if (!freezeBuffer) this.bufferT = Math.max(0, this.bufferT - dt);
    if (this.bufferT <= 0) this.buffer = null;

    if (this.state === "knockdown" || this.state === "victory") {
      this.activeSwing = null;
      this.syncSprite();
      return;
    }
    if (this.tryDodge(input)) {
      this.syncSprite();
      return;
    }
    if (this.state === "hurt") {
      this.actionT -= dt;
      this.activeSwing = null;
      if (this.actionT <= 0) this.state = "idle";
      this.syncSprite();
      return;
    }
    if (this.state === "dodge") {
      const len = Math.hypot(this.dashX, this.dashY) || 1;
      this.x += (this.dashX / len) * balance.dodge.speed * dt;
      this.y += (this.dashY / len) * balance.dodge.speed * dt;
      this.actionT -= dt;
      this.activeSwing = null;
      if (this.actionT <= 0) this.state = "idle";
      this.syncSprite();
      return;
    }
    if (this.swinging) {
      if (this.state === "jab" && this.releaseBuffered()) {
        this.syncSprite();
        return;
      }
      this.stepSwing(dt, input);
      this.syncSprite();
      return;
    }
    this.activeSwing = null;
    this.face(input, nearestX);
    if (this.releaseBuffered()) {
      this.syncSprite();
      return;
    }
    if (input.heavy && heavyReady(this.energy, this.maxEnergy) && this.cooldowns.heavy <= 0) {
      this.startSwing("heavy");
      this.syncSprite();
      return;
    }
    if (input.upper && this.cooldowns.uppercut <= 0 && this.energy >= this.profile.upperEnergy) {
      this.startSwing("uppercut");
      this.syncSprite();
      return;
    }
    if (input.hook && this.cooldowns.hook <= 0) {
      this.startSwing("hook");
      this.syncSprite();
      return;
    }
    if (input.jab && this.cooldowns.jab <= 0) {
      this.startSwing("jab");
      this.syncSprite();
      return;
    }
    if (input.block) {
      this.state = "block";
      this.move(input, balance.player.blockSpeed, dt);
      this.ensure("block");
      this.syncSprite();
      return;
    }
    const moving = Math.hypot(input.moveX, input.moveY) > 0.18;
    this.move(input, 1, dt);
    this.state = moving ? "walk" : "idle";
    this.ensure(this.state);
    this.syncSprite();
  }

  claimHit(enemyId: number): boolean {
    if (!this.activeSwing) return false;
    if (this.hitThisSwing.has(enemyId)) return false;
    this.hitThisSwing.add(enemyId);
    return true;
  }

  rewardHit(): void {
    this.energy = Math.min(this.maxEnergy, this.energy + this.profile.energyOnHit);
  }

  rewardBlock(): void {
    this.energy = Math.min(this.maxEnergy, this.energy + this.profile.energyOnBlock);
  }

  takeChip(damage: number): "chip" | "ko" {
    if (this.state === "knockdown" || this.state === "victory") return "chip";
    this.hp = Math.max(0, this.hp - damage);
    if (this.hp <= 0) {
      this.enterKnockdown();
      return "ko";
    }
    return "chip";
  }

  takeHit(damage: number, knockDir: Facing, knockback: number): "ignore" | "block" | "hurt" | "ko" {
    if (this.iframeT > 0 || this.state === "knockdown" || this.state === "victory") return "ignore";
    if (this.state === "block" && this.facing === (-knockDir as Facing)) {
      return "block";
    }
    this.hp = Math.max(0, this.hp - damage);
    this.vx = knockDir * knockback;
    this.activeSwing = null;
    if (this.hp <= 0) {
      this.enterKnockdown();
      return "ko";
    }
    this.state = "hurt";
    this.actionT = balance.player.hurtLock;
    this.iframeT = balance.player.hurtIFrame;
    this.sprite.play("hurt");
    return "hurt";
  }

  enterKnockdown(): void {
    this.hp = 0;
    this.state = "knockdown";
    this.activeSwing = null;
    this.sprite.play("down");
  }

  playVictory(): void {
    this.state = "victory";
    this.activeSwing = null;
    this.sprite.play("win");
  }

  private tryDodge(input: FrameInput): boolean {
    if (!input.dodge || this.dodgeCharges <= 0) return false;
    if (
      this.state === "uppercut" ||
      this.state === "heavy" ||
      this.state === "hurt" ||
      this.state === "knockdown" ||
      this.state === "victory"
    ) {
      return false;
    }
    const spent = spendDodge({ charges: this.dodgeCharges, refill: this.dodgeRefill }, this.dodgeRefillTime);
    if (!spent) return false;
    this.dodgeCharges = spent.charges;
    this.dodgeRefill = spent.refill;
    const mag = Math.hypot(input.moveX, input.moveY);
    if (mag > 0.2) {
      this.dashX = input.moveX;
      this.dashY = input.moveY;
      if (Math.abs(input.moveX) > 0.2) this.facing = input.moveX > 0 ? 1 : -1;
    } else {
      this.dashX = this.facing;
      this.dashY = 0;
    }
    this.state = "dodge";
    this.actionT = balance.dodge.duration;
    this.iframeT = balance.dodge.duration;
    this.activeSwing = null;
    this.sprite.play("dodge");
    return true;
  }

  private stepSwing(dt: number, input: FrameInput): void {
    const id = this.state as SwingId;
    const spec = balance.swings[id];
    this.actionT += dt;
    this.x += this.facing * spec.selfStep * dt;
    if (this.actionT >= spec.activeStart && this.actionT <= spec.activeEnd) {
      this.activeSwing = {
        id: this.swingSerial,
        skill: id,
        rect: attackRect(this.x, this.y, this.facing, spec.hitW, spec.hitH, spec.hitOx, spec.hitOy),
      };
    } else {
      this.activeSwing = null;
    }
    if (this.actionT < spec.duration) return;
    if (id === "jab" && input.jab && this.cooldowns.jab <= 0) {
      this.startSwing("jab");
      return;
    }
    this.state = "idle";
    this.activeSwing = null;
  }

  private releaseBuffered(): boolean {
    if (!this.buffer) return false;
    if (this.buffer === "heavy" && this.cooldowns.heavy <= 0 && heavyReady(this.energy, this.maxEnergy)) {
      this.buffer = null;
      this.startSwing("heavy");
      return true;
    }
    if (this.buffer === "hook" && this.cooldowns.hook <= 0) {
      this.buffer = null;
      this.startSwing("hook");
      return true;
    }
    if (this.buffer === "upper" && this.cooldowns.uppercut <= 0 && this.energy >= this.profile.upperEnergy) {
      this.buffer = null;
      this.startSwing("uppercut");
      return true;
    }
    return false;
  }

  private startSwing(id: SwingId): void {
    const spec = balance.swings[id];
    if (id === "heavy") {
      if (!heavyReady(this.energy, this.maxEnergy)) return;
      this.energy = 0;
    } else if (id === "uppercut") {
      if (this.energy < this.profile.upperEnergy) return;
      this.energy -= this.profile.upperEnergy;
    } else {
      this.energy -= spec.energy;
    }
    this.state = id;
    this.actionT = 0;
    this.swingSerial += 1;
    this.hitThisSwing.clear();
    this.cooldowns[id] = spec.cooldown;
    this.activeSwing = null;
    if (id === "heavy") this.sprite.play({ key: "hook", frameRate: 11 });
    else this.sprite.play(spec.anim);
  }

  private face(input: FrameInput, nearestX: number | null): void {
    if (Math.abs(input.moveX) > 0.22) this.facing = input.moveX > 0 ? 1 : -1;
    else if (nearestX !== null) this.facing = nearestX >= this.x ? 1 : -1;
  }

  private move(input: FrameInput, scale: number, dt: number): void {
    const mag = Math.hypot(input.moveX, input.moveY);
    if (mag < 0.12) return;
    const speed = balance.player.moveSpeed * scale;
    this.x += (input.moveX / mag) * speed * dt;
    this.y += (input.moveY / mag) * speed * dt;
  }

  private ensure(key: string): void {
    if (key === "block" && this.sprite.anims.currentAnim?.key === "block") return;
    const current = this.sprite.anims.currentAnim?.key;
    if (current === key && this.sprite.anims.isPlaying) return;
    this.sprite.play(key);
  }

  layout(): void {
    this.syncSprite();
  }

  private syncSprite(): void {
    this.sprite.setPosition(this.x, this.y);
    this.sprite.setFlipX(this.facing < 0);
    this.sprite.setDepth(this.y);
    this.shadow.setPosition(this.x, this.y - 2);
    this.shadow.setDepth(this.y - 1);
  }
}

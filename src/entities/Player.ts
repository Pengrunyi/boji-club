import Phaser from "phaser";
import { balance, type Facing, type FighterProfile, type SwingId } from "../config/balance";
import { meleeRect } from "../combat/fist";
import { heavyReady } from "../combat/kit";
import { bodyRect, spendDodge, tickDodge, type Rect } from "../combat/rules";
import { Gust } from "./Gust";

export type PlayerState =
  | "idle"
  | "walk"
  | "jab"
  | "hook"
  | "uppercut"
  | "heavy"
  | "gust"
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
  gust: boolean;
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
  readonly gustUnlocked: boolean;
  readonly gusts: Gust[] = [];
  x: number;
  y: number;
  facing: Facing = 1;
  hp: number;
  energy: number;
  state: PlayerState = "idle";
  iframeT = 0;
  dodgeCharges: number;
  activeSwing: ActiveSwing | null = null;
  private readonly scene: Phaser.Scene;
  private vx = 0;
  private actionT = 0;
  private swingSerial = 1;
  private readonly hitThisSwing = new Set<number>();
  private cooldowns: Record<SwingId, number> = { jab: 0, hook: 0, uppercut: 0, heavy: 0, gust: 0 };
  private dodgeRefill: number[] = [];
  private dashX = 1;
  private dashY = 0;
  private buffer: "hook" | "upper" | "heavy" | "gust" | null = null;
  private bufferT = 0;
  private denyMessage: string | null = null;
  private readonly maxDodge: number;
  private readonly dodgeRefillTime: number;
  private launched = false;
  private pendingWhiff = false;
  private whiffed = false;
  private castGust = false;

  constructor(scene: Phaser.Scene, x: number, y: number, profile: FighterProfile, gustUnlocked = false) {
    this.scene = scene;
    this.profile = profile;
    this.gustUnlocked = gustUnlocked;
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
    return (
      this.state === "jab" ||
      this.state === "hook" ||
      this.state === "uppercut" ||
      this.state === "heavy" ||
      this.state === "gust"
    );
  }

  get actionTime(): number {
    return this.actionT;
  }

  get frameName(): string {
    return String(this.sprite.frame.name);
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

  consumePulse(): { whiff: boolean; gust: boolean } {
    const pulse = { whiff: this.whiffed, gust: this.castGust };
    this.whiffed = false;
    this.castGust = false;
    return pulse;
  }

  /** A glove overlapped someone, so the swing was not a whiff. */
  noteLanded(): void {
    this.pendingWhiff = false;
    this.whiffed = false;
  }

  update(dt: number, input: FrameInput, nearestX: number | null): void {
    if (this.pendingWhiff) {
      this.whiffed = true;
      this.pendingWhiff = false;
    }
    this.advanceGusts(dt);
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
    this.readBuffer(input);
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
    if (this.gustReady(input.gust)) {
      this.startSwing("gust");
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

  private gustReady(pressed: boolean): boolean {
    return pressed && this.gustUnlocked && this.cooldowns.gust <= 0 && this.energy >= balance.swings.gust.energy;
  }

  private readBuffer(input: FrameInput): void {
    if (input.heavy) {
      if (!heavyReady(this.energy, this.maxEnergy)) this.denyMessage = "气不足";
      else {
        this.buffer = "heavy";
        this.bufferT = 0.32;
      }
      return;
    }
    if (input.gust) {
      if (!this.gustUnlocked) this.denyMessage = "未解锁";
      else if (this.cooldowns.gust > 0) {
        /* the button pie shows the wait */
      } else if (this.energy < balance.swings.gust.energy) this.denyMessage = "气不足";
      else {
        this.buffer = "gust";
        this.bufferT = 0.32;
      }
      return;
    }
    if (input.hook) {
      this.buffer = "hook";
      this.bufferT = 0.28;
      return;
    }
    if (input.upper) {
      this.buffer = "upper";
      this.bufferT = 0.28;
    }
  }

  private advanceGusts(dt: number): void {
    for (const gust of this.gusts) gust.advance(dt);
    for (let i = this.gusts.length - 1; i >= 0; i -= 1) {
      if (this.gusts[i].finished) this.gusts.splice(i, 1);
    }
  }

  private tryDodge(input: FrameInput): boolean {
    if (!input.dodge || this.dodgeCharges <= 0) return false;
    if (
      this.state === "uppercut" ||
      this.state === "heavy" ||
      this.state === "gust" ||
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
    if (id === "gust") {
      this.activeSwing = null;
      if (!this.launched && this.actionT >= spec.activeStart) this.launchGust();
    } else {
      const rect = meleeRect(id, this.frameName, this.x, this.y, this.facing, balance.player.scale);
      if (rect) this.activeSwing = { id: this.swingSerial, skill: id, rect };
      else this.activeSwing = null;
    }
    if (this.actionT < spec.duration) return;
    if (id !== "gust" && this.hitThisSwing.size === 0) this.pendingWhiff = true;
    if (id === "jab" && input.jab && this.cooldowns.jab <= 0) {
      this.startSwing("jab");
      return;
    }
    this.state = "idle";
    this.activeSwing = null;
  }

  private launchGust(): void {
    this.launched = true;
    this.castGust = true;
    const origin = meleeRect("jab", "jab_2", this.x, this.y, this.facing, balance.player.scale);
    const ox = origin ? origin.x + origin.w / 2 : this.x + this.facing * 100;
    const oy = origin ? origin.y + origin.h / 2 : this.y - 116;
    this.gusts.push(new Gust(this.scene, ox, oy, this.facing));
  }

  private releaseBuffered(): boolean {
    if (!this.buffer) return false;
    if (this.buffer === "heavy" && this.cooldowns.heavy <= 0 && heavyReady(this.energy, this.maxEnergy)) {
      this.buffer = null;
      this.startSwing("heavy");
      return true;
    }
    if (this.buffer === "gust" && this.gustReady(true)) {
      this.buffer = null;
      this.startSwing("gust");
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
    } else if (id === "gust") {
      if (!this.gustUnlocked || this.energy < spec.energy) return;
      this.energy -= spec.energy;
    } else {
      this.energy -= spec.energy;
    }
    this.state = id;
    this.actionT = 0;
    this.swingSerial += 1;
    this.hitThisSwing.clear();
    this.launched = false;
    this.cooldowns[id] = spec.cooldown;
    this.activeSwing = null;
    if (id === "heavy") this.sprite.play("heavy-hook");
    else if (id === "gust") this.sprite.play({ key: "jab", startFrame: 0 });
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
